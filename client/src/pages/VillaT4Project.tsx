import { ArrowLeft, ArrowUpRight, Check, MapPin, Ruler } from "lucide-react";
import { Link } from "wouter";

const LOGO_URL = "/manus-storage/lb-genios-logo-yellow.png";
const VIDEO_URL = "/manus-storage/moradia-t4-camama_61c50977.mp4";
const PHOTO_URL = "/manus-storage/moradia-t4-camama-thumb.webp";

function BrandMark() {
  return <div className="brand-mark"><img src={LOGO_URL} alt="LB Gênios" /><span>LB Gênios</span></div>;
}

function EmptyProjectCard({ title, description, icon }: { title: string; description: string; icon: "gallery" | "technical" | "result" }) {
  return (
    <div className={`project-placeholder project-placeholder--${icon}`}>
      <div className="project-placeholder__mark"><Ruler size={17} /></div>
      <div><span>{title}</span><p>{description}</p></div>
    </div>
  );
}

export default function VillaT4Project() {
  return (
    <div className="project-page villa-project">
      <header className="project-header">
        <div className="container project-header__inner">
          <Link href="/" className="project-back"><ArrowLeft size={15} /><img src={LOGO_URL} alt="" /> LB Gênios</Link>
          <div className="project-header__label">Projectos e obras</div>
          <a href="https://wa.me/244933165367" target="_blank" rel="noreferrer" className="project-header__contact">Falar no WhatsApp <ArrowUpRight size={15} /></a>
        </div>
      </header>

      <main>
        <section className="project-hero villa-hero">
          <div className="container project-hero__inner">
            <div className="project-hero__copy">
              <span className="eyebrow eyebrow--yellow">Moradia · Construção residencial</span>
              <h1>Casa T4<br /><em>Camama.</em></h1>
              <p>Moradia T4 em fase de acabamento, com piscina, localizada em Camama, Luanda.</p>
              <div className="project-hero__meta">
                <span><MapPin size={15} /> Camama · Luanda, Angola</span>
                <span><strong>Fase de acabamento · 2.º mês</strong></span>
                <span><Ruler size={15} /> Área aproximada: 250–320 m²</span>
                <span><Check size={15} /> Piscina integrada no projecto</span>
              </div>
            </div>
            <div className="project-hero__frame">
              <img className="project-hero__image" src={PHOTO_URL} alt="Interior da moradia T4 em fase de acabamento em Camama" fetchPriority="high" />
              <span className="project-hero__frame-index">LB GÊNIOS / PROJECTO 02</span>
              <div className="project-hero__frame-center"><span>Imagem da obra</span><small>Moradia T4 · Camama · Luanda</small></div>
              <span className="project-hero__frame-caption">Fase de acabamento</span>
            </div>
          </div>
        </section>

        <section className="project-intro section-padding">
          <div className="container project-intro__grid">
            <div><span className="project-kicker">01 / Identificação</span><h2>Uma moradia familiar em fase de acabamento, com piscina.</h2></div>
            <div className="project-intro__body"><p>O vídeo regista o estado actual da obra e os elementos visíveis da moradia T4 em Camama. A obra encontra-se no segundo mês, com uma área aproximada entre 250 e 320 m².</p><div className="project-status"><span /> Fase de acabamento · 2.º mês</div></div>
          </div>
        </section>

        <section className="project-media-section section-padding">
          <div className="container">
            <div className="project-section-heading"><div><span className="project-kicker">02 / Conteúdo visual</span><h2>Vídeo da obra</h2></div><p>Registo visual fornecido pela LB Gênios para apresentar a fase actual da moradia.</p></div>
            <div className="project-video-card project-video-card--large"><video src={VIDEO_URL} poster={PHOTO_URL} controls playsInline preload="none" aria-label="Vídeo da moradia T4 em Camama" /><div className="project-video-card__caption"><span>Moradia T4 · Camama</span><p>Fase de acabamento · 2.º mês · 250–320 m² · Piscina</p></div></div>
          </div>
        </section>

        <section className="project-cta-section"><div className="container project-cta"><div><span className="project-kicker">LB Gênios · Projectos e obras</span><h2>Acabamentos que preparam a casa para a próxima fase.</h2></div><a href="https://wa.me/244933165367?text=Olá%2C%20gostaria%20de%20saber%20mais%20sobre%20a%20moradia%20T4%20em%20Camama." target="_blank" rel="noreferrer" className="button button--yellow">Falar com a equipa <ArrowUpRight size={16} /></a></div></section>
      </main>

      <footer className="project-footer"><div className="container project-footer__inner"><BrandMark /><span>Murro Bento · Luanda · Angola</span><a href="mailto:geral@lbgenios.co.ao">geral@lbgenios.co.ao</a></div></footer>
    </div>
  );
}
