import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, ChevronDown } from "lucide-react";
import { Link } from "wouter";
import { AssistantPanel } from "./Home";
import { SiteLayout } from "@/components/SiteChrome";
import { formatNewsDate } from "@/lib/newsFormat";
import { chooseFeaturedNews } from "@/lib/newsRotation";
import { useNewsFeed } from "@/lib/useNewsFeed";
import {
  COMPANY,
  PORTFOLIO,
  PROJECT_VIDEOS,
  SERVICES,
  WORK_PHOTOS,
  whatsappLink,
} from "@/lib/siteData";
import type { NewsFeedItem } from "@shared/news";

const LAST_FEATURED_NEWS_KEY = "lb-genios:last-featured-news";

function getLastFeaturedNewsId(): string | null {
  try {
    return window.localStorage.getItem(LAST_FEATURED_NEWS_KEY);
  } catch {
    return null;
  }
}

function rememberFeaturedNews(id: string | null) {
  if (!id) return;
  try {
    window.localStorage.setItem(LAST_FEATURED_NEWS_KEY, id);
  } catch {
    // Keep the in-memory rotation working when browser storage is unavailable.
  }
}

function SectionLabel({ children }: { children: string }) {
  return <div className="section-label">{children}</div>;
}

function ProjectVideoCard({ video }: { video: (typeof PROJECT_VIDEOS)[number] }) {
  return (
    <article className="proof-video-card">
      <div className="proof-video-card__player">
        <video src={video.video} poster={video.poster} controls playsInline preload="none" aria-label={video.ariaLabel} />
      </div>
      <div className="proof-video-card__body">
        <span className="proof-video-card__index">{video.category}</span>
        <h3>{video.title}</h3>
        <p>{video.description}</p>
        <Link className="text-link" href={video.href}>Ver projecto <ArrowRight size={14} /></Link>
      </div>
    </article>
  );
}

function FeaturedNewsCard({ article }: { article: NewsFeedItem }) {
  return (
    <article className="news-feature-card">
      <div className="news-feature-card__meta">
        <time dateTime={article.publishedAt}>{formatNewsDate(article.publishedAt)}</time>
      </div>
      <h3>{article.title}</h3>
      {article.summary && <p>{article.summary}</p>}
    </article>
  );
}

function ConstructionIllustration() {
  return (
    <div className="construction-illustration">
      <svg viewBox="0 0 640 380" role="img" aria-labelledby="construction-art-title" xmlns="http://www.w3.org/2000/svg">
        <title id="construction-art-title">Equipa de engenharia e construção a trabalhar com plantas e medições</title>
        <path className="illustration-ground" d="M28 333H612" />
        <g className="illustration-drawings" fill="none" stroke="#FFC000" strokeWidth="2">
          <path d="M42 118 186 68l53 31-145 51zM94 150l145-51v73l-145 51z" />
          <path d="m113 143 24-9v17l-24 9zm44-15 25-9v18l-25 9zm-44 40 24-9v18l-24 9zm44-15 25-9v18l-25 9z" />
          <path d="M484 78h91v62h-91zM499 94h25v18h-25zm39 0h23v34h-23zM498 124h25v7h-25zM476 67h108m-97-8v8m18-8v8m18-8v8m18-8v8m18-8v8" />
        </g>
        <g className="illustration-brickwork" stroke="#FFC000" strokeWidth="2">
          <path d="M238 263h164v70H238z" fill="#151515" />
          <path d="M238 280h164M238 298h164M238 315h164M270 263v17m48-17v17m48-17v17m-104 18v17m48-17v17m48-17v17m-104 18v18m48-18v18m48-18v18" fill="none" />
          <path className="brick-highlight" d="M318 263v17" fill="none" />
        </g>
        <g className="illustration-worker illustration-worker--left" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M86 304v-79q0-31 31-31t31 31v79" fill="#191919" />
          <path d="M102 194q15-19 30 0v8h-30z" fill="#FFC000" stroke="#FFC000" />
          <circle cx="117" cy="179" r="16" fill="#fff" stroke="#FFC000" />
          <path d="M100 228h34l13 40h-61z" fill="#FFC000" stroke="#FFC000" />
          <path d="m101 303 1 29m31-29 1 29M89 332h18m18 0h18M144 241l46-15m-1 0 8 13" />
          <g className="clipboard"><path d="m174 213 37-11 11 37-37 11z" fill="#111" stroke="#FFC000" /><path d="m183 221 20-6m-17 15 22-6m-18 15 11-3" stroke="#fff" strokeWidth="2" /></g>
        </g>
        <g className="illustration-worker illustration-worker--right" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M423 304v-73q0-31 31-31t31 31v73" fill="#191919" />
          <path d="M439 194q15-19 30 0v8h-30z" fill="#FFC000" stroke="#FFC000" />
          <circle cx="454" cy="179" r="16" fill="#fff" stroke="#FFC000" />
          <path d="M437 230h34l10 39h-55z" fill="#FFC000" stroke="#FFC000" />
          <path d="m438 303 1 29m31-29 1 29m-40 0h18m18 0h18m-55-92-22 22m22-16-8 23" />
          <g className="measuring-tool" fill="none" stroke="#FFC000"><path d="M399 252v44m-5-44h10m-10 44h10m-5-44v44" /><path d="M394 260h5m-5 8h5m-5 8h5m-5 8h5" stroke="#fff" strokeWidth="1.5" /></g>
        </g>
        <g className="illustration-floating-plan" fill="none" stroke="#fff" strokeWidth="2">
          <path d="m273 116 71-21 37 22-71 21z" />
          <path d="m291 117 24-7v10l-24 7zm35-10 17-5 19 11-18 5z" stroke="#FFC000" />
          <path d="M334 137v20m-6-20h12m-6 20h12" />
        </g>
        <path className="illustration-measure-line" d="M224 249h191" fill="none" stroke="#FFC000" strokeWidth="1.5" strokeDasharray="5 5" />
      </svg>
    </div>
  );
}

export default function HomePage() {
  const [portfolioOpen, setPortfolioOpen] = useState(false);
  const [featuredNewsId, setFeaturedNewsId] = useState<string | null>(null);
  const newsQuery = useNewsFeed();
  const newsItems = newsQuery.data?.items ?? [];

  useEffect(() => {
    if (newsItems.length === 0) {
      setFeaturedNewsId(null);
      return;
    }

    let lastSelectedId = getLastFeaturedNewsId();
    const chooseRandomArticle = () => {
      lastSelectedId = chooseFeaturedNews(newsItems, lastSelectedId)?.id ?? null;
      rememberFeaturedNews(lastSelectedId);
      return lastSelectedId;
    };

    setFeaturedNewsId(chooseRandomArticle());
    const rotation = window.setInterval(() => {
      setFeaturedNewsId(chooseRandomArticle());
    }, 75_000);

    return () => window.clearInterval(rotation);
  }, [newsItems]);

  const featuredNews = newsItems.find((item) => item.id === featuredNewsId) ?? newsItems[0];

  return (
    <SiteLayout hideWhatsApp>
      <main>
        <section className="hero-section" aria-labelledby="home-title">
          <div className="hero-backdrop" aria-hidden="true">
            <div className="hero-backdrop__slide hero-backdrop__slide--one"><img src={WORK_PHOTOS.church} alt="" /></div>
            <div className="hero-backdrop__slide hero-backdrop__slide--two"><img src={WORK_PHOTOS.villa} alt="" /></div>
          </div>
          <div className="container hero-grid">
            <div className="hero-copy">
              <h1 id="home-title" className="hero-title">
                <span className="hero-title__line">
                  <span className="hero-title__word" style={{ animationDelay: "0ms" }}>Qualidade</span>{" "}
                  <span className="hero-title__word" style={{ animationDelay: "80ms" }}>que</span>{" "}
                  <span className="hero-title__word" style={{ animationDelay: "160ms" }}>se</span>{" "}
                  <span className="hero-title__word" style={{ animationDelay: "240ms" }}>vê,</span>
                </span>
                <span className="hero-title__line">
                  <span className="hero-title__word hero-title__word--accent" style={{ animationDelay: "320ms" }}>em</span>{" "}
                  <span className="hero-title__word hero-title__word--accent" style={{ animationDelay: "400ms" }}>cada</span>{" "}
                  <span className="hero-title__word hero-title__word--accent" style={{ animationDelay: "480ms" }}>detalhe</span>{" "}
                  <span className="hero-title__word" style={{ animationDelay: "560ms" }}>da</span>{" "}
                  <span className="hero-title__word" style={{ animationDelay: "640ms" }}>sua</span>{" "}
                  <span className="hero-title__word" style={{ animationDelay: "720ms" }}>obra.</span>
                </span>
              </h1>
              <p className="hero-lead">Construção, reabilitação e acabamentos acompanhados com responsabilidade e atenção ao detalhe.</p>
              <div className="hero-proof hero-proof--single" aria-label="Mais de seis anos a servir o mundo">
                <div><strong>6+ ANOS</strong><span>- a servir o mundo</span></div>
                <p>Qualidade que se vê, em cada detalhe da sua obra.</p>
              </div>
            </div>
            <div className="hero-visual">
              <div className="hero-visual__frame">
                <img src={WORK_PHOTOS.church} alt="Fotografia real da obra da Igreja Palanca." fetchPriority="high" />
                <span className="hero-visual__caption">Obra real · Luanda</span>
                <span className="hero-signature">Qualidade em cada detalhe</span>
              </div>
              <span className="hero-visual__side-note">LB Gênios · Engenharia e Construção Civil</span>
            </div>
          </div>
        </section>

        <section className="brand-statement section-padding" aria-labelledby="about-summary-title">
          <div className="container brand-statement__grid">
            <div className="brand-statement__copy">
              <SectionLabel>SOBRE NÓS</SectionLabel>
              <p className="brand-statement__quote" id="about-summary-title">Construir com responsabilidade, clareza e atenção em cada etapa.</p>
              <div className="brand-statement__detail">
                <span className="eyebrow">A LB GÊNIOS</span>
                <p>Uma equipa dedicada à engenharia, construção civil, reabilitação e acabamentos.</p>
              </div>
            </div>
            <ConstructionIllustration />
          </div>
        </section>

        <section className="proof-video-section section-padding" aria-labelledby="proof-video-title">
          <div className="container">
            <SectionLabel>Prova social</SectionLabel>
            <div className="section-heading">
              <h2 id="proof-video-title">Veja as obras em movimento.</h2>
              <p>Registos reais de projectos da LB Gênios, apresentados pela equipa.</p>
            </div>
            <div className="proof-video-grid">
              {PROJECT_VIDEOS.map((video) => <ProjectVideoCard key={video.title} video={video} />)}
            </div>
          </div>
        </section>

        <section className="services-section section-padding" aria-labelledby="services-title">
          <div className="container">
            <SectionLabel>Serviços</SectionLabel>
            <div className="section-heading">
              <h2 id="services-title">Soluções para cada fase da obra.</h2>
              <p>Conheça as áreas de trabalho e consulte a equipa para enquadrar o seu projecto.</p>
            </div>
            <div className="service-grid">
              {SERVICES.map((service) => (
                <Link className="service-card" key={service.slug} href={`/servicos/${service.slug}`}>
                  <div><h3>{service.title}</h3><p>{service.shortDescription}</p></div>
                  <ArrowUpRight size={17} />
                </Link>
              ))}
            </div>
            <Link className="button button--yellow section-action" href="/servicos">Ver Serviços <ArrowRight size={15} /></Link>
          </div>
        </section>

        <section className="works-section section-padding" aria-labelledby="works-title">
          <div className="container">
            <SectionLabel>Obras</SectionLabel>
            <div className="section-heading">
              <h2 id="works-title">Obras e portfólio.</h2>
              <p>Consulte o documento institucional da LB Gênios.</p>
            </div>
            <button
              type="button"
              className="portfolio-toggle"
              aria-expanded={portfolioOpen}
              aria-controls="home-portfolio-content"
              onClick={() => setPortfolioOpen((open) => !open)}
            >
              <span>Ver Portfólio</span><ChevronDown size={19} aria-hidden="true" />
            </button>
            {portfolioOpen && (
              <div className="portfolio-accordion__content" id="home-portfolio-content">
                <object className="portfolio-pdf" data={PORTFOLIO.pdf} type="application/pdf" aria-label="Portfólio PDF da LB Gênios">
                  <a href={PORTFOLIO.pdf} target="_blank" rel="noopener noreferrer">Abrir o PDF do portfólio LB Gênios</a>
                </object>
              </div>
            )}
          </div>
        </section>

        <section className="process-section section-padding" aria-labelledby="process-title">
          <div className="container process-grid">
            <div>
              <SectionLabel>Como Trabalhamos</SectionLabel>
              <h2 id="process-title">Um processo claro, do primeiro contacto à entrega.</h2>
              <p className="process-intro">Cada projecto tem necessidades próprias. As etapas e o âmbito são alinhados com o cliente antes do início dos trabalhos.</p>
            </div>
            <div className="process-list">
              {[
                ["Visita / Orçamento", "Levantamento das necessidades e preparação do pedido."],
                ["Projecto", "Definição do âmbito e dos elementos necessários. Detalhes: A preencher."],
                ["Execução", "Realização dos trabalhos e acompanhamento das etapas acordadas."],
                ["Entrega", "Verificação final e entrega do trabalho acordado."],
              ].map(([title, description]) => (
                <div className="process-item" key={title}><div><h3>{title}</h3><p>{description}</p></div></div>
              ))}
            </div>
          </div>
        </section>

        <section className="testimonials-section section-padding" aria-labelledby="testimonials-title">
          <div className="container">
            <SectionLabel>Testemunhos</SectionLabel>
            <div className="section-heading testimonials-heading">
              <h2 id="testimonials-title">A experiência dos nossos clientes.</h2>
              <p>Testemunhos por inserir quando forem disponibilizados e aprovados.</p>
            </div>
          </div>
        </section>

        <section className="news-section section-padding" aria-labelledby="news-title">
          <div className="container">
            <SectionLabel>Notícias actuais</SectionLabel>
            <div className="section-heading">
              <h2 id="news-title">Notícias &amp; Novidades</h2>
            </div>
            {featuredNews ? (
              <FeaturedNewsCard article={featuredNews} />
            ) : newsQuery.isLoading ? (
              <p className="news-empty-state" role="status">A procurar notícias actuais nas fontes disponíveis…</p>
            ) : (
              <div className="news-empty-state" role="status">
                <p>{newsQuery.isError ? "Não foi possível actualizar as notícias neste momento." : "Não foram encontradas notícias actuais dentro dos temas seleccionados."}</p>
                {newsQuery.isError && <button type="button" className="text-link news-retry" onClick={() => void newsQuery.refetch()}>Tentar novamente</button>}
              </div>
            )}
            <Link className="news-discover-link" href="/noticias">Ver todas as novidades atuais sobre o mercado de engenharia civil, imobiliário, infraestruturas mundiais →</Link>
          </div>
        </section>

        <section className="assistant-section section-padding" id="contactos" aria-labelledby="contact-home-title">
          <div className="container">
            <SectionLabel>Contacto</SectionLabel>
            <div className="assistant-grid contact-home-grid">
              <div className="assistant-intro">
                <h2 id="contact-home-title">Vamos falar da sua obra?</h2>
                <p>Peça um orçamento ou fale directamente com a equipa. O formulário mantém o fluxo comercial existente.</p>
                <div className="contact-home-details">
                  <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>
                  <span>{COMPANY.location}</span>
                </div>
                <div className="contact-actions">
                  <Link className="button button--yellow" href="/orcamento">Pedir Orçamento <ArrowUpRight size={15} /></Link>
                </div>
              </div>
              <AssistantPanel />
            </div>
            <a className="button button--yellow home-whatsapp-final" href={whatsappLink()} target="_blank" rel="noopener noreferrer">
              Falar no WhatsApp <ArrowUpRight size={15} />
            </a>
          </div>
        </section>
      </main>
    </SiteLayout>
  );
}
