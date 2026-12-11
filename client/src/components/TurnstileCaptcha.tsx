import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";

type TurnstileOptions = {
  sitekey: string;
  action: string;
  theme: "light" | "dark";
  execution: "render" | "execute";
  appearance: "always" | "execute";
  size: "normal" | "invisible";
  callback: (token: string) => void;
  "expired-callback": () => void;
  "error-callback": () => void;
};

type TurnstileApi = {
  render: (container: HTMLElement, options: TurnstileOptions) => string;
  remove: (widgetId: string) => void;
  reset: (widgetId?: string) => void;
  execute: (widgetId?: string) => void;
};

type PendingExecution = {
  resolve: (token: string) => void;
  reject: (error: Error) => void;
  timeoutId: ReturnType<typeof setTimeout>;
};

export type TurnstileCaptchaHandle = {
  execute: () => Promise<string>;
};

type TurnstileCaptchaProps = {
  siteKey: string | null;
  action: "candidature_submit" | "candidature_lookup";
  resetKey?: number;
  executeOnDemand?: boolean;
  onToken?: (token: string) => void;
  label?: string;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let scriptPromise: Promise<void> | null = null;
const noop = (_token: string) => undefined;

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

const TurnstileCaptcha = forwardRef<TurnstileCaptchaHandle, TurnstileCaptchaProps>(function TurnstileCaptcha({
  siteKey,
  action,
  resetKey = 0,
  executeOnDemand = false,
  onToken = noop,
  label = "Não sou robô",
}, ref) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const pendingRef = useRef<PendingExecution | null>(null);
  const onTokenRef = useRef(onToken);
  const [loadError, setLoadError] = useState(false);
  onTokenRef.current = onToken;

  const settlePending = useCallback((token?: string, error?: Error) => {
    const pending = pendingRef.current;
    if (!pending) return;
    clearTimeout(pending.timeoutId);
    pendingRef.current = null;
    if (token) pending.resolve(token);
    else pending.reject(error ?? new Error("A verificação anti-robô expirou. Tente novamente."));
  }, []);

  const execute = useCallback(() => {
    if (!executeOnDemand) return Promise.reject(new Error("Esta verificação não está configurada para execução automática."));
    const widgetId = widgetIdRef.current;
    const turnstile = window.turnstile;
    if (!widgetId || !turnstile) return Promise.reject(new Error("A verificação anti-robô ainda está a carregar. Tente novamente dentro de instantes."));
    if (pendingRef.current) return Promise.reject(new Error("A verificação anti-robô já está em curso."));

    return new Promise<string>((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        settlePending(undefined, new Error("A verificação demorou demasiado tempo. Tente novamente."));
      }, 120_000);
      pendingRef.current = { resolve, reject, timeoutId };
      try {
        turnstile.reset(widgetId);
        turnstile.execute(widgetId);
      } catch {
        settlePending(undefined, new Error("Não foi possível iniciar a verificação anti-robô. Tente novamente."));
      }
    });
  }, [executeOnDemand, settlePending]);

  useImperativeHandle(ref, () => ({ execute }), [execute]);

  useEffect(() => {
    let disposed = false;
    let widgetId: string | undefined;
    widgetIdRef.current = null;
    setLoadError(false);
    onTokenRef.current("");

    if (!siteKey || !containerRef.current) return () => { disposed = true; };

    void loadTurnstile()
      .then(() => {
        if (disposed || !containerRef.current || !window.turnstile) return;
        widgetId = window.turnstile.render(containerRef.current, {
          sitekey: siteKey,
          action,
          theme: "light",
          execution: executeOnDemand ? "execute" : "render",
          appearance: executeOnDemand ? "execute" : "always",
          size: executeOnDemand ? "invisible" : "normal",
          callback: (token) => {
            if (disposed) return;
            onTokenRef.current(token);
            settlePending(token);
          },
          "expired-callback": () => {
            if (!disposed) {
              onTokenRef.current("");
              settlePending(undefined, new Error("A verificação anti-robô expirou. Tente novamente."));
            }
          },
          "error-callback": () => {
            if (!disposed) {
              onTokenRef.current("");
              setLoadError(true);
              settlePending(undefined, new Error("A verificação anti-robô falhou. Tente novamente."));
            }
          },
        });
        widgetIdRef.current = widgetId;
      })
      .catch(() => { if (!disposed) setLoadError(true); });

    return () => {
      disposed = true;
      widgetIdRef.current = null;
      settlePending(undefined, new Error("A verificação foi reiniciada."));
      if (widgetId && window.turnstile) window.turnstile.remove(widgetId);
    };
  }, [siteKey, action, resetKey, executeOnDemand, settlePending]);

  return (
    <div className={`application-captcha${executeOnDemand ? " application-captcha--execute" : ""}`} aria-label="Verificação anti-robô">
      {siteKey ? <div ref={containerRef} /> : <p role="status">A verificação anti-robô não está disponível de momento.</p>}
      {loadError && <p role="alert">Não foi possível carregar a verificação anti-robô. Tente novamente mais tarde.</p>}
      <span className="application-captcha__label">{label}</span>
    </div>
  );
});

export default TurnstileCaptcha;
