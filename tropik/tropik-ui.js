/* Karibazar v2 : l'interface vivante. Barre du haut immersive, suggestions de recherche, mode sombre, animations (GSAP hébergé, jamais de CDN), apparition des sections,
   comptes à rebours des enchères, vue 360°. Tout s'arrête avec prefers-reduced-motion. Dernier fichier chargé : il démarre l'application. */
'use strict';
(() => {
  const TK = APP.tk, rpc = TK.rpc;
  const reduit = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const g = () => window.gsap;

  // ---------------------------------------------------------------- menu du haut contextuel
  // L'ancien menu texte (#nav) et la rangée de rayons (#rayonsH) sont remplacés par ce menu : base.js ne remplit plus #nav.
  APP.menu = () => [];

  // 20/12 Erwan : menu haut Ma Banque en 2 niveaux.
  // Niveau 1 : avatar Profil (seul Profil, en haut) | Bonjour | cloche. Niveau 2 : univers défilants. Recherche unique dessous.
  // 20/12 (2) Erwan : niveau 2 CONTEXTUEL par page. Accueil = univers globaux ; page interne = seulement ses rubriques.
  // Chaque rubrique est un vrai filtre existant (mode, famille, public, bien, etat, promo, q) : aucun bouton mort.
  // 22/12 Erwan : chaque rubrique = une vraie catégorie de la base (rayon ou famille), jamais une recherche de texte qui ne trouve rien.
  // Les menus « objets », « mode », « auto », « immobilier » portent le nom de leur espace (TK.ESPACES).
  // 22/12 Erwan : en Mode, le genre (Femme, Homme, Enfant) est une 2e rangée de boutons, comme les pièces en Immobilier (RANGEES plus bas).
  const R = (id, t, i, params, lien) => ({ id, t, i, params, lien });
  const O = x => ({ rub: 'objets', ...x }), M = x => ({ rub: 'mode', ...x }), A = x => ({ univers: 'automobile', ...x }), I = x => ({ univers: 'immobilier', ...x });
  const ENC = { mode: 'enchere', tri: 'fin_proche' };
  const MENUS = {
    accueil: { ph: 'Rechercher sur Karibazar', items: [
      R('tout','Tout','▦',null,'#/'), R('objets','Objets','📦',null,'#/u/objets'), R('mode','Mode','👗',null,'#/u/mode'),
      R('auto','Auto','🚗',null,'#/u/automobile'), R('immobilier','Immobilier','⌂',null,'#/u/immobilier'),
      R('encheres','Enchères','🔨',{ ...ENC, ctx:'encheres' }), R('roue','Roue','◎',null,'#/roue'), R('autre','Toutes les catégories','☰',null,'#/rayons')] },
    objets: { ph: 'Rechercher un objet…', items: [
      R('tout','Tout','📦',null,'#/u/objets'), R('hightech','High-tech','💻',O({famille:'high-tech'})), R('telephone','Téléphones','📱',O({rayon:'telephone'})),
      R('electro','Électroménager','🧺',O({rayon:'appareils'})), R('meubles','Meubles','🛋',O({rayon:'meubles'})), R('maison','Maison et déco','🏠',O({rayon:'maison'})),
      R('bricolage','Bricolage et jardin','🛠',O({rayon:'bricolage'})), R('sport','Sport et loisirs','⚽',O({famille:'sport'})), R('enfants','Jouets et bébé','🧸',O({famille:'enfants'})),
      R('animaux','Animaux','🐾',O({famille:'animaux'})), R('bureau','Bureau','✏️',O({famille:'bureau'})), R('seconde','Seconde main','♻️',O({etat:'occasion'})), R('promos','Promotions','🏷',O({promo:'1',tri:'promos'})), R('location','À louer','🔑',O({mode:'location'})),
      R('encheres','Enchères','🔨',O(ENC)), R('autre','Toutes les catégories','☰',null,'#/rayons?ctx=objets')] },
    mode: { ph: 'Rechercher dans la Mode…', items: [
      R('tout','Tout','👗',null,'#/u/mode'), R('vetements','Vêtements','👕',{rub:'vetements'}), R('chaussures','Chaussures','👟',{rub:'chaussures'}),
      R('sacs','Sacs','👜',M({rayon:'sacs'})), R('bijoux','Bijoux et montres','⌚',M({rayon:'bijoux'})), R('accessoires','Accessoires','🧢',M({rayon:'accessoires'})),
      R('maillots','Maillots de bain','👙',M({rayon:'maillots'})), R('beaute','Beauté','💄',M({famille:'beaute'})), R('seconde','Seconde main','♻️',M({etat:'occasion'})),
      R('promos','Promotions','🏷',M({promo:'1',tri:'promos'})), R('crea','Fait aux Antilles','🌴',M({crea:'1'})),
      R('encheres','Enchères','🔨',M(ENC)), R('autre','Toutes les catégories','☰',null,'#/rayons?ctx=mode')] },
    auto: { ph: 'Marque, modèle, commune…', items: [
      R('tout','Tout','🚗',A({})), R('voitures','Voitures','🚘',A({rayon:'auto-voitures'})), R('motos','Motos et scooters','🏍',A({rayon:'auto-motos'})),
      R('utilitaires','Utilitaires','🚐',A({rayon:'auto-utilitaires'})), R('pieces','Pièces et accessoires','⚙️',{rub:'pieces-auto'}), R('location','Location','📅',A({mode:'location'})),
      R('encheres','Enchères','🔨',A(ENC)), R('autre','Toutes les catégories','☰',null,'#/rayons?ctx=auto')] },
    immobilier: { ph: 'Commune, type de bien…', items: [
      R('tout','Tout','⌂',I({})), R('vente','À vendre','🏠',I({rayon:'immo-ventes'})), R('location','À louer','🔑',I({rayon:'immo-locations-longue'})),
      R('vacances','Vacances','🌴',I({rayon:'immo-locations-saisonniere'})), R('terrain','Terrains','🌱',I({rayon:'immo-ventes-terrains'})), R('local','Locaux pro','🏢',I({rayon:'immo-locaux'})),
      R('encheres','Enchères','🔨',I(ENC)), R('autre','Toutes les catégories','☰',null,'#/rayons?ctx=immobilier')] },
    encheres: { ph: 'Rechercher une enchère…', items: [
      R('tout','Toutes','🔨',{ ...ENC, ctx:'encheres' }), R('objets','Objets','📦',{ ...ENC, rub:'objets', ctx:'encheres' }), R('mode','Mode','👗',{ ...ENC, rub:'mode', ctx:'encheres' }),
      R('auto','Auto','🚗',{ ...ENC, univers:'automobile', ctx:'encheres' }), R('immobilier','Immobilier','⌂',{ ...ENC, univers:'immobilier', ctx:'encheres' })] },
    roue: { ph: 'Rechercher sur Karibazar', items: [
      R('roue','Roue du jour','◎',null,'#/roue'), R('promos','Promotions','🏷',{promo:'1',tri:'promos',ctx:'roue'}), R('fidelite','Fidélité','⭐',null,'#/fidelite')] },
    compte: { ph: 'Rechercher sur Karibazar', items: [
      R('compte','Mon compte','👤',null,'#/compte'), R('favoris','Favoris','♥',null,'#/favoris'), R('alertes','Alertes','🔔',null,'#/alertes'),
      R('commandes','Commandes','▦',null,'#/commandes'), R('createur','Espace créateur','✚',null,'#/vendeur')] }
  };
  // R() avec 5e argument = lien direct (page, pas liste filtrée)
  const lienRub = it => it.params ? '#/recherche?' + new URLSearchParams(it.params).toString() : (it.lien || '#/');
  const PAGES_COMPTE = ['#/compte','#/favoris','#/alertes','#/commandes','#/vendeur','#/deposer','#/devenir-vendeur','#/messages','#/notifs','#/panier','#/commander','#/connexion','#/createur','#/annonce','#/pub'];
  // quel menu de rubriques montrer : celui de l'espace (TK.espaceDe), ou un menu à part (enchères, roue, compte, sous-menus vêtements/chaussures)
  const contexteDe = () => {
    const h = location.hash || '#/', [c, q = ''] = h.split('?'), u = new URLSearchParams(q), g = k => u.get(k) || '';
    if (TK.ctxPage && TK.ctxPage.h === h) return TK.ctxPage.esp;
    if (c === '#/' || c === '') return 'accueil';
    if (c === '#/roue' || c === '#/fidelite' || g('ctx') === 'roue') return 'roue';
    if (PAGES_COMPTE.includes(c) || /^#\/(vendeur|commande|facture|messages)\//.test(c)) return 'compte';
    if (c === '#/encheres' || c === '#/mes-encheres' || g('ctx') === 'encheres') return 'encheres';
    const e = TK.espaceDe(h);
    if (e && MENUS[e]) return e;
    if (g('mode').split('|').includes('enchere')) return 'encheres';
    return 'accueil';
  };
  const rubriqueActive = (ctx, items) => {
    const h = location.hash || '#/', [c, q = ''] = h.split('?'), u = new URLSearchParams(q);
    let best = null, score = -1;
    for (const it of items) {
      let sc = -1;
      if (it.lien && !it.params) { const [lc, lq = ''] = it.lien.split('?'), lu = new URLSearchParams(lq); sc = c === lc && (!lu.get('ctx') || lu.get('ctx') === u.get('ctx')) ? 2 : -1; }
      else if (it.params) {
        const cles = Object.keys(it.params).filter(k => k !== 'ctx');
        if (c === '#/recherche' && cles.every(k => (u.get(k) || '') === String(it.params[k]))) sc = cles.length;
        // une sous-catégorie allume la rubrique de sa grande catégorie (Sacs à main → Sacs)
        else if (c === '#/recherche' && it.params.rayon && cles.every(k => k === 'rayon' ? TK.racineDuRayon(u.get('rayon') || '') === it.params.rayon : (u.get(k) || '') === String(it.params[k]))) sc = cles.length - .5;
        // page univers sans filtre = rubrique Tout de cette page
        if (it.id === 'tout' && ((ctx === 'auto' && c === '#/u/automobile') || (ctx === 'immobilier' && c === '#/u/immobilier'))) sc = 1;
      }
      if (sc > score) { score = sc; best = it; }
    }
    return score >= 0 ? best.id : (items[0] && items[0].id);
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
    bj.innerHTML = `<small>Bonjour</small><b>${esc(prenom || 'Karibazar')}</b>`;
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
    const ctx = contexteDe(), menu = MENUS[ctx];
    document.body.dataset.mbCtx = ctx;
    let uni = wrap.querySelector('.mb-univers');
    if (!uni) {
      uni = document.createElement('nav'); uni.className = 'mb-univers';
      const rech = wrap.querySelector('.rch-t'); rech ? wrap.insertBefore(uni, rech) : wrap.appendChild(uni);
    }
    uni.setAttribute('aria-label', ctx === 'accueil' ? 'Univers Karibazar' : 'Rubriques');
    const actif = rubriqueActive(ctx, menu.items);
    // 21/12 Erwan : l'espace où l'on est (Mode, Auto…) monte dans la 1re ligne, à côté de la lune et de la cloche (téléphone) ;
    // 22/12 : sur ordinateur, les 5 espaces sont des onglets dans l'en-tête (on passe de Mode à Immobilier en un clic).
    const ES = TK.ESPACES, esp = menu.esp || (ES[ctx] ? ctx : null);
    const PUCE = { encheres: ['🔨', 'Enchères', '#/recherche?mode=enchere&tri=fin_proche&ctx=encheres'], roue: ['◎', 'Roue', '#/roue'], compte: ['👤', 'Compte', '#/compte'] };
    const ICO = { objets: '📦', mode: '👗', auto: '🚗', immobilier: '⌂' };
    const pc = esp && esp !== 'accueil' ? [ICO[esp], ES[esp].nom, ES[esp].lien] : PUCE[ctx];
    let puce = wrap.querySelector('.mb-ctx');
    if (pc) {
      if (!puce) { puce = document.createElement('a'); puce.className = 'mb-ctx'; const t = $('#themeT'); t ? wrap.insertBefore(puce, t) : wrap.appendChild(puce); }
      puce.href = pc[2]; puce.dataset.ctx = esp || ctx; puce.setAttribute('aria-label', 'Espace actuel : ' + pc[1] + ', revenir à son accueil');
      puce.innerHTML = `<span aria-hidden="true">${pc[0]}</span>${pc[1]}`;
    } else if (puce) puce.remove();
    const espNav = TK.espaceDe(location.hash || '#/');
    let tabs = wrap.querySelector('.mb-espaces');
    if (!tabs) { tabs = document.createElement('nav'); tabs.className = 'mb-espaces'; tabs.setAttribute('aria-label', 'Espaces Karibazar'); const lg = wrap.querySelector('.logo'); lg ? lg.after(tabs) : wrap.prepend(tabs); }
    tabs.innerHTML = ['accueil', 'objets', 'mode', 'auto', 'immobilier'].map(k => `<a href="${ES[k].lien}" data-esp="${k}" class="${k === espNav ? 'on' : ''}" ${k === espNav ? 'aria-current="page"' : ''}>${ES[k].nom}</a>`).join('');
    uni.innerHTML = menu.items.map(it => `<a href="${lienRub(it)}" data-rub="${it.id}" class="${it.id === actif ? 'on' : ''}" ${it.id === actif ? 'aria-current="page" aria-label="' + it.t + ', rubrique actuelle"' : ''}>${it.id === actif ? `<span aria-hidden="true">${it.i}</span> ${it.t}` : it.t}</a>`).join('');
    const a = uni.querySelector('a.on');
    if (a && innerWidth < 1024) requestAnimationFrame(() => a.scrollIntoView({ inline:'center', block:'nearest', behavior: reduit() ? 'auto' : 'smooth' }));
    // recherche unique : placeholder de la page/rubrique active
    const champH = wrap.querySelector('#fRechHaut input');
    if (champH) { const it = menu.items.find(x => x.id === actif); champH.placeholder = it && it.id === 'autre' ? 'Rechercher une catégorie…' : it && it.id === 'encheres' ? 'Rechercher une enchère…' : it && it.id === 'pieces' ? 'Pièce, marque, modèle…' : ctx === 'accueil' || !it || it.id === 'tout' ? menu.ph : 'Rechercher : ' + it.t.toLowerCase() + '…'; }
    // 2e rangée de boutons, qui GARDE les autres filtres : pièces en Immobilier (Studio / T2..T5+ = bien + chambres_min réels),
    // genre en Mode (public : Femme / Homme / Enfant ; « Mixte » est compté avec chacun par la base)
    const RANGEES = {
      immobilier: { nom: 'Nombre de pièces', base: { univers: 'immobilier' }, cles: ['bien', 'chambres_min'],
        opts: [['Toutes pièces', {}], ['Studio', { bien: 'studio' }], ['T2', { chambres_min: '1' }], ['T3', { chambres_min: '2' }], ['T4', { chambres_min: '3' }], ['T5+', { chambres_min: '4' }]] },
      mode: { nom: 'Pour qui', base: { rub: 'mode' }, cles: ['public'],
        opts: [['Tous', {}], ['Femme', { public: 'femme' }], ['Homme', { public: 'homme' }], ['Enfant', { public: 'enfant' }]] }
    };
    const [c0, q0 = ''] = (location.hash || '#/').split('?'), cur = new URLSearchParams(c0 === '#/recherche' ? q0 : '');
    let rang2 = wrap.querySelector('.mb-pieces');
    const RG = RANGEES[ctx];
    if (RG) {
      if (!rang2) { rang2 = document.createElement('nav'); rang2.className = 'mb-pieces'; wrap.appendChild(rang2); }
      rang2.setAttribute('aria-label', RG.nom);
      rang2.innerHTML = RG.opts.map(([t, extra]) => {
        const p = new URLSearchParams(cur); RG.cles.forEach(k => p.delete(k)); p.delete('decalage');
        for (const [k, v] of Object.entries(RG.base)) if (!p.get(k)) p.set(k, v);
        for (const [k, v] of Object.entries(extra)) p.set(k, v);
        const on = RG.cles.every(k => (cur.get(k) || '') === (extra[k] || ''));
        return `<a href="#/recherche?${p.toString()}" class="${on ? 'on' : ''}" ${on ? 'aria-current="true"' : ''}>${t}</a>`;
      }).join('');
      wrap.classList.add('mb-avec-pieces');
    } else { if (rang2) rang2.remove(); wrap.classList.remove('mb-avec-pieces'); }
    // en Mode, le genre choisi suit quand on change de rubrique (Femme puis Chaussures = chaussures femme)
    if (ctx === 'mode' && cur.get('public')) uni.querySelectorAll('a[href^="#/recherche?"]').forEach(a => { const u = new URLSearchParams(a.getAttribute('href').split('?')[1]); u.set('public', cur.get('public')); a.href = '#/recherche?' + u.toString(); });
    // 22/12 : « Où ? » dans la barre de recherche (comme sur un site d'annonces) : le territoire choisi vaut pour toutes les listes
    terrBouton(wrap);
    // barre du bas : la même règle que les onglets (l'espace de l'adresse, ou celui du produit sur sa fiche)
    const lienBas = espNav ? ES[espNav].lien : null;
    document.querySelectorAll('.bas a').forEach(x => {
      const on = lienBas && x.getAttribute('href') === lienBas;
      x.classList.toggle('on', !!on);
      if (on) x.setAttribute('aria-current','page'); else x.removeAttribute('aria-current');
    });
  };
  // ---------------------------------------------------------------- territoire (Martinique, Guadeloupe…) : bouton dans la recherche + fenêtre de choix
  const COURT = { 'Saint-Barthélemy': 'St-Barth', 'Saint-Martin': 'St-Martin', 'La Réunion': 'Réunion', 'Hexagone et Corse': 'Hexagone' };
  const PIN = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>';
  const terrBouton = wrap => TK.pret10().then(ok => {
    const f = wrap.querySelector('#fRechHaut'); if (!ok || !f) return;
    let b = f.querySelector('.mb-terr');
    if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = 'mb-terr'; b.setAttribute('aria-haspopup', 'dialog'); f.appendChild(b); }
    const t = TK.terr();
    b.classList.toggle('choisi', !!t);
    b.innerHTML = `${PIN}<span>${esc(t ? (COURT[t] || t) : 'Partout')}</span>`;
    b.setAttribute('aria-label', `Territoire : ${t || 'tous les territoires'}. Changer de territoire`);
  });
  const nbAnn = n => n == null ? '' : n ? `${n} annonce${n > 1 ? 's' : ''}` : 'Aucune annonce';
  const choisirTerritoire = async () => {
    const cur = TK.terr();
    const d = document.createElement('dialog'); d.className = 'terr-d'; d.setAttribute('aria-labelledby', 'terrT');
    const ligne = (v, nom) => `<button type="button" class="terr-o${v === cur ? ' on' : ''}" data-terr="${esc(v)}" aria-pressed="${v === cur}"><b>${esc(nom)}</b><i data-n="${esc(v)}"></i></button>`;
    d.innerHTML = `<form method="dialog" class="terr-in"><button class="terr-x" aria-label="Fermer">×</button>
      <h2 id="terrT">Où cherchez-vous ?</h2><p class="muted">Karibazar montre les annonces du territoire choisi. Vous pouvez changer quand vous voulez.</p>
      <div class="terr-l">${ligne('', 'Tous les territoires')}${TK.TERRS_ANN.map(t => ligne(t, t)).join('')}</div></form>`;
    document.body.appendChild(d); d.showModal();
    d.addEventListener('close', () => d.remove());
    d.addEventListener('click', ev => {
      if (ev.target === d) return d.close();   // clic sur le fond
      const o = ev.target.closest('[data-terr]'); if (!o) return;
      const v = o.dataset.terr; d.close();
      if (v === cur) return;
      TK.choisirTerr(v); toast(v ? 'Annonces : ' + v : 'Annonces de tous les territoires'); rendre();
    });
    // nombres d'annonces par territoire : comptés par la base (facette), jamais ici
    try {
      const r = await rpc('tk_catalogue', { f: { territoires: [], limite: 0 } }), m = new Map(((r.facettes || {}).territoires || []).map(x => [x.v, x.n]));
      d.querySelectorAll('[data-n]').forEach(i => { const v = i.dataset.n; i.textContent = nbAnn(v ? (m.get(v) || 0) : r.total); });
    } catch (e) { /* sans les nombres, la liste reste utilisable */ }
  };
  document.addEventListener('click', e => {
    if (e.target.closest('.mb-terr')) { e.preventDefault(); choisirTerritoire(); }
    else if (e.target.closest('[data-terr-tous]')) { TK.choisirTerr(''); toast('Annonces de tous les territoires'); rendre(); }
  });
  const LUNE = '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>', SOLEIL = '<path d="M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>';
  // pages-listes : l'en-tête garde ses rubriques et la recherche ; les autres pages intérieures (fiche, panier, compte…) ont une seule ligne
  const LISTES_P = ['accueil', 'u', 'recherche', 'rayons', 'encheres', 'mes-encheres', 'roue', 'fidelite', 'fait-aux-antilles', 'collection'];
  APP.apresNav = () => {
    document.body.dataset.entete = LISTES_P.includes(document.body.dataset.page || 'accueil') ? 'complet' : 'compact';
    enteteBanque();
    const t = $('#themeT'), sombre = document.documentElement.dataset.theme === 'dark';
    if (t) { t.setAttribute('aria-label', sombre ? 'Passer en mode clair' : 'Passer en mode sombre'); const sv = t.querySelector('svg'); if (sv) sv.innerHTML = sombre ? SOLEIL : LUNE; }
    // en-tête : panier (pastille) et profil (compte ou connexion) — la barre du bas, elle, montre les univers
    const pn = $('#panierH'), pf = $('#profilH');
    if (pn) { const n = APP.nbPanier(), b = pn.querySelector('.pastille'); if (b) { b.hidden = !n; b.textContent = n ? String(n) : ''; } if (n) pn.setAttribute('aria-label', 'Mon panier, ' + n + (n > 1 ? ' articles' : ' article')); }
    if (pf) { const h = moi ? '#/compte' : '#/connexion'; if (pf.getAttribute('href') !== h) pf.setAttribute('href', h); pf.setAttribute('aria-label', moi ? 'Mon compte' : 'Se connecter'); }
  };
  const q0 = APP.quitter;
  APP.quitter = h => { if (q0) q0(h); cacherSugg(); document.body.dataset.page = h.split('?')[0].split('/')[1] || 'accueil'; $('#haut') && $('#haut').classList.remove('cache'); };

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
  $('#fRechHaut') && $('#fRechHaut').addEventListener('submit', e => { e.preventDefault(); const v = champ.value.trim(); cacherSugg(); champ.blur();
    // la recherche reste dans la page/rubrique active (Auto, Immobilier, Boutique…) au lieu de repartir de zéro
    const ctx = contexteDe(), menu = MENUS[ctx], it = menu.items.find(x => x.id === rubriqueActive(ctx, menu.items));
    const p = new URLSearchParams(it && it.params ? it.params : {});
    if (v) p.set('q', v); else p.delete('q');
    location.hash = '#/recherche' + (p.toString() ? '?' + p.toString() : ''); });
  addEventListener('keydown', e => { if (e.key === 'Escape') cacherSugg(); });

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
    // Synthèse Mon Karibazar : total réel du panier, œil masquer/afficher, grande carte + 4 tuiles.
    const panier = APP.nbPanier ? APP.nbPanier() : 0;
    let masque = false; try { masque = localStorage.getItem('tropik-synthese-masquee') === '1'; } catch (e) {}
    const synth = document.createElement('section'); synth.className = 'mb-synthese'; synth.setAttribute('aria-label','Mon Karibazar');
    const lien = r => moi ? r : '#/connexion?retour=' + encodeURIComponent(r);
    synth.innerHTML = `
      <div class="mb-synthese-t"><div><small>Mon Karibazar</small><strong data-total>${masque ? '••••' : panier + (panier > 1 ? ' articles suivis' : panier ? ' article suivi' : ' article suivi')}</strong></div>
      <div class="mb-synthese-actions"><button type="button" class="mb-rond" data-oeil aria-pressed="${masque}" aria-label="${masque ? 'Afficher le total' : 'Masquer le total'}">${masque ? '◉' : '⊘'}</button></div></div>
      <div class="mb-carte"><div class="mb-carte-t"><div><h2>Mon panier</h2><p>Vendeurs identifiés · paiement à la remise</p></div><div class="mb-valeur"><span data-valeur>${masque ? '••••' : panier}</span><small>${panier > 1 ? 'articles' : 'article'}</small></div></div>
      <div class="mb-progression" aria-hidden="true"><i style="width:${Math.min(100, panier * 25)}%"></i></div>
      <div class="mb-carte-pied"><span>Aucune avance à envoyer</span><a href="#/panier">Voir le panier</a></div></div>
      <nav class="mb-raccourcis" aria-label="Raccourcis Karibazar">
        <a href="#/favoris"><span aria-hidden="true">♥</span>Favoris</a>
        <a href="${lien('#/alertes')}"><span aria-hidden="true">🔔</span>Alertes</a>
        <a href="${lien('#/commandes')}"><span aria-hidden="true">▦</span>Commandes</a>
        <a class="ajouter" href="${lien('#/compte')}" aria-label="Ajouter une annonce via Profil, espace créateur"><span aria-hidden="true">+</span>Ajouter</a>
      </nav>`;
    synth.addEventListener('click', e => {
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
      <a class="mb-promo" href="#/recherche?promo=1&tri=promos"><span class="mb-icone" aria-hidden="true">🏷</span><span><b>Promotions honnêtes</b><small>Prix barrés calculés par Karibazar</small></span></a>
    </div><div class="mb-points" role="group" aria-label="Choisir une carte">${[0,1,2,3].map(i=>`<button type="button" data-point="${i}" class="${i===0?'on':''}" aria-label="Carte ${i+1}"></button>`).join('')}</div>`;
    const rail = car.querySelector('.mb-carrousel'), pts = [...car.querySelectorAll('[data-point]')];
    pts.forEach((b,i)=>b.addEventListener('click',()=>rail.scrollTo({left:i*(rail.clientWidth*.86),behavior:reduit()?'auto':'smooth'})));
    rail.addEventListener('scroll',()=>{ const i=Math.min(3,Math.round(rail.scrollLeft/(rail.clientWidth*.86||1))); pts.forEach((b,k)=>b.classList.toggle('on',k===i)); },{passive:true});
    // Grosses catégories conservées, après les premières annonces pour garder les annonces tôt.
    const sec = document.createElement('section'); sec.id = 'universAccueil'; sec.className = 'mp-cats'; sec.setAttribute('aria-label','Catégories');
    const cats = [['Objets','#/u/objets','📦'],['Mode','#/u/mode','👗'],['Vêtements','#/recherche?rub=vetements','👕'],['Chaussures','#/recherche?rub=chaussures','👟'],['Beauté','#/recherche?rub=mode&famille=beaute','💄'],['High-tech','#/recherche?rub=objets&famille=high-tech','💻'],['Maison','#/recherche?rub=objets&rayon=maison','🏠'],['Véhicules','#/u/automobile','🚗'],['Immobilier','#/u/immobilier','🏡'],['Seconde main','#/recherche?etat=occasion','♻️'],['Promotions','#/recherche?promo=1&tri=promos','🏷️'],['Location','#/recherche?mode=location','🔑'],['Enchères','#/recherche?mode=enchere&tri=fin_proche&ctx=encheres','🔨','En direct'],['Roue','#/roue','🎡','1×/jour'],['Toutes les catégories','#/rayons','☰']];
    sec.innerHTML = `<div class="mp-cats-t"><h2>Catégories</h2><span>Martinique et Antilles · vendeurs identifiés · paiement à la remise</span></div><nav class="mp-cats-g">${cats.map(([t,h,i,b])=>`<a href="${h}"><span aria-hidden="true">${i}</span><b>${t}</b>${b?`<em>${b}</em>`:''}</a>`).join('')}</nav>`;
    wrap.prepend(car); wrap.prepend(synth);
    const grille = wrap.querySelector('.prod-g');
    if (grille) grille.after(sec); else wrap.appendChild(sec);
  };
  TK.apresVue = nom => { if (nom === 'accueil') universAccueil(); reveler(); tic(); if (g() && !reduit()) { const c = document.querySelectorAll('.prod-g .prod-c:not(.vu)'); if (c.length) { c.forEach(x => x.classList.add('vu')); g().from(c, { y: 20, opacity: 0, duration: .55, stagger: .04, ease: 'power2.out', clearProps: 'all' }); } } };
  document.addEventListener('click', e => { const c = e.target.closest('.coeur'); if (c) TK.bump && setTimeout(() => TK.bump('.coeur[aria-pressed=true]'), 0); });

  demarrer();
})();
