import { useEffect, useRef, useState } from "react";
import { Palette, RotateCcw, X } from "lucide-react";
import { useTheme, type Theme } from "@/contexts/ThemeContext";
import { useLanguage } from "@/contexts/LanguageContext";

const MODES: Array<{ id: Theme; key: "classic" | "light" | "dark" | "custom" }> = [
  { id: "classic", key: "classic" },
  { id: "light", key: "light" },
  { id: "dark", key: "dark" },
  { id: "custom", key: "custom" },
];

export default function AppearanceSettings() {
  const { theme, setTheme, customColours, setCustomColours, resetCustomColours } = useTheme();
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKeyDown);
    dialogRef.current?.querySelector<HTMLElement>("button")?.focus();
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <button className="appearance-trigger" type="button" onClick={() => setOpen(true)} aria-label={t("appearance")}>
        <Palette size={15} aria-hidden="true" /> <span>{t("appearance")}</span>
      </button>
      {open && (
        <div className="settings-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
          <section className="settings-dialog" ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="appearance-title">
            <div className="settings-dialog__header">
              <div><span className="eyebrow">{t("appearance")}</span><h2 id="appearance-title">{t("appearanceTitle")}</h2></div>
              <button type="button" className="settings-close" onClick={() => setOpen(false)} aria-label={t("close")}><X size={19} /></button>
            </div>
            <p className="settings-dialog__intro">A escolha fica guardada neste dispositivo e aplica-se imediatamente, sem recarregar a página.</p>
            <div className="appearance-options" role="radiogroup" aria-label="Modo de aparência">
              {MODES.map((mode) => (
                <button key={mode.id} type="button" role="radio" aria-checked={theme === mode.id} className={`appearance-option ${theme === mode.id ? "is-active" : ""}`} onClick={() => setTheme(mode.id)}>
                  <span><strong>{t(mode.key)}</strong><small>{mode.id === "classic" ? "LB Gênios" : t(mode.key)}</small></span><i aria-hidden="true" />
                </button>
              ))}
            </div>
            {theme === "custom" && (
              <div className="custom-colours">
                <label>Fundo <input type="color" value={customColours.background} onChange={(event) => setCustomColours({ ...customColours, background: event.target.value })} /></label>
                <label>Texto <input type="color" value={customColours.foreground} onChange={(event) => setCustomColours({ ...customColours, foreground: event.target.value })} /></label>
                <label>Destaque <input type="color" value={customColours.accent} onChange={(event) => setCustomColours({ ...customColours, accent: event.target.value })} /></label>
                <button type="button" className="settings-reset" onClick={resetCustomColours}><RotateCcw size={14} /> Restaurar cores originais</button>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
