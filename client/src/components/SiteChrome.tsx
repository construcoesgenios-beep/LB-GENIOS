import { Mail, MessageCircle, Search, X } from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import BackButton from "@/components/BackButton";
import AppearanceSettings from "@/components/AppearanceSettings";
import ShareDialog from "@/components/ShareDialog";
import LanguageSelector from "@/components/LanguageSelector";
import { useLanguage } from "@/contexts/LanguageContext";
import { COMPANY, whatsappLink } from "@/lib/siteData";

const navigation = [
  { key: "home", href: "/" },
  { key: "about", href: "/sobre-nos" },
  { key: "services", href: "/servicos" },
  { key: "works", href: "/obras" },
  { key: "careers", href: "/candidaturas" },
  { key: "news", href: "/noticias" },
  { key: "quote", href: "/orcamento", cta: true },
  { key: "contacts", href: "/contactos" },
] as const;

function BrandMark({ small = false }: { small?: boolean }) {
  return (
    <span className={`brand-mark ${small ? "brand-mark--small" : ""}`}>
      <img src={COMPANY.logoUrl} alt="" />
    </span>
  );
}

export function SiteHeader({ hideWhatsApp = false }: { hideWhatsApp?: boolean }) {
  const { t } = useLanguage();
  const [location, setLocation] = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") { setMenuOpen(false); setSearchOpen(false); } };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    setMenuOpen(false);
    setSearchOpen(false);
    setLocation(`/pesquisa${search.trim() ? `?q=${encodeURIComponent(search.trim())}` : ""}`);
  };

  return (
    <header className="site-header">
      <div className="topline">
        <div className="container topline__inner">
          <span>{COMPANY.name} · Engenharia e construção civil</span>
          <div className="topline__contacts">
            <a href={`mailto:${COMPANY.email}`}><Mail size={14} />{COMPANY.email}</a>
            {!hideWhatsApp && <a href={whatsappLink()} target="_blank" rel="noreferrer"><MessageCircle size={14} />{COMPANY.whatsappLabel}</a>}
          </div>
        </div>
      </div>
      <div className="container nav-wrap">
        <div className="header-tools">
          <button className="header-search-button" type="button" onClick={() => setSearchOpen((open) => !open)} aria-label={searchOpen ? `${t("close")} ${t("search")}` : t("search")} aria-expanded={searchOpen}>
            {searchOpen ? <X size={17} /> : <Search size={17} />}
          </button>
          {searchOpen && <form className="header-search-form" onSubmit={submitSearch}><input autoFocus type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("search")} aria-label={t("search")} /><button type="submit" aria-label={t("search")}><Search size={15} /></button></form>}
        </div>
        <Link className="brand-link" href="/" aria-label={`${COMPANY.name}, início`} onClick={() => setMenuOpen(false)}>
          <BrandMark />
        </Link>
        <button
          type="button"
          className="mobile-menu-button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label={menuOpen ? t("menuClose") : t("menuOpen")}
          aria-expanded={menuOpen}
          aria-controls="main-navigation"
        >
          <span className={`mobile-menu-lines ${menuOpen ? "mobile-menu-lines--open" : ""}`} aria-hidden="true">
            <span className="mobile-menu-line" />
            <span className="mobile-menu-line" />
          </span>
        </button>
        <nav id="main-navigation" className={`site-nav ${menuOpen ? "site-nav--open" : ""}`} aria-label="Navegação principal">
          {navigation.map((item) => {
            const active = location === item.href || (item.href !== "/" && location.startsWith(`${item.href}/`));
            const className = ["cta" in item && item.cta ? "nav-contact" : "", active ? "is-active" : ""].filter(Boolean).join(" ");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={className}
                aria-current={active ? "page" : undefined}
                onClick={() => setMenuOpen(false)}
              >
                {t(item.key)}
              </Link>
            );
          })}
          <div className="nav-actions"><LanguageSelector /><AppearanceSettings /><ShareDialog /></div>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter({ hideWhatsApp = false }: { hideWhatsApp?: boolean }) {
  const { t } = useLanguage();
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div>
          <Link className="brand-link" href="/" aria-label={`${COMPANY.name}, início`}>
            <BrandMark small />
          </Link>
          <p className="footer-signature">Viva a qualidade agora.</p>
          <p className="footer-news-credit">Conteúdos noticiosos adaptados da <a href="https://commission.europa.eu/news/feed_en" target="_blank" rel="noopener noreferrer">Comissão Europeia</a> e do <a href="https://ec.europa.eu/eurostat/help/copyright-notice" target="_blank" rel="noopener noreferrer">Eurostat</a>, sob <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>. Tradução e resumo: LB Gênios; tradução não oficial e da responsabilidade do tradutor. O texto original prevalece; sem endosso institucional.</p>
        </div>
        <div className="footer-column">
          <span className="footer-label">{t("footerContact")}</span>
          {!hideWhatsApp && <a href={whatsappLink()} target="_blank" rel="noreferrer"><MessageCircle size={15} />{COMPANY.whatsappLabel}</a>}
          <a href={`mailto:${COMPANY.email}`}><Mail size={15} />{COMPANY.email}</a>
          <span className="footer-muted">{COMPANY.location}</span>
        </div>
        <div className="footer-column">
          <span className="footer-label">{t("footerNavigation")}</span>
          {navigation.map((item) => <Link key={item.href} href={item.href}>{t(item.key)}</Link>)}
        </div>
      </div>
      <div className="container footer-bottom">
        <span>{COMPANY.name} · Engenharia e construção civil</span>
        <span>© {new Date().getFullYear()} {COMPANY.name}</span>
      </div>
    </footer>
  );
}

export function SiteLayout({ children, className = "", hideWhatsApp = false, hideFooter = false }: { children: ReactNode; className?: string; hideWhatsApp?: boolean; hideFooter?: boolean }) {
  const [location] = useLocation();
  return (
    <div className={`site-shell ${className}`.trim()}>
      <SiteHeader hideWhatsApp={hideWhatsApp} />
      {location !== "/" && <div className="page-back-row"><div className="container page-back-row__inner"><BackButton /></div></div>}
      {children}
      {!hideFooter && <SiteFooter hideWhatsApp={hideWhatsApp} />}
    </div>
  );
}
