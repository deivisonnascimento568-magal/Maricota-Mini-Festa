# Maricota Mini Festa — site online

Projeto separado do SIMGO. Online com banco compartilhado desde 11/12/2026.

- Link: https://maricota-mini-festa.vercel.app
- GitHub: https://github.com/deivisonnascimento568-magal/Maricota-Mini-Festa (branch `main`)
- Vercel: projeto `maricota-mini-festa` (time magal-75a6), ligado ao GitHub: cada `git push` publica sozinho.
- Firebase: projeto `maricota-mini-festa` (app web "Maricota Mini Festa"; Firestore em southamerica-east1).
- Origem: artifact do claude.ai "Maricota Mini Festa — Locação de kits", versão 1796587182-f65d
  (https://claude.ai/artifact/Cfrs17owcWA94t3jnYZox2).

## Como funciona
O artifact usa `window.claude.use('db' | 'assets' | 'downloads' | 'user')`. No site, `firebase.js` cria essas peças:
- login por e-mail e senha (Firebase Authentication) antes de abrir o sistema; botão "Sair" no topo;
- dados no Cloud Firestore, coleções `kits`, `temas`, `clientes`, `locacoes`, `config`, em tempo real entre aparelhos
  (com cópia no aparelho para funcionar sem internet);
- fotos no Firestore, coleção `fotos` (um documento por foto, JPEG reduzido até ~900 KB). No HTML a foto continua
  `/_blob/<id>`; `firebase.js` troca pela foto do banco;
- configuração pública em `firebase-config.js`.
Regras do Firestore (`firestore.rules`): só quem entrou lê e grava. Publicar mudança nas regras:
`npx firebase-tools deploy --only firestore:rules`.

## Usuários
Criados no console: Authentication › Usuários › Adicionar usuário. O cadastro pelo site fica fechado.

## Publicar de novo
Editar, `git commit` e `git push origin main`. Ao mudar firebase.js, pwa.js ou ícones, trocar `VERSAO_SW` em sw.js.
