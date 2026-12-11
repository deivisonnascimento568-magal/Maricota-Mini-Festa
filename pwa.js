/* App instalável: service worker, botão "📲 Instalar app" e instruções para iPhone. */
(function(){
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function(){ navigator.serviceWorker.register('/sw.js').catch(function(){}); });
  }
  var instalado = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (instalado || localStorage.getItem('maricota-inst-fechado') === '1') return;
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var evt = null;

  var css = document.createElement('style');
  css.textContent = '.inst{position:fixed;left:50%;transform:translateX(-50%);bottom:84px;z-index:55;width:min(420px,calc(100vw - 24px));background:var(--paper);color:var(--ink);border:1px solid var(--line);border-radius:18px;box-shadow:0 10px 30px #4a334033;padding:14px 16px;display:flex;gap:12px;align-items:center}'
    + '.inst img{width:48px;height:48px;border-radius:12px;flex:none}.inst p{margin:0;font-size:14px;line-height:1.4;flex:1}.inst b{font-family:Fredoka,sans-serif;font-weight:500}'
    + '.inst .ib{border:0;border-radius:99px;background:var(--rose);color:#fff;font-weight:700;padding:9px 14px;min-height:40px;cursor:pointer;flex:none}'
    + '.inst .ix{border:0;background:none;color:var(--mut);font-size:20px;width:36px;height:36px;cursor:pointer;flex:none}'
    + '@media (min-width:900px){.inst{bottom:20px;left:auto;right:20px;transform:none}}';
  document.head.appendChild(css);

  function mostrar(html){
    var d = document.createElement('div'); d.className = 'inst'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Instalar o app');
    d.innerHTML = '<img src="/icones/icon-192.png" alt="">' + html + '<button class="ix" type="button" aria-label="Fechar">✕</button>';
    d.querySelector('.ix').onclick = function(){ localStorage.setItem('maricota-inst-fechado', '1'); d.remove(); };
    var b = d.querySelector('.ib'); if (b) b.onclick = function(){ if (!evt) return; evt.prompt(); evt.userChoice.finally(function(){ evt = null; d.remove(); }); };
    document.body.appendChild(d); return d;
  }
  window.addEventListener('beforeinstallprompt', function(e){
    e.preventDefault(); evt = e;
    if (!document.querySelector('.inst')) mostrar('<p><b>Maricota no celular</b><br>Instale o app na tela de início.</p><button class="ib" type="button">📲 Instalar app</button>');
  });
  window.addEventListener('appinstalled', function(){ var d = document.querySelector('.inst'); if (d) d.remove(); });
  if (ios) window.addEventListener('load', function(){
    setTimeout(function(){ if (!document.querySelector('.inst')) mostrar('<p><b>📲 Instalar no iPhone</b><br>No Safari, toque em <b>Compartilhar</b> (quadrado com seta ↑) e depois em <b>Adicionar à Tela de Início</b>.</p>'); }, 1500);
  });
})();
