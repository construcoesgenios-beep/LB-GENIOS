import { ArrowUpRight, Home } from "lucide-react";
import { useLocation } from "wouter";
import { SiteLayout } from "@/components/SiteChrome";

const LOGO_URL = "/manus-storage/lb-genios-logo-yellow.png";

export default function NotFound() {
  const [, setLocation] = useLocation();

  return (
    <SiteLayout className="public-page">
      <main className="not-found-page">
        <section className="not-found-card" aria-labelledby="not-found-title">
          <img src={LOGO_URL} alt="LB Gênios" />
          <h1>404</h1>
          <h2 id="not-found-title">Página não encontrada</h2>
          <p>O endereço pode ter sido alterado. Volte à página inicial ou contacte a equipa.</p>
          <button type="button" className="button button--yellow" onClick={() => setLocation("/")}>
            <Home size={16} /> Voltar ao início <ArrowUpRight size={15} />
          </button>
        </section>
      </main>
    </SiteLayout>
  );
}
