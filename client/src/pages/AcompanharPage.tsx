import { useState, type FormEvent } from "react";
import { ArrowRight, Check, Download, FileText, Mail } from "lucide-react";
import { Link } from "wouter";
import { jsPDF } from "jspdf";
import { SiteLayout } from "@/components/SiteChrome";
import TurnstileCaptcha from "@/components/TurnstileCaptcha";
import { trpc } from "@/lib/trpc";

type TrackedCandidature = {
  fotoUrl: string;
  curriculoUrl: string | null;
  nome: string;
  email: string;
  telefone: string;
  area: string;
  mensagem: string;
  status: "pendente" | "em_analise" | "aprovado" | "reprovado";
  dataEnvio: string;
  mensagemAdmin: string | null;
};

const STATUS_LABELS: Record<TrackedCandidature["status"], string> = {
  pendente: "Recebido",
  em_analise: "Em análise",
  aprovado: "Aprovado",
  reprovado: "Reprovado",
};

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("pt-PT", { dateStyle: "long", timeStyle: "short", timeZone: "Africa/Luanda" }).format(date);
}

function downloadReceipt(candidate: TrackedCandidature, code: string) {
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const left = 18;
  const width = 174;
  const pageHeight = pdf.internal.pageSize.getHeight();
  const bottomMargin = 18;
  let y = 22;

  const ensureSpace = (height: number) => {
    if (y + height > pageHeight - bottomMargin) {
      pdf.addPage();
      y = 20;
    }
  };

  const drawWrappedLines = (lines: string[], x: number, lineHeight: number) => {
    let offset = 0;
    while (offset < lines.length) {
      const availableLines = Math.max(1, Math.floor((pageHeight - bottomMargin - y) / lineHeight));
      const chunk = lines.slice(offset, offset + availableLines);
      pdf.text(chunk, x, y);
      y += chunk.length * lineHeight;
      offset += chunk.length;
      if (offset < lines.length) {
        pdf.addPage();
        y = 20;
      }
    }
  };

  pdf.setTextColor(20, 20, 20);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(17);
  pdf.text("LB GÊNIOS — COMPROVATIVO DE CANDIDATURA", left, y, { maxWidth: width });
  y += 14;
  pdf.setDrawColor(255, 192, 0);
  pdf.setLineWidth(1.2);
  pdf.line(left, y, left + width, y);
  y += 12;
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(11);

  const fields: [string, string][] = [
    ["Código de acompanhamento", code],
    ["Nome", candidate.nome],
    ["Email", candidate.email],
    ["Telefone", candidate.telefone],
    ["Área / função", candidate.area],
    ["Data de envio", formatDate(candidate.dataEnvio)],
    ["Estado", STATUS_LABELS[candidate.status]],
  ];
  for (const [label, value] of fields) {
    ensureSpace(7);
    pdf.setFont("helvetica", "bold");
    pdf.text(`${label}:`, left, y);
    pdf.setFont("helvetica", "normal");
    drawWrappedLines(pdf.splitTextToSize(value, width - 43), left + 43, 5.5);
    y += 2;
  }

  ensureSpace(11);
  pdf.setFont("helvetica", "bold");
  pdf.text("Mensagem / CV submetido", left, y);
  y += 7;
  pdf.setFont("helvetica", "normal");
  drawWrappedLines(pdf.splitTextToSize(candidate.mensagem || "—", width), left, 5.2);
  y += 5;

  ensureSpace(11);
  pdf.setFont("helvetica", "bold");
  pdf.text("Mensagem da equipa", left, y);
  y += 7;
  pdf.setFont("helvetica", "normal");
  drawWrappedLines(pdf.splitTextToSize(candidate.mensagemAdmin || "Ainda não existe uma mensagem da equipa.", width), left, 5.2);
  y += 8;

  ensureSpace(10);
  pdf.setFontSize(9);
  pdf.setTextColor(85, 85, 85);
  pdf.text("Este comprovativo confirma o registo da candidatura. Guarde o código para futuras consultas.", left, y, { maxWidth: width });
  pdf.save(`comprovativo-candidatura-${code.toLowerCase()}.pdf`);
}

export default function AcompanharPage() {
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaResetKey, setCaptchaResetKey] = useState(0);
  const [candidate, setCandidate] = useState<TrackedCandidature | null>(null);
  const [trackingCode, setTrackingCode] = useState("");
  const configQuery = trpc.candidaturas.publicConfig.useQuery(undefined, { staleTime: 60_000 });
  const lookupMutation = trpc.candidaturas.lookup.useMutation({
    onSuccess: (data, variables) => {
      setCandidate(data);
      setTrackingCode(variables.code);
      setCaptchaToken("");
      setCaptchaResetKey((current) => current + 1);
    },
    onError: () => {
      setCaptchaToken("");
      setCaptchaResetKey((current) => current + 1);
    },
  });

  const handleLookup = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    if (!captchaToken || !configQuery.data?.lookupAvailable) return;
    lookupMutation.mutate({
      email: String(values.get("email") ?? "").trim(),
      code: String(values.get("code") ?? "").trim().toUpperCase(),
      captchaToken,
    });
  };

  const currentIndex = candidate ? candidate.status === "pendente" ? 0 : candidate.status === "em_analise" ? 1 : 2 : -1;

  return (
    <SiteLayout className="applications-page tracking-page" hideWhatsApp hideFooter>
      <main className="application-section section-padding">
        <div className="container tracking-container">
          <div className="application-page-heading">
            <span className="application-kicker">Candidaturas · Acompanhamento</span>
            <h1>Acompanhar candidatura</h1>
            <p>Introduza o email usado na candidatura e o código recebido. A informação só é mostrada depois da verificação anti-robô.</p>
          </div>

          <section className="application-step tracking-lookup" aria-labelledby="tracking-form-title">
            <div className="application-step__heading">
              <span>ACESSO PROTEGIDO</span>
              <h2 id="tracking-form-title">Consultar estado</h2>
              <p>O código é pessoal. Não o partilhe com terceiros.</p>
            </div>
            {configQuery.data && !configQuery.data.lookupAvailable && (
              <div className="application-service-state" role="status">
                <strong>O acompanhamento está temporariamente indisponível.</strong>
                <span>Para ajuda, escreva para <a href="mailto:apoio@lbgenios.online">apoio@lbgenios.online</a>.</span>
              </div>
            )}
            {configQuery.isLoading && <p className="application-form__hint" role="status">A verificar a disponibilidade do serviço…</p>}
            {configQuery.isError && <p className="application-service-state" role="alert">Não foi possível carregar o serviço. Tente novamente mais tarde.</p>}
            <form className="application-form" onSubmit={handleLookup}>
              <label className="application-field">
                <span>Email <b aria-hidden="true">*</b></span>
                <input name="email" type="email" autoComplete="email" maxLength={254} required />
              </label>
              <label className="application-field">
                <span>Código de acompanhamento <b aria-hidden="true">*</b></span>
                <input name="code" type="text" autoComplete="off" placeholder="LB-…" minLength={23} maxLength={23} pattern="LB-[A-Fa-f0-9]{20}" title="Introduza o código completo recebido por email." required />
              </label>
              {configQuery.data?.lookupAvailable && (
                <TurnstileCaptcha siteKey={configQuery.data.captchaSiteKey} action="candidature_lookup" resetKey={captchaResetKey} onToken={setCaptchaToken} />
              )}
              {lookupMutation.error && <p className="application-service-state" role="alert">{lookupMutation.error.message}</p>}
              {lookupMutation.isPending && <p className="application-form__hint" role="status">A validar os dados…</p>}
              <button className="button application-button" type="submit" disabled={lookupMutation.isPending || !configQuery.data?.lookupAvailable || !captchaToken}>
                Consultar candidatura <ArrowRight size={16} />
              </button>
            </form>
          </section>

          {candidate && (
            <section className="application-step tracking-result" aria-labelledby="tracking-result-title">
              <div className="tracking-result__identity">
                <img src={candidate.fotoUrl} alt={`Fotografia de ${candidate.nome}`} referrerPolicy="no-referrer" />
                <div>
                  <span className="application-kicker">Candidatura protegida</span>
                  <h2 id="tracking-result-title">{candidate.nome}</h2>
                  <p>{candidate.area}</p>
                </div>
              </div>
              <dl className="tracking-details">
                <div><dt>Email</dt><dd>{candidate.email}</dd></div>
                <div><dt>Telefone</dt><dd>{candidate.telefone}</dd></div>
                <div><dt>Área / função</dt><dd>{candidate.area}</dd></div>
                <div><dt>Data de envio</dt><dd>{formatDate(candidate.dataEnvio)}</dd></div>
              </dl>

              <div className={`tracking-progress tracking-progress--${candidate.status}`} aria-label={`Estado actual: ${STATUS_LABELS[candidate.status]}`}>
                <div className={`tracking-progress__step ${currentIndex >= 0 ? "is-done" : ""}`}><span>{currentIndex > 0 ? <Check size={15} /> : "01"}</span><strong>Recebido</strong></div>
                <div className={`tracking-progress__step ${currentIndex >= 1 ? "is-done" : ""}`}><span>{currentIndex > 1 ? <Check size={15} /> : "02"}</span><strong>Em análise</strong></div>
                <div className={`tracking-progress__step tracking-progress__step--outcome ${currentIndex >= 2 ? "is-done" : ""}`}><span>{candidate.status === "aprovado" ? <Check size={15} /> : candidate.status === "reprovado" ? "×" : "03"}</span><strong>{candidate.status === "reprovado" ? "Reprovado" : candidate.status === "aprovado" ? "Aprovado" : "Decisão"}</strong></div>
              </div>
              <p className="tracking-current-status">Estado actual: <strong>{STATUS_LABELS[candidate.status]}</strong></p>

              <div className="tracking-message">
                <h3><Mail size={16} />Mensagem da equipa</h3>
                <p>{candidate.mensagemAdmin || "Ainda não existe uma mensagem da equipa."}</p>
              </div>
              <div className="tracking-message tracking-message--candidate">
                <h3><FileText size={16} />Mensagem adicional</h3>
                <p>{candidate.mensagem || "Não foi incluída mensagem adicional."}</p>
              </div>
              {candidate.curriculoUrl && (
                <a className="button application-button tracking-curriculum-link" href={candidate.curriculoUrl} target="_blank" rel="noopener noreferrer" type="application/pdf">
                  <FileText size={16} /> Ver currículo PDF
                </a>
              )}
              <div className="tracking-actions">
                <button className="button application-button" type="button" onClick={() => downloadReceipt(candidate, trackingCode)}><Download size={16} /> Descarregar comprovativo</button>
                <Link className="button application-button application-button--outline" href="/candidaturas">Voltar às candidaturas <ArrowRight size={16} /></Link>
              </div>
            </section>
          )}
        </div>
      </main>
    </SiteLayout>
  );
}
