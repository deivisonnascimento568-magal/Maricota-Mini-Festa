/* Maricota Mini Festa — versão online (Firebase).
   Substitui window.claude.use('db' | 'assets' | 'downloads' | 'user') do artifact por:
   - db: Cloud Firestore (coleções kits, temas, clientes, locacoes, config), em tempo real entre aparelhos;
   - assets: fotos guardadas no Firestore (coleção fotos, uma foto por documento, JPEG reduzido);
   - downloads: download normal do navegador;
   - user: usuário que entrou (Firebase Authentication, e-mail e senha).
   A configuração abaixo é pública (fica em todo site Firebase); quem protege os dados são as
   regras do Firestore (só as contas autorizadas em firestore.rules). "Criar conta" fica escondido na entrada. */
(function(){
  var FB_CONFIG = window.MARICOTA_FB_CONFIG;
  var BLOB = '/_blob/';
  if (!FB_CONFIG || !window.firebase) {
    window.claude = { use: function(){ return Promise.reject(new Error('Firebase não configurado')); } };
    return;
  }
  window.__FOTOS = {};

  var app = firebase.initializeApp(FB_CONFIG);
  var auth = firebase.auth();
  var fs = firebase.firestore();
  try { fs.enablePersistence({ synchronizeTabs: true }).catch(function(){}); } catch(e) {}

  /* ---------- tela de entrada ---------- */
  var css = document.createElement('style');
  css.textContent = '#login [hidden]{display:none!important}#login{position:fixed;inset:0;z-index:100;background:var(--bg,#fcf1f5);display:grid;place-items:center;padding:18px;overflow:auto}'
    + '#login form{background:var(--paper,#fffafc);border:1px solid var(--line,#f6dae4);border-radius:22px;padding:26px 22px;width:min(380px,100%);display:flex;flex-direction:column;gap:12px;box-shadow:0 14px 40px #d9488a1f}'
    + '#login img{width:150px;height:150px;border-radius:50%;align-self:center}'
    + '#login h1{font-family:Fredoka,sans-serif;font-weight:500;font-size:24px;text-align:center;margin:4px 0;color:var(--rose,#d9488a)}'
    + '#login label{font-weight:700;font-size:14px;display:flex;flex-direction:column;gap:4px}'
    + '#login input{border:1px solid var(--line,#f6dae4);border-radius:12px;padding:10px 12px;min-height:46px;font-size:16px;background:var(--bg,#fcf1f5);color:inherit}'
    + '#login button{border:0;border-radius:99px;min-height:46px;font-weight:700;font-size:16px;cursor:pointer}'
    + '#login .ent{background:var(--rose,#d9488a);color:#fff}#login .esq{background:none;color:var(--mut,#9a7d8a);text-decoration:underline;min-height:36px;font-size:14px}'
    + '#login .lm{font-size:14px;border-radius:12px;padding:10px 12px;background:var(--bad2,#f7e0de)}#login .lm.ok{background:var(--ok2,#e2f5ee)}'
    + '.sairb{border:1px solid var(--line);background:var(--paper);border-radius:99px;padding:6px 12px;min-height:36px;cursor:pointer;font-weight:600;font-size:13px;color:var(--ink)}';
  document.head.appendChild(css);

  function telaLogin(){
    if (document.getElementById('login')) return;
    var d = document.createElement('div'); d.id = 'login';
    d.innerHTML = '<form novalidate><img src="/logo.jpg" alt="Maricota Mini Festa"><h1>Entrar no sistema</h1>'
      + '<label>E-mail<input type="email" name="em" autocomplete="username" required></label>'
      + '<label>Senha<input type="password" name="pw" autocomplete="current-password" required></label>'
      + '<label class="cf" hidden>Confirmar senha<input type="password" name="pw2" autocomplete="new-password"></label>'
      + '<div class="lm" hidden></div><button class="ent" type="submit">Entrar</button>'
      + '<button class="esq" type="button">Esqueci minha senha</button>'
      + '<p class="troca" hidden style="margin:4px 0 0;text-align:center;font-size:15px"><span>Ainda não tem conta?</span> <button class="crt" type="button" style="background:none;color:var(--rose,#d9488a);min-height:36px;padding:0 4px;text-decoration:underline">Criar conta</button></p></form>';
    var f = d.querySelector('form'), msg = d.querySelector('.lm'), novo = false;
    var aviso = function(t, ok){ msg.textContent = t; msg.className = 'lm' + (ok ? ' ok' : ''); msg.hidden = !t; };
    var modo = function(n){
      novo = n; aviso('');
      d.querySelector('h1').textContent = n ? 'Criar conta' : 'Entrar no sistema';
      d.querySelector('.ent').textContent = n ? 'Criar conta' : 'Entrar';
      d.querySelector('.cf').hidden = !n; d.querySelector('.esq').hidden = n;
      f.pw.autocomplete = n ? 'new-password' : 'current-password';
      d.querySelector('.troca span').textContent = n ? 'Já tem conta?' : 'Ainda não tem conta?';
      d.querySelector('.crt').textContent = n ? 'Entrar' : 'Criar conta';
      f.em.focus();
    };
    d.querySelector('.crt').addEventListener('click', function(){ modo(!novo); });
    var erroAuth = function(c){
      return /email-already-in-use/.test(c) ? 'Já existe uma conta com este e-mail. Toque em "Entrar".'
        : /weak-password/.test(c) ? 'A senha precisa ter pelo menos 6 caracteres.'
        : /invalid-email/.test(c) ? 'E-mail inválido.'
        : /invalid-credential|wrong-password|user-not-found/.test(c) ? 'E-mail ou senha incorretos.'
        : /too-many-requests/.test(c) ? 'Muitas tentativas. Espere alguns minutos e tente de novo.'
        : /network/.test(c) ? 'Sem internet. Confira a conexão.'
        : /configuration-not-found|operation-not-allowed|admin-restricted/.test(c) ? 'O login por e-mail ainda não foi ativado no Firebase.'
        : 'Não foi possível concluir (' + c + ').';
    };
    f.addEventListener('submit', function(e){
      e.preventDefault(); var em = f.em.value.trim(), pw = f.pw.value;
      if (!em || !pw) { aviso('Informe o e-mail e a senha.'); return; }
      if (novo && pw.length < 6) { aviso('A senha precisa ter pelo menos 6 caracteres.'); return; }
      if (novo && pw !== f.pw2.value) { aviso('As duas senhas não são iguais.'); f.pw2.focus(); return; }
      var b = f.querySelector('.ent'), rot = b.textContent; b.disabled = true; b.textContent = novo ? 'Criando…' : 'Entrando…'; aviso('');
      (novo ? auth.createUserWithEmailAndPassword(em, pw) : auth.signInWithEmailAndPassword(em, pw)).catch(function(err){
        aviso(erroAuth(err && err.code || '')); b.disabled = false; b.textContent = rot;
      });
    });
    d.querySelector('.esq').addEventListener('click', function(){
      var em = f.em.value.trim(); if (!em) { aviso('Digite o seu e-mail acima e toque de novo em "Esqueci minha senha".'); f.em.focus(); return; }
      auth.sendPasswordResetEmail(em).then(function(){ aviso('Se o e-mail estiver cadastrado, chegará um link para criar uma nova senha.', true); })
        .catch(function(){ aviso('Se o e-mail estiver cadastrado, chegará um link para criar uma nova senha.', true); });
    });
    document.body.appendChild(d); setTimeout(function(){ f.em.focus(); }, 50);
  }

  function botaoSair(u){
    var top = document.querySelector('.top'); if (!top || document.querySelector('.sairb')) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'sairb'; b.textContent = 'Sair';
    b.title = 'Sair (' + (u.email || '') + ')';
    b.onclick = function(){ if (confirm('Sair do sistema neste aparelho?')) auth.signOut().then(function(){ location.reload(); }); };
    top.appendChild(b);
  }

  var pronto = new Promise(function(res){
    var primeiro = true;
    auth.onAuthStateChanged(function(u){
      if (u) { var l = document.getElementById('login'); if (l) l.remove(); botaoSair(u); res(u); }
      else if (primeiro) { if (document.body) telaLogin(); else document.addEventListener('DOMContentLoaded', telaLogin); }
      else location.reload();
      if (u) primeiro = false;
    });
  });

  /* ---------- minha conta (tela Configurações) ---------- */
  var errConta = function(e){
    var c = e && e.code || '';
    return new Error(/wrong-password|invalid-credential|invalid-login/.test(c) ? 'A senha atual está incorreta.'
      : /weak-password/.test(c) ? 'A nova senha precisa ter pelo menos 6 caracteres.'
      : /email-already-in-use/.test(c) ? 'Já existe uma conta com este e-mail.'
      : /invalid-email|missing-email/.test(c) ? 'E-mail inválido.'
      : /too-many-requests/.test(c) ? 'Muitas tentativas. Espere alguns minutos e tente de novo.'
      : /requires-recent-login/.test(c) ? 'Por segurança, saia e entre de novo antes de fazer esta alteração.'
      : /network/.test(c) ? 'Sem internet. Confira a conexão.'
      : 'Não foi possível concluir (' + (c || (e && e.message) || 'erro') + ').');
  };
  var reauth = function(senha){
    var u = auth.currentUser; if (!u) return Promise.reject(new Error('Você não está conectado.'));
    return u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email, senha || ''));
  };
  window.MARICOTA_CONTA = {
    info: function(){ var u = auth.currentUser || {}, m = u.metadata || {};
      return { email: u.email || '', nome: u.displayName || '', verificado: !!u.emailVerified, criado: m.creationTime || '', ultimo: m.lastSignInTime || '' }; },
    nome: function(n){ var u = auth.currentUser; if (!u) return Promise.reject(new Error('Você não está conectado.'));
      return u.updateProfile({ displayName: String(n || '').trim() }).then(function(){ var b = document.querySelector('.sairb'); if (b) b.title = 'Sair (' + (u.displayName || u.email) + ')'; }).catch(function(e){ throw errConta(e); }); },
    /* envia um link ao novo e-mail; o e-mail só muda quando o link for aberto (depois é preciso entrar de novo) */
    email: function(novo, senha){ return reauth(senha).then(function(){ return auth.currentUser.verifyBeforeUpdateEmail(String(novo || '').trim()); }).catch(function(e){ throw errConta(e); }); },
    senha: function(atual, nova){ return reauth(atual).then(function(){ return auth.currentUser.updatePassword(nova); }).catch(function(e){ throw errConta(e); }); },
    redefinir: function(){ var u = auth.currentUser; return u ? auth.sendPasswordResetEmail(u.email).catch(function(e){ throw errConta(e); }) : Promise.resolve(); },
    verificar: function(){ var u = auth.currentUser; return u ? u.sendEmailVerification().catch(function(e){ throw errConta(e); }) : Promise.resolve(); },
    sair: function(){ return auth.signOut().then(function(){ location.reload(); }); }
  };

  /* ---------- banco ---------- */
  var limpa =function(o){ return JSON.parse(JSON.stringify(o)); };
  var db = {
    collection: function(col){
      var ref = fs.collection(col);
      return {
        onSnapshot: function(cb, err){
          return ref.onSnapshot(function(s){
            cb({ docs: s.docs.map(function(d){ return { id: d.id, data: function(){ return d.data(); } }; }) });
          }, function(e){ console.error(e); if (err) err(e); });
        },
        doc: function(id){
          var r = ref.doc(id);
          return {
            /* não espera o servidor: offline a gravação fica na fila e sobe quando voltar a internet */
            set: function(o){ var p = r.set(limpa(o)); p.catch(function(e){ console.error(e); }); return navigator.onLine ? p : Promise.resolve(); },
            /* antes de excluir, guarda uma cópia na lixeira (nada se perde de vez pelo site) */
            delete: function(){
              var p = r.get().then(function(s){
                var cp = s.exists ? fs.collection('lixeira').doc(col + '__' + id + '__' + Date.now()).set({ col: col, id: id, dados: s.data(), em: new Date().toISOString(), por: (auth.currentUser || {}).email || '' }) : Promise.resolve();
                return cp.then(function(){ return r.delete(); });
              });
              p.catch(function(e){ console.error(e); }); return navigator.onLine ? p : Promise.resolve();
            }
          };
        }
      };
    }
  };

  /* ---------- fotos (no Firestore, máx. ~900 KB por foto) ---------- */
  function paraDataURL(blob){
    return new Promise(function(res, rej){
      var img = new Image(), u = URL.createObjectURL(blob);
      img.onload = function(){
        URL.revokeObjectURL(u);
        var tent = [[1600, .82], [1400, .75], [1200, .7], [1000, .65], [800, .6]];
        for (var i = 0; i < tent.length; i++) {
          var m = tent[i][0], s = Math.min(1, m / Math.max(img.width, img.height)), cv = document.createElement('canvas');
          cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s);
          var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(img, 0, 0, cv.width, cv.height);
          var d = cv.toDataURL('image/jpeg', tent[i][1]); if (d.length < 900000 || i === tent.length - 1) return res(d);
        }
      };
      img.onerror = function(){ URL.revokeObjectURL(u); rej(new Error('Arquivo de imagem inválido.')); };
      img.src = u;
    });
  }
  function dataURLBlob(d){
    var p = d.split(','), b = atob(p[1]), n = b.length, a = new Uint8Array(n); while (n--) a[n] = b.charCodeAt(n);
    return new Blob([a], { type: (p[0].match(/:(.*?);/) || [])[1] || 'image/jpeg' });
  }
  var buscando = {};
  function fotoURL(id){
    if (window.__FOTOS[id]) return Promise.resolve(window.__FOTOS[id]);
    if (!buscando[id]) buscando[id] = pronto.then(function(){ return fs.collection('fotos').doc(id).get(); }).then(function(s){
      var d = s.exists && s.data().d; if (!d) throw new Error('Foto não encontrada');
      return (window.__FOTOS[id] = URL.createObjectURL(dataURLBlob(d)));
    }).catch(function(e){ delete buscando[id]; throw e; });
    return buscando[id];
  }
  var idDe = function(src){ var i = String(src || '').indexOf(BLOB); return i < 0 ? '' : decodeURIComponent(String(src).slice(i + BLOB.length).split(/[?#]/)[0]); };
  /* <img src="/_blob/ID">: troca pela foto do banco */
  function trocaImg(img){
    var id = idDe(img.getAttribute('src')); if (!id || img.dataset.fid === id) return; img.dataset.fid = id;
    fotoURL(id).then(function(u){ if (idDe(img.getAttribute('src')) === id) img.src = u; }).catch(function(){});
  }
  new MutationObserver(function(ms){
    ms.forEach(function(m){
      if (m.type === 'attributes') { if (m.target.tagName === 'IMG') trocaImg(m.target); return; }
      m.addedNodes.forEach(function(n){ if (n.nodeType !== 1) return; if (n.tagName === 'IMG') trocaImg(n); else if (n.querySelectorAll) n.querySelectorAll('img').forEach(trocaImg); });
    });
  }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
  /* fetch('/_blob/ID') (catálogo em PDF/imagem): devolve a foto do banco */
  var fetch0 = window.fetch.bind(window);
  window.fetch = function(r, o){
    var u = typeof r === 'string' ? r : (r && r.url) || '', id = idDe(u);
    if (id && (u.charAt(0) === '/' || u.indexOf(location.origin) === 0)) return fotoURL(id).then(function(x){ return fetch0(x); }).catch(function(){ return new Response('', { status: 404 }); });
    return fetch0(r, o);
  };
  var assets = {
    upload: function(blob){
      var id = 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      return paraDataURL(blob).then(function(d){
        return fs.collection('fotos').doc(id).set({ d: d, t: new Date().toISOString(), u: (auth.currentUser || {}).email || '' }).then(function(){
          window.__FOTOS[id] = URL.createObjectURL(dataURLBlob(d)); return { id: id };
        });
      });
    }
  };

  var downloads = {
    save: function(o){ var u = URL.createObjectURL(o.data), a = document.createElement('a');
      a.href = u; a.download = o.filename || 'arquivo'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function(){ URL.revokeObjectURL(u); }, 30000); return Promise.resolve(); }
  };
  var user = { id: function(){ return pronto.then(function(u){ return u.email || u.uid; }); } };

  window.claude = { use: function(nome){
    if (nome === 'db') return pronto.then(function(){ return db; });
    if (nome === 'assets') return pronto.then(function(){ return assets; });
    if (nome === 'downloads') return Promise.resolve(downloads);
    if (nome === 'user') return pronto.then(function(){ return user; });
    return Promise.reject(new Error('Recurso indisponível no site: ' + nome));
  } };
})();
