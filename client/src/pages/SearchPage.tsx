import { Search, ArrowRight } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { Link, useLocation } from "wouter";
import { SiteLayout } from "@/components/SiteChrome";

const CONTENT = [
  { title: "Início", href: "/", description: "Conheça a LB Gênios, a nossa forma de trabalhar e os principais serviços." },
  { title: "Sobre Nós", href: "/sobre-nos", description: "A empresa, a experiência e a forma como acompanhamos cada obra." },
  { title: "Serviços", href: "/servicos", description: "Construção, reabilitação, acabamentos, manutenção e projectos." },
  { title: "Obras", href: "/obras", description: "Projectos e trabalhos de construção apresentados pela LB Gênios." },
  { title: "Portfólio", href: "/portfolio", description: "Consulte o portfólio institucional da empresa." },
  { title: "Notícias", href: "/noticias", description: "Actualidade e conteúdos relevantes para construção e engenharia." },
  { title: "Orçamento", href: "/orcamento", description: "Envie um pedido de orçamento ou marque uma visita técnica." },
  { title: "Contactos", href: "/contactos", description: "Entre em contacto com a equipa LB Gênios." },
  { title: "Candidaturas", href: "/candidaturas", description: "Consulte oportunidades e envie uma candidatura." },
  { title: "Acompanhar candidatura", href: "/acompanhar", description: "Consulte o estado de uma candidatura já enviada." },
];

export default function SearchPage() {
  const [location, setLocation] = useLocation();
  const initial = new URLSearchParams(location.split("?")[1] ?? "").get("q") ?? "";
  const [query, setQuery] = useState(initial);
  const results = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("pt-PT");
    if (!term) return CONTENT;
    return CONTENT.filter((item) => `${item.title} ${item.description}`.toLocaleLowerCase("pt-PT").includes(term));
  }, [query]);
  const submit = (event: FormEvent) => { event.preventDefault(); setLocation(`/pesquisa${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ""}`); };

  return <SiteLayout className="search-page"><main className="section-padding"><div className="container search-container"><span className="eyebrow">Pesquisa pública</span><h1>Encontrar no site</h1><p className="search-intro">Pesquise páginas e conteúdos públicos da LB Gênios.</p><form className="site-search-form" onSubmit={submit}><Search size={18} aria-hidden="true" /><input autoFocus type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Escreva o que procura" aria-label="Pesquisar no site" /><button className="button button--yellow" type="submit">Pesquisar</button></form><p className="search-count" role="status">{query.trim() ? `${results.length} resultado${results.length === 1 ? "" : "s"}` : "Todas as páginas públicas"}</p>{results.length ? <div className="search-results">{results.map((item) => <Link className="search-result" key={item.href} href={item.href}><span><strong>{item.title}</strong><small>{item.description}</small></span><ArrowRight size={17} /></Link>)}</div> : <div className="search-empty"><strong>Não encontrámos resultados.</strong><p>Tente outra palavra ou consulte directamente a navegação do site.</p></div>}</div></main></SiteLayout>;
}
