import { useState } from "react";
import { ArrowRight, ArrowUpRight, ChevronDown, Download, MessageCircle } from "lucide-react";
import { Link } from "wouter";
import { AssistantPanel } from "./Home";
import { SiteLayout } from "@/components/SiteChrome";
import {
  COMPANY,
  NEWS_ARTICLES,
  NEWS_PLACEHOLDERS,
  PORTFOLIO,
  PROJECT_VIDEOS,
  SERVICES,
  WORKS,
  WORK_PHOTOS,
  whatsappLink,
} from "@/lib/siteData";

function SectionLabel({ index, children }: { index: string; children: string }) {
  return <div className="section-label"><span>{index}</span><span>{children}</span></div>;
}

function ProjectPhotoCard({ index, work }: { index: string; work: (typeof WORKS)[number] }) {
  return (
    <Link className="project-photo-card" href={work.href} aria-label={`Ver projecto ${work.title}`}>
      <img src={work.photo} alt={work.photoAlt} loading="lazy" decoding="async" />
      <span className="project-photo-card__shade" aria-hidden="true" />
      <span className="project-photo-card__meta">
        <small>{index} · {work.status}</small>
        <strong>{work.title}</strong>
        <span>{work.location} <ArrowUpRight size={14} /></span>
      </span>
    </Link>
  );
}

function NewsCard({ article }: { article: (typeof NEWS_PLACEHOLDERS)[number] }) {
  return (
    <article className="news-card">
      <div className="news-card__image">
        {article.image ? <img src={article.image} alt="" loading="lazy" /> : <span>A preencher</span>}
      </div>
      <div className="news-card__body">
        <span className="news-card__date">{article.date}</span>
        <h3>{article.title}</h3>
        <p>{article.summary}</p>
        <Link className="text-link" href={`/noticias/${article.slug}`}>Ler Mais <ArrowRight size={14} /></Link>
      </div>
    </article>
  );
}

function ProjectVideoCard({ video, index }: { video: (typeof PROJECT_VIDEOS)[number]; index: string }) {
  return (
    <article className="proof-video-card">
      <div className="proof-video-card__player">
        <video src={video.video} poster={video.poster} controls playsInline preload="none" aria-label={video.ariaLabel} />
      </div>
      <div className="proof-video-card__body">
        <span className="proof-video-card__index">Vídeo 0{index} · {video.category}</span>
        <h3>{video.title}</h3>
        <p>{video.description}</p>
        <Link className="text-link" href={video.href}>Ver projecto <ArrowRight size={14} /></Link>
      </div>
    </article>
  );
}

export default function HomePage() {
  const [portfolioOpen, setPortfolioOpen] = useState(false);
  const newsToShow = NEWS_ARTICLES.length > 0 ? NEWS_ARTICLES.slice(0, 3) : NEWS_PLACEHOLDERS;

  return (
    <SiteLayout>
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
              <div className="hero-actions">
                <Link className="button button--yellow button--quote" href="/orcamento">Pedir Orçamento <ArrowUpRight size={16} /></Link>
                <Link className="button button--candidate" href="/candidaturas">Candidatar-se <ArrowUpRight size={16} /></Link>
              </div>
              <div className="hero-proof" aria-label="Informações sobre a LB Gênios">
                <div><strong>Mais de 6 anos</strong><span>a servir o mundo</span></div>
                <div><strong>{WORKS.length > 0 ? WORKS.length : "A preencher"}</strong><span>obras publicadas</span></div>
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
              <SectionLabel index="01" children="Sobre Nós" />
              <p className="brand-statement__quote" id="about-summary-title">Construir com responsabilidade, clareza e atenção em cada etapa.</p>
            </div>
            <div className="brand-statement__detail">
              <span className="eyebrow">A LB Gênios</span>
              <p>Uma equipa dedicada à engenharia, construção civil, reabilitação e acabamentos. História e dados institucionais adicionais: A preencher.</p>
              <div className="brand-statement__actions">
                <Link className="button button--blue" href="/sobre-nos">Saber Mais <ArrowUpRight size={15} /></Link>
                <a className="button button--blue" href={whatsappLink()} target="_blank" rel="noreferrer"><MessageCircle size={15} /> Falar no WhatsApp</a>
              </div>
            </div>
          </div>
        </section>

        <section className="services-section section-padding" aria-labelledby="services-title">
          <div className="container">
            <SectionLabel index="02" children="Serviços" />
            <div className="section-heading">
              <h2 id="services-title">Soluções para cada fase da obra.</h2>
              <p>Conheça as áreas de trabalho e consulte a equipa para enquadrar o seu projecto.</p>
            </div>
            <div className="service-grid">
              {SERVICES.map((service, index) => (
                <Link className="service-card" key={service.slug} href={`/servicos/${service.slug}`}>
                  <span className="service-card__number">0{index + 1}</span>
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
            <SectionLabel index="03" children="Obras" />
            <div className="section-heading">
              <h2 id="works-title">Obras e portfólio.</h2>
              <p>Registos reais de projectos apresentados pela LB Gênios.</p>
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
                <div className="works-grid--real">
                  {WORKS.map((work, index) => <ProjectPhotoCard key={work.slug} index={`0${index + 1}`} work={work} />)}
                </div>
                <div className="portfolio-heading">
                  <div><span className="eyebrow">Portfólio LB Gênios</span><h2>Consulte o portfólio completo.</h2></div>
                  <a className="portfolio-download" href={PORTFOLIO.pdf} target="_blank" rel="noreferrer"><Download size={15} /> Abrir PDF</a>
                </div>
                <div className="portfolio-viewer" aria-label="Páginas do portfólio LB Gênios">
                  <div className="portfolio-pages">
                    {PORTFOLIO.pages.map((page, index) => <img key={page} src={page} alt={`Página ${index + 1} do portfólio LB Gênios`} loading="lazy" />)}
                  </div>
                </div>
                <Link className="text-link portfolio-all-works" href="/obras">Ver todas as obras <ArrowRight size={14} /></Link>
              </div>
            )}
          </div>
        </section>

        <section className="proof-video-section section-padding" aria-labelledby="proof-video-title">
          <div className="container">
            <SectionLabel index="04" children="Prova em vídeo" />
            <div className="section-heading">
              <h2 id="proof-video-title">Veja as obras em movimento.</h2>
              <p>Registos reais de projectos da LB Gênios, apresentados pela equipa.</p>
            </div>
            <div className="proof-video-grid">
              {PROJECT_VIDEOS.map((video, index) => <ProjectVideoCard key={video.title} video={video} index={`${index + 1}`} />)}
            </div>
          </div>
        </section>

        <section className="process-section section-padding" aria-labelledby="process-title">
          <div className="container process-grid">
            <div>
              <SectionLabel index="05" children="Como Trabalhamos" />
              <h2 id="process-title">Um processo claro, do primeiro contacto à entrega.</h2>
              <p className="process-intro">Cada projecto tem necessidades próprias. As etapas e o âmbito são alinhados com o cliente antes do início dos trabalhos.</p>
            </div>
            <div className="process-list">
              {[
                ["01", "Visita / Orçamento", "Levantamento das necessidades e preparação do pedido."],
                ["02", "Projecto", "Definição do âmbito e dos elementos necessários. Detalhes: A preencher."],
                ["03", "Execução", "Realização dos trabalhos e acompanhamento das etapas acordadas."],
                ["04", "Entrega", "Verificação final e entrega do trabalho acordado."],
              ].map(([number, title, description]) => (
                <div className="process-item" key={number}><span>{number}</span><div><h3>{title}</h3><p>{description}</p></div></div>
              ))}
            </div>
          </div>
        </section>

        <section className="testimonials-section section-padding" aria-labelledby="testimonials-title">
          <div className="container">
            <SectionLabel index="06" children="Testemunhos" />
            <div className="section-heading"><h2 id="testimonials-title">A experiência dos nossos clientes.</h2><p>Testemunhos por inserir quando forem disponibilizados e aprovados.</p></div>
            <div className="testimonials-grid testimonials-grid--slots">
              {[1, 2, 3].map((slot) => (
                <article className="testimonial-card testimonial-card--empty" key={slot}>
                  <span className="testimonial-slot">Testemunho 0{slot}</span>
                  <p>A preencher</p>
                  <span className="testimonial-author">A preencher</span>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="news-section section-padding" aria-labelledby="news-title">
          <div className="container">
            <SectionLabel index="07" children="Notícias" />
            <div className="section-heading"><h2 id="news-title">Notícias &amp; Novidades</h2><p>Actualizações da empresa e dos projectos. Conteúdo editorial: A preencher.</p></div>
            <div className="news-grid">
              {newsToShow.map((article) => <NewsCard key={article.slug} article={article} />)}
            </div>
            <div className="news-all-wrap"><Link className="button button--yellow" href="/noticias">Ver Todas as Notícias <ArrowRight size={15} /></Link></div>
          </div>
        </section>

        <section className="assistant-section section-padding" id="contactos" aria-labelledby="contact-home-title">
          <div className="container">
            <SectionLabel index="08" children="Contacto" />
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
                  <a className="button button--outline" href={whatsappLink()} target="_blank" rel="noreferrer"><MessageCircle size={15} /> WhatsApp</a>
                </div>
              </div>
              <AssistantPanel />
            </div>
          </div>
        </section>
      </main>
    </SiteLayout>
  );
}
