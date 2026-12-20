/* Tropik v2 : l'interface vivante. Barre du haut immersive, suggestions de recherche, mode sombre, héros animé (GSAP hébergé, jamais de CDN), apparition des sections,
   comptes à rebours des enchères, vue 360°. Tout s'arrête avec prefers-reduced-motion. Dernier fichier chargé : il démarre l'application. */
'use strict';
(() => {
  const TK = APP.tk, rpc = TK.rpc;
  const reduit = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const g = () => window.gsap;

  // ---------------------------------------------------------------- menu du haut (ordinateur) et rayons
  // 17/12 (lot 8) : même logique que la barre du bas (Boutique, Auto, Immo, Déposer) + Enchères et Location ; Atelier, Roue et Fidélité passent dans « Mon compte »
  // (connecté, l'ancien menu de 9 liens poussait la cloche hors de l'écran à 1366 px)
  APP.menu = () => [['#/u/boutique', 'Boutique'], ['#/recherche?rub=vetements', 'Vêtements'], ['#/recherche?rub=objets', 'Objets'], ['#/u/automobile', 'Auto'], ['#/u/immobilier', 'Immobilier'], ['#/favoris', '♥<span class="cache-visuel"> Favoris</span>'], ['#/panier', 'Panier' + (APP.nbPanier() ? ' (' + APP.nbPanier() + ')' : '')]];   // Profil uniquement en haut. Recherche uniquement en haut. Déposer : Profil haut > espace créateur.
  // rien d'autre que les rayons ici : enchères, location, roue et atelier sont déjà dans le menu du haut (pas de doublon)
  let rayonsCache = null, chipKey = null;

  // 20/12 Erwan : menu haut Ma Banque en 2 niveaux.
  // Niveau 1 : avatar Profil (seul Profil, en haut) | Bonjour | cloche. Niveau 2 : univers défilants. Recherche unique dessous.
  const UNIVERS = [
    ['tout','#/','Tout','▦'],['objets','#/recherche?rub=objets','Objets','▦'],['boutique','#/u/boutique','Boutique','🛍'],
    ['auto','#/u/automobile','Auto','🚗'],['immobilier','#/u/immobilier','Immobilier','⌂'],
    ['encheres','#/recherche?mode=enchere&tri=fin_proche','Enchères','🔨'],['roue','#/roue','Roue','◎'],
    ['vetements','#/recherche?rub=vetements','Vêtements','👕'],['chaussures','#/recherche?rub=chaussures','Chaussures','👟']
  ];
  const universActif = () => {
    const h = location.hash || '#/', [c, q = ''] = h.split('?'), u = new URLSearchParams(q);
    if (c === '#/roue') return 'roue';
    if (c === '#/encheres' || (u.get('mode') || '').split('|').includes('enchere')) return 'encheres';
    if (c === '#/u/automobile' || u.get('univers') === 'automobile') return 'auto';
    if (c === '#/u/immobilier' || u.get('univers') === 'immobilier') return 'immobilier';
    if (u.get('rub') === 'objets') return 'objets';
    if (u.get('rub') === 'vetements') return 'vetements';
    if (u.get('rub') === 'chaussures') return 'chaussures';
    if (c === '#/u/boutique' || u.get('univers') === 'boutique' || u.get('rub')) return 'boutique';
    return 'tout';
  };
  const enteteBanque = () => {
    const wrap = document.querySelector('#haut .wrap'); if (!wrap) return;
    const pf = $('#profilH');
    if (pf && !pf.classList.contains('mb-avatar')) {
      pf.classList.add('mb-avatar');
      const ini = document.createElement('span'); ini.className = 'mb-initiales'; ini.setAttribute('aria-hidden','true'); pf.appendChild(ini);
      wrap.prepend(pf);
    }
    let bj = wrap.querySelector('.mb-bonjour');
    if (!bj) { bj = document.createElement('div'); bj.className = 'mb-bonjour'; pf && pf.after(bj); }
    const prenom = (typeof profil !== 'undefined' && profil && profil.prenom) ? String(profil.prenom).trim() : '';
    const nom = (typeof profil !== 'undefined' && profil && profil.nom) ? String(profil.nom).trim() : '';
    bj.innerHTML = `<small>Bonjour</small><b>${esc(prenom || 'Tropik')}</b>`;
    const ini = pf && pf.querySelector('.mb-initiales');
    if (ini) ini.textContent = prenom ? (prenom[0] + (nom[0] || '')).toUpperCase() : '☰';
    const cl = $('#clocheApp');
    if (cl) {
      cl.hidden = false;
      cl.setAttribute('href', moi ? '#/notifs' : '#/connexion?retour=' + encodeURIComponent('#/notifs'));
      if (!cl.querySelector('svg')) cl.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 21h4"/></svg>';
      const n = (typeof nbNotifs !== 'undefined' && nbNotifs) ? nbNotifs : 0;
      let b = cl.querySelector('.badge');
      if (n && !b) { b = document.createElement('b'); b.className = 'badge'; cl.appendChild(b); }
      if (b) { b.hidden = !n; b.textContent = n ? String(n) : ''; }
      cl.setAttribute('aria-label', n ? `Notifications, ${n} nouvelle${n > 1 ? 's' : ''}` : 'Notifications');
    }
    let uni = wrap.querySelector('.mb-univers');
    if (!uni) {
      uni = document.createElement('nav'); uni.className = 'mb-univers'; uni.setAttribute('aria-label','Univers Tropik');
      const rech = wrap.querySelector('.rch-t'); rech ? wrap.insertBefore(uni, rech) : wrap.appendChild(uni);
    }
    const actif = universActif();
    uni.innerHTML = UNIVERS.map(([id,h,t,i]) => `<a href="${h}" data-univers="${id}" class="${id === actif ? 'on' : ''}" ${id === actif ? 'aria-current="page" aria-label="' + t + ', univers actuel"' : ''}>${id === actif ? `<span aria-hidden="true">${i}</span>` : t}</a>`).join('');
    const a = uni.querySelector('a.on');
    if (a && innerWidth < 1024) requestAnimationFrame(() => a.scrollIntoView({ inline:'center', block:'nearest', behavior: reduit() ? 'auto' : 'smooth' }));
  };
  APP.apresNav = async () => {
    enteteBanque();
    const z = $('#rayonsH'); if (!z) return;
    const mu = (location.hash || '#/').match(/^#\/u\/([a-z]+)/), code = mu ? mu[1] : 'boutique', key = mu ? mu[1] : 'accueil';
    if (chipKey !== key) {
      chipKey = key;
      if (!rayonsCache) { try { rayonsCache = await TK.rayons(); } catch (e) { rayonsCache = []; } }
      const src = code === 'occasion' ? 'boutique' : code;
      const suf = code === 'occasion' ? '&univers=occasion' : code !== 'boutique' ? '&univers=' + code : '';
      z.innerHTML = TK.familles(rayonsCache || []).filter(r => (r.univers || 'boutique') === src)
        .map(r => `<a href="#/recherche?rayon=${r.code}${suf}">${esc(r.icone)} ${esc(r.nom)}</a>`).join('');
    }
    // lien éclairé : la base ne compare que le début de l'adresse (« Location » s'allumait sur « Tous les articles ») ; ici on compare aussi le mode, les promos et le rayon
    const sig = h => { const [c, q = ''] = (h || '#/').split('?'), u = new URLSearchParams(q); if (c === '#/encheres') return '#/recherche|enchere||||';
      return c === '#/recherche' ? `${c}|${u.get('mode') || ''}|${u.get('promo') || ''}|${u.get('rayon') || ''}|${u.get('rub') || ''}|${u.get('etat') || ''}` : c; };
    const ici = sig(location.hash || '#/');
    document.querySelectorAll('#nav a, #rayonsH a').forEach(a => { const on = sig(a.getAttribute('href')) === ici; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    const t = $('#themeT'); if (t) t.setAttribute('aria-label', document.documentElement.dataset.theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre');
    // en-tête : panier (pastille) et profil (compte ou connexion) — la barre du bas, elle, montre les univers
    const pn = $('#panierH'), pf = $('#profilH');
    if (pn) { const n = APP.nbPanier(), b = pn.querySelector('.pastille'); if (b) { b.hidden = !n; b.textContent = n ? String(n) : ''; } if (n) pn.setAttribute('aria-label', 'Mon panier, ' + n + (n > 1 ? ' articles' : ' article')); }
    if (pf) { const h = moi ? '#/compte' : '#/connexion'; if (pf.getAttribute('href') !== h) pf.setAttribute('href', h); pf.setAttribute('aria-label', moi ? 'Mon compte' : 'Se connecter'); }
  };
  const q0 = APP.quitter; let minuteurs = [];
  APP.quitter = h => { if (q0) q0(h); minuteurs.forEach(clearInterval); minuteurs = []; cacherSugg(); document.body.dataset.page = h.split('?')[0].split('/')[1] || 'accueil'; $('#haut') && $('#haut').classList.remove('cache'); };

  // ---------------------------------------------------------------- mode clair / sombre
  const theme = t => { document.documentElement.dataset.theme = t; try { localStorage.setItem('tropik-theme-v2', t); localStorage.setItem('tropik-theme', t); } catch (e) { /* navigation privée */ } const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t === 'dark' ? '#000000' : '#F3F7F6'; };
  try { const t = localStorage.getItem('tropik-theme-v2'); theme(t === 'light' ? 'light' : 'dark'); } catch (e) { theme('dark'); }
  document.addEventListener('click', e => { if (e.target.closest('#themeT')) { theme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); APP.apresNav(); } });

  // ---------------------------------------------------------------- barre immersive : cachée en descendant, de retour en remontant
  let dernier = scrollY, ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      const y = scrollY, h = $('#haut'); ticking = false; if (!h) return;
      h.classList.toggle('ombre', y > 8);
      if (y > dernier + 6 && y > 90 && !document.activeElement.closest?.('#haut')) h.classList.add('cache'); else if (y < dernier - 4 || y < 60) h.classList.remove('cache');
      dernier = y;
    });
  }, { passive: true });

  // ---------------------------------------------------------------- recherche du haut avec suggestions
  const sugg = $('#sugg'), champ = document.querySelector('#fRechHaut input');
  const cacherSugg = () => { if (sugg) { sugg.hidden = true; sugg.innerHTML = ''; } };
  let tm = null;
  champ && champ.addEventListener('input', () => {
    clearTimeout(tm); const v = champ.value.trim(); if (v.length < 2) return cacherSugg();
    tm = setTimeout(async () => {
      try { const r = await rpc('tk_catalogue', { f: { q: v, limite: 5 } }); if (champ.value.trim() !== v) return;
        sugg.innerHTML = r.produits.length ? r.produits.map(p => `<a href="#/p/${p.id}" role="option"><span>${esc(p.titre)}</span><small>${esc(p.marque || '')}</small></a>`).join('') + `<a href="#/recherche?q=${encodeURIComponent(v)}"><b>Voir tous les résultats (${r.total})</b></a>` : r.suggestion ? `<a href="#/recherche?q=${encodeURIComponent(r.suggestion)}">Vous cherchiez « ${esc(r.suggestion)} » ?</a>` : '<a href="#/recherche">Aucun résultat : voir le catalogue</a>';
        sugg.hidden = false; } catch (e) { cacherSugg(); }
    }, 220);
  });
  document.addEventListener('click', e => { if (!e.target.closest('#fRechHaut')) cacherSugg(); else if (e.target.closest('#sugg a')) setTimeout(cacherSugg, 50); });
  $('#fRechHaut') && $('#fRechHaut').addEventListener('submit', e => { e.preventDefault(); const v = champ.value.trim(); cacherSugg(); champ.blur(); location.hash = '#/recherche' + (v ? '?q=' + encodeURIComponent(v) : ''); });
  // recherche depuis le héros de l'accueil (même destination que celle du haut)
  document.addEventListener('submit', e => {
    const f = e.target; if (!f || f.id !== 'heroRech') return;
    e.preventDefault();
    const i = f.querySelector('input'), v = i ? i.value.trim() : '';
    if (i) i.blur();
    location.hash = '#/recherche' + (v ? '?q=' + encodeURIComponent(v) : '');
  });
  addEventListener('keydown', e => { if (e.key === 'Escape') cacherSugg(); });

  // ---------------------------------------------------------------- héros animé
  const hero = () => {
    const h = $('#heroS'); if (!h) return; const sl = [...h.querySelectorAll('.hs')], pts = [...h.querySelectorAll('.hs-pts button')]; let k = 0, t = null, pause = false;
    const aller_ = n => {
      const nv = (n + sl.length) % sl.length; if (nv === k && sl[k].classList.contains('on')) return; const a = sl[k], b = sl[nv]; k = nv;
      pts.forEach((p, i) => p.setAttribute('aria-current', String(i === k))); sl.forEach(s => s.setAttribute('aria-hidden', String(s !== b)));
      if (g() && !reduit()) {
        b.classList.add('on'); g().fromTo(b, { opacity: 0 }, { opacity: 1, duration: .7, ease: 'power2.out' }); g().fromTo(b.querySelector('.fond'), { scale: 1.12 }, { scale: 1, duration: 1.6, ease: 'power2.out' });
        g().fromTo(b.querySelectorAll('.etiq,h1,h2,p,.btn'), { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: .7, stagger: .09, ease: 'power3.out', delay: .1 });
        g().to(a, { opacity: 0, duration: .6, onComplete: () => a.classList.remove('on') });
      } else { a.classList.remove('on'); b.classList.add('on'); }
    };
    const lancer = () => { clearInterval(t); if (!reduit()) t = setInterval(() => { if (!pause && !document.hidden) aller_(k + 1); }, 6500); minuteurs.push(t); };
    h.addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (!b) return; if (b.dataset.x === 'hero-prec') aller_(k - 1); else if (b.dataset.x === 'hero-suiv') aller_(k + 1); else if (b.dataset.x === 'hero-va') aller_(Number(b.dataset.k)); else return; lancer(); });
    h.addEventListener('mouseenter', () => { pause = true; }); h.addEventListener('mouseleave', () => { pause = false; }); h.addEventListener('focusin', () => { pause = true; }); h.addEventListener('focusout', () => { pause = false; });
    let x0 = null; h.addEventListener('pointerdown', e => { x0 = e.clientX; }); h.addEventListener('pointerup', e => { if (x0 != null && Math.abs(e.clientX - x0) > 50) { aller_(k + (e.clientX < x0 ? 1 : -1)); lancer(); } x0 = null; });
    if (g() && !reduit()) g().from(sl[0].querySelectorAll('.etiq,h1,p,.btn'), { y: 26, opacity: 0, duration: .8, stagger: .1, ease: 'power3.out' });
    lancer();
  };
  // apparition douce des sections et des cartes au défilement
  const reveler = () => {
    const l = [...document.querySelectorAll('.en-vue:not(.vu)')]; if (!l.length) return;
    if (reduit() || !('IntersectionObserver' in window)) { l.forEach(x => { x.classList.add('vu'); x.style.opacity = 1; x.style.transform = 'none'; }); return; }
    const o = new IntersectionObserver(es => es.forEach(en => { if (!en.isIntersecting) return; o.unobserve(en.target); en.target.classList.add('vu'); if (g()) g().to(en.target, { opacity: 1, y: 0, duration: .7, ease: 'power3.out' }); else { en.target.style.opacity = 1; en.target.style.transform = 'none'; } }), { rootMargin: '0px 0px -8% 0px' });
    l.forEach(x => o.observe(x));
  };
  // comptes à rebours (cartes et fiche d'enchère)
  const dur = ms => { const s = Math.max(0, Math.floor(ms / 1000)), j = Math.floor(s / 86400), hh = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60; return j ? `${j} j ${hh} h` : hh ? `${hh} h ${String(m).padStart(2, '0')} min` : `${m} min ${String(ss).padStart(2, '0')} s`; };
  const tic = () => document.querySelectorAll('[data-fin]').forEach(e => {
    const fin = new Date(e.dataset.fin).getTime(), debut = new Date(e.dataset.debut || 0).getTime(), n = Date.now(), cible = e.tagName === 'B' ? e : e.querySelector('b');
    cible.textContent = n < debut ? 'Début dans ' + dur(debut - n) : n >= fin ? 'Terminée' : (fin - n < 120000 ? '⚡ ' : '') + 'Fin dans ' + dur(fin - n);
  });
  setInterval(tic, 1000);
  setInterval(() => TK.rafraichirEnchere && TK.rafraichirEnchere(), 8000);
  TK.bump = sel => { const e = document.querySelector(sel); if (e && g() && !reduit()) g().fromTo(e, { scale: 1.18 }, { scale: 1, duration: .5, ease: 'elastic.out(1,.4)' }); };
  // vue 360° : glisser (souris ou doigt), curseur ou flèches ; zoom par double clic
  TK.v360 = (el, imgs) => {
    let i = 0, x0 = null, i0 = 0, zoom = false; const n = imgs.length, r = el.querySelector('input[type=range]');
    imgs.forEach(u => { const im = new Image(); im.src = (typeof photo === 'function' ? photo(u) : u); });
    const montre = k => { i = (k % n + n) % n; el.style.backgroundImage = `url('${photo(imgs[i])}')`; if (r) r.value = i; };
    montre(0);
    el.addEventListener('pointerdown', e => { if (e.target === r) return; x0 = e.clientX; i0 = i; el.setPointerCapture && el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', e => { if (x0 == null) return; montre(i0 - Math.round((e.clientX - x0) / (el.clientWidth / n * 1.4))); });
    el.addEventListener('pointerup', () => { x0 = null; }); el.addEventListener('pointercancel', () => { x0 = null; });
    el.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') montre(i - 1); else if (e.key === 'ArrowRight') montre(i + 1); });
    el.addEventListener('dblclick', () => { zoom = !zoom; el.style.backgroundSize = zoom ? '230%' : 'contain'; });
    r && r.addEventListener('input', () => montre(Number(r.value)));
  };

  // 18/12 Marketplace : grosses catégories compactes, annonces dès le premier écran (pas de tuiles géantes ni héros avant les produits)
  const universAccueil = () => {
    if (document.getElementById('universAccueil')) return;
    const app = document.getElementById('app'); if (!app) return;
    const wrap = app.querySelector('.accueil-t') || app;
    // Synthèse Mon Tropik : total réel du panier, œil masquer/afficher, grande carte + 4 tuiles.
    const panier = APP.nbPanier ? APP.nbPanier() : 0;
    let masque = false; try { masque = localStorage.getItem('tropik-synthese-masquee') === '1'; } catch (e) {}
    const synth = document.createElement('section'); synth.className = 'mb-synthese'; synth.setAttribute('aria-label','Mon Tropik');
    const lien = r => moi ? r : '#/connexion?retour=' + encodeURIComponent(r);
    synth.innerHTML = `
      <div class="mb-synthese-t"><div><small>Mon Tropik</small><strong data-total>${masque ? '••••' : panier + (panier > 1 ? ' articles suivis' : panier ? ' article suivi' : ' article suivi')}</strong></div>
      <div class="mb-synthese-actions"><button type="button" class="mb-rond" data-oeil aria-pressed="${masque}" aria-label="${masque ? 'Afficher le total' : 'Masquer le total'}">${masque ? '◉' : '⊘'}</button><button type="button" class="mb-rond" data-theme-menu aria-label="Basculer mode clair ou sombre">⋯</button></div></div>
      <div class="mb-carte"><div class="mb-carte-t"><div><h2>Mon panier</h2><p>Vendeurs identifiés · paiement à la remise</p></div><div class="mb-valeur"><span data-valeur>${masque ? '••••' : panier}</span><small>${panier > 1 ? 'articles' : 'article'}</small></div></div>
      <div class="mb-progression" aria-hidden="true"><i style="width:${Math.min(100, panier * 25)}%"></i></div>
      <div class="mb-carte-pied"><span>Aucune avance à envoyer</span><a href="#/panier">Voir le panier</a></div></div>
      <nav class="mb-raccourcis" aria-label="Raccourcis Tropik">
        <a href="#/favoris"><span aria-hidden="true">♥</span>Favoris</a>
        <a href="${lien('#/alertes')}"><span aria-hidden="true">🔔</span>Alertes</a>
        <a href="${lien('#/commandes')}"><span aria-hidden="true">▦</span>Commandes</a>
        <a class="ajouter" href="${lien('#/compte')}" aria-label="Ajouter une annonce via Profil, espace créateur"><span aria-hidden="true">+</span>Ajouter</a>
      </nav>`;
    synth.addEventListener('click', e => {
      if (e.target.closest('[data-theme-menu]')) { theme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); return; }
      const oeil = e.target.closest('[data-oeil]'); if (!oeil) return;
      masque = !masque;
      try { localStorage.setItem('tropik-synthese-masquee', masque ? '1' : '0'); } catch (x) {}
      synth.querySelector('[data-total]').textContent = masque ? '••••' : panier + (panier > 1 ? ' articles suivis' : ' article suivi');
      synth.querySelector('[data-valeur]').textContent = masque ? '••••' : String(panier);
      oeil.textContent = masque ? '◉' : '⊘'; oeil.setAttribute('aria-pressed', String(masque));
      oeil.setAttribute('aria-label', masque ? 'Afficher le total' : 'Masquer le total');
    });
    // Carrousel grandes cartes, sans fausse promo ni prix inventé.
    const car = document.createElement('section'); car.setAttribute('aria-label','À découvrir');
    car.innerHTML = `<h2 class="mb-section-t">Pour vous</h2><div class="mb-carrousel">
      <a class="mb-promo" href="#/recherche?mode=enchere&tri=fin_proche"><span class="mb-icone" aria-hidden="true">🔨</span><span><b>Enchères en cours</b><small>Offres suivies en direct</small></span></a>
      <a class="mb-promo" href="#/roue"><span class="mb-icone" aria-hidden="true">◎</span><span><b>Roue du jour</b><small>Un tour gratuit par jour</small></span></a>
      <a class="mb-promo" href="#/faq"><span class="mb-icone" aria-hidden="true">🛡</span><span><b>Aide anti-arnaque</b><small>Jamais d’avance à un inconnu</small></span></a>
      <a class="mb-promo" href="#/recherche?promo=1&tri=promos"><span class="mb-icone" aria-hidden="true">🏷</span><span><b>Promotions honnêtes</b><small>Prix barrés calculés par Tropik</small></span></a>
    </div><div class="mb-points" role="group" aria-label="Choisir une carte">${[0,1,2,3].map(i=>`<button type="button" data-point="${i}" class="${i===0?'on':''}" aria-label="Carte ${i+1}"></button>`).join('')}</div>`;
    const rail = car.querySelector('.mb-carrousel'), pts = [...car.querySelectorAll('[data-point]')];
    pts.forEach((b,i)=>b.addEventListener('click',()=>rail.scrollTo({left:i*(rail.clientWidth*.86),behavior:reduit()?'auto':'smooth'})));
    rail.addEventListener('scroll',()=>{ const i=Math.min(3,Math.round(rail.scrollLeft/(rail.clientWidth*.86||1))); pts.forEach((b,k)=>b.classList.toggle('on',k===i)); },{passive:true});
    // Grosses catégories conservées, après les premières annonces pour garder les annonces tôt.
    const sec = document.createElement('section'); sec.id = 'universAccueil'; sec.className = 'mp-cats'; sec.setAttribute('aria-label','Catégories');
    const cats = [['Tout','#/recherche','▦'],['Vêtements','#/recherche?rub=vetements','👕'],['Chaussures','#/recherche?rub=chaussures','👟'],['Objets','#/recherche?rub=objets','📦'],['Véhicules','#/u/automobile','🚗'],['Immobilier','#/u/immobilier','🏠'],['Seconde main','#/recherche?etat=occasion','♻️'],['Boutique','#/u/boutique','🛍️'],['Promotions','#/recherche?promo=1&tri=promos','🏷️'],['Location','#/recherche?mode=location','🔑'],['Enchères','#/recherche?mode=enchere&tri=fin_proche','🔨','En direct'],['Roue','#/roue','🎡','1×/jour'],['Toutes les catégories','#/rayons','☰']];
    sec.innerHTML = `<div class="mp-cats-t"><h2>Catégories</h2><span>Martinique et Antilles · vendeurs identifiés · paiement à la remise</span></div><nav class="mp-cats-g">${cats.map(([t,h,i,b])=>`<a href="${h}"><span aria-hidden="true">${i}</span><b>${t}</b>${b?`<em>${b}</em>`:''}</a>`).join('')}</nav>`;
    wrap.prepend(car); wrap.prepend(synth);
    const grille = wrap.querySelector('.prod-g');
    if (grille) grille.after(sec); else wrap.appendChild(sec);
  };
  TK.apresVue = nom => { if (nom === 'accueil') universAccueil(); reveler(); tic(); if (nom === 'accueil') hero(); if (g() && !reduit()) { const c = document.querySelectorAll('.prod-g .prod-c:not(.vu)'); if (c.length) { c.forEach(x => x.classList.add('vu')); g().from(c, { y: 20, opacity: 0, duration: .55, stagger: .04, ease: 'power2.out', clearProps: 'all' }); } } };
  document.addEventListener('click', e => { const c = e.target.closest('.coeur'); if (c) TK.bump && setTimeout(() => TK.bump('.coeur[aria-pressed=true]'), 0); });

  demarrer();
})();
