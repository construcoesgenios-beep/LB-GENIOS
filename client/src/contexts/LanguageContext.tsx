import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export const LANGUAGES = [
  { code: "pt-AO", label: "Português (Angola)" },
  { code: "en", label: "English" },
  { code: "fr", label: "Français" },
  { code: "es", label: "Español" },
  { code: "de", label: "Deutsch" },
  { code: "it", label: "Italiano" },
  { code: "zh", label: "中文" },
  { code: "ar", label: "العربية" },
  { code: "sw", label: "Kiswahili" },
  { code: "ru", label: "Русский" },
] as const;

export type LanguageCode = (typeof LANGUAGES)[number]["code"];
type TranslationKey = keyof typeof translations["pt-AO"];

const translations = {
  "pt-AO": {
    home: "Início", about: "Sobre Nós", services: "Serviços", works: "Obras", careers: "Candidaturas", news: "Notícias", quote: "Orçamento", contacts: "Contactos", appearance: "Aparência", share: "Partilhar", language: "Idioma", search: "Pesquisar", close: "Fechar", menuOpen: "Abrir menu", menuClose: "Fechar menu", back: "Voltar", languageIntro: "Escolha o idioma da interface.", appearanceTitle: "Aparência do site", classic: "Clássico", light: "Claro", dark: "Escuro", custom: "Personalizado", searchTitle: "Pesquisa no site", searchPlaceholder: "Pesquisar páginas, serviços e obras", searchButton: "Pesquisar", footerContact: "Contactar", footerNavigation: "Navegação", skip: "Saltar"
  },
  en: {
    home: "Home", about: "About us", services: "Services", works: "Projects", careers: "Careers", news: "News", quote: "Quote", contacts: "Contact", appearance: "Appearance", share: "Share", language: "Language", search: "Search", close: "Close", menuOpen: "Open menu", menuClose: "Close menu", back: "Back", languageIntro: "Choose the interface language.", appearanceTitle: "Site appearance", classic: "Classic", light: "Light", dark: "Dark", custom: "Custom", searchTitle: "Search the site", searchPlaceholder: "Search pages, services and projects", searchButton: "Search", footerContact: "Contact", footerNavigation: "Navigation", skip: "Skip"
  },
  fr: {
    home: "Accueil", about: "À propos", services: "Services", works: "Projets", careers: "Candidatures", news: "Actualités", quote: "Devis", contacts: "Contact", appearance: "Apparence", share: "Partager", language: "Langue", search: "Rechercher", close: "Fermer", menuOpen: "Ouvrir le menu", menuClose: "Fermer le menu", back: "Retour", languageIntro: "Choisissez la langue de l’interface.", appearanceTitle: "Apparence du site", classic: "Classique", light: "Clair", dark: "Sombre", custom: "Personnalisé", searchTitle: "Recherche sur le site", searchPlaceholder: "Rechercher des pages, services et projets", searchButton: "Rechercher", footerContact: "Contact", footerNavigation: "Navigation", skip: "Passer"
  },
  es: {
    home: "Inicio", about: "Sobre nosotros", services: "Servicios", works: "Obras", careers: "Candidaturas", news: "Noticias", quote: "Presupuesto", contacts: "Contactos", appearance: "Apariencia", share: "Compartir", language: "Idioma", search: "Buscar", close: "Cerrar", menuOpen: "Abrir menú", menuClose: "Cerrar menú", back: "Volver", languageIntro: "Elige el idioma de la interfaz.", appearanceTitle: "Apariencia del sitio", classic: "Clásico", light: "Claro", dark: "Oscuro", custom: "Personalizado", searchTitle: "Buscar en el sitio", searchPlaceholder: "Buscar páginas, servicios y obras", searchButton: "Buscar", footerContact: "Contacto", footerNavigation: "Navegación", skip: "Saltar"
  },
  de: {
    home: "Startseite", about: "Über uns", services: "Leistungen", works: "Projekte", careers: "Bewerbungen", news: "Nachrichten", quote: "Angebot", contacts: "Kontakt", appearance: "Darstellung", share: "Teilen", language: "Sprache", search: "Suche", close: "Schließen", menuOpen: "Menü öffnen", menuClose: "Menü schließen", back: "Zurück", languageIntro: "Wählen Sie die Sprache der Oberfläche.", appearanceTitle: "Darstellung der Website", classic: "Klassisch", light: "Hell", dark: "Dunkel", custom: "Individuell", searchTitle: "Website durchsuchen", searchPlaceholder: "Seiten, Leistungen und Projekte suchen", searchButton: "Suchen", footerContact: "Kontakt", footerNavigation: "Navigation", skip: "Überspringen"
  },
  it: {
    home: "Inizio", about: "Chi siamo", services: "Servizi", works: "Opere", careers: "Candidature", news: "Notizie", quote: "Preventivo", contacts: "Contatti", appearance: "Aspetto", share: "Condividi", language: "Lingua", search: "Cerca", close: "Chiudi", menuOpen: "Apri menu", menuClose: "Chiudi menu", back: "Indietro", languageIntro: "Scegli la lingua dell’interfaccia.", appearanceTitle: "Aspetto del sito", classic: "Classico", light: "Chiaro", dark: "Scuro", custom: "Personalizzato", searchTitle: "Cerca nel sito", searchPlaceholder: "Cerca pagine, servizi e opere", searchButton: "Cerca", footerContact: "Contatti", footerNavigation: "Navigazione", skip: "Salta"
  },
  zh: {
    home: "首页", about: "关于我们", services: "服务", works: "项目", careers: "招聘", news: "新闻", quote: "报价", contacts: "联系", appearance: "外观", share: "分享", language: "语言", search: "搜索", close: "关闭", menuOpen: "打开菜单", menuClose: "关闭菜单", back: "返回", languageIntro: "选择界面语言。", appearanceTitle: "网站外观", classic: "经典", light: "浅色", dark: "深色", custom: "自定义", searchTitle: "搜索网站", searchPlaceholder: "搜索页面、服务和项目", searchButton: "搜索", footerContact: "联系", footerNavigation: "导航", skip: "跳过"
  },
  ar: {
    home: "الرئيسية", about: "من نحن", services: "الخدمات", works: "المشاريع", careers: "الترشحات", news: "الأخبار", quote: "عرض سعر", contacts: "اتصل بنا", appearance: "المظهر", share: "مشاركة", language: "اللغة", search: "بحث", close: "إغلاق", menuOpen: "فتح القائمة", menuClose: "إغلاق القائمة", back: "رجوع", languageIntro: "اختر لغة الواجهة.", appearanceTitle: "مظهر الموقع", classic: "كلاسيكي", light: "فاتح", dark: "داكن", custom: "مخصص", searchTitle: "البحث في الموقع", searchPlaceholder: "ابحث في الصفحات والخدمات والمشاريع", searchButton: "بحث", footerContact: "اتصل بنا", footerNavigation: "التنقل", skip: "تخطي"
  },
  sw: {
    home: "Mwanzo", about: "Kuhusu sisi", services: "Huduma", works: "Miradi", careers: "Maombi", news: "Habari", quote: "Bei", contacts: "Mawasiliano", appearance: "Mwonekano", share: "Shiriki", language: "Lugha", search: "Tafuta", close: "Funga", menuOpen: "Fungua menyu", menuClose: "Funga menyu", back: "Rudi", languageIntro: "Chagua lugha ya kiolesura.", appearanceTitle: "Mwonekano wa tovuti", classic: "Kawaida", light: "Angavu", dark: "Giza", custom: "Maalum", searchTitle: "Tafuta kwenye tovuti", searchPlaceholder: "Tafuta kurasa, huduma na miradi", searchButton: "Tafuta", footerContact: "Wasiliana", footerNavigation: "Urambazaji", skip: "Ruka"
  },
  ru: {
    home: "Главная", about: "О компании", services: "Услуги", works: "Проекты", careers: "Вакансии", news: "Новости", quote: "Смета", contacts: "Контакты", appearance: "Вид", share: "Поделиться", language: "Язык", search: "Поиск", close: "Закрыть", menuOpen: "Открыть меню", menuClose: "Закрыть меню", back: "Назад", languageIntro: "Выберите язык интерфейса.", appearanceTitle: "Вид сайта", classic: "Классический", light: "Светлый", dark: "Тёмный", custom: "Настроить", searchTitle: "Поиск по сайту", searchPlaceholder: "Искать страницы, услуги и проекты", searchButton: "Найти", footerContact: "Контакты", footerNavigation: "Навигация", skip: "Пропустить"
  }
} as const;

interface LanguageContextValue { language: LanguageCode; setLanguage: (language: LanguageCode) => void; t: (key: TranslationKey) => string; }
const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<LanguageCode>(() => {
    try { return (localStorage.getItem("lb-language") as LanguageCode) || "pt-AO"; } catch { return "pt-AO"; }
  });
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
    try { localStorage.setItem("lb-language", language); } catch { /* armazenamento opcional */ }
  }, [language]);
  const value = useMemo(() => ({ language, setLanguage, t: (key: TranslationKey) => translations[language][key] }), [language]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used within LanguageProvider");
  return context;
}

export type { TranslationKey };
