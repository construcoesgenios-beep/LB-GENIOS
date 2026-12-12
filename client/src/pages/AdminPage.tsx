import { useEffect, useState } from "react";
import { startLogin } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { ArrowUpRight, BriefcaseBusiness, ClipboardList, FileText, LayoutDashboard, LogOut, Search, ShieldCheck, UserRound, Users } from "lucide-react";
import { toast } from "sonner";

const STATUS_LABELS: Record<string, string> = {
  pendente: "Novo",
  em_analise: "A analisar",
  aprovado: "Aprovado",
  reprovado: "Reprovado",
};

function setNoIndex() {
  const previousTitle = document.title;
  const existingRobots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
  const previousRobots = existingRobots?.content;
  document.title = "Área reservada | LB Gênios";
  let robots = existingRobots;
  if (!robots) {
    robots = document.createElement("meta");
    robots.name = "robots";
    document.head.appendChild(robots);
  }
  robots.content = "noindex, nofollow, noarchive";
  return () => {
    document.title = previousTitle;
    if (previousRobots === undefined) robots?.remove();
    else if (robots) robots.content = previousRobots;
  };
}

export default function AdminPage() {
  const isVercelAlias = typeof window !== "undefined" && window.location.hostname.endsWith(".vercel.app");
  useEffect(() => {
    const restoreHead = setNoIndex();
    if (window.location.hostname.endsWith(".vercel.app")) {
      window.location.replace(`https://lbgenios.online${window.location.pathname}${window.location.search}${window.location.hash}`);
    }
    return restoreHead;
  }, []);
  const { user, loading, logout } = useAuth();
  const [section, setSection] = useState<"overview" | "candidaturas" | "orcamentos">("overview");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const isAdmin = user?.role === "admin";
  const utils = trpc.useUtils();
  const overview = trpc.admin.overview.useQuery(undefined, { enabled: isAdmin, retry: false });
  const candidaturas = trpc.admin.candidaturas.useQuery({ search: search || undefined, status: status || undefined }, { enabled: isAdmin && section === "candidaturas", retry: false });
  const leads = trpc.admin.pedidosOrcamento.useQuery({ search: search || undefined }, { enabled: isAdmin && section === "orcamentos", retry: false });
  const updateStatus = trpc.admin.updateCandidaturaStatus.useMutation({
    onSuccess: async () => { toast.success("Estado da candidatura actualizado."); await utils.admin.candidaturas.invalidate(); await utils.admin.overview.invalidate(); },
    onError: () => toast.error("Não foi possível actualizar o estado."),
  });

  if (isVercelAlias) return <main className="admin-gate"><div className="admin-gate__mark">LB</div><p>A abrir a área de administração em lbgenios.online…</p></main>;
  if (loading) return <main className="admin-gate"><div className="admin-gate__mark">LB</div><p>A verificar o acesso…</p></main>;
  if (!user) return <main className="admin-gate"><div className="admin-gate__mark">LB</div><span className="admin-eyebrow">ÁREA RESERVADA</span><h1>Painel administrativo</h1><p>Inicie sessão com a conta de administrador autorizada para continuar.</p><button className="admin-primary" onClick={startLogin}>Entrar com conta autorizada <ArrowUpRight size={17}/></button><a className="admin-back" href="/">Voltar ao site</a></main>;
  if (!isAdmin) return <main className="admin-gate"><div className="admin-gate__mark">LB</div><ShieldCheck size={28}/><h1>Acesso não autorizado</h1><p>Esta conta não tem permissões de administração.</p><button className="admin-secondary" onClick={() => void logout()}>Sair <LogOut size={16}/></button><a className="admin-back" href="/">Voltar ao site</a></main>;

  const nav = [
    { id: "overview" as const, label: "Visão geral", icon: LayoutDashboard },
    { id: "candidaturas" as const, label: "Candidaturas", icon: Users },
    { id: "orcamentos" as const, label: "Pedidos de orçamento", icon: ClipboardList },
  ];

  return <div className="admin-shell">
    <aside className="admin-sidebar">
      <a href="/" className="admin-brand"><span>LB</span><strong>GÊNIOS <small>ADMINISTRAÇÃO</small></strong></a>
      <nav aria-label="Navegação administrativa">{nav.map(item => <button key={item.id} className={section === item.id ? "is-active" : ""} onClick={() => { setSection(item.id); setSearch(""); setStatus(""); }}><item.icon size={18}/>{item.label}</button>)}</nav>
      <div className="admin-sidebar__bottom"><div className="admin-account"><UserRound size={18}/><span>{user.name || user.email || "Administrador"}</span></div><button className="admin-logout" onClick={() => void logout()}><LogOut size={17}/> Sair</button><a href="/" className="admin-site-link">Ver site público <ArrowUpRight size={14}/></a></div>
    </aside>

    <main className="admin-main">
      <header className="admin-topbar"><div><span className="admin-eyebrow">LB GÊNIOS · ÁREA RESERVADA</span><h1>{nav.find(item => item.id === section)?.label}</h1></div><span className="admin-secure"><ShieldCheck size={15}/> Sessão protegida</span></header>

      {section === "overview" && <section>
        <p className="admin-intro">Resumo baseado em dados reais. As contagens de pedidos e candidaturas são calculadas nos até 100 registos mais recentes carregados; não existem dados de vendas ou pagamentos nesta plataforma.</p>
        {overview.isLoading ? <p className="admin-state">A carregar dados…</p> : overview.error ? <p className="admin-error">Não foi possível carregar o resumo. Confirme a configuração da base de dados e do Supabase.</p> : <div className="admin-stats">
          <article><span>Pedidos recebidos hoje</span><strong>{overview.data?.newLeadsToday ?? 0}</strong><small>Pedidos de orçamento e visitas</small></article>
          <article><span>Candidaturas hoje</span><strong>{overview.data?.newCandidaturasToday ?? 0}</strong><small>Submissões com verificação</small></article>
          <article><span>Candidaturas por analisar</span><strong>{overview.data?.pendingCandidaturas ?? 0}</strong><small>Entre os 100 registos mais recentes</small></article>
          <article><span>Pedidos recentes carregados</span><strong>{overview.data?.totalRequests ?? 0}</strong><small>{overview.data?.leadsAvailable ? "Máximo de 100 registos" : "Base de dados indisponível"}</small></article>
        </div>}
        <div className="admin-note"><BriefcaseBusiness size={19}/><p><strong>Âmbito actual</strong><br/>A LB Gênios não tem catálogo de produtos, checkout ou registos de vendas pagas ligados ao site. Por isso, o painel mostra pedidos de orçamento e candidaturas reais, sem inventar métricas comerciais.</p></div>
      </section>}

      {section === "candidaturas" && <section>
        <p className="admin-intro">Dados pessoais e documentos são consultados apenas por administradores autenticados. Os links dos ficheiros expiram após 10 minutos.</p>
        <div className="admin-filters"><label><Search size={16}/><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Pesquisar nome, email ou telefone"/></label><select value={status} onChange={event => setStatus(event.target.value)} aria-label="Filtrar por estado"><option value="">Todos os estados</option><option value="pendente">Novo</option><option value="em_analise">A analisar</option><option value="aprovado">Aprovado</option><option value="reprovado">Reprovado</option></select></div>
        {candidaturas.isLoading ? <p className="admin-state">A carregar candidaturas…</p> : candidaturas.error ? <p className="admin-error">Não foi possível carregar candidaturas. Confirme as variáveis privadas do Supabase no servidor.</p> : candidaturas.data?.length ? <div className="admin-list">{candidaturas.data.map((item: any) => <article className="admin-record" key={String(item.id)}>
          <div className="admin-record__person">{item.fotoUrl ? <img src={item.fotoUrl} alt="Fotografia do candidato"/> : <div className="admin-avatar"><UserRound size={20}/></div>}<div><h2>{String(item.nome)}</h2><p>{String(item.area)} · {new Date(String(item.created_at)).toLocaleString("pt-PT", { timeZone: "Africa/Luanda" })}</p></div></div>
          <div className="admin-record__details"><a href={`mailto:${String(item.email)}`}>{String(item.email)}</a><a href={`tel:${String(item.telefone)}`}>{String(item.telefone)}</a>{item.mensagem ? <p>{String(item.mensagem)}</p> : null}</div>
          <div className="admin-record__actions"><div className="admin-docs">{item.curriculoUrl ? <a href={String(item.curriculoUrl)} target="_blank" rel="noreferrer"><FileText size={15}/> Ver CV PDF <ArrowUpRight size={13}/></a> : <span>Sem CV associado</span>}{item.fotoUrl ? <a href={String(item.fotoUrl)} target="_blank" rel="noreferrer"><UserRound size={15}/> Ver fotografia <ArrowUpRight size={13}/></a> : null}</div><label>Estado<select value={String(item.status)} disabled={updateStatus.isPending} onChange={event => updateStatus.mutate({ id: String(item.id), status: event.target.value as "pendente" | "em_analise" | "aprovado" | "reprovado" })}>{Object.entries(STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label></div>
        </article>)}</div> : <p className="admin-state">Ainda não há candidaturas para mostrar.</p>}
      </section>}

      {section === "orcamentos" && <section>
        <p className="admin-intro">Pedidos de orçamento e visita recebidos pelos formulários existentes no site.</p>
        <div className="admin-filters"><label><Search size={16}/><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Pesquisar nome ou telefone"/></label></div>
        {leads.isLoading ? <p className="admin-state">A carregar pedidos…</p> : leads.error ? <p className="admin-error">Não foi possível carregar pedidos de orçamento.</p> : !leads.data?.available ? <p className="admin-state">A base de dados de pedidos não está configurada no ambiente de produção.</p> : leads.data.records.length ? <div className="admin-list">{leads.data.records.map((lead: any) => <article className="admin-record admin-record--lead" key={String(lead.id)}><div className="admin-record__person"><div className="admin-avatar"><ClipboardList size={19}/></div><div><h2>{String(lead.name)}</h2><p>{lead.requestType === "visit" ? "Pedido de visita" : "Pedido de orçamento"} · {new Date(lead.createdAt).toLocaleString("pt-PT", { timeZone: "Africa/Luanda" })}</p></div></div><div className="admin-record__details"><a href={`tel:${String(lead.contact)}`}>{String(lead.contact)}</a>{lead.projectType ? <p>Obra: {String(lead.projectType)}</p> : null}{lead.location ? <p>Local: {String(lead.location)}</p> : null}{lead.summary ? <p>{String(lead.summary)}</p> : lead.reason ? <p>{String(lead.reason)}</p> : null}</div></article>)}</div> : <p className="admin-state">Ainda não há pedidos de orçamento para mostrar.</p>}
      </section>}
    </main>
  </div>;
}
