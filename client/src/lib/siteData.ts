export const COMPANY = {
  name: "LB Gênios",
  email: "contacto@lbgenios.online",
  whatsappNumber: "244933165367",
  whatsappLabel: "WhatsApp · +244 933 165 367",
  location: "Murro Bento · Luanda · Angola",
  logoUrl: "/manus-storage/lb-genios-logo-yellow.png",
};

export const whatsappLink = (message = "Olá, gostaria de falar com a LB Gênios.") =>
  `https://wa.me/${COMPANY.whatsappNumber}?text=${encodeURIComponent(message)}`;

export const WORK_PHOTOS = {
  church: "/manus-storage/igreja-palanca-thumb.webp",
  villa: "/manus-storage/moradia-t4-camama-thumb.webp",
};

/**
 * Estes valores são deliberadamente zero até a equipa confirmar números públicos.
 * Actualize apenas com dados confirmados.
 */
export const TRUST_METRICS = [
  { value: 0, label: "Anos de experiência" },
  { value: 0, label: "Obras entregues" },
  { value: 0, label: "Clientes satisfeitos" },
] as const;

export type ServiceItem = {
  slug: string;
  title: string;
  shortDescription: string;
  description: string;
  photo: string | null;
  photoAlt: string;
  photoCaption: string;
};

export const SERVICES: ServiceItem[] = [
  {
    slug: "construcao",
    title: "Construção",
    shortDescription: "Construção civil e acompanhamento de obras novas.",
    description: "Acompanhamento e execução de obras de construção civil. O âmbito e os detalhes de cada projecto são definidos caso a caso.",
    photo: WORK_PHOTOS.church,
    photoAlt: "Registo real da obra da Igreja Palanca, em Luanda.",
    photoCaption: "Registo real · Igreja Palanca",
  },
  {
    slug: "reabilitacao",
    title: "Reabilitação",
    shortDescription: "Intervenções em edifícios e espaços existentes.",
    description: "Intervenções em espaços existentes, enquadradas de acordo com o estado e os objectivos de cada projecto.",
    photo: null,
    photoAlt: "Fotografia da obra de reabilitação: A preencher.",
    photoCaption: "Fotografia específica: A preencher",
  },
  {
    slug: "acabamentos",
    title: "Acabamentos",
    shortDescription: "Trabalhos de acabamento associados à obra.",
    description: "Trabalhos de acabamento e preparação final dos espaços. Materiais, etapas e âmbito específico: A preencher.",
    photo: WORK_PHOTOS.villa,
    photoAlt: "Registo real do interior da Casa T4 Camama.",
    photoCaption: "Registo real · Casa T4 Camama",
  },
  {
    slug: "manutencao",
    title: "Manutenção",
    shortDescription: "Manutenção de espaços e edifícios.",
    description: "Serviços de manutenção a enquadrar conforme o estado do imóvel e as necessidades identificadas.",
    photo: null,
    photoAlt: "Fotografia de manutenção: A preencher.",
    photoCaption: "Fotografia específica: A preencher",
  },
  {
    slug: "projectos-chave-na-mao",
    title: "Projectos Chave-na-mão",
    shortDescription: "Acompanhamento do projecto até à entrega.",
    description: "Acompanhamento integrado do projecto e da execução até à entrega, conforme o âmbito acordado. Etapas e condições: A preencher.",
    photo: null,
    photoAlt: "Fotografia de projecto chave-na-mão: A preencher.",
    photoCaption: "Fotografia específica: A preencher",
  },
];

export type WorkItem = {
  slug: string;
  title: string;
  location: string;
  type: string;
  status: string;
  photo: string;
  photoAlt: string;
  href: string;
};

/** Project names, locations, phases and photographs already shown on the current site. */
export const WORKS: WorkItem[] = [
  {
    slug: "igreja-palanca",
    title: "Igreja Palanca",
    location: "Palanca · Luanda, Angola",
    type: "Construção",
    status: "Em execução",
    photo: WORK_PHOTOS.church,
    photoAlt: "Fachada da obra da Igreja Palanca, em Luanda.",
    href: "/obras/igreja",
  },
  {
    slug: "casa-t4-camama",
    title: "Casa T4 Camama",
    location: "Camama · Luanda, Angola",
    type: "Acabamentos",
    status: "Fase de acabamento",
    photo: WORK_PHOTOS.villa,
    photoAlt: "Interior da Casa T4 Camama.",
    href: "/obras/moradia-t4-camama",
  },
];

export type ProjectVideo = {
  title: string;
  category: string;
  description: string;
  video: string;
  poster: string;
  ariaLabel: string;
  href: string;
};

/** Existing real project videos, reused on the Home as visible proof of work. */
export const PROJECT_VIDEOS: ProjectVideo[] = [
  {
    title: "Igreja Palanca",
    category: "Construção · Palanca · Luanda",
    description: "Registo visual da execução da Igreja em Palanca.",
    video: "/manus-storage/igreja-palanca_98c74325.mp4",
    poster: WORK_PHOTOS.church,
    ariaLabel: "Vídeo real da execução da Igreja Palanca.",
    href: "/obras/igreja",
  },
  {
    title: "Casa T4 Camama",
    category: "Acabamentos · Camama · Luanda",
    description: "Registo visual da fase actual da moradia T4 em Camama.",
    video: "/manus-storage/moradia-t4-camama_61c50977.mp4",
    poster: WORK_PHOTOS.villa,
    ariaLabel: "Vídeo real da Casa T4 Camama.",
    href: "/obras/moradia-t4-camama",
  },
];

export const PORTFOLIO = {
  pdf: "/manus-storage/portfolio-lb-genios-construcao_3ec94ee5.pdf",
  pages: [
    "/manus-storage/page-1_93269d44.png",
    "/manus-storage/page-2_5dfb4add.png",
    "/manus-storage/page-3_c2df552f.png",
    "/manus-storage/page-4_22229d1e.png",
    "/manus-storage/page-5_5fddd775.png",
  ],
};

export type NewsArticle = {
  slug: string;
  title: string;
  date: string;
  image: string | null;
  summary: string;
  body: string;
};

/** Add approved articles here, ordered from newest to oldest. */
export const NEWS_ARTICLES: NewsArticle[] = [];

/** Three editable cards for the requested empty news state; no article data is fabricated. */
export const NEWS_PLACEHOLDERS: NewsArticle[] = Array.from({ length: 3 }, (_, index) => ({
  slug: `a-preencher-${index + 1}`,
  title: "A preencher",
  date: "A preencher",
  image: null,
  summary: "A preencher",
  body: "A preencher",
}));
