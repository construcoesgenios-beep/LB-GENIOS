import { useRef, useState, type FormEvent } from "react";
import { ArrowRight, Check, FileText, Mail } from "lucide-react";
import { Link } from "wouter";
import { SiteLayout } from "@/components/SiteChrome";
import TurnstileCaptcha from "@/components/TurnstileCaptcha";
import { useCandidatureFlow } from "@/contexts/CandidatureFlowContext";
import { trpc } from "@/lib/trpc";

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Não foi possível ler a fotografia."));
    reader.onerror = () => reject(new Error("Não foi possível ler a fotografia."));
    reader.readAsDataURL(file);
  });
}

type SubmissionResult = {
  name: string;
  area: string;
  email: string;
  code: string;
  candidateEmailSent: boolean;
  adminEmailSent: boolean;
};

export default function CandidaturasVerificationPage() {
  const { draft, setDraft } = useCandidatureFlow();
  const [code, setCode] = useState("");
  const [captchaToken, setCaptchaToken] = useState("");
  const [error, setError] = useState("");
  const [isWorking, setIsWorking] = useState(false);
  const [captchaResetKey, setCaptchaResetKey] = useState(0);
  const [submission, setSubmission] = useState<SubmissionResult | null>(null);
  const actionLock = useRef(false);
  const configQuery = trpc.candidaturas.publicConfig.useQuery(undefined, { staleTime: 60_000 });
  const requestCodeMutation = trpc.candidaturas.requestEmailCode.useMutation();
  const verifyCodeMutation = trpc.candidaturas.verifyEmailCode.useMutation();
  const submitMutation = trpc.candidaturas.submit.useMutation();

  const resetCaptcha = () => {
    setCaptchaToken("");
    setCaptchaResetKey((current) => current + 1);
  };

  const handleVerify = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft || submission || actionLock.current || code.length !== 6 || !captchaToken) return;
    if (!event.currentTarget.reportValidity()) return;
    actionLock.current = true;
    setIsWorking(true);
    setError("");
    verifyCodeMutation.reset();
    submitMutation.reset();
    try {
      const upload = await verifyCodeMutation.mutateAsync({ challengeId: draft.challengeId, code, captchaToken });
      const uploadResponse = await fetch(upload.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": "application/pdf", "x-upsert": "true" },
        body: draft.curriculum,
      });
      if (!uploadResponse.ok) throw new Error("Não foi possível carregar o currículo PDF. Tente novamente.");
      const fotoDataUrl = await readAsDataUrl(draft.photo);
      const result = await submitMutation.mutateAsync({
        challengeId: draft.challengeId,
        code,
        nome: draft.nome,
        email: draft.email,
        telefone: draft.telefone,
        area: draft.area,
        mensagem: draft.mensagem,
        fotoDataUrl,
        curriculoPath: upload.path,
      });
      setSubmission({
        name: draft.nome,
        area: draft.area,
        email: draft.email,
        code: result.code,
        candidateEmailSent: result.candidateEmailSent,
        adminEmailSent: result.adminEmailSent,
      });
      setDraft(null);
      setCode("");
      resetCaptcha();
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "Não foi possível verificar e enviar a candidatura. Tente novamente.";
      setError(message);
      resetCaptcha();
    } finally {
      actionLock.current = false;
      setIsWorking(false);
    }
  };

  const handleResendCode = async () => {
    if (!draft || submission || actionLock.current || !captchaToken) return;
    actionLock.current = true;
    setIsWorking(true);
    setError("");
    requestCodeMutation.reset();
    try {
      const result = await requestCodeMutation.mutateAsync({ email: draft.email, captchaToken });
      setDraft({ ...draft, challengeId: result.challengeId });
      setCode("");
      resetCaptcha();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível enviar um novo código. Tente novamente.");
      resetCaptcha();
    } finally {
      actionLock.current = false;
      setIsWorking(false);
    }
  };

  return (
    <SiteLayout className="applications-page application-verification-page" hideWhatsApp hideFooter>
      <main className="application-section section-padding">
        <div className="container application-verification-container">
          {submission ? (
            <section className="application-step application-verification-result" aria-labelledby="verification-success-title">
              <div className="application-verification-success-mark"><Check size={23} /></div>
              <span className="application-kicker">Candidatura enviada</span>
              <h1 id="verification-success-title">Obrigado, {submission.name}.</h1>
              <p><strong>Candidatura enviada com sucesso.</strong> A candidatura para <strong>{submission.area}</strong> foi registada.</p>
              <div className="application-confirmation application-verification-confirmation" role="status">
                <div>
                  <p className="application-confirmation__code">Código de acompanhamento: <strong>{submission.code}</strong></p>
                  <p>{submission.candidateEmailSent ? `Enviámos a confirmação para ${submission.email}.` : "Não foi possível enviar a confirmação por email. Guarde o código para consultar a candidatura."}</p>
                  {!submission.adminEmailSent && <p>A candidatura foi registada, mas não foi possível enviar a notificação à equipa.</p>}
                </div>
              </div>
              <div className="tracking-actions">
                <Link className="button application-button" href="/acompanhar">Acompanhar candidatura <ArrowRight size={16} /></Link>
                <Link className="button application-button application-button--outline" href="/candidaturas">Voltar às candidaturas <ArrowRight size={16} /></Link>
              </div>
            </section>
          ) : draft ? (
            <section className="application-step application-verification-step" aria-labelledby="verification-title">
              <div className="application-page-heading">
                <span className="application-kicker">Passo final · confirmação de email</span>
                <h1 id="verification-title">Verificação por código</h1>
                <p>Introduza o código que foi enviado para o seu e-mail.</p>
              </div>
              <div className="application-verification-recipient">
                <Mail size={18} aria-hidden="true" />
                <p>Enviámos um código de 6 dígitos para o seu e-mail. O código expira em 5 minutos.<br /><strong>{draft.email}</strong></p>
              </div>
              <form className="application-verification-form" onSubmit={handleVerify}>
                <label className="application-field">
                  <span>Código de verificação <b aria-hidden="true">*</b></span>
                  <input
                    name="codigo"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    minLength={6}
                    maxLength={6}
                    placeholder="000000"
                    value={code}
                    onChange={(event) => setCode(event.currentTarget.value.replace(/\D/g, "").slice(0, 6))}
                    required
                    autoFocus
                  />
                </label>
                {configQuery.data?.submitAvailable && (
                  <TurnstileCaptcha siteKey={configQuery.data.captchaSiteKey} action="candidature_submit" resetKey={captchaResetKey} onToken={setCaptchaToken} label="Sou humano" />
                )}
                {configQuery.data && !configQuery.data.submitAvailable && (
                  <div className="application-service-state" role="status">
                    <strong>A verificação está temporariamente indisponível.</strong>
                    <span>O serviço de candidaturas ainda não está configurado.</span>
                  </div>
                )}
                {configQuery.isError && <p className="application-service-state" role="alert">Não foi possível carregar a verificação. Tente novamente mais tarde.</p>}
                {error && <p className="application-service-state" role="alert">{error}</p>}
                {isWorking && <p className="application-form__hint" role="status">A verificar o código, a carregar o PDF e a enviar a candidatura…</p>}
                <button className="button application-button" type="submit" disabled={isWorking || code.length !== 6 || !captchaToken || !configQuery.data?.submitAvailable}>
                  {isWorking ? "A verificar…" : "Verificar código e enviar candidatura"} <ArrowRight size={16} />
                </button>
                <button className="application-verification-resend" type="button" onClick={handleResendCode} disabled={isWorking || !captchaToken || !configQuery.data?.submitAvailable}>
                  Reenviar código
                </button>
              </form>
              <p className="application-privacy-note"><FileText size={15} /> Os dados e documentos continuam privados e só serão enviados após a confirmação do código e da verificação humana.</p>
            </section>
          ) : (
            <section className="application-step application-verification-step" aria-labelledby="verification-missing-title">
              <span className="application-kicker">Verificação por código</span>
              <h1 id="verification-missing-title">A candidatura não está disponível neste ecrã.</h1>
              <p>Volte ao formulário para preencher e enviar os seus dados. Por segurança, esta etapa não guarda os dados no navegador depois de fechar ou actualizar a página.</p>
              <Link className="button application-button" href="/candidaturas/processo">Voltar ao formulário <ArrowRight size={16} /></Link>
            </section>
          )}
        </div>
      </main>
    </SiteLayout>
  );
}
