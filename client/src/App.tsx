import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import BackButton from "@/components/BackButton";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import ChurchProject from "./pages/ChurchProject";
import CandidaturasPage from "./pages/CandidaturasPage";
import HomePage from "./pages/HomePage";
import {
  AboutPage,
  ContactsPage,
  NewsPage,
  QuotePage,
  ServicesPage,
  WorksPage,
} from "./pages/SitePages";
import VillaT4Project from "./pages/VillaT4Project";

const PortfolioViewerPage = lazy(() => import("./pages/PortfolioViewerPage"));

function Router() {
  return (
    <Switch>
      <Route path="/" component={HomePage} />
      <Route path="/sobre-nos" component={AboutPage} />
      <Route path="/servicos" component={ServicesPage} />
      <Route path="/obras/igreja" component={ChurchProject} />
      <Route path="/obras/moradia-t4-camama" component={VillaT4Project} />
      <Route path="/obras" component={WorksPage} />
      <Route path="/noticias" component={NewsPage} />
      <Route path="/orcamento" component={QuotePage} />
      <Route path="/contactos" component={ContactsPage} />
      <Route path="/candidaturas/processo">{() => <CandidaturasPage view="process" />}</Route>
      <Route path="/candidaturas">{() => <CandidaturasPage view="cover" />}</Route>
      <Route path="/portfolio">
        {() => (
          <Suspense fallback={<><div className="portfolio-reader__toolbar"><BackButton returnTo={typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("from")} /></div><main className="portfolio-reader"><p className="portfolio-reader__status" role="status">A preparar a visualização…</p></main></>}>
            <PortfolioViewerPage />
          </Suspense>
        )}
      </Route>
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
