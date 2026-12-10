import { useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Building2, Check, ChevronRight, FileText, HardHat, Mail, Ruler, Upload } from "lucide-react";
import { Link } from "wouter";
import { SiteLayout } from "@/components/SiteChrome";
import TurnstileCaptcha, { type TurnstileCaptchaHandle } from "@/components/TurnstileCaptcha";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { trpc } from "@/lib/trpc";

type AreaId = "obra" | "tecnica" | "escritorio";

type ApplicationArea = {
  id: AreaId;
  title: string;
  description: string;
  roles: string[];
  Icon: typeof HardHat;
};

type CandidateDraft = {
  nome: string;
  email: string;
  telefone: string;
  area: string;
  mensagem: string;
};

const AREAS: ApplicationArea[] = [
  {
    id: "obra",
    title: "OBRA",
    description: "Funções ligadas à execução e aos trabalhos no terreno.",
    roles: ["Pedreiro", "Servente", "Carpinteiro", "Ferreiro", "Eletricista", "Canalização", "Pintor", "Soldador", "Motorista", "Operador de Máquinas"],
    Icon: HardHat,
  },
  {
    id: "tecnica",
    title: "TÉCNICA / ENGENHARIA",
    description: "Funções de engenharia, medição, desenho e segurança.",
    roles: ["Engenheiro Civil", "Topógrafo", "Orçamentista", "Técnico de Segurança e Higiene no Trabalho", "Desenhador AutoCAD"],
    Icon: Ruler,
  },
  {
    id: "escritorio",
    title: "ESCRITÓRIO / APOIO",
    description: "Funções administrativas e de apoio às operações.",
    roles: ["Contabilista", "RH", "Secretária", "Logística / Armazém", "Compras", "Marketing", "Limpeza", "Segurança"],
    Icon: Building2,
  },
];

const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const MAX_CURRICULUM_BYTES = 5 * 1024 * 1024;

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Não foi possível ler a fotografia."));
    reader.onerror = () => reject(new Error("Não foi possível ler a fotografia."));
    reader.readAsDataURL(file);
  });
}

function isPdfFile(file: File): boolean {
  const hasPdfExtension = file.name.toLowerCase().endsWith(".pdf");
  const hasPdfMime = file.type === "application/pdf" || file.type === "";
  return hasPdfExtension && hasPdfMime;
}

export default function CandidaturasPage({ view = "cover" }: { view?: "cover" | "process" }) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [areaId, setAreaId] = useState<AreaId | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [curriculum, setCurriculum] = useState<File | null>(null);
  const [curriculumError, setCurriculumError] = useState("");
  const [isDraggingCurriculum, setIsDraggingCurriculum] = useState(false);
  const [captchaResetKey, setCaptchaResetKey] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState("");
  const [securityOpen, setSecurityOpen] = useState(false);
  const [challengeId, setChallengeId] = useState("");
  const [challengeEmail, setChallengeEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [verificationError, setVerificationError] = useState("");
  const [pendingCandidate, setPendingCandidate] = useState<CandidateDraft | null>(null);
  const [submission, setSubmission] = useState<{ name: string; role: string; code: string; candidateEmailSent: boolean; adminEmailSent: boolean } | null>(null);
  const captchaRef = useRef<TurnstileCaptchaHandle | null>(null);
  const submissionLock = useRef(false);
  const selectedArea = AREAS.find((area) => area.id === areaId);
  const configQuery = trpc.candidaturas.publicConfig.useQuery(undefined, { enabled: view === "process", staleTime: 60_000 });
  const requestCodeMutation = trpc.candidaturas.requestEmailCode.useMutation();
  const verifyCodeMutation = trpc.candidaturas.verifyEmailCode.useMutation();
  const submitMutation = trpc.candidaturas.submit.useMutation();
  const photoIsValid = Boolean(photo && photo.size <= MAX_PHOTO_BYTES && ALLOWED_PHOTO_TYPES.includes(photo.type));
  const curriculumIsValid = Boolean(curriculum && curriculum.size > 0 && curriculum.size <= MAX_CURRICULUM_BYTES && isPdfFile(curriculum));

  const goBack = () => {
    setSubmissionError("");
    if (step === 3) {
      setStep(2);
    } else if (step === 2) {
      setStep(1);
      setAreaId(null);
      setRole(null);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handlePhotoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const selected = input.files?.[0] ?? null;
    setPhoto(selected);
    setSubmission(null);
    if (selected && selected.size > MAX_PHOTO_BYTES) {
      input.setCustomValidity("A fotografia não pode exceder 2 MB.");
      input.reportValidity();
    } else if (selected && !ALLOWED_PHOTO_TYPES.includes(selected.type)) {
      input.setCustomValidity("Escolha uma fotografia JPG, PNG ou WebP.");
      input.reportValidity();
    } else {
      input.setCustomValidity("");
    }
  };

  const acceptCurriculum = (selected: File | null, input?: HTMLInputElement) => {
    setCurriculumError("");
    setSubmission(null);
    if (!selected) {
      setCurriculum(null);
      return;
    }
    if (!isPdfFile(selected)) {
      setCurriculum(null);
      setCurriculumError("Só é permitido ficheiro PDF.");
      if (input) input.value = "";
      return;
    }
    if (selected.size > MAX_CURRICULUM_BYTES) {
      setCurriculum(null);
      setCurriculumError("O currículo PDF não pode exceder 5 MB.");
      if (input) input.value = "";
      return;
    }
    if (selected.size === 0) {
      setCurriculum(null);
      setCurriculumError("O ficheiro PDF está vazio. Escolha outro ficheiro.");
      if (input) input.value = "";
      return;
    }
    setCurriculum(selected);
  };

  const handleCurriculumChange = (event: ChangeEvent<HTMLInputElement>) => {
    acceptCurriculum(event.currentTarget.files?.[0] ?? null, event.currentTarget);
  };

  const handleCurriculumDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setIsDraggingCurriculum(false);
    acceptCurriculum(event.dataTransfer.files?.[0] ?? null);
  };

  const requestEmailCode = async (candidate: CandidateDraft) => {
    const captchaToken = await captchaRef.current?.execute();
    if (!captchaToken) throw new Error("A verificação anti-robô não devolveu um token válido. Tente novamente.");
    const result = await requestCodeMutation.mutateAsync({ email: candidate.email, captchaToken });
    setPendingCandidate(candidate);
    setChallengeId(result.challengeId);
    setChallengeEmail(candidate.email);
    setOtpCode("");
    setVerificationError("");
    setSecurityOpen(true);
    setCaptchaResetKey((current) => current + 1);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submissionLock.current || !selectedArea || !role || !photoIsValid || !curriculumIsValid || !configQuery.data?.submitAvailable) return;
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const values = new FormData(form);
    const candidate: CandidateDraft = {
      nome: String(values.get("nome") ?? "").trim(),
      email: String(values.get("email") ?? "").trim(),
      telefone: String(values.get("telefone") ?? "").trim(),
      area: `${selectedArea.title} / ${role}`,
      mensagem: String(values.get("mensagem") ?? "").trim(),
    };
    submissionLock.current = true;
    setIsSubmitting(true);
    setSubmissionError("");
    requestCodeMutation.reset();
    try {
      await requestEmailCode(candidate);
    } catch (error) {
      setSubmissionError(error instanceof Error ? error.message : "Não foi possível enviar o código. Tente novamente.");
      setCaptchaResetKey((current) => current + 1);
    } finally {
      submissionLock.current = false;
      setIsSubmitting(false);
    }
  };

  const handleResendCode = async () => {
    if (!pendingCandidate || submissionLock.current) return;
    submissionLock.current = true;
    setIsSubmitting(true);
    setVerificationError("");
    requestCodeMutation.reset();
    try {
      await requestEmailCode(pendingCandidate);
    } catch (error) {
      setVerificationError(error instanceof Error ? error.message : "Não foi possível enviar um novo código. Tente novamente.");
      setCaptchaResetKey((current) => current + 1);
    } finally {
      submissionLock.current = false;
      setIsSubmitting(false);
    }
  };

  const handleVerifyAndSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submissionLock.current || !challengeId || !pendingCandidate || !photo || !curriculum || !curriculumIsValid) return;
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    if (pendingCandidate.email.trim().toLowerCase() !== challengeEmail.trim().toLowerCase()) {
      setVerificationError("O email da candidatura mudou. Feche esta janela e peça um novo código.");
      return;
    }
    submissionLock.current = true;
    setIsSubmitting(true);
    setVerificationError("");
    verifyCodeMutation.reset();
    submitMutation.reset();
    try {
      const upload = await verifyCodeMutation.mutateAsync({ challengeId, code: otpCode });
      const uploadResponse = await fetch(upload.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": "application/pdf", "x-upsert": "true" },
        body: curriculum,
      });
      if (!uploadResponse.ok) throw new Error("Não foi possível carregar o currículo PDF. Tente novamente.");
      const fotoDataUrl = await readAsDataUrl(photo);
      const result = await submitMutation.mutateAsync({
        challengeId,
        code: otpCode,
        nome: pendingCandidate.nome,
        email: pendingCandidate.email,
        telefone: pendingCandidate.telefone,
        area: pendingCandidate.area,
        mensagem: pendingCandidate.mensagem,
        fotoDataUrl,
        curriculoPath: upload.path,
      });
      setSubmission({
        name: pendingCandidate.nome,
        role: pendingCandidate.area.split(" / ").slice(1).join(" / "),
        code: result.code,
        candidateEmailSent: result.candidateEmailSent,
        adminEmailSent: result.adminEmailSent,
      });
      setSecurityOpen(false);
      setOtpCode("");
    } catch (error) {
      setVerificationError(error instanceof Error ? error.message : "Não foi possível verificar e enviar a candidatura. Tente novamente.");
    } finally {
      submissionLock.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <SiteLayout className={view === "cover" ? "applications-page applications-page--cover" : "applications-page"} hideWhatsApp hideFooter>
      <main className={view === "cover" ? "application-cover-only" : undefined}>
        {view === "cover" ? (
          <section className="application-hero" aria-labelledby="candidaturas-title">
            <div className="container application-hero__inner">
              <div>
                <span className="application-kicker">Oportunidades · LB Gênios</span>
                <h1 id="candidaturas-title">Candidaturas</h1>
                <p>Escolha a área e a função que melhor se ajustam ao seu perfil. O processo é simples e organizado por etapas.</p>
              </div>
              <Link className="button application-button" href="/candidaturas/processo">Candidatar-se <ArrowRight size={16} /></Link>
            </div>
          </section>
        ) : (
          <section className="application-section section-padding" aria-labelledby="application-title">
            <div className="container">
              <div className="application-page-heading">
                <span className="application-kicker">Processo de candidatura</span>
                <h1 id="application-title">{step === 1 ? "Comece por escolher a sua área." : step === 2 ? "Escolha uma função." : "Preencha os seus dados."}</h1>
                <p>Os campos dependem da função seleccionada. Os seus dados são guardados com acesso restrito e usados para avaliar a candidatura.</p>
              </div>

              <ol className="application-progress" aria-label="Etapas da candidatura">
                <li className={step === 1 ? "is-current" : ""}><span>01</span><strong>Área</strong></li>
                <li className={step === 2 ? "is-current" : ""}><span>02</span><strong>Função</strong></li>
                <li className={step === 3 ? "is-current" : ""}><span>03</span><strong>Dados</strong></li>
              </ol>

              {step === 1 && <section className="application-step" id="area-selection" aria-labelledby="area-step-title">
                <div className="application-step__heading">
                  <span>PASSO 01</span>
                  <h2 id="area-step-title">Escolha da área</h2>
                  <p>Seleccione uma das três áreas disponíveis.</p>
                </div>
                <div className="application-area-grid">
                  {AREAS.map(({ id, title, description, roles, Icon }) => (
                    <button
                      className={`application-area-card ${areaId === id ? "is-selected" : ""}`}
                      type="button"
                      key={id}
                      aria-pressed={areaId === id}
                      onClick={() => { setAreaId(id); setRole(null); setSubmission(null); setStep(2); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                    >
                      <Icon size={22} aria-hidden="true" />
                      <span className="application-area-card__title">{title}</span>
                      <span className="application-area-card__description">{description}</span>
                      <span className="application-area-card__footer">{roles.length} funções <ChevronRight size={15} /></span>
                    </button>
                  ))}
                </div>
              </section>}

              {step === 2 && selectedArea && (
                <section className="application-step" aria-labelledby="role-step-title">
                  <div className="application-step__heading">
                    <button className="page-back-button" type="button" onClick={goBack}><ArrowLeft size={17} /> Voltar</button>
                    <span>PASSO 02 · {selectedArea.title}</span>
                    <h2 id="role-step-title">Escolha a função</h2>
                    <p>Ao seleccionar uma função, abre-se o formulário correspondente.</p>
                  </div>
                  <div className="application-function-grid">
                    {selectedArea.roles.map((item) => (
                      <button className={`application-function ${role === item ? "is-selected" : ""}`} type="button" key={item} aria-pressed={role === item} onClick={() => { setRole(item); setSubmission(null); setStep(3); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
                        <span>{item}</span>{role === item ? <Check size={16} /> : <ArrowRight size={15} />}
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {step === 3 && selectedArea && role && (
                <section className="application-step application-step--form" aria-labelledby="form-step-title">
                  <div className="application-step__heading">
                    <button className="page-back-button" type="button" onClick={goBack}><ArrowLeft size={17} /> Voltar</button>
                    <span>PASSO 03 · {selectedArea.title} / {role}</span>
                    <h2 id="form-step-title">Os seus dados</h2>
                    <p>Preencha os campos obrigatórios assinalados com asterisco.</p>
                  </div>

                  {configQuery.data && !configQuery.data.submitAvailable && (
                    <div className="application-service-state" role="status">
                      <strong>Submissão temporariamente indisponível.</strong>
                      <span>Para dúvidas, escreva para <a href="mailto:apoio@lbgenios.online">apoio@lbgenios.online</a>.</span>
                    </div>
                  )}
                  {configQuery.isLoading && <p className="application-form__hint" role="status">A verificar a disponibilidade do formulário…</p>}
                  {configQuery.isError && <p className="application-service-state" role="alert">Não foi possível carregar o formulário. Tente novamente mais tarde.</p>}

                  <form className="application-form" onSubmit={handleSubmit}>
                    <div className="application-form__section">
                      <h3><span>01</span>Informação pessoal</h3>
                      <div className="application-form-grid">
                        <label className="application-field">
                          <span>Nome completo <b aria-hidden="true">*</b></span>
                          <input name="nome" type="text" autoComplete="name" maxLength={150} required />
                        </label>
                        <label className="application-field">
                          <span>Email <b aria-hidden="true">*</b></span>
                          <input name="email" type="email" autoComplete="email" maxLength={254} required />
                        </label>
                        <label className="application-field">
                          <span>Telefone <b aria-hidden="true">*</b></span>
                          <input name="telefone" type="tel" autoComplete="tel" placeholder="+244 …" maxLength={40} required />
                        </label>
                        <label className="application-field">
                          <span>Área / função seleccionada</span>
                          <input value={`${selectedArea.title} / ${role}`} readOnly aria-readonly="true" />
                        </label>
                      </div>
                    </div>

                    <div className="application-form__section">
                      <h3><span>02</span>Fotografia e currículo</h3>
                      <label className="application-upload application-upload--photo">
                        <span className="application-upload__label">Foto <b aria-hidden="true">*</b></span>
                        <span className="application-upload__control"><Upload size={17} /><span>{photo?.name ?? "Escolher fotografia"}</span><small>JPG, PNG ou WebP · até 2 MB</small></span>
                        <input name="foto" type="file" accept="image/jpeg,image/png,image/webp" required onChange={handlePhotoChange} />
                      </label>
                      <label
                        className={`application-upload application-upload--curriculum${isDraggingCurriculum ? " is-dragging" : ""}`}
                        onDragOver={(event) => { event.preventDefault(); setIsDraggingCurriculum(true); }}
                        onDragLeave={() => setIsDraggingCurriculum(false)}
                        onDrop={handleCurriculumDrop}
                      >
                        <span className="application-upload__label">Currículo / CV <b aria-hidden="true">*</b></span>
                        <span className="application-upload__control"><FileText size={17} /><span>{curriculum?.name ?? "Escolher ficheiro"}</span><small>PDF · até 5 MB</small></span>
                        <input name="curriculo" type="file" accept=".pdf,application/pdf" required onChange={handleCurriculumChange} />
                      </label>
                      {curriculumError && <p className="application-service-state" role="alert">{curriculumError}</p>}
                      <label className="application-field application-field--full">
                        <span>Mensagem (opcional)</span>
                        <textarea name="mensagem" rows={2} maxLength={1000} placeholder="Escreva uma nota breve, se desejar." />
                      </label>
                      <p className="application-privacy-note"><FileText size={15} /> A fotografia e o currículo são guardados num espaço privado. Só a equipa autorizada pode aceder aos documentos da candidatura.</p>
                    </div>

                    {configQuery.data?.submitAvailable && (
                      <TurnstileCaptcha ref={captchaRef} siteKey={configQuery.data.captchaSiteKey} action="candidature_submit" resetKey={captchaResetKey} executeOnDemand />
                    )}
                    {submissionError && <p className="application-service-state" role="alert">{submissionError}</p>}
                    {isSubmitting && !securityOpen && <p className="application-form__hint" role="status">A validar a verificação anti-robô e a enviar um código para o seu email…</p>}

                    <div className="application-submit-row">
                      <button className="button application-button" type="submit" disabled={isSubmitting || Boolean(submission) || !configQuery.data?.submitAvailable || !photoIsValid || !curriculumIsValid}>
                        {isSubmitting ? "A preparar verificação…" : "Enviar candidatura"} <ArrowRight size={16} />
                      </button>
                      <span>A verificação anti-robô é executada ao iniciar o envio.</span>
                    </div>

                    {submission && (
                      <div className="application-confirmation" role="status">
                        <Check size={18} />
                        <div>
                          <p>Obrigado, {submission.name}. A candidatura para <strong>{submission.role}</strong> foi registada.</p>
                          <p className="application-confirmation__code">Código de acompanhamento: <strong>{submission.code}</strong></p>
                          <p>{submission.candidateEmailSent ? "Enviámos o código para o seu email." : "Não foi possível enviar o email de confirmação; guarde este código para consultar a candidatura."}</p>
                          {!submission.adminEmailSent && <p>A equipa foi registada com uma falha de notificação. Se necessário, contacte <a href="mailto:apoio@lbgenios.online">apoio@lbgenios.online</a>.</p>}
                          <Link className="button application-button" href="/acompanhar">Acompanhar candidatura <ArrowRight size={16} /></Link>
                        </div>
                      </div>
                    )}
                  </form>
                </section>
              )}

              <div className="application-contact-card">
                <div>
                  <span className="application-kicker">Dúvidas sobre a candidatura?</span>
                  <p>Se tiver dúvidas sobre a sua candidatura, escreva para:<br /><a href="mailto:apoio@lbgenios.online">apoio@lbgenios.online</a></p>
                </div>
                <a className="button application-button" href="mailto:apoio@lbgenios.online"><Mail size={16} /> apoio@lbgenios.online</a>
              </div>
            </div>
          </section>
        )}
      </main>

      <Dialog open={securityOpen} onOpenChange={(open) => { if (!isSubmitting) setSecurityOpen(open); }}>
        <DialogContent className="application-security-dialog" showCloseButton={!isSubmitting}>
          <DialogHeader className="application-security-dialog__header">
            <DialogTitle>Verificação de segurança</DialogTitle>
            <DialogDescription>Para confirmar que és humano, verifica o teu e-mail.</DialogDescription>
          </DialogHeader>
          <form className="application-security-dialog__form" onSubmit={handleVerifyAndSubmit}>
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
                value={otpCode}
                onChange={(event) => setOtpCode(event.currentTarget.value.replace(/\D/g, "").slice(0, 6))}
                required
                autoFocus
              />
            </label>
            <p className="application-security-dialog__note">Enviámos um código de 6 dígitos para o teu e-mail. <span>({challengeEmail})</span></p>
            {verificationError && <p className="application-service-state" role="alert">{verificationError}</p>}
            {isSubmitting && <p className="application-form__hint" role="status">A verificar o código, a carregar o PDF e a enviar a candidatura…</p>}
            <button className="button application-button" type="submit" disabled={isSubmitting || otpCode.length !== 6 || !curriculumIsValid}>
              {isSubmitting ? "A verificar…" : "Verificar e enviar candidatura"} <ArrowRight size={16} />
            </button>
            <button className="application-security-dialog__resend" type="button" onClick={handleResendCode} disabled={isSubmitting}>
              Não recebeste o código? Enviar novo código
            </button>
          </form>
        </DialogContent>
      </Dialog>
    </SiteLayout>
  );
}
