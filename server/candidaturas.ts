import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { TRPCError } from "@trpc/server";

const PHOTO_BUCKET = "candidaturas-private";
const PHOTO_MAX_BYTES = 2 * 1024 * 1024;
const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const RESEND_EMAILS_URL = "https://api.resend.com/emails";
const LOOKUP_LIMIT = 8;
const LOOKUP_WINDOW_MS = 15 * 60 * 1000;
const SUBMISSION_LIMIT = 5;
const SUBMISSION_WINDOW_MS = 60 * 60 * 1000;

type Photo = { bytes: Buffer; mimeType: "image/jpeg" | "image/png" | "image/webp"; extension: "jpg" | "png" | "webp" };
type CandidatureInput = {
  nome: string;
  email: string;
  telefone: string;
  area: string;
  mensagem: string;
  fotoDataUrl: string;
  captchaToken: string;
};
type CandidatureRecord = {
  id: string;
  foto_url: string;
  nome: string;
  email: string;
  telefone: string;
  area: string;
  mensagem: string;
  codigo: string;
  status: "pendente" | "em_analise" | "aprovado" | "reprovado";
  created_at: string;
  mensagem_admin: string | null;
};

type SupabaseConfig = { url: string; key: string };

const attemptBuckets = new Map<string, { count: number; expiresAt: number }>();

function failUnavailable(): never {
  throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "O serviço de candidaturas está temporariamente indisponível." });
}

function getSupabaseConfig(): SupabaseConfig {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  if (!url || !/^https:\/\//i.test(url) || !key) failUnavailable();
  return { url, key };
}

function getTurnstileSiteKey(): string | null {
  return process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || process.env.TURNSTILE_SITE_KEY || null;
}

export function getPublicCandidatureConfig(): { submitAvailable: boolean; lookupAvailable: boolean; captchaSiteKey: string | null } {
  const siteKey = getTurnstileSiteKey();
  const commonConfigAvailable = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY) &&
    siteKey &&
    process.env.TURNSTILE_SECRET_KEY,
  );
  return {
    submitAvailable: commonConfigAvailable && Boolean(process.env.RESEND_API_KEY),
    lookupAvailable: commonConfigAvailable,
    captchaSiteKey: commonConfigAvailable ? siteKey : null,
  };
}

export function generateTrackingCode(): string {
  return `LB-${randomBytes(10).toString("hex").toUpperCase()}`;
}

export function hashTrackingCode(code: string): string {
  return createHash("sha256").update(code.trim().toUpperCase(), "utf8").digest("hex");
}

export function codeMatchesHash(code: string, expectedHash: string): boolean {
  const actual = Buffer.from(hashTrackingCode(code), "hex");
  let expected: Buffer;
  try {
    expected = Buffer.from(expectedHash, "hex");
  } catch {
    return false;
  }
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function parsePhotoDataUrl(dataUrl: string): Photo {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl);
  if (!match) throw new TRPCError({ code: "BAD_REQUEST", message: "Envie uma fotografia JPG, PNG ou WebP válida." });

  const mimeType = match[1] as Photo["mimeType"];
  const bytes = Buffer.from(match[2], "base64");
  if (!bytes.length || bytes.length > PHOTO_MAX_BYTES) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "A fotografia tem de ter, no máximo, 2 MB." });
  }

  const isJpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isPng = bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const isWebp = bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
  const matchesMime = (mimeType === "image/jpeg" && isJpeg) || (mimeType === "image/png" && isPng) || (mimeType === "image/webp" && isWebp);
  if (!matchesMime) throw new TRPCError({ code: "BAD_REQUEST", message: "O conteúdo do ficheiro não corresponde a uma fotografia JPG, PNG ou WebP." });

  return { bytes, mimeType, extension: mimeType === "image/jpeg" ? "jpg" : mimeType === "image/png" ? "png" : "webp" };
}

function incrementRateLimit(key: string, limit: number, windowMs: number): void {
  const now = Date.now();
  const current = attemptBuckets.get(key);
  if (!current || current.expiresAt <= now) {
    attemptBuckets.set(key, { count: 1, expiresAt: now + windowMs });
    return;
  }
  if (current.count >= limit) {
    throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Foram feitas demasiadas tentativas. Aguarde alguns minutos e tente novamente." });
  }
  current.count += 1;
}

function ipKey(ip: string | undefined): string {
  return createHash("sha256").update(ip?.slice(0, 128) || "unknown", "utf8").digest("hex");
}

async function verifyTurnstile(token: string, ip: string | undefined, action: "candidature_submit" | "candidature_lookup"): Promise<void> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) failUnavailable();

  try {
    const form = new URLSearchParams({ secret, response: token });
    if (ip) form.set("remoteip", ip);
    const response = await fetch(TURNSTILE_VERIFY_URL, { method: "POST", body: form });
    if (!response.ok) throw new Error("Turnstile verification unavailable");
    const result = await response.json() as { success?: boolean; action?: string };
    if (result.success !== true || result.action !== action) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "A verificação anti-robô falhou. Volte a verificá-la e tente novamente." });
    }
  } catch (error) {
    if (error instanceof TRPCError) throw error;
    throw new TRPCError({ code: "BAD_REQUEST", message: "Não foi possível confirmar a verificação anti-robô. Tente novamente." });
  }
}

function supabaseHeaders(config: SupabaseConfig, extra: Record<string, string> = {}): Record<string, string> {
  return {
    apikey: config.key,
    Authorization: `Bearer ${config.key}`,
    ...extra,
  };
}

function encodedStoragePath(path: string): string {
  return path.split("/").map(encodeURIComponent).join("/");
}

async function uploadPrivatePhoto(config: SupabaseConfig, photo: Photo, objectPath: string): Promise<void> {
  const body = new ArrayBuffer(photo.bytes.byteLength);
  new Uint8Array(body).set(photo.bytes);
  const response = await fetch(`${config.url}/storage/v1/object/${PHOTO_BUCKET}/${encodedStoragePath(objectPath)}`, {
    method: "POST",
    headers: supabaseHeaders(config, { "Content-Type": photo.mimeType, "x-upsert": "false", "Cache-Control": "no-store" }),
    body,
  });
  if (!response.ok) throw new Error(`Supabase Storage upload failed (${response.status})`);
}

async function deletePrivatePhoto(config: SupabaseConfig, objectPath: string): Promise<void> {
  try {
    await fetch(`${config.url}/storage/v1/object/${PHOTO_BUCKET}/${encodedStoragePath(objectPath)}`, {
      method: "DELETE",
      headers: supabaseHeaders(config),
    });
  } catch {
    // The bucket is private; cleanup is best-effort if the database insert fails.
  }
}

async function sendResendEmail(input: {
  apiKey: string;
  to: string;
  subject: string;
  text: string;
  html: string;
  photo?: Photo;
  photoFileName?: string;
}): Promise<boolean> {
  const attachments = input.photo && input.photoFileName
    ? [{ filename: input.photoFileName, content: input.photo.bytes.toString("base64"), content_type: input.photo.mimeType }]
    : undefined;
  try {
    const response = await fetch(RESEND_EMAILS_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${input.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL || "LB Gênios Candidaturas <recrutamento@lbgenios.online>",
        to: [input.to],
        subject: input.subject,
        text: input.text,
        html: input.html,
        ...(attachments ? { attachments } : {}),
      }),
    });
    if (!response.ok) console.error(`[Candidaturas] Resend rejected an email (HTTP ${response.status}).`);
    return response.ok;
  } catch {
    console.error("[Candidaturas] Resend request failed.");
    return false;
  }
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] as string);
}

export async function submitCandidature(input: CandidatureInput, clientIp?: string): Promise<{ code: string; candidateEmailSent: boolean; adminEmailSent: boolean; createdAt: string }> {
  const publicConfig = getPublicCandidatureConfig();
  if (!publicConfig.submitAvailable) failUnavailable();
  const supabase = getSupabaseConfig();
  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) failUnavailable();

  incrementRateLimit(`submit:${ipKey(clientIp)}`, SUBMISSION_LIMIT, SUBMISSION_WINDOW_MS);
  await verifyTurnstile(input.captchaToken, clientIp, "candidature_submit");

  const photo = parsePhotoDataUrl(input.fotoDataUrl);
  const email = input.email.trim().toLowerCase();
  const nome = input.nome.trim().replace(/\s+/g, " ");
  const telefone = input.telefone.trim();
  const area = input.area.trim().replace(/\s+/g, " ");
  const mensagem = input.mensagem.trim();
  const objectPath = `${new Date().toISOString().slice(0, 10)}/${randomUUID()}.${photo.extension}`;
  await uploadPrivatePhoto(supabase, photo, objectPath);

  let record: CandidatureRecord | null = null;
  let code = "";
  try {
    for (let attempt = 0; attempt < 4; attempt += 1) {
      code = generateTrackingCode();
      const row = {
        foto_url: objectPath,
        nome,
        email,
        telefone,
        area,
        mensagem,
        codigo: hashTrackingCode(code),
        status: "pendente",
      };
      const response = await fetch(`${supabase.url}/rest/v1/candidaturas`, {
        method: "POST",
        headers: supabaseHeaders(supabase, { "Content-Type": "application/json", Prefer: "return=representation" }),
        body: JSON.stringify(row),
      });
      if (response.status === 409 && attempt < 3) continue;
      if (!response.ok) throw new Error(`Supabase database insert failed (${response.status})`);
      const records = await response.json() as CandidatureRecord[];
      record = records[0] ?? null;
      if (!record) throw new Error("Supabase returned no inserted candidature");
      break;
    }
    if (!record) throw new Error("Could not allocate a unique tracking code");
  } catch (error) {
    await deletePrivatePhoto(supabase, objectPath);
    console.error("[Candidaturas] Supabase submission failed.", error instanceof Error ? error.message : "Unknown error");
    throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Não foi possível guardar a candidatura. Verifique os dados e tente novamente." });
  }

  const date = new Date(record.created_at || Date.now()).toLocaleString("pt-PT", { timeZone: "Africa/Luanda" });
  const trackingUrl = "https://lbgenios.online/acompanhar";
  const safeName = escapeHtml(nome);
  const safeArea = escapeHtml(area);
  const safeMessage = escapeHtml(mensagem).replace(/\n/g, "<br>");
  const candidateEmail = await sendResendEmail({
    apiKey: resendKey,
    to: email,
    subject: "Candidatura recebida — LB Gênios",
    text: `Olá ${nome},\n\nRecebemos a sua candidatura para ${area}.\n\nCódigo de acompanhamento: ${code}\nAcompanhe o estado em: ${trackingUrl}\n\nGuarde este código. Para consultar a candidatura, terá de indicar o mesmo email e código.\n\nLB Gênios`,
    html: `<p>Olá ${safeName},</p><p>Recebemos a sua candidatura para <strong>${safeArea}</strong>.</p><p><strong>Código de acompanhamento:</strong> ${code}</p><p><a href="${trackingUrl}">Acompanhar candidatura</a></p><p>Guarde este código. Para consultar a candidatura, terá de indicar o mesmo email e código.</p><p>LB Gênios</p>`,
  });

  const adminEmail = "contacto@lbgenios.online";
  const adminEmailSent = await sendResendEmail({
    apiKey: resendKey,
    to: adminEmail,
    subject: `Nova candidatura — ${nome}`,
    text: `Nova candidatura recebida em ${date}.\n\nNome: ${nome}\nEmail: ${email}\nTelefone: ${telefone}\nÁrea/Função: ${area}\n\nMensagem / CV:\n${mensagem}\n\nA fotografia está anexada a este email.\n\nAcesso protegido à candidatura: ${trackingUrl}\nEmail: ${email}\nCódigo de acompanhamento: ${code}`,
    html: `<p>Nova candidatura recebida em ${escapeHtml(date)}.</p><dl><dt><strong>Nome</strong></dt><dd>${safeName}</dd><dt><strong>Email</strong></dt><dd>${escapeHtml(email)}</dd><dt><strong>Telefone</strong></dt><dd>${escapeHtml(telefone)}</dd><dt><strong>Área/Função</strong></dt><dd>${safeArea}</dd></dl><p><strong>Mensagem / CV</strong><br>${safeMessage}</p><p>A fotografia está anexada a este email.</p><p><a href="${trackingUrl}">Acesso protegido à candidatura</a><br>Email: ${escapeHtml(email)}<br>Código de acompanhamento: ${code}</p>`,
    photo,
    photoFileName: `candidatura-${randomUUID()}.${photo.extension}`,
  });

  return {
    code,
    candidateEmailSent: candidateEmail,
    adminEmailSent,
    createdAt: record.created_at || new Date().toISOString(),
  };
}

export async function lookupCandidature(input: { email: string; code: string; captchaToken: string }, clientIp?: string): Promise<{
  fotoUrl: string;
  nome: string;
  email: string;
  telefone: string;
  area: string;
  mensagem: string;
  status: CandidatureRecord["status"];
  dataEnvio: string;
  mensagemAdmin: string | null;
}> {
  const publicConfig = getPublicCandidatureConfig();
  if (!publicConfig.lookupAvailable) failUnavailable();
  const supabase = getSupabaseConfig();

  incrementRateLimit(`lookup:${ipKey(clientIp)}`, LOOKUP_LIMIT, LOOKUP_WINDOW_MS);
  await verifyTurnstile(input.captchaToken, clientIp, "candidature_lookup");

  const email = input.email.trim().toLowerCase();
  const url = new URL(`${supabase.url}/rest/v1/candidaturas`);
  url.searchParams.set("select", "id,foto_url,nome,email,telefone,area,mensagem,codigo,status,created_at,mensagem_admin");
  url.searchParams.set("email", `eq.${email}`);
  url.searchParams.set("limit", "50");

  try {
    const response = await fetch(url, { headers: supabaseHeaders(supabase) });
    if (!response.ok) throw new Error(`Supabase lookup failed (${response.status})`);
    const records = await response.json() as CandidatureRecord[];
    let match: CandidatureRecord | null = null;
    for (const record of records) {
      const matches = codeMatchesHash(input.code, record.codigo);
      if (matches) match = record;
    }
    if (!match) throw new TRPCError({ code: "NOT_FOUND", message: "Não foi possível localizar uma candidatura com estes dados." });

    const signedResponse = await fetch(`${supabase.url}/storage/v1/object/sign/${PHOTO_BUCKET}/${encodedStoragePath(match.foto_url)}`, {
      method: "POST",
      headers: supabaseHeaders(supabase, { "Content-Type": "application/json" }),
      body: JSON.stringify({ expiresIn: 600 }),
    });
    if (!signedResponse.ok) throw new Error(`Supabase signed URL failed (${signedResponse.status})`);
    const signed = await signedResponse.json() as { signedURL?: string };
    if (!signed.signedURL) throw new Error("Supabase did not return a signed URL");
    const signedPath = signed.signedURL.startsWith("/")
      ? `${supabase.url}/storage/v1${signed.signedURL}`
      : new URL(signed.signedURL, `${supabase.url}/storage/v1/`).toString();
    const fotoUrl = new URL(signedPath).toString();

    return {
      fotoUrl,
      nome: match.nome,
      email: match.email,
      telefone: match.telefone,
      area: match.area,
      mensagem: match.mensagem,
      status: match.status,
      dataEnvio: match.created_at,
      mensagemAdmin: match.mensagem_admin,
    };
  } catch (error) {
    if (error instanceof TRPCError) throw error;
    console.error("[Candidaturas] Supabase lookup failed.", error instanceof Error ? error.message : "Unknown error");
    throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Não foi possível consultar a candidatura. Tente novamente mais tarde." });
  }
}
