import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, ChevronDown } from "lucide-react";
import { Link } from "wouter";
import { AssistantPanel } from "./Home";
import { SiteLayout } from "@/components/SiteChrome";
import { formatNewsDate } from "@/lib/newsFormat";
import { useNewsFeed } from "@/lib/useNewsFeed";
import {
  COMPANY,
  PORTFOLIO,
  PROJECT_VIDEOS,
  SERVICES,
  WORKS,
  WORK_PHOTOS,
  whatsappLink,
} from "@/lib/siteData";
import type { NewsFeedItem } from "@shared/news";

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

function NewsAttribution({ article }: { article: NewsFeedItem }) {
  return (
    <p className="news-licence-note">
      Fonte: <a href={article.url} target="_blank" rel="noopener noreferrer">{article.source}</a> · texto sob <a href={article.licenseUrl} target="_blank" rel="noopener noreferrer">{article.licenseName}</a>; resumo encurtado para apresentação.
    </p>
  );
}

function FeaturedNewsCard({ article }: { article: NewsFeedItem }) {
  return (
    <article className="news-feature-card">
      <div className="news-feature-card__meta">
        <time dateTime={article.publishedAt}>{formatNewsDate(article.publishedAt)}</time>
        <span>{article.source}</span>
      </div>
      <h3>{article.title}</h3>
      {article.summary && <p>{article.summary}</p>}
      <NewsAttribution article={article} />
      <a className="text-link" href={article.url} target="_blank" rel="noopener noreferrer">
        Ler notícia na fonte original <ArrowUpRight size={15} />
      </a>
    </article>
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

    const chooseRandomArticle = (currentId?: string | null) => {
      const alternatives = newsItems.filter((item) => item.id !== currentId);
      const pool = alternatives.length > 0 ? alternatives : newsItems;
      return pool[Math.floor(Math.random() * pool.length)]?.id ?? null;
    };

    setFeaturedNewsId(chooseRandomArticle());
    const rotation = window.setInterval(() => {
      setFeaturedNewsId((currentId) => chooseRandomArticle(currentId));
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
              <div className="hero-proof" aria-label="Informações sobre a LB Gênios">
                <div><strong>Mais de 6 anos</strong><span>a servir o mundo</span></div>
                <div><strong>{WORKS.length}</strong><span>obras publicadas</span></div>
                <div><strong>Em cada etapa</strong><span>da visita à entrega</span></div>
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
            <div>
              <SectionLabel>Sobre Nós</SectionLabel>
              <p className="brand-statement__quote" id="about-summary-title">Construir com responsabilidade, clareza e atenção em cada etapa.</p>
            </div>
            <div className="brand-statement__detail">
              <span className="eyebrow">A LB Gênios</span>
              <p>Uma equipa dedicada à engenharia, construção civil, reabilitação e acabamentos. História e dados institucionais adicionais: A preencher.</p>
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
              <p>Actualizações da Comissão Europeia e do Eurostat sobre construção, engenharia civil, imobiliário e infraestruturas.</p>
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
