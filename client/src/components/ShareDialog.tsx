import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, Download, ExternalLink, Share2, X } from "lucide-react";

export default function ShareDialog() {
  const [open, setOpen] = useState(false);
  const [qr, setQr] = useState("");
  const [copied, setCopied] = useState(false);
  const officialUrl = "https://lbgenios.online";

  useEffect(() => {
    if (!open) return;
    void QRCode.toDataURL(officialUrl, { width: 420, margin: 2, color: { dark: "#0a0a0a", light: "#ffffff" } }).then(setQr);
  }, [open]);

  const copyLink = async () => {
    try { await navigator.clipboard.writeText(officialUrl); setCopied(true); window.setTimeout(() => setCopied(false), 1800); }
    catch { window.prompt("Copie o endereço oficial do site:", officialUrl); }
  };
  const share = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: "LB Gênios Construção", text: "Conheça a LB Gênios Construção.", url: officialUrl }); }
      catch { /* o utilizador pode cancelar a folha de partilha sem erro visível */ }
      return;
    }
    await copyLink();
  };
  const downloadQr = () => { if (!qr) return; const link = document.createElement("a"); link.href = qr; link.download = "lb-genios-qr-code.png"; link.click(); };

  return (
    <>
      <button className="appearance-trigger" type="button" onClick={() => setOpen(true)} aria-label="Partilhar site"><Share2 size={15} aria-hidden="true" /> <span>Partilhar</span></button>
      {open && <div className="settings-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
        <section className="share-dialog settings-dialog" role="dialog" aria-modal="true" aria-labelledby="share-title">
          <div className="settings-dialog__header"><div><span className="eyebrow">LB Gênios</span><h2 id="share-title">Partilhar site</h2></div><button type="button" className="settings-close" onClick={() => setOpen(false)} aria-label="Fechar partilha"><X size={19} /></button></div>
          <p className="settings-dialog__intro">Partilhe o endereço oficial da LB Gênios ou apresente o código QR.</p>
          {qr && <img className="share-qr" src={qr} alt="Código QR para lbgenios.online" />}
          <code className="share-url">{officialUrl}</code>
          <div className="share-actions"><button type="button" className="button button--yellow" onClick={() => void share()}><ExternalLink size={16} /> Partilhar</button><button type="button" className="button button--blue" onClick={() => void copyLink()}><Copy size={16} /> {copied ? "Copiado" : "Copiar link"}</button><button type="button" className="button button--blue" onClick={downloadQr} disabled={!qr}><Download size={16} /> Descarregar PNG</button></div>
          {copied && <p className="share-feedback" role="status"><Check size={14} /> Link copiado para a área de transferência.</p>}
        </section>
      </div>}
    </>
  );
}
