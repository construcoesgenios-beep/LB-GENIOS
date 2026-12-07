import { useState, type FormEvent, type ReactNode } from "react";
import { ArrowRight, ArrowUpRight, CalendarDays, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { Link } from "wouter";
import { SiteLayout } from "@/components/SiteChrome";
import {
  COMPANY,
  NEWS_ARTICLES,
  NEWS_PLACEHOLDERS,
  SERVICES,
  WORKS,
  whatsappLink,
} from "@/lib/siteData";
import NotFound from "./NotFound";

function PageHero({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return (
    <section className="public-page-hero">
      <div className="container public-page-hero__inner">
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
    </section>
  );
}

function PageSection({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) {
  return (
    <section className="page-content-section section-padding">
      <div className="container">
        <div className="page-section-heading"><span className="eyebrow">{eyebrow}</span><h2>{title}</h2></div>
        {children}
      </div>
    </section>
  );
}

function QuoteCTA({ text = "Pedir Orçamento" }: { text?: string }) {
  return <Link className="button button--yellow" href="/orcamento">{text} <ArrowUpRight size={15} /></Link>;
}

export function AboutPage() {
  return (
    <SiteLayout className="public-page">
      <main>
        <PageHero eyebrow="A empresa" title="Sobre Nós" description="Conheça a LB Gênios, a sua abordagem e os princípios que orientam o trabalho." />
        <PageSection eyebrow="01 / História" title="O percurso da LB Gênios">
          <div className="info-card info-card--wide"><p className="placeholder-copy">História, datas e momentos marcantes da empresa: <strong>A preencher</strong>.</p></div>
        </PageSection>
        <PageSection eyebrow="02 / Missão" title="Construir com responsabilidade">
          <div className="about-grid">
            <article className="info-card"><span className="info-card__index">Missão</span><h3>Qualidade em cada etapa</h3><p>Desenvolver projectos de engenharia e construção com responsabilidade, clareza e atenção ao detalhe.</p></article>
            <article className="info-card"><span className="info-card__index">Valores</span><h3>O que orienta o trabalho</h3><p>Responsabilidade, transparência na comunicação e cuidado na execução de cada obra.</p><small>Valores institucionais adicionais: A preencher.</small></article>
          </div>
        </PageSection>
        <PageSection eyebrow="03 / Diferenciais" title="Porquê a LB Gênios">
          <div className="info-card info-card--wide"><p>Uma equipa próxima, com experiência em obras de construção civil e atenção às necessidades específicas de cada cliente. Casos de sucesso, certificações e dados adicionais: <strong>A preencher</strong>.</p><QuoteCTA /></div>
        </PageSection>
      </main>
    </SiteLayout>
  );
}

export function ServicesPage() {
  return (
    <SiteLayout className="public-page">
      <main>
        <PageHero eyebrow="O que fazemos" title="Serviços" description="Consulte as áreas de serviço da LB Gênios. O âmbito, os prazos e as condições são definidos de acordo com cada projecto." />
        <PageSection eyebrow="01 / Áreas de actuação" title="Soluções para a sua obra">
          <div className="service-grid service-grid--page">
            {SERVICES.map((service, index) => (
              <Link key={service.slug} className="service-card" href={`/servicos/${service.slug}`}>
                <span className="service-card__number">0{index + 1}</span>
                <div><h3>{service.title}</h3><p>{service.shortDescription}</p></div>
                <ArrowUpRight size={17} />
              </Link>
            ))}
          </div>
          <div className="page-inline-cta"><QuoteCTA /></div>
        </PageSection>
      </main>
    </SiteLayout>
  );
}

export function ServiceDetailPage({ slug }: { slug: string }) {
  const service = SERVICES.find((item) => item.slug === slug);
  if (!service) return <NotFound />;
  return (
    <SiteLayout className="public-page">
      <main>
        <PageHero eyebrow="Serviços / detalhe" title={service.title} description={service.shortDescription} />
        <section className="section-padding service-detail-section">
          <div className="container service-detail-layout">
            <div className="service-detail-copy">
              <span className="eyebrow">A LB Gênios</span>
              <h2>{service.title} com acompanhamento próximo.</h2>
              <p>{service.description}</p>
              <p>Âmbito detalhado, especificações e condições: <strong>A preencher</strong>.</p>
              <QuoteCTA />
            </div>
            <div className={`service-detail-media ${service.photo ? "" : "service-detail-media--empty"}`}>
              {service.photo ? <img src={service.photo} alt={service.photoAlt} loading="lazy" /> : <span>A preencher</span>}
              <small>{service.photoCaption}</small>
            </div>
          </div>
        </section>
        <PageSection eyebrow="Próximo passo" title="Fale-nos do seu projecto">
          <div className="info-card info-card--wide"><p>Partilhe o tipo de trabalho, a localização e os seus objectivos para a equipa poder analisar o pedido.</p><QuoteCTA /></div>
        </PageSection>
      </main>
    </SiteLayout>
  );
}

export function WorksPage() {
  const filters = ["Todas", ...Array.from(new Set(WORKS.map((work) => work.type)))];
  const [activeFilter, setActiveFilter] = useState("Todas");
  const visibleWorks = activeFilter === "Todas" ? WORKS : WORKS.filter((work) => work.type === activeFilter);

  return (
    <SiteLayout className="public-page">
      <main>
        <PageHero eyebrow="Projectos realizados" title="Obras" description="Galeria de registos reais disponíveis no site. Informações não confirmadas e imagens em falta ficam assinaladas como A preencher." />
        <PageSection eyebrow="01 / Galeria" title="Projectos da LB Gênios">
          <div className="filter-controls" role="group" aria-label="Filtrar obras por tipo">
            {filters.map((filter) => <button type="button" key={filter} className={activeFilter === filter ? "filter-chip filter-chip--active" : "filter-chip"} aria-pressed={activeFilter === filter} onClick={() => setActiveFilter(filter)}>{filter}</button>)}
          </div>
          <div className="works-page-grid">
            {visibleWorks.map((work) => (
              <article className="work-card" key={work.slug}>
                <Link className="work-card__photo" href={work.href} aria-label={`Abrir detalhe de ${work.title}`}><img src={work.photo} alt={work.photoAlt} loading="lazy" /><span className="work-card__photo-link">Ver obra <ArrowUpRight size={15} /></span></Link>
                <div className="work-card__body">
                  <div className="work-card__title-row"><div><span className="eyebrow">{work.type}</span><h3>{work.title}</h3></div><span className="work-status">{work.status}</span></div>
                  <p className="work-location"><MapPin size={15} />{work.location}</p>
                  <div className="work-comparison" aria-label="Imagens antes e depois">
                    <div className="work-comparison__slot"><span>Antes</span><strong>A preencher</strong></div>
                    <div className="work-comparison__slot"><span>Depois</span><strong>A preencher</strong></div>
                  </div>
                  <Link className="text-link" href={work.href}>Ver detalhe <ArrowRight size={14} /></Link>
                </div>
              </article>
            ))}
          </div>
        </PageSection>
      </main>
    </SiteLayout>
  );
}

function NewsCard({ article }: { article: (typeof NEWS_PLACEHOLDERS)[number] }) {
  return (
    <article className="news-card">
      <div className="news-card__image">{article.image ? <img src={article.image} alt="" loading="lazy" /> : <span>A preencher</span>}</div>
      <div className="news-card__body"><span className="news-card__date"><CalendarDays size={13} />{article.date}</span><h3>{article.title}</h3><p>{article.summary}</p><Link className="text-link" href={`/noticias/${article.slug}`}>Ler Mais <ArrowRight size={14} /></Link></div>
    </article>
  );
}

export function NewsPage() {
  const articles = NEWS_ARTICLES.length > 0 ? NEWS_ARTICLES : NEWS_PLACEHOLDERS;
  return (
    <SiteLayout className="public-page">
      <main>
        <PageHero eyebrow="Actualizações" title="Notícias & Novidades" description="Acompanhe as novidades da LB Gênios. As notícias serão publicadas quando houver conteúdo confirmado." />
        <PageSection eyebrow="01 / Publicações" title="Últimas notícias">
          <div className="news-grid news-grid--page">{articles.map((article) => <NewsCard key={article.slug} article={article} />)}</div>
        </PageSection>
      </main>
    </SiteLayout>
  );
}

export function NewsDetailPage({ slug }: { slug: string }) {
  const article = NEWS_ARTICLES.find((item) => item.slug === slug);
  if (!article) {
    const placeholder = NEWS_PLACEHOLDERS.find((item) => item.slug === slug);
    if (!placeholder) return <NotFound />;
    return (
      <SiteLayout className="public-page">
        <main>
          <PageHero eyebrow="Notícias / detalhe" title="A preencher" description="O conteúdo desta notícia ainda não foi disponibilizado." />
          <PageSection eyebrow="Publicação" title="A preencher"><div className="info-card info-card--wide"><p>Data: A preencher.</p><p>Texto da notícia: A preencher.</p><Link className="text-link" href="/noticias">Voltar às Notícias <ArrowRight size={14} /></Link></div></PageSection>
        </main>
      </SiteLayout>
    );
  }
  return (
    <SiteLayout className="public-page">
      <main>
        <PageHero eyebrow="Notícias / detalhe" title={article.title} description={article.summary} />
        <article className="section-padding"><div className="container news-article"><span className="news-card__date"><CalendarDays size={13} />{article.date}</span>{article.image ? <img src={article.image} alt="" /> : <div className="news-article__placeholder">A preencher</div>}<p>{article.body}</p><Link className="text-link" href="/noticias">Voltar às Notícias <ArrowRight size={14} /></Link></div></article>
      </main>
    </SiteLayout>
  );
}

export function QuotePage() {
  const [submitted, setSubmitted] = useState(false);
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(true);
  };

  return (
    <SiteLayout className="public-page">
      <main>
        <PageHero eyebrow="Novo projecto" title="Pedir Orçamento" description="Preencha os dados do projecto. O formulário não está ligado a envio de email; para contacto imediato, use o WhatsApp." />
        <section className="section-padding quote-section">
          <div className="container quote-layout">
            <div className="quote-intro"><span className="eyebrow">Pedido de orçamento</span><h2>Conte-nos o que pretende construir.</h2><p>Partilhe os elementos disponíveis. A equipa poderá esclarecer o âmbito e os próximos passos.</p><a className="button button--outline" href={whatsappLink("Olá, gostaria de pedir um orçamento à LB Gênios.")} target="_blank" rel="noreferrer"><MessageCircle size={15} /> Contactar via WhatsApp</a></div>
            <form className="quote-form" onSubmit={handleSubmit}>
              <label className="form-field"><span>Nome</span><input name="name" type="text" autoComplete="name" required /></label>
              <label className="form-field"><span>Telefone</span><input name="phone" type="tel" autoComplete="tel" required /></label>
              <label className="form-field"><span>Email</span><input name="email" type="email" autoComplete="email" required /></label>
              <label className="form-field"><span>Tipo de Obra</span><select name="projectType" defaultValue="" required><option value="" disabled>Seleccione uma opção</option>{["Construção", "Reabilitação", "Acabamentos", "Manutenção", "Projecto Chave-na-mão", "Outro"].map((type) => <option key={type} value={type}>{type}</option>)}</select></label>
              <label className="form-field form-field--full"><span>Local</span><input name="location" type="text" autoComplete="address-level2" required /></label>
              <label className="form-field form-field--full"><span>Mensagem</span><textarea name="message" rows={5} required /></label>
              <button className="button button--yellow" type="submit">Preparar pedido <ArrowUpRight size={15} /></button>
              {submitted && <p className="form-status" role="status">O envio ainda está A preencher. Os dados não foram enviados. Contacte a equipa pelo WhatsApp para um pedido imediato.</p>}
            </form>
          </div>
        </section>
      </main>
    </SiteLayout>
  );
}

export function ContactsPage() {
  return (
    <SiteLayout className="public-page">
      <main>
        <PageHero eyebrow="Fale connosco" title="Contactos" description="Escolha o canal de contacto mais conveniente. Para pedidos de orçamento, pode também preencher o formulário." />
        <PageSection eyebrow="01 / Contactos" title="Estamos disponíveis para conversar">
          <div className="contact-page-grid">
            <article className="contact-card"><Mail size={20} /><span className="eyebrow">Email</span><a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a></article>
            <article className="contact-card"><MessageCircle size={20} /><span className="eyebrow">WhatsApp</span><a href={whatsappLink()} target="_blank" rel="noreferrer">{COMPANY.whatsappLabel}</a></article>
            <article className="contact-card"><MapPin size={20} /><span className="eyebrow">Localização</span><strong>{COMPANY.location}</strong><small>Endereço exacto: A preencher</small></article>
            <article className="contact-card"><Phone size={20} /><span className="eyebrow">Horário</span><strong>A preencher</strong><small>Horário de atendimento: A preencher</small></article>
          </div>
          <div className="contact-map" role="img" aria-label="Mapa de localização por preencher"><MapPin size={22} /><strong>Mapa: A preencher</strong><span>Coordenadas ou ligação de mapa: A preencher</span><span className="contact-map__detail">Localização conhecida: {COMPANY.location}</span></div>
          <div className="page-inline-cta"><QuoteCTA /></div>
        </PageSection>
      </main>
    </SiteLayout>
  );
}
