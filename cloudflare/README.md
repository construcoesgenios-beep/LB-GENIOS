# Painel administrativo Cloudflare — LB Gênios

O Worker `lb-genios-admin` serve o painel em `https://lbgenios.online/admin` e os endpoints administrativos em `/api/admin/*`. Apenas esses caminhos são encaminhados para o Worker; DNS e restantes páginas continuam no serviço público já existente.

## Segredos do Worker

Configurar em **Workers & Pages → lb-genios-admin → Settings → Variables and Secrets**. Criar todos como **Secret** (não como texto público):

- `ADMIN_EMAIL`
- `ADMIN_PASSWORD` — mínimo de 12 caracteres
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

O painel verifica que os cinco estão definidos, mas nunca devolve nem expõe a chave de service role. Não colocar os valores no repositório, em issues, nem no chat. A chave de serviço é usada somente pelo Worker para ler/actualizar a tabela `candidaturas` e criar links assinados de curta duração no bucket privado `candidaturas-private`.

## Rotas da zona

- `lbgenios.online/admin`
- `lbgenios.online/admin/*`
- `lbgenios.online/api/admin/*`

Não são alterados registos DNS, configurações Vercel, nem rotas do site público.

## Testes locais

```sh
node --check cloudflare/admin-worker.js
node --test cloudflare/admin-worker.node-test.mjs
```

O painel trata de candidaturas. Não inclui pedidos de orçamento guardados na base MySQL/Drizzle do site público, porque essa ligação requer credenciais e configuração próprias, fora dos cinco segredos Supabase autorizados para este painel.
