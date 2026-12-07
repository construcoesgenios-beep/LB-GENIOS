import { useEffect, useRef, useState } from "react";
import {
  getDocument,
  GlobalWorkerOptions,
  type PDFDocumentProxy,
  type PDFPageProxy,
} from "pdfjs-dist/legacy/build/pdf.mjs";
import pdfWorkerUrl from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";
import BackButton from "@/components/BackButton";
import { PORTFOLIO } from "@/lib/siteData";

GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

function PortfolioPageCanvas({ documentProxy, pageNumber }: { documentProxy: PDFDocumentProxy; pageNumber: number }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let cancelled = false;
    let page: PDFPageProxy | null = null;
    let renderTask: ReturnType<PDFPageProxy["render"]> | null = null;

    const renderPage = async () => {
      page = await documentProxy.getPage(pageNumber);
      if (cancelled || !hostRef.current || !canvasRef.current) return;

      const baseViewport = page.getViewport({ scale: 1 });
      const availableWidth = Math.max(240, hostRef.current.clientWidth - 20);
      const scale = Math.min(availableWidth / baseViewport.width, 1.8);
      const viewport = page.getViewport({ scale });
      const outputScale = Math.min(window.devicePixelRatio || 1, 2);
      const canvas = canvasRef.current;
      const context = canvas.getContext("2d");
      if (!context) return;

      canvas.width = Math.floor(viewport.width * outputScale);
      canvas.height = Math.floor(viewport.height * outputScale);
      canvas.style.width = `${viewport.width}px`;
      canvas.style.height = `${viewport.height}px`;

      renderTask = page.render({
        canvas,
        canvasContext: context,
        viewport,
        transform: outputScale === 1 ? undefined : [outputScale, 0, 0, outputScale, 0, 0],
      });
      await renderTask.promise;
    };

    void renderPage().catch((error: unknown) => {
      if (!cancelled) console.error(`[Portfolio] Falha ao renderizar a página ${pageNumber}:`, error);
    });

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [documentProxy, pageNumber]);

  return (
    <div className="portfolio-reader__page" ref={hostRef}>
      <canvas ref={canvasRef} role="img" aria-label={`Página ${pageNumber} do Portfólio LB Gênios`} />
    </div>
  );
}

export default function PortfolioViewerPage() {
  const [documentProxy, setDocumentProxy] = useState<PDFDocumentProxy | null>(null);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    document.title = "Portfólio LB Gênios | Visualização";
    let cancelled = false;
    const loadingTask = getDocument({ url: PORTFOLIO.pdf });

    loadingTask.promise.then((loadedDocument) => {
      if (cancelled) {
        void loadingTask.destroy();
        return;
      }
      setDocumentProxy(loadedDocument);
    }).catch((error: unknown) => {
      if (!cancelled) {
        console.error("[Portfolio] Falha ao abrir o PDF:", error);
        setHasError(true);
      }
    });

    return () => {
      cancelled = true;
      void loadingTask.destroy();
      document.title = "LB Gênios | Engenharia e Construção";
    };
  }, []);

  return (
    <>
      <div className="portfolio-reader__toolbar"><BackButton returnTo={new URLSearchParams(window.location.search).get("from")} /></div>
      <main className="portfolio-reader" aria-label="Visualização do Portfólio LB Gênios">
        {hasError ? (
          <p className="portfolio-reader__status" role="alert">Não foi possível abrir o Portfólio neste momento.</p>
        ) : documentProxy ? (
          Array.from({ length: documentProxy.numPages }, (_, index) => (
            <PortfolioPageCanvas key={index + 1} documentProxy={documentProxy} pageNumber={index + 1} />
          ))
        ) : (
          <p className="portfolio-reader__status" role="status">A preparar a visualização…</p>
        )}
      </main>
    </>
  );
}
