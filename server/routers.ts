import { z } from "zod";
import { getPublicCandidatureConfig, lookupCandidature, prepareCandidatureUpload, requestCandidatureEmailCode, submitCandidature } from "./candidaturas";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { invokeLLM } from "./_core/llm";
import { systemRouter } from "./_core/systemRouter";
import { adminProcedure, publicProcedure, router } from "./_core/trpc";
import { createLeadSubmission } from "./db";
import { getNewsFeedSnapshot } from "./news";
import { listAdminCandidaturas, listAdminLeads, updateAdminCandidatureStatus } from "./admin";

const chatMessageSchema = z.object({
  role: z.enum(["assistant", "user"]),
  content: z.string().max(3000),
});

const leadSchema = z.object({
  requestType: z.enum(["quote", "visit"]),
  projectType: z.string().max(500).optional(),
  category: z.string().max(500).optional(),
  location: z.string().max(500).optional(),
  size: z.string().max(500).optional(),
  plans: z.string().max(500).optional(),
  start: z.string().max(500).optional(),
  budget: z.string().max(500).optional(),
  name: z.string().min(1).max(250),
  contact: z.string().min(1).max(250),
  reason: z.string().max(1000).optional(),
  preferredDate: z.string().max(500).optional(),
  summary: z.string().max(6000).optional(),
});

const candidatureSchema = z.object({
  challengeId: z.string().uuid(),
  code: z.string().regex(/^\d{6}$/),
  nome: z.string().trim().min(2).max(150),
  email: z.string().trim().email().max(254),
  telefone: z.string().trim().min(6).max(40),
  area: z.string().trim().min(2).max(160),
  mensagem: z.string().trim().max(1000).optional(),
  fotoDataUrl: z.string().max(2_900_000),
  curriculoPath: z.string().min(1).max(512),
});

const candidatureEmailCodeRequestSchema = z.object({
  email: z.string().trim().email().max(254),
  captchaToken: z.string().min(1).max(4096),
});

const candidatureEmailCodeVerifySchema = z.object({
  challengeId: z.string().uuid(),
  code: z.string().regex(/^\d{6}$/),
  captchaToken: z.string().min(1).max(4096),
});

const candidatureLookupSchema = z.object({
  email: z.string().trim().email().max(254),
  code: z.string().trim().toUpperCase().regex(/^LB-[A-F0-9]{20}$/),
  captchaToken: z.string().min(1).max(4096),
});

function getClientIp(req: { ip?: string }): string | undefined {
  return req.ip;
}

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  assistant: router({
    reply: publicProcedure
      .input(
        z.object({
          mode: z.enum(["quote", "visit"]),
          conversation: z.array(chatMessageSchema).max(20),
          nextPrompt: z.string().max(500),
        }),
      )
      .mutation(async ({ input }) => {
        try {
          const response = await invokeLLM({
            model: "gpt-5-mini",
            messages: [
              {
                role: "system",
                content:
                  "És o assistente comercial da LB Gênios, empresa portuguesa de engenharia e construção civil. Responde em português de Portugal, com naturalidade, brevidade e profissionalismo. Estás a ajudar a recolher informação inicial para um pedido de orçamento ou visita técnica. Não inventes preços, prazos, disponibilidade ou condições. Não repitas todas as perguntas; reconhece apenas a última resposta com uma frase curta e apresenta exactamente a próxima pergunta fornecida. Não uses emojis.",
              },
              ...input.conversation,
              { role: "user", content: `A próxima pergunta obrigatória é: ${input.nextPrompt}` },
            ],
          });
          const content = response.choices?.[0]?.message?.content;
          if (typeof content === "string" && content.trim()) return { message: content.trim() };
        } catch (error) {
          console.warn("[Assistant] LLM unavailable, using deterministic flow", error);
        }
        return { message: "Obrigado pela informação." };
      }),
  }),
  leads: router({
    create: publicProcedure.input(leadSchema).mutation(async ({ input }) => {
      const result = await createLeadSubmission(input);
      return { success: true, saved: result.saved };
    }),
  }),
  candidaturas: router({
    publicConfig: publicProcedure.query(() => getPublicCandidatureConfig()),
    requestEmailCode: publicProcedure.input(candidatureEmailCodeRequestSchema).mutation(({ ctx, input }) => requestCandidatureEmailCode(input, getClientIp(ctx.req))),
    verifyEmailCode: publicProcedure.input(candidatureEmailCodeVerifySchema).mutation(({ ctx, input }) => prepareCandidatureUpload(input, getClientIp(ctx.req))),
    submit: publicProcedure.input(candidatureSchema).mutation(({ ctx, input }) => submitCandidature(input, getClientIp(ctx.req))),
    lookup: publicProcedure.input(candidatureLookupSchema).mutation(({ ctx, input }) => lookupCandidature(input, getClientIp(ctx.req))),
  }),
  admin: router({
    overview: adminProcedure.query(async () => {
      const [leads, candidaturas] = await Promise.all([listAdminLeads({}), listAdminCandidaturas({})]);
      const today = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Luanda" });
      const newLeads = leads.records.filter((lead) => lead.createdAt.toISOString().slice(0, 10) === today).length;
      const newCandidates = candidaturas.filter((candidate) => String((candidate as Record<string, unknown>)["created_at"]).slice(0, 10) === today).length;
      return {
        leadsAvailable: leads.available,
        newLeadsToday: newLeads,
        newCandidaturasToday: newCandidates,
        pendingCandidaturas: candidaturas.filter((candidate) => (candidate as Record<string, unknown>)["status"] === "pendente").length,
        totalCandidaturas: candidaturas.length,
        totalRequests: leads.records.length,
      };
    }),
    candidaturas: adminProcedure.input(z.object({ search: z.string().max(100).optional(), status: z.string().max(30).optional() }).optional()).query(({ input }) => listAdminCandidaturas(input ?? {})),
    updateCandidaturaStatus: adminProcedure.input(z.object({ id: z.string().uuid(), status: z.enum(["pendente", "em_analise", "aprovado", "reprovado"]) })).mutation(({ input }) => updateAdminCandidatureStatus(input.id, input.status)),
    pedidosOrcamento: adminProcedure.input(z.object({ search: z.string().max(100).optional() }).optional()).query(({ input }) => listAdminLeads(input ?? {})),
  }),
  news: router({
    feed: publicProcedure.query(async ({ ctx }) => {
      ctx.res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=900");
      return getNewsFeedSnapshot();
    }),
  }),
});

export type AppRouter = typeof appRouter;
