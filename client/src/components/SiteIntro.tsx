import { useEffect, useState } from "react";

export default function SiteIntro() {
  const [visible, setVisible] = useState(() => {
    try { return !sessionStorage.getItem("lb-intro-seen"); } catch { return false; }
  });

  useEffect(() => {
    if (!visible) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timeout = window.setTimeout(() => {
      setVisible(false);
      try { sessionStorage.setItem("lb-intro-seen", "1"); } catch { /* armazenamento opcional */ }
    }, reduced ? 120 : 1800);
    return () => window.clearTimeout(timeout);
  }, [visible]);

  if (!visible) return null;
  const skip = () => {
    setVisible(false);
    try { sessionStorage.setItem("lb-intro-seen", "1"); } catch { /* armazenamento opcional */ }
  };
  return <div className="site-intro" role="status" aria-label="A preparar o site"><span className="site-intro__mark"><i /><i /></span><button type="button" onClick={skip}>Saltar</button></div>;
}
