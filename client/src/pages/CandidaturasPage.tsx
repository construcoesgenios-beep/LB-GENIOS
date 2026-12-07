import { useState, type FormEvent } from "react";
import { ArrowRight, Building2, Check, ChevronRight, FileText, HardHat, Mail, MessageCircle, Ruler, Upload } from "lucide-react";
import { Link } from "wouter";
import { SiteLayout } from "@/components/SiteChrome";
import { whatsappLink } from "@/lib/siteData";

type AreaId = "obra" | "tecnica" | "escritorio";

type ApplicationArea = {
  id: AreaId;
  title: string;
  description: string;
  roles: string[];
  Icon: typeof HardHat;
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

const GENDERS = ["Masculino", "Feminino", "Outro", "Prefiro não dizer"];
const WORK_LOCATIONS = ["Luanda", "Viana", "Cacuaco", "Talatona", "Cazenga", "Outro"];
const PROGRAMS = ["AutoCAD", "Revit", "Excel", "Primavera"];
const FILE_TYPES = ".pdf,.doc,.docx,.jpg,.jpeg,.png";

function TextField({
  name,
  label,
  type = "text",
  required = false,
  min,
  maxLength,
  placeholder,
}: {
  name: string;
  label: string;
  type?: "text" | "email" | "tel" | "number";
  required?: boolean;
  min?: string;
  maxLength?: number;
  placeholder?: string;
}) {
  return (
    <label className="application-field">
      <span>{label}{required && <b aria-hidden="true"> *</b>}</span>
      <input name={name} type={type} required={required} min={min} maxLength={maxLength} placeholder={placeholder} autoComplete={name === "fullName" ? "name" : name === "email" ? "email" : name === "phone" ? "tel" : undefined} />
    </label>
  );
}

function FileField({ name, label, required = false }: { name: string; label: string; required?: boolean }) {
  return (
    <label className="application-upload">
      <span className="application-upload__label">{label}{required && <b aria-hidden="true"> *</b>}</span>
      <span className="application-upload__control"><Upload size={17} /><span>Escolher ficheiro</span><small>PDF, Word ou imagem</small></span>
      <input name={name} type="file" accept={FILE_TYPES} required={required} />
    </label>
  );
}

function YesNoField({ name, label }: { name: string; label: string }) {
  return (
    <fieldset className="application-options">
      <legend>{label} <b aria-hidden="true">*</b></legend>
      <div className="application-options__row">
        {["Sim", "Não"].map((option) => (
          <label key={option}><input type="radio" name={name} value={option} required /><span>{option}</span></label>
        ))}
      </div>
    </fieldset>
  );
}

function GenderField() {
  return (
    <label className="application-field">
      <span>Género <b aria-hidden="true">*</b></span>
      <select name="gender" defaultValue="" required>
        <option value="" disabled>Seleccione uma opção</option>
        {GENDERS.map((gender) => <option key={gender} value={gender}>{gender}</option>)}
      </select>
    </label>
  );
}

export default function CandidaturasPage({ view = "cover" }: { view?: "cover" | "process" }) {
  const [areaId, setAreaId] = useState<AreaId | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [residence, setResidence] = useState("");
  const [submitted, setSubmitted] = useState<{ name: string; role: string } | null>(null);
  const selectedArea = AREAS.find((area) => area.id === areaId);
  const requiresDrivingLicence = role === "Motorista" || role === "Operador de Máquinas";
  const isAccountant = role === "Contabilista";

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedArea || !role) return;

    const form = event.currentTarget;
    const values = new FormData(form);
    const name = String(values.get("fullName") ?? "").trim();
    const subject = `Nova Candidatura - ${selectedArea.title} - ${role} - ${name}`;
    const lines = Array.from(values.entries()).flatMap(([key, value]) => {
      if (value instanceof File) return value.name ? [`${key}: ${value.name}`] : [];
      return String(value).trim() ? [`${key}: ${String(value).trim()}`] : [];
    });
    const documentNames = Array.from(form.querySelectorAll<HTMLInputElement>('input[type="file"]'))
      .flatMap((input) => Array.from(input.files ?? []).map((file) => file.name));
    const body = [
      `Candidatura para ${role}`,
      `Área: ${selectedArea.title}`,
      "",
      ...lines,
      "",
      documentNames.length
        ? `Ficheiros escolhidos no site: ${documentNames.join(", ")}. Anexar manualmente a este email antes de enviar.`
        : "Anexar os documentos solicitados antes de enviar este email.",
      "",
      "Esta mensagem foi preparada a partir do formulário de candidaturas da LB Gênios.",
    ].join("\n");

    setSubmitted({ name, role });
    window.location.href = `mailto:recrutamento@lbgenios.online?${new URLSearchParams({ subject, body }).toString()}`;
  };

  return (
    <SiteLayout className={view === "cover" ? "applications-page applications-page--cover" : "applications-page"} hideFooter={view === "cover"}>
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
              <h2 id="application-title">Comece por escolher a sua área.</h2>
              <p>Os campos e documentos pedidos dependem da função seleccionada. Os dados do formulário não são guardados no site.</p>
            </div>

            <ol className="application-progress" aria-label="Etapas da candidatura">
              <li className="is-current"><span>01</span><strong>Área</strong></li>
              <li className={selectedArea ? "is-current" : ""}><span>02</span><strong>Função</strong></li>
              <li className={role ? "is-current" : ""}><span>03</span><strong>Dados</strong></li>
            </ol>

            <section className="application-step" id="area-selection" aria-labelledby="area-step-title">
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
                    onClick={() => { setAreaId(id); setRole(null); setSubmitted(null); }}
                  >
                    <Icon size={22} aria-hidden="true" />
                    <span className="application-area-card__title">{title}</span>
                    <span className="application-area-card__description">{description}</span>
                    <span className="application-area-card__footer">{roles.length} funções <ChevronRight size={15} /></span>
                  </button>
                ))}
              </div>
            </section>

            {selectedArea && (
              <section className="application-step" aria-labelledby="role-step-title">
                <div className="application-step__heading">
                  <span>PASSO 02 · {selectedArea.title}</span>
                  <h2 id="role-step-title">Escolha a função</h2>
                  <p>Ao seleccionar uma função, abre-se o formulário correspondente.</p>
                </div>
                <div className="application-function-grid">
                  {selectedArea.roles.map((item) => (
                    <button className={`application-function ${role === item ? "is-selected" : ""}`} type="button" key={item} aria-pressed={role === item} onClick={() => { setRole(item); setSubmitted(null); }}>
                      <span>{item}</span>{role === item ? <Check size={16} /> : <ArrowRight size={15} />}
                    </button>
                  ))}
                </div>
              </section>
            )}

            {selectedArea && role && (
              <section className="application-step application-step--form" aria-labelledby="form-step-title">
                <div className="application-step__heading">
                  <span>PASSO 03 · {selectedArea.title} / {role}</span>
                  <h2 id="form-step-title">Os seus dados</h2>
                  <p>Preencha os campos obrigatórios assinalados com asterisco.</p>
                </div>

                <form className="application-form" onSubmit={handleSubmit} onChange={() => setSubmitted(null)}>
                  <div className="application-form__section">
                    <h3><span>01</span>Informação pessoal</h3>
                    <div className="application-form-grid">
                      <TextField name="fullName" label="Nome completo" required maxLength={150} />
                      <GenderField />
                      <TextField name="phone" label="Telefone / WhatsApp" type="tel" required maxLength={30} placeholder="+244 …" />

                      {areaId === "obra" && (
                        <>
                          <label className="application-field">
                            <span>Onde vive <b aria-hidden="true">*</b></span>
                            <select name="residence" value={residence} onChange={(event) => setResidence(event.target.value)} required>
                              <option value="" disabled>Seleccione uma opção</option>
                              {WORK_LOCATIONS.map((location) => <option key={location} value={location}>{location}</option>)}
                            </select>
                          </label>
                          {residence === "Outro" && <TextField name="otherResidence" label="Indique onde vive" required maxLength={100} />}
                        </>
                      )}

                      {areaId !== "obra" && <TextField name="email" label="Email" type="email" required maxLength={150} />}
                    </div>
                  </div>

                  {areaId === "obra" && (
                    <div className="application-form__section">
                      <h3><span>02</span>Experiência e requisitos</h3>
                      <div className="application-form-grid">
                        <TextField name="experienceYears" label="Anos de experiência" type="number" min="0" required />
                        <YesNoField name="readsPlans" label="Sabe ler planta?" />
                        {requiresDrivingLicence && <YesNoField name="hasDrivingLicence" label="Tem carta de condução?" />}
                      </div>
                    </div>
                  )}

                  {areaId === "tecnica" && (
                    <div className="application-form__section">
                      <h3><span>02</span>Formação e experiência</h3>
                      <div className="application-form-grid">
                        <TextField name="education" label="Formação" required maxLength={160} />
                        <TextField name="experienceYears" label="Anos de experiência" type="number" min="0" required />
                        <fieldset className="application-options application-field--full">
                          <legend>Programas que domina</legend>
                          <div className="application-checkbox-row">
                            {PROGRAMS.map((program) => <label key={program}><input type="checkbox" name="programs" value={program} /><span>{program}</span></label>)}
                          </div>
                        </fieldset>
                        <YesNoField name="registeredOrder" label="Está inscrito na Ordem?" />
                      </div>
                    </div>
                  )}

                  {areaId === "escritorio" && (
                    <div className="application-form__section">
                      <h3><span>02</span>Área e experiência</h3>
                      <div className="application-form-grid">
                        <TextField name="experienceArea" label="Área" required maxLength={120} />
                        <label className="application-field">
                          <span>Nível de escolaridade <b aria-hidden="true">*</b></span>
                          <select name="educationLevel" defaultValue="" required>
                            <option value="" disabled>Seleccione uma opção</option>
                            {["Ensino básico", "Ensino médio", "Técnico-profissional", "Licenciatura", "Pós-graduação", "Outro"].map((level) => <option key={level} value={level}>{level}</option>)}
                          </select>
                        </label>
                        <label className="application-field application-field--full">
                          <span>Experiência anterior</span>
                          <textarea name="previousExperience" rows={4} maxLength={1200} placeholder="Descreva brevemente a experiência relevante." />
                        </label>
                        {isAccountant && (
                          <>
                            <YesNoField name="registeredOcpca" label="Está inscrito na OCPCA?" />
                            <TextField name="accountingYears" label="Anos de experiência em contabilidade" type="number" min="0" required />
                          </>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="application-form__section">
                    <h3><span>03</span>Documentos</h3>
                    <p className="application-form__hint">Envie o documento principal para identificar o seu perfil. Os restantes documentos podem ser anexados se estiverem disponíveis.</p>
                    <div className="application-upload-grid">
                      {areaId === "obra" && (
                        <>
                          <FileField name="cvOrIdPhoto" label="CV ou fotografia do BI" required />
                          <FileField name="idCopy" label="Cópia do BI" />
                          <FileField name="courseCertificate" label="Certificado de curso" />
                          {requiresDrivingLicence && <FileField name="drivingLicenceCopy" label="Carta de condução" />}
                        </>
                      )}
                      {areaId === "tecnica" && (
                        <>
                          <FileField name="cv" label="CV" required />
                          <FileField name="idCopy" label="Cópia do BI" />
                          <FileField name="diploma" label="Diploma / Certificado" />
                          <FileField name="professionalCard" label="Carteira profissional" />
                          {role === "Desenhador AutoCAD" && <FileField name="portfolio" label="Portfólio" />}
                        </>
                      )}
                      {areaId === "escritorio" && (
                        <>
                          <FileField name="cv" label="CV" required />
                          <FileField name="idCopy" label="Cópia do BI" />
                          <FileField name="nif" label="NIF" />
                          <FileField name="educationCertificate" label="Certificado de Habilitações" />
                          <FileField name="courseCertificates" label="Certificados de cursos" />
                        </>
                      )}
                    </div>
                    <p className="application-privacy-note"><FileText size={15} /> Por segurança, os documentos seleccionados não são carregados para o site. Ao preparar o email, terá de anexá-los manualmente na sua aplicação de correio.</p>
                  </div>

                  <div className="application-submit-row">
                    <button className="button application-button" type="submit">Preparar candidatura <Mail size={16} /></button>
                    <span>O seu email será endereçado a recrutamento@lbgenios.online.</span>
                  </div>

                  {submitted && (
                    <div className="application-confirmation" role="status">
                      <Check size={18} />
                      <p>Obrigado, {submitted.name}. O rascunho da candidatura para {submitted.role} está pronto. Para concluir o envio, toque em <strong>Enviar</strong> na sua aplicação de email e anexe os documentos seleccionados.</p>
                    </div>
                  )}
                </form>
              </section>
            )}

            <div className="application-contact-card">
              <div><span className="application-kicker">Dúvidas sobre a candidatura?</span><h2>Fale directamente com a equipa.</h2><p>A candidatura por email só fica concluída depois de confirmar o envio na sua aplicação de correio.</p></div>
              <a className="button application-button application-button--outline" href={whatsappLink("Olá, gostaria de esclarecer uma dúvida sobre candidaturas na LB Gênios.")} target="_blank" rel="noreferrer"><MessageCircle size={16} /> WhatsApp</a>
            </div>
          </div>
          </section>
        )}
      </main>
    </SiteLayout>
  );
}
