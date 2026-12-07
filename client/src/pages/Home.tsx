import { useMemo, useRef, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Check, ChevronRight, MessageCircle, X } from "lucide-react";
import { trpc } from "@/lib/trpc";

const LOGO_URL = "/manus-storage/lb-genios-logo-yellow.png";
const CHURCH_IMAGE_URL = "/manus-storage/igreja-palanca-thumb.webp";
const VILLA_IMAGE_URL = "/manus-storage/moradia-t4-camama-thumb.webp";
const WHATSAPP_NUMBER = "244933165367";
const WHATSAPP_LABEL = "WhatsApp · +244 933 165 367";
const PORTFOLIO_URL = "/manus-storage/portfolio-lb-genios-construcao_3ec94ee5.pdf";
const PORTFOLIO_PAGES = [
  "/manus-storage/page-1_93269d44.png",
  "/manus-storage/page-2_5dfb4add.png",
  "/manus-storage/page-3_c2df552f.png",
  "/manus-storage/page-4_22229d1e.png",
  "/manus-storage/page-5_5fddd775.png",
];

const whatsappLink = (message = "Olá, gostaria de falar com a LB Gênios.") =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

type Mode = "quote" | "visit";
type FieldKey =
  | "projectType"
  | "category"
  | "location"
  | "size"
  | "plans"
  | "start"
  | "budget"
  | "name"
  | "contact"
  | "reason"
  | "preferredDate";

type LeadState = Record<FieldKey, string>;
type ChatMessage = { role: "assistant" | "user"; content: string };

const emptyLead: LeadState = {
  projectType: "",
  category: "",
  location: "",
  size: "",
  plans: "",
  start: "",
  budget: "",
  name: "",
  contact: "",
  reason: "",
  preferredDate: "",
};

const quoteFields: Array<{ key: FieldKey; question: string; hint: string; options?: string[] }> = [
  {
    key: "projectType",
    question: "Que tipo de obra pretende realizar?",
    hint: "Escolha uma opção ou escreva a sua resposta.",
    options: ["Moradia", "Edifício", "Espaço comercial", "Obra industrial", "Outro"],
  },
  {
    key: "category",
    question: "É construção nova, reabilitação ou outro tipo de projecto?",
    hint: "Esta informação ajuda-nos a encaminhar melhor o pedido.",
    options: ["Construção nova", "Reabilitação", "Ampliação", "Outro projecto"],
  },
  { key: "location", question: "Em que zona está localizada a obra?", hint: "Indique concelho, freguesia ou localidade." },
  { key: "size", question: "Qual é a dimensão aproximada?", hint: "Pode indicar área, número de pisos ou outra referência." },
  {
    key: "plans",
    question: "O projecto já possui plantas ou projecto de engenharia?",
    hint: "Não há problema se ainda estiver numa fase inicial.",
    options: ["Sim, está concluído", "Está em desenvolvimento", "Ainda não", "Não sei indicar"],
  },
  {
    key: "start",
    question: "Qual é o prazo pretendido para iniciar?",
    hint: "Uma estimativa é suficiente nesta fase.",
    options: ["Assim que possível", "Dentro de 3 meses", "Entre 3 e 6 meses", "Mais tarde", "Ainda não sei"],
  },
  {
    key: "budget",
    question: "Qual é a estimativa de orçamento que pretende investir?",
    hint: "É apenas uma referência para a conversa inicial. Não é um orçamento da LB Gênios.",
    options: ["Até 100.000 €", "100.000 € – 250.000 €", "250.000 € – 500.000 €", "Mais de 500.000 €", "Prefiro falar sobre isso"],
  },
  { key: "name", question: "Qual é o seu nome?", hint: "Usaremos o nome apenas para organizar o contacto." },
  { key: "contact", question: "Qual é o seu contacto?", hint: "Telefone ou WhatsApp, como preferir." },
];

const visitFields: Array<{ key: FieldKey; question: string; hint: string; options?: string[] }> = [
  { key: "name", question: "Qual é o seu nome?", hint: "Usaremos o nome apenas para organizar o contacto." },
  { key: "contact", question: "Qual é o seu contacto?", hint: "Telefone ou WhatsApp, como preferir." },
  { key: "location", question: "Onde está localizada a obra?", hint: "Indique concelho, freguesia ou localidade." },
  {
    key: "projectType",
    question: "Que tipo de obra pretende visitar?",
    hint: "Escolha uma opção ou escreva a sua resposta.",
    options: ["Moradia", "Edifício", "Espaço comercial", "Obra industrial", "Outro"],
  },
  { key: "reason", question: "Qual é o motivo da visita?", hint: "Explique brevemente o que pretende avaliar no local." },
  {
    key: "preferredDate",
    question: "Que data ou período lhe seria mais conveniente?",
    hint: "A equipa confirmará a disponibilidade posteriormente.",
    options: ["Durante a manhã", "Durante a tarde", "Dia útil", "Sábado", "Ainda não sei"],
  },
];

const initialMessages: ChatMessage[] = [
  {
    role: "assistant",
    content:
      "Bom dia. Sou o assistente comercial da LB Gênios. Posso recolher algumas informações para um pedido de orçamento ou para uma visita técnica.",
  },
];

function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function BrandMark({ small = false }: { small?: boolean }) {
  return (
    <div className={`brand-mark ${small ? "brand-mark--small" : ""}`}>
      <img src={LOGO_URL} alt="LB Gênios" />
      <span>LB Gênios</span>
    </div>
  );
}

function SectionLabel({ index, children }: { index: string; children: string }) {
  return (
    <div className="section-label">
      <span>{index}</span>
      <span>{children}</span>
    </div>
  );
}

function ProjectPhotoCard({ index, title, location, status, href, image }: { index: string; title: string; location: string; status: string; href: string; image: string }) {
  return (
    <a className="project-photo-card" href={href} aria-label={`Ver projecto ${title}`}>
      <img src={image} alt={`Registo real da obra ${title}, em ${location}`} loading="lazy" decoding="async" />
      <span className="project-photo-card__shade" aria-hidden="true" />
      <span className="project-photo-card__meta">
        <small>{index} · {status}</small>
        <strong>{title}</strong>
        <span>{location} <ArrowUpRight size={14} /></span>
      </span>
    </a>
  );
}

export function AssistantPanel() {
  const [mode, setMode] = useState<Mode | null>(null);
  const [step, setStep] = useState(0);
  const [lead, setLead] = useState<LeadState>(emptyLead);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [completed, setCompleted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const replyMutation = trpc.assistant.reply.useMutation();
  const leadMutation = trpc.leads.create.useMutation();

  const fields = mode === "visit" ? visitFields : quoteFields;
  const currentField = mode ? fields[step] : undefined;
  const progress = mode ? Math.round((step / fields.length) * 100) : 0;

  const fallbackAck = useMemo(
    () =>
      mode === "visit"
        ? "Obrigado. Vou registar esta informação para a equipa preparar o pedido de visita."
        : "Obrigado. Esta informação ajuda a equipa a compreender melhor o projecto.",
    [mode],
  );

  const reset = () => {
    setMode(null);
    setStep(0);
    setLead(emptyLead);
    setDraft("");
    setMessages(initialMessages);
    setCompleted(false);
    setSaved(false);
    setSubmitting(false);
  };

  const startMode = (nextMode: Mode) => {
    setMode(nextMode);
    setStep(0);
    setLead(emptyLead);
    setMessages([
      ...initialMessages,
      {
        role: "assistant",
        content:
          nextMode === "quote"
            ? "Vamos começar pelo essencial. Não precisa de ter todas as respostas definidas agora."
            : "Vamos recolher os dados necessários para a equipa avaliar o pedido de visita.",
      },
      { role: "assistant", content: (nextMode === "quote" ? quoteFields : visitFields)[0].question },
    ]);
    setCompleted(false);
    setSaved(false);
  };

  const sendAnswer = async (value: string) => {
    if (!mode || !currentField || !value.trim() || submitting) return;

    const cleanValue = value.trim();
    const nextLead = { ...lead, [currentField.key]: cleanValue };
    const nextStep = step + 1;
    const nextFields = mode === "visit" ? visitFields : quoteFields;
    const nextQuestion = nextFields[nextStep]?.question;
    const conversation = [...messages, { role: "user" as const, content: cleanValue }];

    setLead(nextLead);
    setDraft("");
    setMessages(conversation);
    setSubmitting(true);

    if (!nextQuestion) {
      try {
        await leadMutation.mutateAsync({
          requestType: mode,
          projectType: nextLead.projectType,
          category: nextLead.category,
          location: nextLead.location,
          size: nextLead.size,
          plans: nextLead.plans,
          start: nextLead.start,
          budget: nextLead.budget,
          name: nextLead.name,
          contact: nextLead.contact,
          reason: nextLead.reason,
          preferredDate: nextLead.preferredDate,
          summary: JSON.stringify(nextLead),
        });
        setSaved(true);
      } catch {
        setSaved(false);
      }
      setStep(nextStep);
      setCompleted(true);
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content:
            mode === "quote"
              ? "Obrigado. Já tenho uma primeira leitura do seu projecto. A equipa comercial poderá agora dar seguimento com a análise técnica adequada."
              : "Obrigado. O pedido de visita ficou registado para a equipa confirmar a disponibilidade e os próximos passos.",
        },
      ]);
      setSubmitting(false);
      return;
    }

    let ack = fallbackAck;
    let generatedReply = false;
    try {
      const response = await replyMutation.mutateAsync({
        mode,
        conversation,
        nextPrompt: nextQuestion,
      });
      if (response.message) {
        ack = response.message;
        generatedReply = true;
      }
    } catch {
      // The deterministic flow remains available if the model is temporarily unavailable.
    }

    setMessages((current) => [
      ...current,
      { role: "assistant", content: generatedReply ? ack : `${ack}\n\n${nextQuestion}` },
    ]);
    setStep(nextStep);
    setSubmitting(false);
    window.setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }), 40);
  };

  const summaryMessage = `Olá, gostaria de continuar o atendimento com a LB Gênios.\n\n${[
    `Nome: ${lead.name || "Não indicado"}`,
    `Tipo de obra: ${lead.projectType || "Não indicado"}`,
    `Localização: ${lead.location || "Não indicada"}`,
    mode === "quote" ? `Dimensão: ${lead.size || "Não indicada"}` : null,
    mode === "quote" ? `Prazo: ${lead.start || "Não indicado"}` : null,
    mode === "quote" ? `Orçamento estimado: ${lead.budget || "Não indicado"}` : null,
    mode === "quote" ? `Estado do projecto: ${lead.plans || "Não indicado"}` : null,
    mode === "visit" ? `Motivo da visita: ${lead.reason || "Não indicado"}` : null,
    mode === "visit" ? `Período pretendido: ${lead.preferredDate || "Não indicado"}` : null,
    `Contacto: ${lead.contact || "Não indicado"}`,
    `Pedido: ${mode === "quote" ? "Pré-qualificação para orçamento" : "Pedido de visita técnica"}`,
  ]
    .filter(Boolean)
    .join("\n")}`;

  return (
    <div className="assistant-panel">
      <div className="assistant-panel__header">
        <div>
          <span className="eyebrow eyebrow--light">Atendimento inicial</span>
          <h3>Assistente comercial</h3>
        </div>
        {mode && (
          <button type="button" className="assistant-reset" onClick={reset} aria-label="Recomeçar conversa">
            <X size={16} />
            Recomeçar
          </button>
        )}
      </div>

      <div className="assistant-panel__body">
        {mode && !completed && (
          <div className="assistant-progress" aria-label={`Progresso: ${progress}%`}>
            <span style={{ width: `${Math.max(progress, 4)}%` }} />
          </div>
        )}

        <div className="assistant-messages" aria-live="polite">
          {messages.map((message, index) => (
            <div className={`assistant-message assistant-message--${message.role}`} key={`${message.role}-${index}`}>
              {message.content.split("\n").map((line, lineIndex) => (
                <span key={`${index}-${lineIndex}`}>
                  {line}
                  {lineIndex < message.content.split("\n").length - 1 && <br />}
                </span>
              ))}
            </div>
          ))}
          {submitting && <div className="assistant-message assistant-message--assistant assistant-message--typing">A preparar a próxima pergunta...</div>}
          <div ref={messagesEndRef} />
        </div>

        {!mode && (
          <div className="assistant-actions">
            <button type="button" className="assistant-option" onClick={() => startMode("quote")}>
              <span>
                <strong>Pedir orçamento</strong>
                <small>Recolher dados do projecto</small>
              </span>
              <ChevronRight size={18} />
            </button>
            <button type="button" className="assistant-option" onClick={() => startMode("visit")}>
              <span>
                <strong>Marcar visita</strong>
                <small>Demonstrar interesse numa visita técnica</small>
              </span>
              <ChevronRight size={18} />
            </button>
          </div>
        )}

        {mode && !completed && currentField && (
          <div className="assistant-input-area">
            {currentField.options && (
              <div className="assistant-chips">
                {currentField.options.map((option) => (
                  <button type="button" key={option} onClick={() => sendAnswer(option)} disabled={submitting}>
                    {option}
                  </button>
                ))}
              </div>
            )}
            <form
              className="assistant-form"
              onSubmit={(event) => {
                event.preventDefault();
                void sendAnswer(draft);
              }}
            >
              <input
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder={currentField.options ? "Ou escreva a sua resposta" : currentField.hint}
                aria-label={currentField.question}
                disabled={submitting}
              />
              <button type="submit" disabled={!draft.trim() || submitting} aria-label="Enviar resposta">
                <ArrowUpRight size={18} />
              </button>
            </form>
            <small className="assistant-hint">{currentField.hint}</small>
          </div>
        )}

        {completed && (
          <div className="assistant-complete">
            <div className="assistant-complete__mark"><Check size={18} /></div>
            <div>
              <strong>Informação recolhida.</strong>
              <p>
                {saved
                  ? "O pedido foi organizado para consulta da equipa LB Gênios."
                  : "O pedido está pronto para ser encaminhado à equipa LB Gênios."}
              </p>
            </div>
            <a className="button button--yellow button--full" href={whatsappLink(summaryMessage)} target="_blank" rel="noreferrer">
              Continuar atendimento pelo WhatsApp
              <ArrowUpRight size={16} />
            </a>
            <button type="button" className="assistant-secondary" onClick={reset}>
              Iniciar outro pedido
            </button>
          </div>
        )}
      </div>
      <p className="assistant-disclaimer">A conversa é uma etapa inicial. O orçamento técnico e as condições da obra são definidos pela equipa LB Gênios.</p>
    </div>
  );
}

export default function Home() {
  const [mobileMenu, setMobileMenu] = useState(false);

  return (
    <div className="site-shell">
      <header className="site-header">
        <div className="topline">
          <div className="container topline__inner">
            <span>LB Gênios · Engenharia e construção civil</span>
            <a href={whatsappLink()} target="_blank" rel="noreferrer">
              <MessageCircle size={14} />
              {WHATSAPP_LABEL}
            </a>
          </div>
        </div>
        <div className="container nav-wrap">
          <a className="brand-link" href="#top" aria-label="LB Gênios, início">
            <BrandMark />
          </a>
          <button type="button" className="mobile-menu-button" onClick={() => setMobileMenu((open) => !open)} aria-label={mobileMenu ? "Fechar menu" : "Abrir menu"} aria-expanded={mobileMenu} aria-controls="main-navigation">
            <span className={`mobile-menu-lines ${mobileMenu ? "mobile-menu-lines--open" : ""}`} aria-hidden="true">
              <span className="mobile-menu-line" />
              <span className="mobile-menu-line" />
            </span>
          </button>
          <nav id="main-navigation" className={`site-nav ${mobileMenu ? "site-nav--open" : ""}`}>
            <a href="#empresa" onClick={() => setMobileMenu(false)}>A empresa</a>
            <a href="#servicos" onClick={() => setMobileMenu(false)}>Serviços</a>
            <a href="#obras" onClick={() => setMobileMenu(false)}>Obras</a>
            <a href="#portfolio" onClick={() => setMobileMenu(false)}>Portfólio PDF</a>
            <a href="#processo" onClick={() => setMobileMenu(false)}>Processo</a>
            <a className="nav-contact" href={whatsappLink()} target="_blank" rel="noreferrer" onClick={() => setMobileMenu(false)}>
              Falar no WhatsApp <ArrowUpRight size={15} />
            </a>
          </nav>
        </div>
      </header>

      <main id="top">
        <section className="hero-section">
          <div className="hero-backdrop" aria-hidden="true">
            <span className="hero-backdrop__image hero-backdrop__image--palanca" />
            <span className="hero-backdrop__image hero-backdrop__image--camama" />
            <span className="hero-backdrop__image hero-backdrop__image--worker" />
          </div>
          <div className="container hero-grid">
            <div className="hero-copy">
              <span className="eyebrow">Engenharia · Construção · Reabilitação</span>
              <h1>Construção com<br /><em>critério.</em></h1>
              <p className="hero-lead">A LB Gênios acompanha projectos de construção e reabilitação com organização, clareza e atenção ao detalhe.</p>
              <div className="hero-actions">
                <button type="button" className="button button--yellow" onClick={() => scrollToId("assistente")}>
                  Pedir orçamento <ArrowDownRight size={17} />
                </button>
                <a className="text-link" href={whatsappLink()} target="_blank" rel="noreferrer">
                  Falar directamente no WhatsApp <ArrowUpRight size={16} />
                </a>
              </div>
              <div className="hero-proof" aria-label="Informação verificável da LB Gênios">
                <div><strong>02</strong><span>obras em destaque</span></div>
                <div><strong>Luanda</strong><span>Angola</span></div>
                <div><strong>PDF</strong><span>portfólio disponível</span></div>
              </div>
              <div className="hero-note">
                <span className="hero-note__line" />
                <span>Orçamento definido após enquadramento do projecto.</span>
              </div>
            </div>
            <div className="hero-visual">
              <div className="hero-visual__frame">
                <img src={CHURCH_IMAGE_URL} alt="Fachada da obra da Igreja Palanca, em Luanda" fetchPriority="high" />
                <div className="hero-signature">Obra real · Palanca</div>
                <span className="hero-visual__caption">LB Gênios / 01</span>
              </div>
              <div className="hero-visual__side-note">Construir bem começa antes da obra.</div>
            </div>
          </div>
        </section>

        <section className="brand-statement" id="empresa">
          <div className="container brand-statement__grid">
            <p className="brand-statement__quote">Uma equipa para acompanhar o projecto com uma visão clara do início ao fim.</p>
            <div className="brand-statement__detail">
              <span className="eyebrow">01 / A empresa</span>
              <p>Trabalhamos com uma abordagem próxima e responsável, respeitando o contexto de cada obra e a decisão de cada cliente.</p>
            </div>
          </div>
        </section>

        <section className="services-section section-padding" id="servicos">
          <div className="container">
            <SectionLabel index="02" children="Serviços" />
            <div className="section-heading section-heading--split">
              <h2>O que fazemos</h2>
              <p>Uma estrutura simples para diferentes necessidades de construção civil.</p>
            </div>
            <div className="service-grid">
              {[
                ["01", "Construção nova", "Acompanhamento de projectos residenciais, comerciais e industriais desde a preparação."],
                ["02", "Reabilitação", "Intervenções pensadas para recuperar, adaptar e valorizar o que já existe."],
                ["03", "Visitas técnicas", "Uma primeira leitura do local para perceber o contexto e os próximos passos."],
              ].map(([number, title, body]) => (
                <article className="service-card" key={number}>
                  <span className="service-card__number">{number}</span>
                  <div>
                    <h3>{title}</h3>
                    <p>{body}</p>
                  </div>
                  <ArrowUpRight size={18} />
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="works-section section-padding" id="obras">
          <div className="container">
            <SectionLabel index="03" children="Obras" />
            <div className="section-heading section-heading--split">
              <h2>Projectos em execução</h2>
              <p>Obras acompanhadas pela LB Gênios em Luanda.</p>
            </div>
            <div className="works-grid works-grid--real">
              <ProjectPhotoCard index="01" title="Igreja Palanca" location="Palanca · Luanda" status="Em execução" href="/obras/igreja" image={CHURCH_IMAGE_URL} />
              <ProjectPhotoCard index="02" title="Casa T4 Camama" location="Camama · Luanda" status="Acabamentos" href="/obras/moradia-t4-camama" image={VILLA_IMAGE_URL} />
            </div>
          </div>
        </section>

        <section className="process-section section-padding" id="processo">
          <div className="container process-grid">
            <div>
              <SectionLabel index="04" children="Processo" />
              <h2>Uma conversa clara antes de avançar.</h2>
              <p className="process-intro">O primeiro contacto serve para compreender o projecto, organizar a informação e encaminhar o pedido para a equipa certa.</p>
            </div>
            <div className="process-list">
              {[
                ["01", "Compreender", "Perceber o tipo de obra, o local e a fase em que se encontra."],
                ["02", "Enquadrar", "Recolher dimensão, prazo e referências de investimento sem criar expectativas indevidas."],
                ["03", "Preparar", "Organizar a informação para a conversa comercial e técnica seguinte."],
                ["04", "Continuar", "Seguir pelo WhatsApp com um resumo simples do pedido."],
              ].map(([number, title, body]) => (
                <div className="process-item" key={number}>
                  <span>{number}</span>
                  <div><h3>{title}</h3><p>{body}</p></div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="testimonials-section section-padding" id="experiencias">
          <div className="container">
            <SectionLabel index="05" children="Referências" />
            <div className="section-heading section-heading--split">
              <h2>Obras reais. Informação directa.</h2>
              <p>Consulte projectos com localização, fase de execução e registo visual.</p>
            </div>
            <div className="testimonials-grid">
              <a className="testimonial-card reference-card" href="/obras/igreja"><span className="reference-card__label">01 · Construção pública</span><strong>Igreja Palanca</strong><span>Palanca · Luanda <ArrowUpRight size={15} /></span></a>
              <a className="testimonial-card reference-card" href="/obras/moradia-t4-camama"><span className="reference-card__label">02 · Construção residencial</span><strong>Casa T4 Camama</strong><span>Camama · Luanda <ArrowUpRight size={15} /></span></a>
            </div>
          </div>
        </section>

        <section className="assistant-section section-padding" id="assistente">
          <div className="container assistant-grid">
            <div className="assistant-intro">
              <SectionLabel index="06" children="Primeiro contacto" />
              <h2>Vamos começar pelo projecto.</h2>
              <p>O assistente faz algumas perguntas de forma progressiva para que a equipa LB Gênios receba um pedido claro e possa dar seguimento com contexto.</p>
              <div className="assistant-intro__list">
                <span><Check size={15} /> Sem preços inventados</span>
                <span><Check size={15} /> Sem compromisso nesta fase</span>
                <span><Check size={15} /> Resumo organizado para a equipa</span>
              </div>
            </div>
            <AssistantPanel />
          </div>
        </section>

        <section className="portfolio-section section-padding" id="portfolio">
          <div className="container">
            <div className="portfolio-heading">
              <div>
                <span className="eyebrow">Apresentação institucional</span>
                <h2>Portfólio LB Gênios.</h2>
              </div>
              <a className="portfolio-download" href={PORTFOLIO_URL} download="Portfolio_LB_Genios_Construcao.pdf">Descarregar PDF <ArrowUpRight size={15} /></a>
            </div>
            <div className="portfolio-viewer">
              <div className="portfolio-pages" aria-label="Páginas do portfólio institucional da LB Gênios">
                {PORTFOLIO_PAGES.map((page, index) => <img key={page} src={page} alt={`Página ${index + 1} do portfólio institucional LB Gênios`} loading="lazy" decoding="async" />)}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer" id="contacto">
        <div className="container footer-grid">
          <div>
            <BrandMark small />
            <p className="footer-signature">Viva a qualidade agora.</p>
          </div>
          <div className="footer-column">
            <span className="footer-label">Contactar</span>
            <a href={whatsappLink()} target="_blank" rel="noreferrer"><MessageCircle size={15} /> {WHATSAPP_LABEL}</a>
            <a href="mailto:contacto@lbgenios.online">contacto@lbgenios.online</a>
            <span className="footer-muted">Murro Bento · Luanda · Angola</span>
          </div>
          <div className="footer-column">
            <span className="footer-label">Navegação</span>
            <a href="#empresa">A empresa</a>
            <a href="#servicos">Serviços</a>
            <a href="#obras">Obras</a>
            <a href="#portfolio">Portfólio PDF</a>
          </div>
        </div>
        <div className="container footer-bottom">
          <span>LB Gênios · Engenharia e construção civil</span>
          <span>© {new Date().getFullYear()} LB Gênios</span>
        </div>
      </footer>
    </div>
  );
}
