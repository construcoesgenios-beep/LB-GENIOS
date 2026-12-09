import { useEffect, useRef, useState } from "react";

type TurnstileOptions = {
  sitekey: string;
  action: string;
  theme: "light" | "dark";
  callback: (token: string) => void;
  "expired-callback": () => void;
  "error-callback": () => void;
};

type TurnstileApi = {
  render: (container: HTMLElement, options: TurnstileOptions) => string;
  remove: (widgetId: string) => void;
  reset: (widgetId?: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let scriptPromise: Promise<void> | null = null;

function loadTurnstile(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("Não foi possível carregar a verificação anti-robô."));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

export default function TurnstileCaptcha({
  siteKey,
  action,
  resetKey = 0,
  onToken,
}: {
  siteKey: string | null;
  action: "candidature_submit" | "candidature_lookup";
  resetKey?: number;
  onToken: (token: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let disposed = false;
    let widgetId: string | undefined;
    setLoadError(false);
    onToken("");

    if (!siteKey || !containerRef.current) return () => { disposed = true; };

    void loadTurnstile()
      .then(() => {
        if (disposed || !containerRef.current || !window.turnstile) return;
        widgetId = window.turnstile.render(containerRef.current, {
          sitekey: siteKey,
          action,
          theme: "light",
          callback: (token) => { if (!disposed) onToken(token); },
          "expired-callback": () => { if (!disposed) onToken(""); },
          "error-callback": () => { if (!disposed) { onToken(""); setLoadError(true); } },
        });
      })
      .catch(() => { if (!disposed) setLoadError(true); });

    return () => {
      disposed = true;
      if (widgetId && window.turnstile) window.turnstile.remove(widgetId);
    };
  }, [siteKey, action, resetKey, onToken]);

  return (
    <div className="application-captcha" aria-label="Verificação anti-robô">
      {siteKey ? <div ref={containerRef} /> : <p role="status">A verificação anti-robô não está disponível de momento.</p>}
      {loadError && <p role="alert">Não foi possível carregar a verificação anti-robô. Tente novamente mais tarde.</p>}
      <span className="application-captcha__label">Não sou robô</span>
    </div>
  );
}
