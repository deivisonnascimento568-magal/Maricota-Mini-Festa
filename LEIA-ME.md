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
Regras do Firestore (`firestore.rules`): só as contas autorizadas (lista de UIDs no arquivo) leem e gravam; a coleção `publico` (cópia de kits, preços e temas para `/catalogo`) pode ser lida por qualquer pessoa. Publicar mudança nas regras:
`npx firebase-tools deploy --only firestore:rules`.

## Usuários
A tela de entrada tem "Criar conta" (e-mail, senha e confirmação): qualquer pessoa com o link pode criar conta e passa a ver e editar os dados. Também dá para criar no console (Authentication › Usuários).

## Proteção dos dados
- Banco com proteção contra exclusão (deleteProtection ligado).
- Lixeira: antes de excluir qualquer registro, o site grava uma cópia em `lixeira/<coleção>__<id>__<hora>` ({col, id, dados, em, por}). As regras não deixam alterar nem apagar a lixeira pelo site. Para recuperar: copiar `dados` de volta para a coleção `col` com o mesmo `id` (console do Firestore).
- Recuperação por data (PITR) e backups agendados exigem cobrança ativa (plano Blaze): não ligados.
- Backup manual: Ajustes › Baixar backup.

## Publicar de novo
Editar, `git commit` e `git push origin main`. Ao mudar firebase.js, pwa.js ou ícones, trocar `VERSAO_SW` em sw.js.
