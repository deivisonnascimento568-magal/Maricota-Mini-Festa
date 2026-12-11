# Maricota Mini Festa — site próprio

Projeto separado do SIMGO. Publicado em 06/12/2026.

- Link: https://maricota-mini-festa.vercel.app
- Projeto Vercel: `maricota-mini-festa` (publicado direto daqui, sem GitHub).
- Origem: artifact do claude.ai "Maricota Mini Festa — Locação de kits", versão 1796587182-f65d
  (https://claude.ai/artifact/Cfrs17owcWA94t3jnYZox2).

## Como os dados ficam no site
O artifact usa o banco do Claude (`window.claude.use('db')`), fotos (`assets`) e downloads.
Fora do Claude, `local.js` cria versões que guardam tudo **só neste aparelho**:
- dados em localStorage (`maricota-db-v1`);
- fotos em IndexedDB (`maricota-fotos`).
Cada celular tem os seus dados. Para passar dados de um lugar para outro: Ajustes › Baixar backup e depois restaurar no outro aparelho (as fotos não vão no backup).

## Alterações feitas no index.html do artifact
- `<head>`: manifest, ícones, theme-color e `<script src="/local.js">`.
- `foto()` usa a foto guardada no aparelho (`window.__FOTOS`).
- Status "Salvo neste aparelho" em vez de "Sincronizado".
- `<script src="/pwa.js">` antes de `</body>` (service worker + botão "📲 Instalar app" + instruções do iPhone).

## Publicar de novo
```
vercel deploy --prod --yes
```
(nesta pasta). Ao mudar ícones, local.js ou pwa.js, trocar `VERSAO_SW` em sw.js.
Ícones gerados do `logo.jpg` com @resvg/resvg-js (fundo #f8f2f4; maskable com o logo a 80%).
