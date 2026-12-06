# LB Gênios — pacote completo do site

Este pacote contém o código do site, a versão compilada em `dist/` e os materiais originais em `assets/`.

## Conteúdo

- `client/`: interface do site em React.
- `server/`: servidor e integração comercial.
- `drizzle/`: esquema e migrações da base de dados.
- `dist/`: build de produção gerado e validado.
- `assets/`: logótipo, vídeos dos projectos e portfólio PDF original.

## Executar o projecto

1. Instalar Node.js e pnpm.
2. Executar `pnpm install`.
3. Configurar as variáveis de ambiente necessárias.
4. Executar `pnpm dev` para desenvolvimento.
5. Executar `pnpm start` para iniciar a versão compilada.

## Verificação

- `pnpm check`
- `pnpm test`
- `pnpm build`

Os caminhos `/manus-storage/...` usados no site pertencem ao armazenamento do projecto publicado. Os ficheiros originais estão incluídos em `assets/` para substituição por armazenamento local ou pelo novo alojamento.
