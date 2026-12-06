import { ArrowLeft, ArrowUpRight, Check, MapPin, Play, Ruler, Layers3 } from "lucide-react";
import { Link } from "wouter";

const LOGO_URL = "/manus-storage/lb-genios-logo_fdfc2f4c.jpg";
const VIDEO_URL = "/manus-storage/igreja-palanca_98c74325.mp4";

const dimensions = [
  ["Terreno", "8.000 – 15.000 m²"],
  ["Edifício principal", "3.000 – 5.000 m²"],
  ["Nave / santuário", "2.000 – 3.500 m²"],
  ["Comprimento", "60 – 90 m"],
  ["Largura", "35 – 55 m"],
  ["Altura interior", "10 – 18 m"],
];

function BrandMark() {
  return (
    <div className="brand-mark">
      <img src={LOGO_URL} alt="LB Gênios" />
      <span>LB Gênios</span>
    </div>
  );
}

function ProjectPlaceholder({ title, detail, icon }: { title: string; detail: string; icon: "gallery" | "video" | "technical" | "result" }) {
  return (
    <div className={`project-placeholder project-placeholder--${icon}`}>
      {icon === "video" && <video className="project-placeholder__video" src={VIDEO_URL} autoPlay muted loop playsInline preload="auto" aria-label="Vídeo da obra da igreja em Palanca" />}
      <div className="project-placeholder__mark">
        {icon === "video" ? <Play size={17} /> : icon === "technical" ? <Layers3 size={17} /> : icon === "result" ? <Check size={17} /> : <Ruler size={17} />}
      </div>
      <div>
        <span>{title}</span>
        <p>{detail}</p>
      </div>
    </div>
  );
}

export default function ChurchProject() {
  return (
    <div className="project-page">
      <header className="project-header">
        <div className="container project-header__inner">
          <Link href="/" className="project-back"><ArrowLeft size={15} /> LB Gênios</Link>
          <div className="project-header__label">Projectos e obras</div>
          <a href="https://wa.me/244933165367" target="_blank" rel="noreferrer" className="project-header__contact">Falar no WhatsApp <ArrowUpRight size={15} /></a>
        </div>
      </header>

      <main>
        <section className="project-hero">
          <div className="project-hero__texture" aria-hidden="true" />
          <div className="container project-hero__inner">
            <div className="project-hero__copy">
              <span className="eyebrow eyebrow--yellow">Obra pública · Construção civil</span>
              <h1>Igreja<br /><em>Palanca.</em></h1>
              <p>Execução integral de um novo espaço de culto em Palanca, na província de Luanda.</p>
              <div className="project-hero__meta">
                <span><MapPin size={15} /> Palanca · Luanda, Angola</span>
                <span><strong>80%</strong> da obra executada</span>
              </div>
            </div>
            <div className="project-hero__frame">
              <video className="project-hero__video" src={VIDEO_URL} autoPlay muted loop playsInline controls preload="auto" aria-label="Vídeo da obra da igreja em Palanca" />
              <span className="project-hero__frame-index">LB GÊNIOS / PROJECTO 01</span>
              <div className="project-hero__frame-center">
                <span>Vídeo da obra</span>
                <small>Igreja · Palanca · Luanda</small>
              </div>
              <span className="project-hero__frame-caption">Em execução</span>
            </div>
          </div>
        </section>

        <section className="project-intro section-padding">
          <div className="container project-intro__grid">
            <div>
              <span className="project-kicker">01 / Identificação</span>
              <h2>Uma obra de escala pública, acompanhada do princípio ao fim.</h2>
            </div>
            <div className="project-intro__body">
              <p>A LB Gênios é responsável pela execução integral da obra, actualmente em execução, com cerca de 80% do trabalho realizado.</p>
              <div className="project-status"><span /> Em execução · 80%</div>
            </div>
          </div>
        </section>

        <section className="project-data-section">
          <div className="container project-data-grid">
            <div className="project-data-heading">
              <span className="project-kicker">02 / Escala</span>
              <h2>Dimensão do projecto</h2>
              <p>Valores de referência confirmados para o projecto da igreja.</p>
            </div>
            <div className="project-data-list">
              {dimensions.map(([label, value]) => (
                <div className="project-data-row" key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="project-media-section section-padding">
          <div className="container">
            <div className="project-section-heading">
              <div><span className="project-kicker">03 / Conteúdo visual</span><h2>Vídeo da obra</h2></div>
              <p>Registo visual da execução da Igreja em Palanca.</p>
            </div>
            <div className="project-media-layout project-media-layout--single">
              <div className="project-video-card">
                <video src={VIDEO_URL} controls playsInline preload="metadata" aria-label="Vídeo da execução da igreja em Palanca" />
                <div className="project-video-card__caption">
                  <span>Vídeo da obra</span>
                  <p>Registo visual da execução da Igreja em Palanca.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="project-cta-section">
          <div className="container project-cta">
            <div><span className="project-kicker">LB Gênios · Projectos e obras</span><h2>Execução com clareza em cada fase.</h2></div>
            <a href="https://wa.me/244933165367?text=Olá%2C%20gostaria%20de%20saber%20mais%20sobre%20o%20projecto%20da%20igreja%20em%20Palanca." target="_blank" rel="noreferrer" className="button button--yellow">Falar com a equipa <ArrowUpRight size={16} /></a>
          </div>
        </section>
      </main>

      <footer className="project-footer">
        <div className="container project-footer__inner">
          <BrandMark />
          <span>Murro Bento · Luanda · Angola</span>
          <a href="mailto:geral@lbgenios.co.ao">geral@lbgenios.co.ao</a>
        </div>
      </footer>
    </div>
  );
}
