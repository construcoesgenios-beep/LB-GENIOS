const ORIGIN = "https://lbgenios.online";
const COOKIE = "lb_admin_session";
const SESSION_SECONDS = 8 * 60 * 60;
const BUCKET = "candidaturas-private";
const ALLOWED_STATUS = new Set(["pendente", "em_analise", "aprovado", "reprovado"]);
const REQUIRED_SECRETS = ["ADMIN_EMAIL", "ADMIN_PASSWORD", "SUPABASE_URL", "SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"];
const CONFIG_URL = "https://dash.cloudflare.com/7c21d566f8035ee2454fb5d8057d5820/workers/services/view/lb-genios-admin/production/settings";

function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, private",
      "X-Robots-Tag": "noindex, nofollow, noarchive",
      ...extra,
    },
  });
}

function configured(env) {
  return REQUIRED_SECRETS.every((name) => typeof env[name] === "string" && env[name].trim().length > 0);
}

function equalSecret(a, b) {
  const left = new TextEncoder().encode(String(a));
  const right = new TextEncoder().encode(String(b));
  let diff = left.length ^ right.length;
  const length = Math.max(left.length, right.length);
  for (let i = 0; i < length; i++) diff |= (left[i] || 0) ^ (right[i] || 0);
  return diff === 0;
}

function base64url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function fromBase64url(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(normalized + "=".repeat((4 - (normalized.length % 4)) % 4));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

async function sessionKey(env) {
  const material = new TextEncoder().encode(`${env.ADMIN_PASSWORD}\u0000${env.ADMIN_EMAIL.toLowerCase()}:lb-genios-admin-session-v1`);
  return crypto.subtle.importKey("raw", material, { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

async function createSession(env) {
  const payload = base64url(new TextEncoder().encode(JSON.stringify({
    email: env.ADMIN_EMAIL.toLowerCase(),
    exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS,
  })));
  const signature = await crypto.subtle.sign("HMAC", await sessionKey(env), new TextEncoder().encode(payload));
  return `${payload}.${base64url(new Uint8Array(signature))}`;
}

function cookieValue(request, name) {
  const header = request.headers.get("Cookie") || "";
  for (const part of header.split(";")) {
    const [key, ...value] = part.trim().split("=");
    if (key === name) return value.join("=");
  }
  return "";
}

async function readSession(request, env) {
  if (!configured(env)) return null;
  const token = cookieValue(request, COOKIE);
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra) return null;
  try {
    const valid = await crypto.subtle.verify("HMAC", await sessionKey(env), fromBase64url(signature), new TextEncoder().encode(payload));
    if (!valid) return null;
    const data = JSON.parse(new TextDecoder().decode(fromBase64url(payload)));
    if (data.email !== env.ADMIN_EMAIL.toLowerCase() || data.exp <= Math.floor(Date.now() / 1000)) return null;
    return data;
  } catch {
    return null;
  }
}

function requireSameOrigin(request) {
  return request.headers.get("Origin") === ORIGIN;
}

function cookieHeader(value, maxAge) {
  return `${COOKIE}=${value}; Max-Age=${maxAge}; Path=/; HttpOnly; Secure; SameSite=Strict`;
}

function supabaseHeaders(env, extra = {}) {
  return {
    apikey: env.SUPABASE_SERVICE_ROLE_KEY,
    Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
    ...extra,
  };
}

async function signedFileUrl(env, path) {
  if (typeof path !== "string" || !path) return null;
  const base = env.SUPABASE_URL.replace(/\/+$/, "");
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  const response = await fetch(`${base}/storage/v1/object/sign/${BUCKET}/${encoded}`, {
    method: "POST",
    headers: supabaseHeaders(env, { "Content-Type": "application/json" }),
    body: JSON.stringify({ expiresIn: 600 }),
  });
  if (!response.ok) return null;
  const result = await response.json();
  if (!result.signedURL) return null;
  return result.signedURL.startsWith("/") ? `${base}/storage/v1${result.signedURL}` : new URL(result.signedURL, `${base}/storage/v1/`).toString();
}

async function listCandidaturas(request, env) {
  const url = new URL(`${env.SUPABASE_URL.replace(/\/+$/, "")}/rest/v1/candidaturas`);
  url.searchParams.set("select", "id,nome,email,telefone,area,mensagem,status,created_at,foto_url,curriculo_url");
  url.searchParams.set("order", "created_at.desc");
  url.searchParams.set("limit", "100");
  const status = new URL(request.url).searchParams.get("status");
  const search = new URL(request.url).searchParams.get("search")?.trim().slice(0, 100) || "";
  if (status && ALLOWED_STATUS.has(status)) url.searchParams.set("status", `eq.${status}`);
  if (search) {
    const term = search.replace(/[^A-Za-z0-9\u00C0-\u024F\s@.+-]/g, "");
    if (term) url.searchParams.set("or", `(nome.ilike.*${term}*,email.ilike.*${term}*,telefone.ilike.*${term}*)`);
  }
  const response = await fetch(url, { headers: supabaseHeaders(env) });
  if (!response.ok) return json({ error: "Não foi possível carregar as candidaturas. Verifique as configurações do Supabase." }, 502);
  const records = await response.json();
  const output = await Promise.all(records.map(async (record) => ({
    id: record.id,
    nome: record.nome,
    email: record.email,
    telefone: record.telefone,
    area: record.area,
    mensagem: record.mensagem,
    status: record.status,
    created_at: record.created_at,
    fotoUrl: await signedFileUrl(env, record.foto_url),
    curriculoUrl: await signedFileUrl(env, record.curriculo_url),
  })));
  return json({ records: output });
}

async function updateStatus(request, env, id) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) return json({ error: "Identificador inválido." }, 400);
  let input;
  try { input = await request.json(); } catch { return json({ error: "Pedido inválido." }, 400); }
  if (!ALLOWED_STATUS.has(input?.status)) return json({ error: "Estado de candidatura inválido." }, 400);
  const url = new URL(`${env.SUPABASE_URL.replace(/\/+$/, "")}/rest/v1/candidaturas`);
  url.searchParams.set("id", `eq.${id}`);
  const response = await fetch(url, {
    method: "PATCH",
    headers: supabaseHeaders(env, { "Content-Type": "application/json", Prefer: "return=minimal" }),
    body: JSON.stringify({ status: input.status, updated_at: new Date().toISOString() }),
  });
  if (!response.ok) return json({ error: "Não foi possível actualizar o estado." }, 502);
  return json({ success: true });
}

function htmlPage() {
  return `<!doctype html>
<html lang="pt-PT"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive"><meta name="theme-color" content="#080808"><title>Área reservada | LB Gênios</title>
<style>
:root{color-scheme:dark;--bg:#080808;--panel:#111;--line:#292929;--gold:#ffc000;--white:#f4f4f4;--muted:#aaa;--red:#ff6e6e}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--white);font:15px/1.5 Inter,system-ui,-apple-system,Segoe UI,sans-serif;min-height:100vh}button,input,select{font:inherit}a{color:var(--gold)}.wrap{max-width:1100px;margin:auto;padding:22px 18px 60px}.bar{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--line);padding:12px 0 20px;margin-bottom:26px}.brand{display:flex;align-items:center;gap:12px;font-weight:700;letter-spacing:.06em}.mark{display:grid;place-items:center;width:42px;height:42px;border:1px solid var(--gold);color:var(--gold);font-weight:800}.eyebrow{color:var(--gold);font-size:11px;letter-spacing:.14em;text-transform:uppercase}.bar small{display:block;color:var(--muted);font-size:10px;letter-spacing:.16em}.bar-actions{display:flex;align-items:center;gap:14px}.btn{border:0;background:var(--gold);color:#111;font-weight:700;padding:12px 17px;cursor:pointer}.btn:disabled{opacity:.6;cursor:wait}.btn-secondary{background:transparent;color:var(--gold);border:1px solid var(--gold)}.link{color:var(--muted);text-decoration:none;font-size:13px}.hero{margin:28px 0}.hero h1{font-size:clamp(24px,4vw,34px);margin:6px 0 8px}.hero p{color:var(--muted);margin:0}.stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:22px 0}.stat,.box,.record,.login{background:var(--panel);border:1px solid var(--line);padding:18px}.stat span{display:block;color:var(--muted);font-size:13px}.stat strong{font-size:28px;color:var(--gold)}.toolbar{display:flex;gap:10px;align-items:center;margin:22px 0}.toolbar input,.toolbar select,.field input{width:100%;background:#0b0b0b;color:var(--white);border:1px solid #383838;padding:12px}.toolbar input{max-width:420px}.list{display:grid;gap:12px}.record{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:14px}.person{display:flex;align-items:center;gap:13px}.photo{width:56px;height:56px;object-fit:cover;border-radius:50%;border:1px solid #333}.avatar{width:56px;height:56px;border:1px solid #444;display:grid;place-items:center;color:var(--gold)}.record h2{font-size:17px;margin:0}.record p{margin:3px 0;color:var(--muted);font-size:13px;overflow-wrap:anywhere}.details{display:grid;gap:4px;margin:13px 0}.docs{display:flex;gap:14px;flex-wrap:wrap;margin-top:8px}.docs a{font-size:13px}.status select{background:#090909;color:var(--gold);border:1px solid #444;padding:9px}.login{max-width:440px;margin:10vh auto;padding:26px}.login h1{font-size:25px;margin:10px 0}.login p{color:var(--muted)}.field{display:grid;gap:6px;margin:15px 0}.field label{font-size:13px;color:var(--muted)}.message{min-height:22px;color:var(--red);font-size:13px;margin:9px 0}.empty{color:var(--muted);padding:28px;text-align:center;border:1px dashed #444}.hidden{display:none!important}.foot{border-top:1px solid var(--line);padding-top:16px;margin-top:34px;color:#777;font-size:12px}.setup{margin-top:14px;background:#18150a;border:1px solid #604900;padding:14px;color:#e7d38a}.setup ul{margin:8px 0 0;padding-left:20px} @media(max-width:680px){.stats{grid-template-columns:1fr}.record{grid-template-columns:1fr}.toolbar{align-items:stretch;flex-direction:column}.toolbar input{max-width:none}.bar{align-items:flex-start}.bar-actions{flex-direction:column;align-items:flex-end}.wrap{padding:14px 12px 40px}}
</style></head><body><main class="wrap"><header class="bar"><div class="brand"><div class="mark">LB</div><div>LB GÊNIOS<small>ÁREA RESERVADA</small></div></div><div class="bar-actions"><a class="link" href="/">Voltar ao site</a><button id="logout" class="btn btn-secondary hidden" type="button">Sair</button></div></header>
<section id="loginView" class="login"><span class="eyebrow">ADMINISTRAÇÃO</span><h1>Entrar no painel</h1><p>Acesso exclusivo à conta administrativa autorizada.</p><form id="loginForm"><div class="field"><label for="email">Email de administrador</label><input id="email" type="email" autocomplete="username" required maxlength="254"></div><div class="field"><label for="password">Palavra-passe</label><input id="password" type="password" autocomplete="current-password" required maxlength="256"></div><button class="btn" id="loginButton" type="submit">Entrar</button><div id="loginMessage" class="message" role="status"></div></form><div id="setup" class="setup hidden"><strong>Falta configurar os segredos do painel na Cloudflare.</strong><ul>${REQUIRED_SECRETS.map((name) => `<li>${name}</li>`).join("")}</ul><p><a href="${CONFIG_URL}" target="_blank" rel="noreferrer">Abrir Variáveis e Segredos do Worker</a>. Preencha os cinco valores e volte aqui.</p></div></section>
<section id="adminView" class="hidden"><div class="hero"><span class="eyebrow">CANDIDATURAS</span><h1>Painel administrativo</h1><p>Consulte candidaturas e actualize os estados. Os documentos privados são abertos por links temporários.</p></div><div class="stats"><article class="stat"><span>Candidaturas carregadas</span><strong id="total">—</strong></article><article class="stat"><span>Novas / pendentes</span><strong id="pending">—</strong></article><article class="stat"><span>Com decisão</span><strong id="decided">—</strong></article></div><div class="toolbar"><input id="search" placeholder="Pesquisar nome, email ou telefone" maxlength="100"><select id="filter"><option value="">Todos os estados</option><option value="pendente">Novo</option><option value="em_analise">A analisar</option><option value="aprovado">Aprovado</option><option value="reprovado">Reprovado</option></select><button id="refresh" class="btn btn-secondary" type="button">Actualizar</button></div><div id="list" class="list"><div class="empty">A carregar candidaturas…</div></div></section><footer class="foot">Sessão protegida · LB Gênios Construção · Os dados pessoais só são apresentados a administradores autenticados.</footer></main>
<script>
const $=id=>document.getElementById(id);let timer;function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}function fmt(v){if(!v)return "";try{return new Intl.DateTimeFormat("pt-PT",{dateStyle:"medium",timeStyle:"short",timeZone:"Africa/Luanda"}).format(new Date(v))}catch{return esc(v)}}
async function api(path,opts={}){const r=await fetch(path,{credentials:"same-origin",cache:"no-store",...opts,headers:{...(opts.body?{"Content-Type":"application/json"}:{}),...(opts.headers||{})}});let data={};try{data=await r.json()}catch{}if(!r.ok)throw new Error(data.error||data.message||"O pedido não foi concluído.");return data}
function showLogin(configMissing=false){$("loginView").classList.remove("hidden");$("adminView").classList.add("hidden");$("logout").classList.add("hidden");$("setup").classList.toggle("hidden",!configMissing)}function showAdmin(){ $("loginView").classList.add("hidden");$("adminView").classList.remove("hidden");$("logout").classList.remove("hidden");loadRecords() }
async function checkSession(){try{const s=await api("/api/admin/session");if(!s.configured){showLogin(true);return}if(s.authenticated){showAdmin();return}showLogin(false)}catch{showLogin(false);$("loginMessage").textContent="Não foi possível confirmar a sessão. Tente novamente."}}
$("loginForm").addEventListener("submit",async e=>{e.preventDefault();$("loginButton").disabled=true;$("loginMessage").textContent="";try{await api("/api/admin/login",{method:"POST",body:JSON.stringify({email:$("email").value,password:$("password").value})});$("password").value="";showAdmin()}catch(err){$("loginMessage").textContent=err.message}finally{$("loginButton").disabled=false}});
$("logout").addEventListener("click",async()=>{try{await api("/api/admin/logout",{method:"POST",body:"{}"})}finally{showLogin(false)}});
async function loadRecords(){const params=new URLSearchParams();if($("search").value.trim())params.set("search",$("search").value.trim());if($("filter").value)params.set("status",$("filter").value);$("list").innerHTML='<div class="empty">A carregar candidaturas…</div>';try{const d=await api("/api/admin/candidaturas?"+params.toString());const rows=d.records||[];$("total").textContent=rows.length;$("pending").textContent=rows.filter(x=>x.status==="pendente").length;$("decided").textContent=rows.filter(x=>["aprovado","reprovado"].includes(x.status)).length;if(!rows.length){$("list").innerHTML='<div class="empty">Ainda não há candidaturas para mostrar.</div>';return}$("list").innerHTML=rows.map(x=>'<article class="record"><div><div class="person">'+(x.fotoUrl?'<img class="photo" src="'+esc(x.fotoUrl)+'" alt="Fotografia do candidato">':'<div class="avatar">LB</div>')+'<div><h2>'+esc(x.nome)+'</h2><p>'+esc(x.area)+' · '+esc(fmt(x.created_at))+'</p></div></div><div class="details"><a href="mailto:'+esc(x.email)+'">'+esc(x.email)+'</a><a href="tel:'+esc(x.telefone)+'">'+esc(x.telefone)+'</a>'+(x.mensagem?'<p>'+esc(x.mensagem)+'</p>':'')+'<div class="docs">'+(x.curriculoUrl?'<a target="_blank" rel="noreferrer" href="'+esc(x.curriculoUrl)+'">Ver CV PDF ↗</a>':'<span class="link">Sem CV associado</span>')+(x.fotoUrl?'<a target="_blank" rel="noreferrer" href="'+esc(x.fotoUrl)+'">Ver fotografia ↗</a>':'')+'</div></div></div><label class="status">Estado<br><select data-id="'+esc(x.id)+'">'+[['pendente','Novo'],['em_analise','A analisar'],['aprovado','Aprovado'],['reprovado','Reprovado']].map(([v,l])=>'<option value="'+v+'" '+(x.status===v?'selected':'')+'>'+l+'</option>').join('')+'</select></label></article>').join("");document.querySelectorAll(".status select").forEach(s=>s.addEventListener("change",async()=>{s.disabled=true;try{await api("/api/admin/candidaturas/"+encodeURIComponent(s.dataset.id)+"/status",{method:"PATCH",body:JSON.stringify({status:s.value})});await loadRecords()}catch(err){alert(err.message);s.disabled=false}}))}catch(err){$("list").innerHTML='<div class="empty">'+esc(err.message)+'</div>'}}
$("refresh").addEventListener("click",loadRecords);$("filter").addEventListener("change",loadRecords);$("search").addEventListener("input",()=>{clearTimeout(timer);timer=setTimeout(loadRecords,300)});checkSession();
</script></body></html>`;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/admin" || url.pathname === "/admin/") {
      return new Response(htmlPage(), { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store, private", "X-Robots-Tag": "noindex, nofollow, noarchive", "X-Frame-Options": "DENY", "Referrer-Policy": "same-origin", "Content-Security-Policy": "default-src 'self'; img-src 'self' https: data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'" } });
    }
    if (!url.pathname.startsWith("/api/admin/")) return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow, noarchive" } });
    if (url.pathname === "/api/admin/session" && request.method === "GET") {
      const session = await readSession(request, env);
      return json({ configured: configured(env), authenticated: Boolean(session), email: session?.email });
    }
    if (url.pathname === "/api/admin/login" && request.method === "POST") {
      if (!requireSameOrigin(request)) return json({ error: "Pedido não permitido." }, 403);
      if (!configured(env)) return json({ error: "O painel ainda não foi configurado na Cloudflare." }, 503);
      if (env.ADMIN_PASSWORD.length < 12) return json({ error: "A palavra-passe administrativa precisa de pelo menos 12 caracteres." }, 503);
      let input;
      try { input = await request.json(); } catch { return json({ error: "Pedido inválido." }, 400); }
      const emailOk = equalSecret(String(input?.email || "").trim().toLowerCase(), env.ADMIN_EMAIL.trim().toLowerCase());
      const passwordOk = equalSecret(String(input?.password || ""), env.ADMIN_PASSWORD);
      if (!emailOk || !passwordOk) return json({ error: "Email ou palavra-passe incorrectos." }, 401);
      const token = await createSession(env);
      return json({ success: true }, 200, { "Set-Cookie": cookieHeader(token, SESSION_SECONDS) });
    }
    if (url.pathname === "/api/admin/logout" && request.method === "POST") {
      if (!requireSameOrigin(request)) return json({ error: "Pedido não permitido." }, 403);
      return json({ success: true }, 200, { "Set-Cookie": cookieHeader("", 0) });
    }
    const session = await readSession(request, env);
    if (!session) return json({ error: "Sessão inválida ou expirada." }, 401);
    if (!configured(env)) return json({ error: "Configuração indisponível." }, 503);
    if (url.pathname === "/api/admin/candidaturas" && request.method === "GET") return listCandidaturas(request, env);
    const statusMatch = url.pathname.match(/^\/api\/admin\/candidaturas\/([^/]+)\/status$/);
    if (statusMatch && request.method === "PATCH") {
      if (!requireSameOrigin(request)) return json({ error: "Pedido não permitido." }, 403);
      return updateStatus(request, env, decodeURIComponent(statusMatch[1]));
    }
    return json({ error: "Não encontrado." }, 404);
  },
};
