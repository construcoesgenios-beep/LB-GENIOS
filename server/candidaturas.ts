import { createHash, createHmac, randomBytes, randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import { TRPCError } from "@trpc/server";

const PHOTO_BUCKET = "candidaturas-private";
const PHOTO_MAX_BYTES = 2 * 1024 * 1024;
const CURRICULUM_MAX_BYTES = 5 * 1024 * 1024;
export const EMAIL_CODE_TTL_MS = 5 * 60 * 1000;
const VERIFIED_UPLOAD_TTL_MS = 15 * 60 * 1000;
const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const RESEND_EMAILS_URL = "https://api.resend.com/emails";
const LOOKUP_LIMIT = 8;
const LOOKUP_WINDOW_MS = 15 * 60 * 1000;
const SUBMISSION_LIMIT = 5;
const SUBMISSION_WINDOW_MS = 60 * 60 * 1000;

type Photo = { bytes: Buffer; mimeType: "image/jpeg" | "image/png" | "image/webp"; extension: "jpg" | "png" | "webp" };
type CandidatureInput = {
  challengeId: string;
  code: string;
  nome: string;
  email: string;
  telefone: string;
  area: string;
  mensagem?: string;
  fotoDataUrl: string;
  curriculoPath: string;
};
type EmailVerificationInput = { email: string; captchaToken: string };
type EmailVerificationRecord = {
  id: string;
  email: string;
  code_hash: string;
  expires_at: string;
  attempts: number;
  verified_at: string | null;
  consumed_at: string | null;
  curriculo_path: string | null;
  created_at: string;
};
type CandidatureRecord = {
  id: string;
  foto_url: string;
  curriculo_url?: string | null;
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

function hashEmailVerificationCode(challengeId: string, email: string, code: string): string {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  if (!secret) failUnavailable();
  return createHmac("sha256", secret).update(`${challengeId}\0${email}\0${code}`, "utf8").digest("hex");
}

function emailVerificationCodeMatches(code: string, record: EmailVerificationRecord): boolean {
  const actual = Buffer.from(hashEmailVerificationCode(record.id, record.email, code), "hex");
  const expected = Buffer.from(record.code_hash, "hex");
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

async function createSignedCurriculumUploadUrl(config: SupabaseConfig, objectPath: string): Promise<string> {
  const response = await fetch(`${config.url}/storage/v1/object/upload/sign/${PHOTO_BUCKET}/${encodedStoragePath(objectPath)}`, {
    method: "POST",
    headers: supabaseHeaders(config, { "Content-Type": "application/json" }),
    body: JSON.stringify({ upsert: true }),
  });
  if (!response.ok) throw new Error(`Supabase signed upload creation failed (${response.status})`);
  const signed = await response.json() as { token?: string; url?: string };
  const token = signed.token || (signed.url ? new URL(signed.url, `${config.url}/storage/v1/`).searchParams.get("token") || undefined : undefined);
  if (!token) throw new Error("Supabase did not return a signed upload token");
  const query = new URLSearchParams({ token });
  return `${config.url}/storage/v1/object/upload/sign/${PHOTO_BUCKET}/${encodedStoragePath(objectPath)}?${query.toString()}`;
}

async function createSignedReadUrl(config: SupabaseConfig, objectPath: string): Promise<string> {
  const response = await fetch(`${config.url}/storage/v1/object/sign/${PHOTO_BUCKET}/${encodedStoragePath(objectPath)}`, {
    method: "POST",
    headers: supabaseHeaders(config, { "Content-Type": "application/json" }),
    body: JSON.stringify({ expiresIn: 600 }),
  });
  if (!response.ok) throw new Error(`Supabase signed URL failed (${response.status})`);
  const signed = await response.json() as { signedURL?: string };
  if (!signed.signedURL) throw new Error("Supabase did not return a signed URL");
  return signed.signedURL.startsWith("/")
    ? `${config.url}/storage/v1${signed.signedURL}`
    : new URL(signed.signedURL, `${config.url}/storage/v1/`).toString();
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
  from?: string;
}): Promise<boolean> {
  const attachments = input.photo && input.photoFileName
    ? [{ filename: input.photoFileName, content: input.photo.bytes.toString("base64"), content_type: input.photo.mimeType }]
    : undefined;
  try {
    const response = await fetch(RESEND_EMAILS_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${input.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: input.from || process.env.RESEND_FROM_EMAIL || "LB Gênios Candidaturas <recrutamento@lbgenios.online>",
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

async function getEmailVerification(config: SupabaseConfig, id: string): Promise<EmailVerificationRecord | null> {
  const url = new URL(`${config.url}/rest/v1/candidatura_email_verifications`);
  url.searchParams.set("select", "id,email,code_hash,expires_at,attempts,verified_at,consumed_at,curriculo_path,created_at");
  url.searchParams.set("id", `eq.${id}`);
  url.searchParams.set("limit", "1");
  const response = await fetch(url, { headers: supabaseHeaders(config) });
  if (!response.ok) throw new Error(`Supabase email verification lookup failed (${response.status})`);
  const rows = await response.json() as EmailVerificationRecord[];
  return rows[0] ?? null;
}

async function patchEmailVerification(config: SupabaseConfig, id: string, filters: Record<string, string>, patch: Record<string, unknown>): Promise<EmailVerificationRecord[]> {
  const url = new URL(`${config.url}/rest/v1/candidatura_email_verifications`);
  url.searchParams.set("id", `eq.${id}`);
  for (const [key, value] of Object.entries(filters)) url.searchParams.set(key, value);
  const response = await fetch(url, {
    method: "PATCH",
    headers: supabaseHeaders(config, { "Content-Type": "application/json", Prefer: "return=representation" }),
    body: JSON.stringify(patch),
  });
  if (!response.ok) throw new Error(`Supabase email verification update failed (${response.status})`);
  return await response.json() as EmailVerificationRecord[];
}

async function recentEmailCodeCount(config: SupabaseConfig, email: string, after: string): Promise<number> {
  const url = new URL(`${config.url}/rest/v1/candidature_email_verifications`);
  url.searchParams.set("select", "id");
  url.searchParams.set("email", `eq.${email}`);
  url.searchParams.set("created_at", `gte.${after}`);
  url.searchParams.set("limit", "4");
  const response = await fetch(url, { headers: supabaseHeaders(config) });
  if (!response.ok) throw new Error(`Supabase email verification rate check failed (${response.status})`);
  const rows = await response.json() as { id: string }[];
  return rows.length;
}

export async function requestCandidatureEmailCode(input: EmailVerificationInput, clientIp?: string): Promise<{ challengeId: string }> {
  const publicConfig = getPublicCandidatureConfig();
  if (!publicConfig.submitAvailable) failUnavailable();
  const supabase = getSupabaseConfig();
  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) failUnavailable();

  const email = input.email.trim().toLowerCase();
  incrementRateLimit(`email-code:${ipKey(clientIp)}:${createHash("sha256").update(email).digest("hex")}`, 3, EMAIL_CODE_TTL_MS);
  await verifyTurnstile(input.captchaToken, clientIp, "candidature_submit");
  const now = new Date();
  const recent = await recentEmailCodeCount(supabase, email, new Date(now.getTime() - EMAIL_CODE_TTL_MS).toISOString());
  if (recent >= 3) throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Já foram enviados vários códigos para este email. Aguarde alguns minutos e tente novamente." });

  const invalidateUrl = new URL(`${supabase.url}/rest/v1/candidatura_email_verifications`);
  invalidateUrl.searchParams.set("email", `eq.${email}`);
  invalidateUrl.searchParams.set("consumed_at", "is.null");
  invalidateUrl.searchParams.set("expires_at", `gt.${now.toISOString()}`);
  const invalidated = await fetch(invalidateUrl, {
    method: "PATCH",
    headers: supabaseHeaders(supabase, { "Content-Type": "application/json" }),
    body: JSON.stringify({ consumed_at: now.toISOString() }),
  });
  if (!invalidated.ok) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Não foi possível iniciar a verificação por email. Tente novamente." });

  const challengeId = randomUUID();
  const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
  const expiresAt = new Date(now.getTime() + EMAIL_CODE_TTL_MS).toISOString();
  const insert = await fetch(`${supabase.url}/rest/v1/candidatura_email_verifications`, {
    method: "POST",
    headers: supabaseHeaders(supabase, { "Content-Type": "application/json", Prefer: "return=minimal" }),
    body: JSON.stringify({ id: challengeId, email, code_hash: hashEmailVerificationCode(challengeId, email, code), expires_at: expiresAt }),
  });
  if (!insert.ok) {
    console.error(`[Candidaturas] Could not store an email verification challenge (HTTP ${insert.status}).`);
    throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Não foi possível iniciar a verificação por email. Tente novamente." });
  }

  const sent = await sendResendEmail({
    apiKey: resendKey,
    to: email,
    from: "LB Génios Construções <contacto@lbgenios.online>",
    subject: "O teu código de verificação - LB Génios Construções",
    text: `O teu código de verificação da candidatura é ${code}.\n\nO código expira em 5 minutos. Se não pediste uma candidatura, ignora esta mensagem.\n\nLB Génios Construções`,
    html: `<p>O teu código de verificação da candidatura é:</p><p style="font-size:28px;font-weight:bold;letter-spacing:6px">${code}</p><p>O código expira em 5 minutos. Se não pediste uma candidatura, ignora esta mensagem.</p><p>LB Génios Construções</p>`,
  });
  if (!sent) {
    const deleteUrl = new URL(`${supabase.url}/rest/v1/candidatura_email_verifications`);
    deleteUrl.searchParams.set("id", `eq.${challengeId}`);
    await fetch(deleteUrl, { method: "DELETE", headers: supabaseHeaders(supabase) });
    throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Não foi possível enviar o código para o seu email. Verifique o endereço e tente novamente." });
  }
  return { challengeId };
}

export async function prepareCandidatureUpload(input: { challengeId: string; code: string; captchaToken: string }, clientIp?: string): Promise<{ uploadUrl: string; path: string }> {
  const supabase = getSupabaseConfig();
  await verifyTurnstile(input.captchaToken, clientIp, "candidature_submit");
  const record = await getEmailVerification(supabase, input.challengeId);
  if (!record || record.consumed_at) throw new TRPCError({ code: "BAD_REQUEST", message: "Este código já não está activo. Peça um novo código de verificação." });
  if (record.attempts >= 5) throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Foram feitas demasiadas tentativas. Peça um novo código de verificação." });

  const now = Date.now();
  const issueExpired = now > new Date(record.expires_at).getTime();
  const verifiedExpired = record.verified_at && now - new Date(record.verified_at).getTime() > VERIFIED_UPLOAD_TTL_MS;
  if (issueExpired || verifiedExpired) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "O código expirou. Peça um novo código de verificação." });
  }

  if (!emailVerificationCodeMatches(input.code, record)) {
    try {
      const updated = await patchEmailVerification(supabase, record.id, { attempts: `eq.${record.attempts}`, consumed_at: "is.null" }, { attempts: record.attempts + 1 });
      if (!updated.length) throw new Error("Verification attempt was not recorded");
    } catch {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Não foi possível validar o código neste momento. Tente novamente." });
    }
    throw new TRPCError({ code: "BAD_REQUEST", message: "Código incorreto. Tenta novamente." });
  }

  const path = record.curriculo_path || `curriculos/${new Date().toISOString().slice(0, 10)}/${record.id}-${randomUUID()}.pdf`;
  if (!record.verified_at || !record.curriculo_path) {
    const updated = await patchEmailVerification(supabase, record.id, { consumed_at: "is.null", attempts: `eq.${record.attempts}` }, {
      verified_at: record.verified_at || new Date().toISOString(),
      curriculo_path: path,
    });
    if (!updated.length) throw new TRPCError({ code: "BAD_REQUEST", message: "A verificação expirou. Peça um novo código e tente novamente." });
  }

  try {
    return { uploadUrl: await createSignedCurriculumUploadUrl(supabase, path), path };
  } catch (error) {
    console.error("[Candidaturas] Could not create a signed CV upload URL.", error instanceof Error ? error.message : "Unknown error");
    throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Não foi possível preparar o envio do currículo PDF. Tente novamente." });
  }
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] as string);
}

async function validateStoredCurriculum(config: SupabaseConfig, objectPath: string): Promise<void> {
  const response = await fetch(`${config.url}/storage/v1/object/${PHOTO_BUCKET}/${encodedStoragePath(objectPath)}`, {
    headers: supabaseHeaders(config),
  });
  if (!response.ok) throw new TRPCError({ code: "BAD_REQUEST", message: "O currículo PDF não foi carregado. Tente novamente." });
  const bytes = Buffer.from(await response.arrayBuffer());
  validateCurriculumPdfBytes(bytes);
}

export function validateCurriculumPdfBytes(bytes: Buffer): void {
  if (bytes.length > CURRICULUM_MAX_BYTES) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "O currículo PDF não pode exceder 5 MB." });
  }
  if (bytes.length < 5 || bytes.subarray(0, 5).toString("ascii") !== "%PDF-") {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Só é permitido ficheiro PDF." });
  }
}

export async function submitCandidature(input: CandidatureInput, clientIp?: string): Promise<{ code: string; candidateEmailSent: boolean; adminEmailSent: boolean; createdAt: string }> {
  const publicConfig = getPublicCandidatureConfig();
  if (!publicConfig.submitAvailable) failUnavailable();
  const supabase = getSupabaseConfig();
  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) failUnavailable();

  incrementRateLimit(`submit:${ipKey(clientIp)}`, SUBMISSION_LIMIT, SUBMISSION_WINDOW_MS);
  const verification = await getEmailVerification(supabase, input.challengeId);
  if (!verification || verification.consumed_at || !verification.verified_at || !verification.curriculo_path) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Confirme o código de seis dígitos antes de enviar a candidatura." });
  }
  if (verification.email !== input.email.trim().toLowerCase() || verification.curriculo_path !== input.curriculoPath) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Os dados não correspondem à verificação de email. Recomece a verificação." });
  }
  if (Date.now() > new Date(verification.expires_at).getTime() || Date.now() - new Date(verification.verified_at).getTime() > VERIFIED_UPLOAD_TTL_MS) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "A verificação expirou. Peça um novo código e tente novamente." });
  }
  if (!emailVerificationCodeMatches(input.code, verification)) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Código incorreto. Tenta novamente." });
  }

  const photo = parsePhotoDataUrl(input.fotoDataUrl);
  await validateStoredCurriculum(supabase, verification.curriculo_path);
  const consumed = await patchEmailVerification(supabase, verification.id, {
    consumed_at: "is.null",
    verified_at: "not.is.null",
    curriculo_path: `eq.${verification.curriculo_path}`,
  }, { consumed_at: new Date().toISOString() });
  if (!consumed.length) throw new TRPCError({ code: "CONFLICT", message: "Esta candidatura já foi enviada. Não é necessário submetê-la novamente." });

  const email = verification.email;
  const nome = input.nome.trim().replace(/\s+/g, " ");
  const telefone = input.telefone.trim();
  const area = input.area.trim().replace(/\s+/g, " ");
  const mensagem = input.mensagem?.trim() || "";
  const photoPath = `${new Date().toISOString().slice(0, 10)}/${randomUUID()}.${photo.extension}`;
  let record: CandidatureRecord | null = null;
  let trackingCode = "";
  try {
    await uploadPrivatePhoto(supabase, photo, photoPath);
    for (let attempt = 0; attempt < 4; attempt += 1) {
      trackingCode = generateTrackingCode();
      const row = {
        foto_url: photoPath,
        curriculo_url: verification.curriculo_path,
        nome,
        email,
        telefone,
        area,
        mensagem,
        codigo: hashTrackingCode(trackingCode),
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
    await deletePrivatePhoto(supabase, photoPath);
    try { await patchEmailVerification(supabase, verification.id, { consumed_at: "not.is.null" }, { consumed_at: null }); } catch { /* retry remains available only if cleanup succeeds */ }
    console.error("[Candidaturas] Supabase submission failed.", error instanceof Error ? error.message : "Unknown error");
    throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Não foi possível guardar a candidatura. Verifique os dados e tente novamente." });
  }

  const date = new Date(record.created_at || Date.now()).toLocaleString("pt-PT", { timeZone: "Africa/Luanda" });
  const trackingUrl = "https://lbgenios.online/acompanhar";
  const safeName = escapeHtml(nome);
  const safeArea = escapeHtml(area);
  const safeMessage = escapeHtml(mensagem || "—").replace(/\n/g, "<br>");
  const candidateEmail = await sendResendEmail({
    apiKey: resendKey,
    to: email,
    subject: "Candidatura recebida — LB Gênios",
    text: `Olá ${nome},\n\nRecebemos a sua candidatura para ${area}.\n\nCódigo de acompanhamento: ${trackingCode}\nAcompanhe o estado e consulte os seus documentos em: ${trackingUrl}\n\nGuarde este código. Para consultar a candidatura, terá de indicar o mesmo email e código.\n\nLB Gênios`,
    html: `<p>Olá ${safeName},</p><p>Recebemos a sua candidatura para <strong>${safeArea}</strong>.</p><p><strong>Código de acompanhamento:</strong> ${trackingCode}</p><p><a href="${trackingUrl}">Acompanhar candidatura e consultar documentos</a></p><p>Guarde este código. Para consultar a candidatura, terá de indicar o mesmo email e código.</p><p>LB Gênios</p>`,
  });

  const adminEmailSent = await sendResendEmail({
    apiKey: resendKey,
    to: "contacto@lbgenios.online",
    subject: `Nova candidatura — ${nome}`,
    text: `Nova candidatura recebida em ${date}.\n\nNome: ${nome}\nEmail: ${email}\nTelefone: ${telefone}\nÁrea/Função: ${area}\nMensagem: ${mensagem || "—"}\n\nA fotografia está anexada. O currículo PDF está disponível através do acompanhamento protegido: ${trackingUrl}\nEmail: ${email}\nCódigo de acompanhamento: ${trackingCode}`,
    html: `<p>Nova candidatura recebida em ${escapeHtml(date)}.</p><dl><dt><strong>Nome</strong></dt><dd>${safeName}</dd><dt><strong>Email</strong></dt><dd>${escapeHtml(email)}</dd><dt><strong>Telefone</strong></dt><dd>${escapeHtml(telefone)}</dd><dt><strong>Área/Função</strong></dt><dd>${safeArea}</dd></dl><p><strong>Mensagem</strong><br>${safeMessage}</p><p>A fotografia está anexada. O currículo PDF está disponível pelo acompanhamento protegido.</p><p><a href="${trackingUrl}">Aceder à candidatura</a><br>Email: ${escapeHtml(email)}<br>Código de acompanhamento: ${trackingCode}</p>`,
    photo,
    photoFileName: `candidatura-${randomUUID()}.${photo.extension}`,
  });

  return { code: trackingCode, candidateEmailSent: candidateEmail, adminEmailSent, createdAt: record.created_at || new Date().toISOString() };
}

export async function lookupCandidature(input: { email: string; code: string; captchaToken: string }, clientIp?: string): Promise<{
  fotoUrl: string;
  curriculoUrl: string | null;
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
  url.searchParams.set("select", "id,foto_url,curriculo_url,nome,email,telefone,area,mensagem,codigo,status,created_at,mensagem_admin");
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

    const fotoUrl = await createSignedReadUrl(supabase, match.foto_url);
    const curriculoUrl = match.curriculo_url ? await createSignedReadUrl(supabase, match.curriculo_url) : null;

    return {
      fotoUrl,
      curriculoUrl,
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
