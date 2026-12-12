import { desc, like, or } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { getDb } from "./db";
import { leadSubmissions } from "../drizzle/schema";
import { ENV } from "./_core/env";

const BUCKET = "candidaturas-private";
const CANDIDATURE_STATUSES = new Set(["pendente", "em_analise", "aprovado", "reprovado"]);

function supabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "O arquivo de candidaturas não está configurado." });
  return { url, key };
}

function headers(key: string, extra: Record<string, string> = {}) {
  return { apikey: key, Authorization: `Bearer ${key}`, ...extra };
}

async function signedUrl(url: string, key: string, path: string) {
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  const response = await fetch(`${url}/storage/v1/object/sign/${BUCKET}/${encoded}`, {
    method: "POST",
    headers: headers(key, { "Content-Type": "application/json" }),
    body: JSON.stringify({ expiresIn: 600 }),
  });
  if (!response.ok) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Não foi possível abrir o ficheiro privado." });
  const result = await response.json() as { signedURL?: string };
  if (!result.signedURL) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "O armazenamento não devolveu um link seguro." });
  return result.signedURL.startsWith("/") ? `${url}/storage/v1${result.signedURL}` : new URL(result.signedURL, `${url}/storage/v1/`).toString();
}

export async function listAdminCandidaturas(input: { search?: string; status?: string }) {
  const { url, key } = supabaseConfig();
  const query = new URL(`${url}/rest/v1/candidaturas`);
  query.searchParams.set("select", "id,nome,email,telefone,area,mensagem,status,created_at,foto_url,curriculo_url");
  query.searchParams.set("order", "created_at.desc");
  query.searchParams.set("limit", "100");
  if (input.status && CANDIDATURE_STATUSES.has(input.status)) query.searchParams.set("status", `eq.${input.status}`);
  if (input.search?.trim()) {
    const term = input.search.trim().replace(/[^A-Za-z0-9\u00C0-\u024F\s@.+-]/g, "").slice(0, 100);
    if (term) query.searchParams.set("or", `(nome.ilike.*${term}*,email.ilike.*${term}*,telefone.ilike.*${term}*)`);
  }
  const response = await fetch(query, { headers: headers(key) });
  if (!response.ok) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Não foi possível carregar as candidaturas." });
  const records = await response.json() as Array<Record<string, unknown> & { foto_url?: string; curriculo_url?: string | null }>;
  return Promise.all(records.map(async record => ({
    ...record,
    fotoUrl: record.foto_url ? await signedUrl(url, key, record.foto_url) : null,
    curriculoUrl: record.curriculo_url ? await signedUrl(url, key, record.curriculo_url) : null,
    foto_url: undefined,
    curriculo_url: undefined,
  })));
}

export async function updateAdminCandidatureStatus(id: string, status: string) {
  if (!CANDIDATURE_STATUSES.has(status)) throw new TRPCError({ code: "BAD_REQUEST", message: "Estado de candidatura inválido." });
  const { url, key } = supabaseConfig();
  const target = new URL(`${url}/rest/v1/candidaturas`);
  target.searchParams.set("id", `eq.${id}`);
  const response = await fetch(target, {
    method: "PATCH",
    headers: headers(key, { "Content-Type": "application/json", Prefer: "return=minimal" }),
    body: JSON.stringify({ status, updated_at: new Date().toISOString() }),
  });
  if (!response.ok) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Não foi possível actualizar o estado." });
  return { success: true };
}

export async function listAdminLeads(input: { search?: string }) {
  const db = await getDb();
  if (!db || !ENV.databaseUrl) return { available: false as const, records: [] };
  const search = input.search?.trim();
  const rows = await db.select().from(leadSubmissions)
    .where(search ? or(like(leadSubmissions.name, `%${search}%`), like(leadSubmissions.contact, `%${search}%`)) : undefined)
    .orderBy(desc(leadSubmissions.createdAt)).limit(100);
  return { available: true as const, records: rows };
}
