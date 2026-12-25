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
  { code: "pt-BR", label: "Português (Brasil)" },
  { code: "hi", label: "हिन्दी" },
  { code: "ja", label: "日本語" },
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
  },
  "pt-BR": {
    home: "Início", about: "Sobre nós", services: "Serviços", works: "Projetos", careers: "Candidaturas", news: "Notícias", quote: "Orçamento", contacts: "Contato", appearance: "Aparência", share: "Compartilhar", language: "Idioma", search: "Pesquisar", close: "Fechar", menuOpen: "Abrir menu", menuClose: "Fechar menu", back: "Voltar", languageIntro: "Escolha o idioma da interface.", appearanceTitle: "Aparência do site", classic: "Clássico", light: "Claro", dark: "Escuro", custom: "Personalizado", searchTitle: "Pesquisa no site", searchPlaceholder: "Pesquisar páginas, serviços e projetos", searchButton: "Pesquisar", footerContact: "Contato", footerNavigation: "Navegação", skip: "Pular"
  },
  hi: {
    home: "होम", about: "हमारे बारे में", services: "सेवाएं", works: "प्रोजेक्ट", careers: "करियर", news: "समाचार", quote: "कोटेशन", contacts: "संपर्क", appearance: "रूप", share: "साझा करें", language: "भाषा", search: "खोजें", close: "बंद करें", menuOpen: "मेनू खोलें", menuClose: "मेनू बंद करें", back: "वापस", languageIntro: "इंटरफेस की भाषा चुनें।", appearanceTitle: "साइट का रूप", classic: "क्लासिक", light: "हल्का", dark: "गहरा", custom: "कस्टम", searchTitle: "साइट खोजें", searchPlaceholder: "पेज, सेवाएं और प्रोजेक्ट खोजें", searchButton: "खोजें", footerContact: "संपर्क", footerNavigation: "नेविगेशन", skip: "छोड़ें"
  },
  ja: {
    home: "ホーム", about: "私たちについて", services: "サービス", works: "プロジェクト", careers: "採用情報", news: "ニュース", quote: "見積もり", contacts: "お問い合わせ", appearance: "表示", share: "共有", language: "言語", search: "検索", close: "閉じる", menuOpen: "メニューを開く", menuClose: "メニューを閉じる", back: "戻る", languageIntro: "インターフェースの言語を選択してください。", appearanceTitle: "サイトの表示", classic: "クラシック", light: "ライト", dark: "ダーク", custom: "カスタム", searchTitle: "サイト内検索", searchPlaceholder: "ページ、サービス、プロジェクトを検索", searchButton: "検索", footerContact: "お問い合わせ", footerNavigation: "ナビゲーション", skip: "スキップ"
  }
} as const;

const pageCopy = {
  "pt-AO": { headline: "Qualidade que se vê, em cada detalhe da sua obra.", subtitle: "Construção, reabilitação, acabamentos e manutenção em Luanda.", quote: "Pedir orçamento", proof: "Mais de 6 anos a construir com qualidade", slogan: "Viva a qualidade agora.", servicesTitle: "Soluções para cada fase da obra.", servicesIntro: "Construção, reabilitação, acabamentos e manutenção predial com acompanhamento próximo.", servicesAction: "Ver serviços", contactTitle: "Vamos falar da sua obra?", contactIntro: "Peça um orçamento ou fale directamente com a equipa.", metaTitle: "LB Gênios Construção | Engenharia, construção e manutenção em Luanda", metaDescription: "LB Gênios Construção: engenharia, construção, reabilitação, acabamentos e manutenção predial em Luanda." },
  en: { headline: "Quality you can see, in every detail of your project.", subtitle: "Construction, rehabilitation, finishing and building maintenance in Luanda.", quote: "Request a quote", proof: "Over 6 years building with quality", slogan: "Live quality now.", servicesTitle: "Solutions for every stage of the project.", servicesIntro: "Construction, rehabilitation, finishing and building maintenance with close support.", servicesAction: "View services", contactTitle: "Shall we discuss your project?", contactIntro: "Request a quote or speak directly with our team.", metaTitle: "LB Gênios Construction | Engineering and building in Luanda", metaDescription: "LB Gênios Construction provides engineering, construction, rehabilitation, finishing and building maintenance in Luanda." },
  fr: { headline: "Une qualité qui se voit, dans chaque détail de votre projet.", subtitle: "Construction, réhabilitation, finitions et maintenance des bâtiments à Luanda.", quote: "Demander un devis", proof: "Plus de 6 ans à construire avec qualité", slogan: "Vivez la qualité maintenant.", servicesTitle: "Des solutions pour chaque étape du projet.", servicesIntro: "Construction, réhabilitation, finitions et maintenance des bâtiments avec un suivi attentif.", servicesAction: "Voir les services", contactTitle: "Parlons de votre projet.", contactIntro: "Demandez un devis ou contactez directement notre équipe.", metaTitle: "LB Gênios Construction | Ingénierie et construction à Luanda", metaDescription: "LB Gênios Construction: ingénierie, construction, réhabilitation, finitions et maintenance des bâtiments à Luanda." },
  es: { headline: "Calidad que se ve, en cada detalle de su obra.", subtitle: "Construcción, rehabilitación, acabados y mantenimiento de edificios en Luanda.", quote: "Pedir presupuesto", proof: "Más de 6 años construyendo con calidad", slogan: "Viva la calidad ahora.", servicesTitle: "Soluciones para cada fase de la obra.", servicesIntro: "Construcción, rehabilitación, acabados y mantenimiento con seguimiento cercano.", servicesAction: "Ver servicios", contactTitle: "¿Hablamos de su obra?", contactIntro: "Solicite un presupuesto o hable directamente con el equipo.", metaTitle: "LB Gênios Construcción | Ingeniería y construcción en Luanda", metaDescription: "LB Gênios Construcción: ingeniería, construcción, rehabilitación, acabados y mantenimiento en Luanda." },
  de: { headline: "Qualität, die man sieht – in jedem Detail Ihres Bauvorhabens.", subtitle: "Bau, Sanierung, Ausbau und Gebäudewartung in Luanda.", quote: "Angebot anfordern", proof: "Seit über 6 Jahren bauen wir Qualität", slogan: "Qualität jetzt erleben.", servicesTitle: "Lösungen für jede Bauphase.", servicesIntro: "Bau, Sanierung, Ausbau und Gebäudewartung mit persönlicher Begleitung.", servicesAction: "Leistungen ansehen", contactTitle: "Sprechen wir über Ihr Bauvorhaben?", contactIntro: "Fordern Sie ein Angebot an oder sprechen Sie direkt mit unserem Team.", metaTitle: "LB Gênios Construction | Engineering und Bau in Luanda", metaDescription: "LB Gênios Construction: Engineering, Bau, Sanierung, Ausbau und Gebäudewartung in Luanda." },
  it: { headline: "Qualità che si vede, in ogni dettaglio del vostro progetto.", subtitle: "Costruzione, riqualificazione, finiture e manutenzione edilizia a Luanda.", quote: "Richiedi un preventivo", proof: "Oltre 6 anni di costruzione di qualità", slogan: "Vivi la qualità, adesso.", servicesTitle: "Soluzioni per ogni fase del progetto.", servicesIntro: "Costruzione, riqualificazione, finiture e manutenzione edilizia con assistenza diretta.", servicesAction: "Vedi i servizi", contactTitle: "Parliamo del vostro progetto?", contactIntro: "Richiedete un preventivo o parlate direttamente con il nostro team.", metaTitle: "LB Gênios Construction | Ingegneria e costruzioni a Luanda", metaDescription: "LB Gênios Construction: ingegneria, costruzione, riqualificazione, finiture e manutenzione edilizia a Luanda." },
  zh: { headline: "看得见的品质，体现在工程的每一个细节中。", subtitle: "在罗安达提供建筑、改造、装修和楼宇维护服务。", quote: "申请报价", proof: "超过6年，以品质持续建设", slogan: "现在就体验品质。", servicesTitle: "覆盖工程每个阶段的解决方案。", servicesIntro: "提供建筑、改造、装修和楼宇维护，并进行贴近客户的项目管理。", servicesAction: "查看服务", contactTitle: "让我们谈谈您的项目。", contactIntro: "申请报价或直接联系我们的团队。", metaTitle: "LB Gênios Construction | 罗安达工程与建筑", metaDescription: "LB Gênios Construction 在罗安达提供工程、建筑、改造、装修和楼宇维护服务。" },
  ar: { headline: "جودة تُرى في كل تفصيل من مشروعكم.", subtitle: "البناء وإعادة التأهيل والتشطيبات وصيانة المباني في لواندا.", quote: "طلب عرض سعر", proof: "أكثر من 6 سنوات من البناء بجودة", slogan: "عِش الجودة الآن.", servicesTitle: "حلول لكل مرحلة من مراحل المشروع.", servicesIntro: "البناء وإعادة التأهيل والتشطيبات وصيانة المباني مع متابعة قريبة.", servicesAction: "عرض الخدمات", contactTitle: "لنتحدث عن مشروعكم.", contactIntro: "اطلبوا عرض سعر أو تواصلوا مباشرة مع فريقنا.", metaTitle: "LB Gênios Construction | الهندسة والبناء في لواندا", metaDescription: "تقدم LB Gênios Construction خدمات الهندسة والبناء وإعادة التأهيل والتشطيبات وصيانة المباني في لواندا." },
  sw: { headline: "Ubora unaoonekana, katika kila undani wa mradi wako.", subtitle: "Ujenzi, ukarabati, finishing na matengenezo ya majengo Luanda.", quote: "Omba bei", proof: "Zaidi ya miaka 6 tukijenga kwa ubora", slogan: "Ishi ubora sasa.", servicesTitle: "Suluhisho kwa kila hatua ya mradi.", servicesIntro: "Ujenzi, ukarabati, finishing na matengenezo ya majengo kwa ufuatiliaji wa karibu.", servicesAction: "Tazama huduma", contactTitle: "Tuzungumzie mradi wako?", contactIntro: "Omba bei au zungumza moja kwa moja na timu yetu.", metaTitle: "LB Gênios Construction | Uhandisi na ujenzi Luanda", metaDescription: "LB Gênios Construction hutoa uhandisi, ujenzi, ukarabati, finishing na matengenezo ya majengo Luanda." },
  ru: { headline: "Качество, которое видно в каждой детали вашего объекта.", subtitle: "Строительство, реконструкция, отделка и обслуживание зданий в Луанда.", quote: "Запросить смету", proof: "Более 6 лет строим качественно", slogan: "Живите качеством сейчас.", servicesTitle: "Решения для каждого этапа проекта.", servicesIntro: "Строительство, реконструкция, отделка и обслуживание зданий с внимательным сопровождением.", servicesAction: "Смотреть услуги", contactTitle: "Обсудим ваш проект?", contactIntro: "Запросите смету или свяжитесь с нашей командой напрямую.", metaTitle: "LB Gênios Construction | Инженерия и строительство в Луанда", metaDescription: "LB Gênios Construction: инженерия, строительство, реконструкция, отделка и обслуживание зданий в Луанда." },
  "pt-BR": { headline: "Qualidade que se vê, em cada detalhe da sua obra.", subtitle: "Construção, reabilitação, acabamentos e manutenção em Luanda.", quote: "Pedir orçamento", proof: "Mais de 6 anos a construir com qualidade", slogan: "Viva a qualidade agora.", servicesTitle: "Soluções para cada fase da obra.", servicesIntro: "Construção, reabilitação, acabamentos e manutenção predial com acompanhamento próximo.", servicesAction: "Ver serviços", contactTitle: "Vamos falar da sua obra?", contactIntro: "Peça um orçamento ou fale directamente com a equipa.", metaTitle: "LB Gênios Construção | Engenharia e construção em Luanda", metaDescription: "LB Gênios Construção: engenharia, construção, reabilitação, acabamentos e manutenção predial em Luanda." },
  hi: { headline: "आपके प्रोजेक्ट की हर बारीकी में दिखने वाली गुणवत्ता।", subtitle: "लुआंडा में निर्माण, पुनर्वास, फिनिशिंग और भवन रखरखाव।", quote: "कोटेशन मांगें", proof: "गुणवत्ता के साथ निर्माण के 6 से अधिक वर्ष", slogan: "आज ही गुणवत्ता का अनुभव करें।", servicesTitle: "प्रोजेक्ट के हर चरण के लिए समाधान।", servicesIntro: "निर्माण, पुनर्वास, फिनिशिंग और भवन रखरखाव के लिए करीबी सहयोग।", servicesAction: "सेवाएं देखें", contactTitle: "अपने प्रोजेक्ट पर बात करें?", contactIntro: "कोटेशन मांगें या हमारी टीम से सीधे बात करें।", metaTitle: "LB Gênios Construction | लुआंडा में इंजीनियरिंग और निर्माण", metaDescription: "LB Gênios Construction लुआंडा में इंजीनियरिंग, निर्माण, पुनर्वास, फिनिशिंग और भवन रखरखाव सेवाएं प्रदान करती है।" },
  ja: { headline: "品質は、建物の細部に表れます。", subtitle: "ルアンダで建設、改修、仕上げ、建物メンテナンスを提供します。", quote: "見積もりを依頼", proof: "品質を大切にした6年以上の実績", slogan: "今、品質を体験してください。", servicesTitle: "工事の各段階に対応するソリューション。", servicesIntro: "建設、改修、仕上げ、建物メンテナンスを丁寧にサポートします。", servicesAction: "サービスを見る", contactTitle: "プロジェクトについて話しませんか？", contactIntro: "見積もりを依頼するか、チームに直接ご相談ください。", metaTitle: "LB Gênios Construction | ルアンダのエンジニアリングと建設", metaDescription: "LB Gênios Constructionは、ルアンダでエンジニアリング、建設、改修、仕上げ、建物メンテナンスを提供します。" },
} as const;
type PageCopyKey = keyof typeof pageCopy["pt-AO"];

interface LanguageContextValue { language: LanguageCode; setLanguage: (language: LanguageCode) => void; t: (key: TranslationKey) => string; tc: (key: PageCopyKey) => string; }
const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<LanguageCode>(() => {
    try { return (localStorage.getItem("lb-language") as LanguageCode) || "pt-AO"; } catch { return "pt-AO"; }
  });
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
    document.title = pageCopy[language].metaTitle;
    const description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (description) description.content = pageCopy[language].metaDescription;
    try { localStorage.setItem("lb-language", language); } catch { /* armazenamento opcional */ }
  }, [language]);
  const value = useMemo(() => ({ language, setLanguage, t: (key: TranslationKey) => translations[language][key], tc: (key: PageCopyKey) => pageCopy[language][key] }), [language]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used within LanguageProvider");
  return context;
}

export type { PageCopyKey, TranslationKey };
