import { lazy, Suspense, useEffect, useRef } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch, useLocation } from "wouter";
import BackButton from "@/components/BackButton";
import ErrorBoundary from "./components/ErrorBoundary";
import SiteIntro from "./components/SiteIntro";
import { ThemeProvider } from "./contexts/ThemeContext";
import { LanguageProvider } from "./contexts/LanguageContext";
import { CandidatureFlowProvider } from "./contexts/CandidatureFlowContext";
import ChurchProject from "./pages/ChurchProject";
import CandidaturasPage from "./pages/CandidaturasPage";
import CandidaturasVerificationPage from "./pages/CandidaturasVerificationPage";
import AcompanharPage from "./pages/AcompanharPage";
import AdminPage from "./pages/AdminPage";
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
import SearchPage from "./pages/SearchPage";

const PortfolioViewerPage = lazy(() => import("./pages/PortfolioViewerPage"));

function RouteScrollManager() {
  const [location] = useLocation();
  const navigatingBack = useRef(false);

  useEffect(() => {
    const markBackNavigation = () => {
      navigatingBack.current = true;
    };
    window.addEventListener("popstate", markBackNavigation);
    return () => window.removeEventListener("popstate", markBackNavigation);
  }, []);

  useEffect(() => {
    if (navigatingBack.current) {
      navigatingBack.current = false;
      return;
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [location]);

  return null;
}

function Router() {
  return (
    <>
      <RouteScrollManager />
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
        <Route path="/pesquisa" component={SearchPage} />
        <Route path="/admin" component={AdminPage} />
        <Route path="/candidaturas/verificacao" component={CandidaturasVerificationPage} />
        <Route path="/candidaturas/processo">
          {() => <CandidaturasPage view="process" />}
        </Route>
        <Route path="/acompanhar" component={AcompanharPage} />
        <Route path="/candidaturas">
          {() => <CandidaturasPage view="cover" />}
        </Route>
        <Route path="/portfolio">
          {() => (
            <Suspense
              fallback={
                <>
                  <div className="portfolio-reader__toolbar">
                    <BackButton
                      returnTo={
                        typeof window === "undefined"
                          ? null
                          : new URLSearchParams(window.location.search).get(
                              "from",
                            )
                      }
                    />
                  </div>
                  <main className="portfolio-reader">
                    <p className="portfolio-reader__status" role="status">
                      A preparar a visualização…
                    </p>
                  </main>
                </>
              }
            >
              <PortfolioViewerPage />
            </Suspense>
          )}
        </Route>
        <Route path="/404" component={NotFound} />
        <Route component={NotFound} />
      </Switch>
    </>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <ThemeProvider defaultTheme="classic">
          <TooltipProvider>
            <Toaster />
            <SiteIntro />
            <CandidatureFlowProvider>
              <Router />
            </CandidatureFlowProvider>
          </TooltipProvider>
        </ThemeProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}

export default App;
