import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "wouter";
import { SERVICES } from "@/lib/siteData";

type ServiceCarouselProps = {
  variant?: "home" | "page";
};

export default function ServiceCarousel({ variant = "page" }: ServiceCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const service = SERVICES[activeIndex];
  const nextService = SERVICES[(activeIndex + 1) % SERVICES.length];

  return (
    <div className={`service-carousel service-carousel--${variant}`} aria-label="Serviços LB Gênios">
      <article className="service-carousel__slide" aria-live="polite" aria-atomic="true">
        <div className="service-carousel__copy">
          <span className="service-carousel__count">Serviço {String(activeIndex + 1).padStart(2, "0")} / {String(SERVICES.length).padStart(2, "0")}</span>
          <h3>{service.title}</h3>
          <p className="service-carousel__summary">{service.shortDescription}</p>
          <p className="service-carousel__description">{service.description}</p>
          <Link className="button button--yellow service-carousel__quote" href="/orcamento">Pedir Orçamento</Link>
        </div>
        <div className={`service-carousel__visual${service.photo ? "" : " service-carousel__visual--empty"}`}>
          {service.photo ? <img src={service.photo} alt={service.photoAlt} loading="lazy" /> : <span>A preencher</span>}
          <small>{service.photoCaption}</small>
        </div>
      </article>
      <div className="service-carousel__controls">
        <span>{String(activeIndex + 1).padStart(2, "0")} de {String(SERVICES.length).padStart(2, "0")}</span>
        <button
          className="service-carousel__next"
          type="button"
          aria-label={`Próximo serviço: ${nextService.title}`}
          onClick={() => setActiveIndex((index) => (index + 1) % SERVICES.length)}
        >
          <ArrowRight size={20} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
