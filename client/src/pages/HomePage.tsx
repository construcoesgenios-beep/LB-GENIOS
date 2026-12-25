import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Link, useLocation } from "wouter";
import ServiceCarousel from "@/components/ServiceCarousel";
import { AssistantPanel } from "./Home";
import { SiteLayout } from "@/components/SiteChrome";
import { formatNewsDate } from "@/lib/newsFormat";
import { chooseFeaturedNews } from "@/lib/newsRotation";
import { useNewsFeed } from "@/lib/useNewsFeed";
import { useLanguage } from "@/contexts/LanguageContext";
import {
  COMPANY,
  PROJECT_VIDEOS,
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

export default function HomePage() {
  const { tc } = useLanguage();
  const [location] = useLocation();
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
          <div className="container hero-grid">
            <div className="hero-copy">
              <h1 id="home-title" className="hero-title">Qualidade que se vê, em cada detalhe da sua obra.</h1>
              <p className="hero-subtitle">{tc("subtitle")}</p>
              <div className="hero-actions">
                <Link className="button button--yellow" href="/orcamento">{tc("quote")} <ArrowUpRight size={15} /></Link>
              </div>
              <div className="hero-proof hero-proof--single" aria-label={tc("proof")}>
                <div><strong>{tc("proof")}</strong></div>
                  <p className="hero-proof__slogan">{tc("slogan")}</p>
              </div>
            </div>
            <div className="hero-visual" aria-label="Obra de construção da LB Gênios">
              <div className="hero-visual__frame">
                <img src="/images/lbgenios-v8-hero.jpg" alt="Obra de construção acompanhada pela LB Gênios" />
                <span className="hero-visual__caption">LB GÊNIOS · LUANDA</span>
                <span className="hero-signature">{tc("slogan")}</span>
              </div>
              <span className="hero-visual__side-note">Construção · Reabilitação · Manutenção</span>
            </div>
          </div>
        </section>

        <section className="brand-statement section-padding" aria-labelledby="about-summary-title">
          <div className="container brand-statement__grid">
            <div className="brand-statement__copy">
              <SectionLabel>SOBRE NÓS</SectionLabel>
              <p className="brand-statement__quote" id="about-summary-title">Construímos com responsabilidade, clareza e atenção em cada etapa.</p>
              <div className="brand-statement__detail">
                <span className="eyebrow">A LB GÊNIOS</span>
                <p>Uma equipa dedicada à engenharia, construção civil, reabilitação e acabamentos.</p>
              </div>
            </div>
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
              <SectionLabel>{tc("servicesAction")}</SectionLabel>
              <div className="section-heading">
              <h2 id="services-title">{tc("servicesTitle")}</h2>
              <p>{tc("servicesIntro")}</p>
            </div>
            <ServiceCarousel variant="home" />
            <Link className="button button--yellow section-action" href="/servicos">{tc("servicesAction")} <ArrowRight size={15} /></Link>
          </div>
        </section>

        <section className="works-section section-padding" aria-labelledby="works-title">
          <div className="container">
            <SectionLabel>Obras</SectionLabel>
            <div className="section-heading">
              <h2 id="works-title">Obras e portfólio.</h2>
              <p>Consulte o documento institucional da LB Gênios.</p>
            </div>
            <a className="portfolio-toggle" href={`/portfolio?from=${encodeURIComponent(location)}`} target="_blank" rel="noopener noreferrer">
              <span>Ver Portfólio</span><ArrowUpRight size={19} aria-hidden="true" />
            </a>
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
                  <Link className="button button--yellow" href="/orcamento">{tc("quote")} <ArrowUpRight size={15} /></Link>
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
