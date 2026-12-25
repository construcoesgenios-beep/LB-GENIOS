import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Link, useLocation } from "wouter";
import { AssistantPanel } from "./Home";
import { SiteLayout } from "@/components/SiteChrome";
import { formatNewsDate } from "@/lib/newsFormat";
import { chooseFeaturedNews } from "@/lib/newsRotation";
import { useNewsFeed } from "@/lib/useNewsFeed";
import { useLanguage } from "@/contexts/LanguageContext";
import { COMPANY, PROJECT_VIDEOS, whatsappLink } from "@/lib/siteData";
import type { NewsFeedItem } from "@shared/news";

const LAST_FEATURED_NEWS_KEY = "lb-genios:last-featured-news";

const services = [
  ["Construção", "Obras novas, desde a fundação até à entrega."],
  ["Reabilitação", "Recuperação de casas e edifícios que precisam de nova vida."],
  ["Acabamentos", "Os detalhes que se vêem, tratados com rigor."],
  ["Manutenção predial", "Cuidado do seu edifício para evitar avarias e desgaste."],
  ["Projectos chave-na-mão", "Uma só equipa trata de tudo e entrega pronto a usar."],
] as const;

function getLastFeaturedNewsId(): string | null {
  try { return window.localStorage.getItem(LAST_FEATURED_NEWS_KEY); } catch { return null; }
}

function rememberFeaturedNews(id: string | null) {
  if (!id) return;
  try { window.localStorage.setItem(LAST_FEATURED_NEWS_KEY, id); } catch { /* armazenamento opcional */ }
}

function V8Section({ id, eyebrow, title, children, className = "" }: { id?: string; eyebrow: string; title: string; children: React.ReactNode; className?: string }) {
  return (
    <section id={id} className={`v8-section ${className}`.trim()}>
      <div className="v8-container">
        <span className="v8-eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
        {children}
      </div>
    </section>
  );
}

function ProjectVideoCard({ video }: { video: (typeof PROJECT_VIDEOS)[number] }) {
  return (
    <article className="v8-video-card">
      <div className="v8-video-card__player">
        <video src={video.video} poster={video.poster} controls playsInline preload="none" aria-label={video.ariaLabel} />
      </div>
      <div className="v8-video-card__body">
        <span>{video.category}</span>
        <h3>{video.title}</h3>
        <p>{video.description}</p>
        <Link className="v8-inline-link" href={video.href}>Ver projecto <ArrowRight size={14} /></Link>
      </div>
    </article>
  );
}

function FeaturedNewsCard({ article }: { article: NewsFeedItem }) {
  return (
    <article className="v8-news-card">
      <time dateTime={article.publishedAt}>{formatNewsDate(article.publishedAt)}</time>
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
    if (newsItems.length === 0) { setFeaturedNewsId(null); return; }
    let lastSelectedId = getLastFeaturedNewsId();
    const chooseRandomArticle = () => {
      lastSelectedId = chooseFeaturedNews(newsItems, lastSelectedId)?.id ?? null;
      rememberFeaturedNews(lastSelectedId);
      return lastSelectedId;
    };
    setFeaturedNewsId(chooseRandomArticle());
    const rotation = window.setInterval(() => setFeaturedNewsId(chooseRandomArticle()), 75_000);
    return () => window.clearInterval(rotation);
  }, [newsItems]);

  const featuredNews = newsItems.find((item) => item.id === featuredNewsId) ?? newsItems[0];

  return (
    <SiteLayout hideWhatsApp>
      <main className="v8-home">
        <header className="v8-hero" id="inicio">
          <div className="v8-hero__content">
            <span className="v8-eyebrow">LB GÊNIOS · LUANDA</span>
            <h1 id="home-title">Qualidade que se vê em cada detalhe da sua obra.</h1>
            <p>{tc("subtitle")}</p>
            <Link className="v8-button" href="/orcamento">{tc("quote")} <ArrowUpRight size={15} /></Link>
          </div>
        </header>

        <V8Section id="sobre" eyebrow="Sobre Nós" title="Construímos com responsabilidade, clareza e atenção em cada etapa.">
          <p className="v8-lead">A LB Gênios é uma equipa dedicada à engenharia, construção civil, reabilitação e acabamentos.</p>
          <Link className="v8-inline-link" href="/sobre-nos">Conhecer a empresa <ArrowRight size={14} /></Link>
        </V8Section>

        <V8Section id="servicos" eyebrow="Serviços" title="O que fazemos" className="v8-section--soft">
          <div className="v8-service-grid">
            {services.map(([title, description]) => <article className="v8-service" key={title}><h3>{title}</h3><p>{description}</p></article>)}
          </div>
          <Link className="v8-button" href="/servicos">Ver todos os serviços <ArrowRight size={15} /></Link>
        </V8Section>

        <V8Section id="obras" eyebrow="Obras" title="Veja as obras em movimento.">
          <p className="v8-lead v8-lead--small">Registos reais de projectos da LB Gênios, apresentados pela equipa.</p>
          <div className="v8-video-grid">
            {PROJECT_VIDEOS.map((video) => <ProjectVideoCard key={video.title} video={video} />)}
          </div>
          <a className="v8-inline-link" href={`/portfolio?from=${encodeURIComponent(location)}`} target="_blank" rel="noopener noreferrer">Abrir portfólio <ArrowUpRight size={14} /></a>
        </V8Section>

        <section className="v8-years" aria-labelledby="years-title">
          <div className="v8-container"><h2 id="years-title">Mais de 6 anos a construir com qualidade</h2><p>{tc("slogan")}</p></div>
        </section>

        <V8Section id="candidaturas" eyebrow="Candidaturas" title="Quer trabalhar connosco?">
          <p className="v8-lead v8-lead--small">Envie o seu currículo e faça parte da equipa LB Gênios.</p>
          <a className="v8-button" href={`mailto:${COMPANY.email}?subject=Candidatura`}>Enviar candidatura <ArrowUpRight size={15} /></a>
        </V8Section>

        <V8Section id="noticias" eyebrow="Notícias" title="Actualizações da empresa" className="v8-section--soft">
          {featuredNews ? <FeaturedNewsCard article={featuredNews} /> : newsQuery.isLoading ? <p className="v8-status" role="status">A procurar publicações actuais…</p> : <p className="v8-status" role="status">{newsQuery.isError ? "Não foi possível actualizar as notícias neste momento." : "Sem notícias por agora."}</p>}
          <Link className="v8-inline-link" href="/noticias">Ver todas as notícias <ArrowRight size={14} /></Link>
        </V8Section>

        <V8Section id="orcamento" eyebrow="Orçamento" title="Peça o seu orçamento">
          <p className="v8-lead v8-lead--small">Diga-nos o que pretende construir ou renovar.</p>
          <Link className="v8-button" href="/orcamento">Pedir orçamento <ArrowUpRight size={15} /></Link>
        </V8Section>

        <V8Section id="contacto" eyebrow="Contactos" title="Fale connosco" className="v8-contact-section">
          <div className="v8-contact-layout">
            <div><p className="v8-lead v8-lead--small">Escolha o canal de contacto mais conveniente para falar directamente com a equipa.</p><div className="v8-contact-details"><a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a><span>{COMPANY.location}</span></div><a className="v8-button" href={whatsappLink()} target="_blank" rel="noopener noreferrer">Falar no WhatsApp <ArrowUpRight size={15} /></a></div>
            <AssistantPanel />
          </div>
        </V8Section>
      </main>
    </SiteLayout>
  );
}
