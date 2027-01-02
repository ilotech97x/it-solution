/* Script commun du site ilo-tech.com (gabarit unique ; plan du site v3 du 05/12/2026).
   1) Anciens liens (/?cat=…, /?svc=…, /?panier=…, devis.html…) : envoyés vers le panier unique (panier.html) ou « Mes demandes ».
   2) Navigation d'appli (V4, 06/12) : menu déroulant « Services », mode jour/nuit, glisser entre les pages sur téléphone, flèche Retour, feuille Contact, bulle d'ajout.
   3) Panier unique (localStorage « iloPanier ») : sur le côté sur ordinateur, barre résumée au-dessus de la barre du bas sur téléphone.
   4) Sélecteur : accueil (7 univers + recherche dans tout) et pages d'univers (sous-catégories, recherche limitée à l'univers).
   5) « Ouvert maintenant » (heure de Martinique), réparation appareil → modèle → panne, suivi d'une demande. */
(function () {
  'use strict';
  var q = location.search, h = location.hash, chemin = location.pathname;
  /* Mode jour / nuit, posé AVANT l'affichage (ce script est dans <head>) : pas de flash blanc. */
  function appliquerTheme(t) {
    var racine = document.documentElement;
    if (racine.hasAttribute('data-clair-seul')) t = 'light';
    racine.setAttribute('data-theme', t);
    var metas = document.querySelectorAll('meta[name="theme-color"]');
    for (var i = 0; i < metas.length; i++) metas[i].setAttribute('content', t === 'dark' ? '#0f141b' : '#f5f3ee');
  }
  (function () { var t = null; try { t = localStorage.getItem('iloTheme'); } catch (x) {} appliquerTheme(t === 'dark' || t === 'light' ? t : (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')); })();
  /* Glissement entre les pages (transition de page du navigateur) : sens donné par la page d'avant. */
  var ORDRE_ONGLETS = ['/', '/panier.html', '/espace-client.html'];   // ordre des onglets de la barre du bas (Rechercher reste sur l'accueil)
  var ongletCourant = function () { return ORDRE_ONGLETS.indexOf(chemin === '/index.html' ? '/' : chemin); };
  function sens(s) { try { sessionStorage.setItem('iloSens', s); } catch (x) {} }
  (function () { var s = null; try { s = sessionStorage.getItem('iloSens'); sessionStorage.removeItem('iloSens'); } catch (x) {} if (s) { document.documentElement.setAttribute('data-sens', s); setTimeout(function () { document.documentElement.removeAttribute('data-sens'); }, 700); } })();
  /* Sur téléphone : glisser à gauche = page suivante, à droite = page précédente (onglets du bas, ou univers voisins sur une page d'univers). */
  function glisser() {
    if (!('ontouchstart' in window) || !window.matchMedia || !matchMedia('(max-width: 900px)').matches) return;
    var univers = [].slice.call(document.querySelectorAll('#menuUnivers li a')).map(function (a) { return a.getAttribute('href'); }).filter(function (u) { return u !== '/boutique.html'; });
    var liste = univers.indexOf(chemin) >= 0 ? univers : ongletCourant() >= 0 ? ORDRE_ONGLETS : null;
    if (!liste) return;
    var ici = liste === univers ? univers.indexOf(chemin) : ongletCourant(), x0 = 0, y0 = 0, t0 = 0, actif = false;
    var bloque = function (el) {
      if (el.closest('input, textarea, select, dialog, .menu-univers, [data-no-swipe]')) return true;
      for (var n = el; n && n !== document.body; n = n.parentElement) { var o = getComputedStyle(n).overflowX; if ((o === 'auto' || o === 'scroll') && n.scrollWidth > n.clientWidth + 2) return true; }
      return false;
    };
    var menuOuvert = function () { var m = document.getElementById('menuUnivers'); return m && !m.hidden; };
    document.addEventListener('touchcancel', function () { actif = false; }, { passive: true });
    document.addEventListener('touchstart', function (e) {
      var t = e.touches[0]; actif = e.touches.length === 1 && t.clientX > 24 && t.clientX < innerWidth - 24 && !bloque(e.target) && !menuOuvert()
        && !(window.visualViewport && visualViewport.scale > 1.01);
      x0 = t.clientX; y0 = t.clientY; t0 = Date.now();
    }, { passive: true });
    document.addEventListener('touchend', function (e) {
      if (!actif) return; actif = false;
      if (String(window.getSelection ? getSelection() : '').length || menuOuvert()) return;
      var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0;
      if (Math.abs(dx) < 70 || Math.abs(dx) < 2 * Math.abs(dy) || Date.now() - t0 > 700) return;
      var j = ici + (dx < 0 ? 1 : -1); if (j < 0 || j >= liste.length) return;
      sens(dx < 0 ? 'suivant' : 'precedent');
      location.href = liste[j];
    }, { passive: true });
  }
  if (/^\/devis\.html$/.test(chemin)) { location.replace(/^#suivi/.test(h) ? '/espace-client.html' : '/panier.html' + q + (/^#(rdv|devis)$/.test(h) ? h : '')); return; }
  if (/^\/(index\.html)?$/.test(chemin) && (/[?&](cat|svc|pole|ref|offre|sel|pack|panier)=/.test(q) || /^#(filtre=|suivi|devis|rdv)/.test(h))) {
    location.replace(/^#suivi/.test(h) || /[?&]ref=/.test(q) ? '/espace-client.html' + q : '/panier.html' + q + (/^#(rdv|devis)$/.test(h) ? h : '')); return;
  }

  document.addEventListener('DOMContentLoaded', function () {
    navigation();
    reparation();
    selecteur();
    panierVues();
    mesDemandes();
    var d = document.querySelector('#dispo[data-horaires]');   // sur devis.html, #dispo appartient à app.js
    if (!d) return;
    var H; try { H = JSON.parse(d.getAttribute('data-horaires')); } catch (e) { return; }
    var JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
    var mq = new Date(Date.now() - 4 * 3600 * 1000);   // Martinique : UTC-4 toute l'année
    var j = mq.getUTCDay(), heure = mq.getUTCHours() + mq.getUTCMinutes() / 60, plage = H[j];
    var txt = d.querySelector('span');
    if (plage && heure >= plage[0] && heure < plage[1]) { txt.textContent = 'Ouvert maintenant, jusqu’à ' + plage[1] + ' h'; return; }
    d.classList.add('ferme');
    for (var k = 0; k < 8; k++) {
      var jj = (j + k) % 7, p = H[jj];
      if (!p || (k === 0 && heure >= p[0])) continue;
      txt.textContent = 'Fermé · ouvre ' + (k === 0 ? 'aujourd’hui' : k === 1 ? 'demain' : JOURS[jj]) + ' à ' + p[0] + ' h';
      return;
    }
  });

  /* ---------- outils communs ---------- */
  var ech = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var eur = function (n) { return (Math.round(n * 100) / 100).toString().replace('.', ',') + ' €'; };
  var norm = function (t) { return String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’'`-]/g, ' ').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); };
  var ICO = function (c) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + c + '</svg>'; };
  var FLECHE = '<path d="M5 12h14M13 6l6 6-6 6"/>', PANIER_ICO = '<path d="M3.5 5h2.7l2 9.5h9.3l1.8-7H7"/><circle cx="10" cy="19" r="1.1"/><circle cx="17" cy="19" r="1.1"/>';

  /* ---------- PANIER UNIQUE (localStorage « iloPanier », partagé par toutes les pages du gabarit) ----------
     Un article = { id: service de data.js, n: nom, b: prix de base, m: 1 si mensuel, o: [[option, libellé, prix]], app, panne }.
     Le prix est celui de data.js au moment de l'ajout ; le devis (app.js) recalcule tout et vérifie chaque identifiant. */
  var CLE = 'iloPanier';
  var Panier = (function () {
    var ecouteurs = [];
    var valide = function (a) { return a && typeof a.id === 'string' && /^[\w-]+$/.test(a.id) && typeof a.n === 'string' && typeof a.b === 'number' && Array.isArray(a.o); };
    var lire = function () { try { var j = JSON.parse(localStorage.getItem(CLE)); if (j && Array.isArray(j.items)) return j.items.filter(valide); } catch (e) {} return []; };
    var ecrire = function (items) { try { localStorage.setItem(CLE, JSON.stringify({ v: 1, items: items })); } catch (e) {} avertir(); };
    var avertir = function () { ecouteurs.forEach(function (f) { f(); }); };
    var prix = function (a) { return a.b + a.o.reduce(function (t, x) { return t + (x[2] || 0); }, 0); };
    // forfait « ordinateur » : plusieurs soucis sur le même ordinateur = un seul forfait (services du même groupe g ; appareils différents = deux forfaits)
    var prixListe = function (l) {
      var vus = [];
      return l.map(function (a) {
        if (!a.g) return prix(a);
        if (vus.some(function (b) { return b.g === a.g && (!a.app || !b.app || a.app === b.app); })) return prix(a) - a.b;
        vus.push(a); return prix(a);
      });
    };
    window.addEventListener('storage', function (e) { if (e.key === CLE) avertir(); });
    return {
      lire: lire, prix: prix, prixListe: prixListe,
      a: function (id) { return lire().filter(function (x) { return x.id === id; })[0] || null; },
      ajouter: function (art) { var l = lire().filter(function (x) { return x.id !== art.id && !(art.pk && x.pk) && !(art.ids && art.ids.indexOf(x.id) >= 0); }); l.push(art); ecrire(l); },   // une seule formule par demande ; la formule remplace les services qu'elle contient
      remplacer: function (items) { ecrire(items); },
      retirer: function (id) { ecrire(lire().filter(function (x) { return x.id !== id; })); },
      options: function (id, o) { var l = lire(); l.forEach(function (x) { if (x.id === id) x.o = o; }); ecrire(l); },
      vider: function () { ecrire([]); },
      totaux: function () { var t = { n: 0, once: 0, mois: 0, des: false }, l = lire(), inc = []; l.forEach(function (a) { if (a.ids) inc = inc.concat(a.ids); }); l = l.filter(function (a) { return a.pk || inc.indexOf(a.id) < 0; }); var px = prixListe(l); l.forEach(function (a, i) { t.n++; if (a.m) t.mois += px[i]; else { t.once += px[i]; if (!a.pk && !a.f) t.des = true; } }); return t; },
      surChangement: function (f) { ecouteurs.push(f); },
      sel: function (avecFormule) { return lire().filter(function (x) { return avecFormule || !x.pk; }).map(function (x) { return x.id + (x.o.length ? ':' + x.o.map(function (o) { return o[0]; }).join('+') : ''); }).join(','); },
      lien: function (kind) { return '/panier.html' + (kind ? '?kind=' + kind : ''); },
      lienPartage: function () { return location.origin + '/panier.html?panier=' + encodeURIComponent(this.sel(true)).replace(/%2C/g, ',').replace(/%3A/g, ':').replace(/%2B/g, '+'); },
      message: function () {
        var l = lire(), t = this.totaux(), px = prixListe(l);
        return 'Bonjour IloTech, voici ma demande :\n' + l.map(function (a, i) { return '- ' + a.n + (a.o.length ? ' (' + a.o.map(function (o) { return o[1]; }).join(', ') + ')' : '') + (a.app ? ' [' + a.app + ' : ' + (a.panne || '') + ']' : '') + ' : ' + (a.g && !px[i] ? 'compris dans le forfait' : (a.pk || a.f ? '' : 'dès ') + eur(px[i])) + (a.m ? '/mois' : ''); }).join('\n')
          + '\nTotal : ' + texteTotal(t) + (l.some(function (a) { return a.h === 1; }) ? ' en agence (chez moi : au temps passé)' : '') + '\nMerci de me recontacter.';
      }
    };
  })();
  window.iloPanier = Panier;
  var texteTotal = function (t) {
    var des = t.des ? 'dès ' : '';
    if (t.once && t.mois) return des + eur(t.once) + ' + ' + eur(t.mois) + '/mois';
    if (t.mois) return 'dès ' + eur(t.mois) + '/mois';
    return t.once ? des + eur(t.once) : 'gratuit';
  };

  /* ---------- NAVIGATION D'APPLI ---------- */
  function navigation() {
    // menu déroulant « Services » : les 7 univers et la boutique
    var bt = document.querySelector('.ent-services'), mu = document.getElementById('menuUnivers');
    if (bt && mu) {
      var ouvrirMenu = function (oui) { mu.hidden = !oui; bt.setAttribute('aria-expanded', oui ? 'true' : 'false'); document.body.classList.toggle('menu-ouvert', oui); };
      bt.addEventListener('click', function (e) { e.stopPropagation(); ouvrirMenu(mu.hidden); if (!mu.hidden) { var a = mu.querySelector('a'); if (a) a.focus(); } });
      document.addEventListener('click', function (e) { if (!mu.hidden && !e.target.closest('#menuUnivers')) ouvrirMenu(false); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !mu.hidden) { ouvrirMenu(false); bt.focus(); } });
      document.addEventListener('focusin', function (e) { if (!mu.hidden && !e.target.closest('.ent')) ouvrirMenu(false); });
    }
    // mode jour / nuit (le choix est gardé ; par défaut celui du téléphone)
    var tb = document.querySelector('[data-theme-bascule]');
    if (tb) {
      var majBouton = function () { var nuit = document.documentElement.getAttribute('data-theme') === 'dark'; tb.setAttribute('aria-label', nuit ? 'Passer en mode jour' : 'Passer en mode nuit'); tb.setAttribute('aria-pressed', nuit ? 'true' : 'false'); };
      if (document.documentElement.hasAttribute('data-clair-seul')) tb.hidden = true;
      tb.addEventListener('click', function () { var nuit = document.documentElement.getAttribute('data-theme') !== 'dark'; appliquerTheme(nuit ? 'dark' : 'light'); try { localStorage.setItem('iloTheme', nuit ? 'dark' : 'light'); } catch (x) {} majBouton(); });
      majBouton();
    }
    // onglets de la barre du bas : glissement dans le bon sens
    document.querySelectorAll('.barre-app a').forEach(function (a) { a.addEventListener('click', function () { var i = ORDRE_ONGLETS.indexOf(a.getAttribute('href')), j = ongletCourant(); if (i >= 0 && j >= 0 && i !== j) sens(i > j ? 'suivant' : 'precedent'); }); });
    glisser();
    // flèche Retour : la page précédente du site si on en vient, sinon la page parente
    var r = document.querySelector('[data-retour]');
    if (r) r.addEventListener('click', function (e) {
      var ref = document.referrer; if (!ref) return;
      try { if (new URL(ref).origin === location.origin && history.length > 1) { e.preventDefault(); history.back(); } } catch (x) {}
    });
    // feuille Contact (barre du bas et en-tête)
    var f = document.getElementById('contactFeuille');
    if (f && typeof f.showModal === 'function') {
      document.addEventListener('click', function (e) { var b = e.target.closest('[data-contact]'); if (b) { e.preventDefault(); f.showModal(); } });
      f.addEventListener('click', function (e) { if (e.target === f || e.target.closest('[data-fermer]')) f.close(); });
    } else document.querySelectorAll('[data-contact]').forEach(function (b) { b.addEventListener('click', function () { var a = document.querySelector('.feuille-act a[href^="tel:"]'); if (a) location.href = a.getAttribute('href'); }); });
    // la loupe de l'en-tête : sur l'accueil, aller directement au champ de recherche
    var aller = function () { if (location.hash === '#recherche') { var c = document.getElementById('choixQ'); if (c) { c.focus({ preventScroll: true }); c.scrollIntoView({ block: 'center' }); } } };
    window.addEventListener('hashchange', aller); aller();
  }

  /* ---------- PANIER : pastilles, panier sur le côté (ordinateur), barre résumée (téléphone) ---------- */
  function panierVues() {
    var pastilles = document.querySelectorAll('[data-pastille]'), lienPanier = document.querySelector('.ent-panier');
    var cote = document.getElementById('panierCote'), surPanier = /\/panier\.html$/.test(location.pathname), boutique = /\/boutique\.html$/.test(location.pathname);
    var mini = null, voix = document.createElement('p'), dernier = -1;
    voix.className = 'sr'; voix.setAttribute('aria-live', 'polite'); document.body.appendChild(voix);
    if (!surPanier && !boutique) {
      mini = document.createElement('a'); mini.className = 'panier-mini'; mini.href = '/panier.html'; mini.hidden = true; mini.setAttribute('data-mesure', 'Panier : barre');
      mini.innerHTML = ICO(PANIER_ICO) + '<span class="panier-mini-txt"></span><b>Voir le panier</b>' + ICO(FLECHE);
      document.body.appendChild(mini);
    }
    var tel = function () { var a = document.querySelector('a[href^="tel:"]'); return a ? a.getAttribute('href') : ''; };
    var dessinerCote = function (l, t) {
      var pxl = Panier.prixListe(l);
      if (!cote) return;
      if (!l.length) { cote.innerHTML = '<div class="pc-tete"><h2>' + ICO(PANIER_ICO) + ' Mon panier</h2></div><p class="pc-vide">Ajoutez des services avec le bouton <b>Ajouter</b> : ils s’affichent ici.</p><a class="bt bt-ligne pc-libre" href="/panier.html?kind=devis">Décrire mon besoin sans choisir</a>'; return; }
      cote.innerHTML = '<div class="pc-tete"><h2>' + ICO(PANIER_ICO) + ' Mon panier <span>(' + t.n + ')</span></h2><button type="button" class="pc-vider">Vider</button></div>'
        + '<ul class="pc-liste">' + l.map(function (a, i) {
          var det = (a.inc ? a.inc.join(' · ') : '') + a.o.map(function (o) { return o[1]; }).join(', ') + (a.app ? (a.o.length ? ' · ' : '') + a.app + ' : ' + (a.panne || '') : '');
          return '<li><span class="pc-nom">' + ech(a.n) + (det ? '<small>' + ech(det) + '</small>' : '') + '</span><span class="pc-px">' + (a.g && !pxl[i] ? '<b>compris</b>' : (a.pk || a.f ? '' : 'dès ') + '<b>' + eur(pxl[i]) + '</b>') + (a.m ? '/mois' : '') + '</span>'
            + '<button type="button" class="pc-retirer" data-id="' + ech(a.id) + '" aria-label="Retirer ' + ech(a.n) + '">' + ICO('<path d="M6 6l12 12M18 6L6 18"/>') + '</button></li>';
        }).join('') + '</ul>'
        + '<p class="pc-total">' + (t.once || !t.mois ? '<span>Une fois <b>' + (t.once ? (t.des ? 'dès ' : '') + eur(t.once) : 'gratuit') + '</b></span>' : '') + (t.mois ? '<span>Par mois <b>' + eur(t.mois) + '/mois</b></span>' : '') + '</p>'
        + '<div class="pc-act"><a class="bt bt-plein" href="/panier.html?kind=rdv" data-mesure="Panier côté : rendez-vous">Prendre rendez-vous</a><a class="bt bt-ligne" href="/panier.html?kind=devis" data-mesure="Panier côté : devis">Devis gratuit</a></div>'
        + '<p class="pc-pied"><a href="/panier.html">Voir le panier en détail</a> · <a href="https://wa.me/' + tel().replace(/^tel:\+?/, '') + '?text=' + encodeURIComponent(Panier.message()) + '" target="_blank" rel="noopener">WhatsApp</a></p>';
    };
    var dessiner = function () {
      var l = Panier.lire(), t = Panier.totaux();
      pastilles.forEach(function (p) { p.hidden = !t.n; p.textContent = t.n; });
      if (lienPanier) lienPanier.setAttribute('aria-label', 'Mon panier' + (t.n ? ', ' + t.n + (t.n > 1 ? ' articles' : ' article') : ', vide'));
      document.body.classList.toggle('a-panier', !!t.n);
      if (mini) { mini.hidden = !t.n; mini.querySelector('.panier-mini-txt').textContent = t.n + (t.n > 1 ? ' services' : ' service') + ' · ' + texteTotal(t); }
      dessinerCote(l, t);
      if (t.n !== dernier) { if (dernier >= 0) voix.textContent = 'Panier : ' + t.n + (t.n > 1 ? ' articles' : ' article') + ', ' + texteTotal(t); dernier = t.n; }
    };
    if (cote) cote.addEventListener('click', function (e) {
      var r = e.target.closest('.pc-retirer'); if (r) { Panier.retirer(r.getAttribute('data-id')); var s = cote.querySelector('.pc-retirer') || cote.querySelector('h2'); if (s) s.focus && s.focus(); return; }
      if (e.target.closest('.pc-vider') && window.confirm('Vider tout le panier ?')) Panier.vider();
    });
    Panier.surChangement(dessiner);
    dessiner();
  }

  /* ---------- bulle de confirmation (ajout au panier) ---------- */
  var bulleMinuteur = null;
  function annonce(txt) {
    var b = document.getElementById('bulle');
    if (!b) { b = document.createElement('div'); b.id = 'bulle'; b.className = 'bulle'; b.setAttribute('role', 'status'); document.body.appendChild(b); }
    b.innerHTML = ICO('<path d="M5 12.5l4.2 4.2L19 7"/>') + '<span>' + ech(txt) + '</span>' + (/\/panier\.html$/.test(location.pathname) ? '' : '<a href="/panier.html">Voir le panier</a>');
    b.classList.add('visible'); clearTimeout(bulleMinuteur); bulleMinuteur = setTimeout(function () { b.classList.remove('visible'); }, 2600);
  }

  /* ---------- MES DEMANDES : demandes envoyées depuis cet appareil + suivi par référence ---------- */
  function mesDemandes() {
    var liste = document.getElementById('mesDemandes'), form = document.getElementById('suiviForm');
    if (liste) {
      var l = []; try { l = JSON.parse(localStorage.getItem('iloDemandes') || '[]'); } catch (e) {}
      liste.innerHTML = l.length ? l.map(function (d) {
        return '<li><span class="md-ref">' + ech(d.ref) + '</span><b>' + (d.kind === 'rdv' ? 'Rendez-vous' : 'Devis') + ' · ' + ech(d.services || '') + '</b><small>' + (d.quand ? ech(d.quand) + ' · ' : '') + 'envoyée le ' + ech(new Date(d.le).toLocaleDateString('fr-FR')) + ' · ' + ech(d.total || '') + '</small>'
          + '<button type="button" class="pn-lien" data-suivre="' + ech(d.ref) + '">Voir où elle en est</button></li>';
      }).join('') : '<li class="md-vide">Aucune demande envoyée depuis cet appareil. <a href="/">Choisir un service</a></li>';
      liste.addEventListener('click', function (e) { var b = e.target.closest('[data-suivre]'); if (!b || !form) return; form.ref.value = b.getAttribute('data-suivre'); form.tel.focus(); form.scrollIntoView({ block: 'center' }); });
    }
    if (!form) return;
    var res = document.getElementById('suiviRes'), fin = form.getAttribute('data-endpoint'), sv = {};
    try { sv = JSON.parse(form.getAttribute('data-statuts') || '{}'); } catch (e) {}
    var r0 = new URLSearchParams(location.search).get('ref'); if (r0) form.ref.value = r0.toUpperCase().slice(0, 30);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ref = form.ref.value.trim().toUpperCase(), tel = form.tel.value.replace(/\D/g, '');
      if (!/^(RDV|DEV)-\d{6}-[A-Z0-9]{4}$/.test(ref)) { res.innerHTML = '<p class="pn-err">Référence non reconnue. Elle ressemble à RDV-261204-AB12.</p>'; return; }
      if (tel.length !== 4) { res.innerHTML = '<p class="pn-err">Indiquez les 4 derniers chiffres de votre téléphone.</p>'; return; }
      res.innerHTML = '<p class="note">Recherche…</p>';
      fetch(fin + '?action=suivi&ref=' + encodeURIComponent(ref) + '&tel=' + tel).then(function (r) { return r.json(); }).then(function (j) {
        res.innerHTML = j && j.ok ? '<div class="suivi-res"><span class="md-ref">' + ech(ref) + '</span><b>' + ech(j.statut) + '</b><p>' + ech(sv[j.statut] || '') + '</p>' + (j.rdv ? '<p>Rendez-vous : <b>' + ech(j.rdv) + '</b></p>' : '') + '</div>'
          : '<p class="pn-err">Aucune demande trouvée avec ces informations.</p>';
      }).catch(function () { res.innerHTML = '<p class="pn-err">Connexion impossible. Réessayez dans un instant.</p>'; });
    });
  }

  /* ---------- SÉLECTEUR ----------
     Accueil (data-univers vide) : 7 tuiles d'univers + recherche dans tous les services (le nom de l'univers s'affiche sur chaque résultat).
     Page d'univers : puces des sous-catégories (« Tout », chacune, « Formules »), recherche limitée à l'univers ;
     « voir » = lien vers un service rangé dans un autre univers ; « bientôt » = annoncé, pas encore en vente.
     Chaque ligne : « Ajouter » / « Préciser » (options) ; le panier est unique pour tout le site.
     Sans JavaScript : les tuiles sont des liens et la liste de repli du serveur reste visible. */
  function selecteur() {
    var bloc = document.getElementById('choix'), src = document.getElementById('catalogueDonnees');
    if (!bloc || !src) return;
    var D; try { D = JSON.parse(src.textContent); } catch (e) { return; }
    var champ = document.getElementById('choixQ'), liste = document.getElementById('choixRes'), aide = document.getElementById('choixAide'), puces = document.getElementById('choixSous'), tuiles = document.getElementById('tuiles');
    var univ = bloc.getAttribute('data-univers') || '', coches = {}, enRepa = false;
    var domaine = function (id) { return D.dom.filter(function (x) { return x.id === id; })[0]; };
    var U = univ ? domaine(univ) : null;
    var ids0 = U ? [].concat.apply([], U.sous.map(function (s) { return s.svc.concat(s.voir || []); })) : [];
    var sous = (function () { var v = new URLSearchParams(location.search).get('sous'); return U && v && (v === 'formules' || U.sous.some(function (s) { return s.id === v; })) ? v : ''; })();
    liste.setAttribute('tabindex', '0'); liste.setAttribute('aria-label', 'Services proposés');
    var packsDe = function (d) { return (d.packs || []).filter(function (k) { return D.packs[k]; }); };
    var nomDom = {}; Object.keys(D.svc).forEach(function (id) { var d = domaine(D.svc[id].u); if (d) nomDom[id] = d.nom; });

    // index de recherche : nom, description, formulations de INTENTIONS
    var index = {};
    Object.keys(D.svc).forEach(function (id) { if (!univ || ids0.indexOf(id) >= 0) index[id] = norm(D.svc[id].n + ' ' + D.svc[id].d); });
    var details = {}; Object.keys(index).forEach(function (id) { details[id] = ' ' + norm((D.svc[id].p || []).join(' ')) + ' '; });   // 27/12 : chaque prestation se trouve aussi par son nom
    D.mots.forEach(function (m) { m[1].forEach(function (id) { if (index[id] !== undefined) index[id] += ' ' + m[0].map(norm).join(' '); }); });
    var proche = function (a, b) {   // une faute de frappe au plus (« camra », « strlink »)
      if (Math.abs(a.length - b.length) > 1) return false;
      var i = 0, j = 0, ecarts = 0;
      while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++ecarts > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } }
      return ecarts + (a.length - i) + (b.length - j) <= 1;
    };
    var chercher = function (q) {
      var mots = norm(q).split(' ').filter(function (m) { return m.length > 1 && !/^(le|la|les|un|une|des|de|du|mon|ma|mes|je|veux|faire|pour|et|a|au|aux|en|sur|plus|pas|ne|est|il|elle|qui|que|on|me|se|avec)$/.test(m); });
      if (!mots.length) return [];
      var scores = [];
      Object.keys(index).forEach(function (id) {
        var txt = index[id], mt = txt.split(' '), sc = 0;
        mots.forEach(function (m, k) {
          var dernier = k === mots.length - 1;
          if ((' ' + txt + ' ').indexOf(' ' + m + ' ') >= 0) sc += 3;
          else if (mt.some(function (w) { return w.indexOf(m) === 0 && (dernier || m.length > 3); })) sc += 2;
          else if (m.length > 2 && details[id].indexOf(' ' + m) >= 0) sc += 2;
          else if (m.length > 4 && mt.some(function (w) { return proche(m, w); })) sc += 1;
        });
        if (norm(D.svc[id].n).indexOf(mots[0]) === 0) sc += 2;
        D.mots.forEach(function (f) {   // formulation reconnue : le premier service de la liste est le plus probable
          var k = f[1].indexOf(id); if (k < 0) return;
          var qq = ' ' + norm(q) + ' ';
          if (f[0].some(function (x) { return x.indexOf(' ') > 0 && qq.indexOf(' ' + norm(x) + ' ') >= 0; })) sc += k === 0 ? 4 : 3;
          else if (f[0].some(function (x) { return x.indexOf(' ') < 0 && qq.indexOf(' ' + x + ' ') >= 0; })) sc += k === 0 ? 1 : 0;
        });
        if (sc) scores.push([sc, id]);
      });
      scores.sort(function (a, b) { return b[0] - a[0]; });
      var max = scores.length ? scores[0][0] : 0;
      return scores.filter(function (s) { return s[0] >= max / 2; }).slice(0, 8).map(function (s) { return s[1]; });
    };

    // options cochées d'un service : celles du panier s'il y est, sinon celles de la liste
    var cochees = function (id) { var a = Panier.a(id); return a ? a.o.map(function (o) { return o[0]; }) : (coches[id] || []); };
    var optionsDe = function (id, ids) { return D.svc[id].o.filter(function (o) { return ids.indexOf(o[0]) >= 0; }).map(function (o) { return [o[0], o[1], o[2] || 0]; }); };
    var prixLigne = function (id) { var x = D.svc[id], ch = cochees(id); return '<span class="px">' + (!x.b && !x.o.length ? '<b>Gratuit</b>' : (ch.length || x.f ? '' : 'dès ') + '<b>' + eur(x.b + optionsDe(id, ch).reduce(function (t, o) { return t + o[2]; }, 0)) + '</b>' + (x.m ? '/mois' : '') + (x.h === 2 ? '<small>la première heure</small>' : x.h ? '<small>en agence' + (x.f === 2 ? ', hors pièce' : '') + '</small><small>chez vous dès ' + eur(D.heure.premiere) + '</small>' : x.f ? '<small>prix fixe' + (x.f === 2 ? ', hors pièce' : '') + '</small>' : '')) + '</span>'; };
    var ligne = function (id, avecDom) {
      var x = D.svc[id], dedans = !!Panier.a(id), ch = cochees(id), nom = ech(x.n);
      var opts = x.o.map(function (o) {
        var note = o[3] ? ech(o[3]) : (o[2] ? '+' + eur(o[2]) : 'inclus');
        return '<label class="sel-opt"><input type="checkbox" value="' + ech(o[0]) + '"' + (ch.indexOf(o[0]) >= 0 ? ' checked' : '') + '><span>' + ech(o[1]) + '</span><em>' + (o[3] && o[2] ? '+' + eur(o[2]) + ' · ' : '') + note + '</em></label>';
      }).join('');
      return '<li class="sel-svc" data-id="' + id + '"><div class="sel-lig' + (x.i ? ' sel-lig-ph' : '') + '">' + (x.i ? '<span class="illu illu-vig"><img src="/img/photos/' + x.i + '-s.webp" alt="" width="246" height="278" loading="lazy"><small>Illustration</small></span>' : '') + '<div class="sel-txt"><b>' + nom + '</b><small>' + ech(x.d) + (avecDom && nomDom[id] ? ' · ' + ech(nomDom[id]) : '') + '</small></div>' + prixLigne(id) + '</div>'
        + (x.p ? '<p class="sel-comprend">' + ech(x.p.slice(0, 10).join(' · ')) + (x.p.length > 10 ? '…' : '') + '</p>' : '')
        + '<div class="sel-act">' + (x.o.length ? '<button type="button" class="sel-prec" aria-expanded="false" aria-controls="opt-' + id + '">Préciser</button>' : '')
        + (x.r ? '<button type="button" class="sel-repa" data-groupes="' + x.r + '">Choisir mon modèle et ma panne</button>' : '')
        + (x.l ? '<a class="sel-plus" href="' + ech(x.l) + '" aria-label="En savoir plus sur ' + nom + '">En savoir plus</a>' : '')
        + '<button type="button" class="sel-add" aria-pressed="' + dedans + '" aria-label="' + (dedans ? 'Retirer ' : 'Ajouter ') + nom + (dedans ? ' du panier' : ' au panier') + '" data-mesure="Sélecteur : ajouter">' + (dedans ? '✓ Ajouté' : 'Ajouter') + '</button></div>'
        + (x.o.length ? '<div class="sel-opts" id="opt-' + id + '" hidden>' + opts + '</div>' : '') + '</li>';
    };
    var articleFormule = function (k) { var x = D.packs[k]; return { id: 'pack-' + k, pk: k, n: 'Formule « ' + x.n + ' »', b: x.p, m: 0, o: [], inc: x.i, ids: x.s || [] }; };
    var majLigne = function (li) {
      if (li.getAttribute('data-pack')) { var k = li.getAttribute('data-pack'), ok = !!Panier.a('pack-' + k), bt2 = li.querySelector('.sel-add'); bt2.setAttribute('aria-pressed', ok); bt2.textContent = ok ? '✓ Ajouté' : 'Ajouter'; return; }
      var id = li.getAttribute('data-id'), dedans = !!Panier.a(id), a = li.querySelector('.sel-add'), x = D.svc[id];
      a.setAttribute('aria-pressed', dedans); a.textContent = dedans ? '✓ Ajouté' : 'Ajouter';
      a.setAttribute('aria-label', (dedans ? 'Retirer ' : 'Ajouter ') + x.n + (dedans ? ' du panier' : ' au panier'));
      li.querySelector('.px').outerHTML = prixLigne(id);
      var ch = cochees(id); li.querySelectorAll('.sel-opt input').forEach(function (i) { i.checked = ch.indexOf(i.value) >= 0; });
    };

    var ligneFormule = function (k) {
      var x = D.packs[k], dedans = !!Panier.a('pack-' + k);
      return '<li class="sel-svc sel-pack" data-pack="' + k + '"><div class="sel-lig"><div class="sel-txt"><b>' + ech(x.n) + '</b><small>' + ech(x.i.join(' · ')) + '</small></div>'
        + '<span class="px">' + (x.v ? '<s>' + eur(x.v) + '</s> ' : '') + '<b>' + eur(x.p) + '</b><small>prix fixe</small></span></div>'
        + '<div class="sel-act"><button type="button" class="sel-add" aria-pressed="' + dedans + '" aria-label="' + (dedans ? 'Retirer la formule ' : 'Ajouter la formule ') + ech(x.n) + '" data-mesure="Sélecteur : formule">' + (dedans ? '✓ Ajouté' : 'Ajouter') + '</button></div></li>';
    };
    var ligneVoir = function (id) {   // service rangé dans un autre univers : un lien, pas de doublon
      var x = D.svc[id], d = domaine(x.u), s = d && d.sous.filter(function (z) { return z.svc.indexOf(id) >= 0; })[0];
      return '<li class="sel-svc sel-voir"><a href="' + ech(d ? d.lien + (s ? '?sous=' + s.id : '') : '/') + '"><span class="sel-txt"><b>' + ech(x.n) + '</b><small>' + ech(x.d) + '</small></span><span class="sel-voir-u">Voir dans « ' + ech(d ? d.nom : '') + ' »' + ' ' + ICO(FLECHE) + '</span></a></li>';
    };
    var ligneBientot = function (b) {
      return '<li class="sel-svc sel-bientot"><div class="sel-lig"><div class="sel-txt"><b>' + ech(b.n) + '</b><small>' + ech(b.d) + '</small></div><span class="sel-badge">Bientôt</span></div></li>';
    };
    var tracer = function () {   // univers + sous-catégorie → liste
      var ids = [], html = '', fm = packsDe(U), n = 0;
      if (sous === 'formules') {
        liste.innerHTML = fm.map(ligneFormule).join(''); liste.scrollTop = 0;
        aide.textContent = 'Formules à prix fixe : ' + fm.length + ' (une seule formule par demande)'; return;
      }
      U.sous.forEach(function (s) {
        if (sous && s.id !== sous) return;
        var l = s.svc.filter(function (id) { return ids.indexOf(id) < 0; }); ids = ids.concat(l); n += l.length;
        if (!sous) html += '<li class="sel-grp" role="presentation">' + ICO(D.ico[s.ico] || '') + '<span>' + ech(s.nom) + '</span></li>';
        html += l.map(function (id) { return ligne(id, false); }).join('') + (s.voir || []).map(ligneVoir).join('') + (s.bientot ? ligneBientot(s.bientot) : '');
      });
      if (!sous && fm.length) html += '<li class="sel-grp" role="presentation">' + ICO(PANIER_ICO) + '<span>Formules à prix fixe</span></li>' + fm.map(ligneFormule).join('');
      liste.innerHTML = html; liste.scrollTop = 0;
      var s0 = sous && U.sous.filter(function (s) { return s.id === sous; })[0];
      aide.textContent = (s0 ? s0.nom : U.nom) + ' : ' + (n ? n + (n > 1 ? ' services' : ' service') : 'bientôt disponible') + (liste.querySelector('.illu-vig') ? ' (photos d’illustration)' : '');
    };
    var tracerPuces = function () {
      if (!puces) return;
      if (champ.value.trim()) { puces.hidden = true; return; }
      puces.hidden = false;
      puces.innerHTML = '<button type="button" class="sel-puce" data-sous="" aria-pressed="' + (sous === '') + '">Tout</button>' + U.sous.map(function (s) {
        return '<button type="button" class="sel-puce" data-sous="' + s.id + '" aria-pressed="' + (sous === s.id) + '">' + ICO(D.ico[s.ico] || '') + '<span>' + ech(s.nom) + '</span>' + (s.bientot ? '<em>bientôt</em>' : '') + '</button>';
      }).join('') + (packsDe(U).length ? '<button type="button" class="sel-puce sel-puce-f" data-sous="formules" aria-pressed="' + (sous === 'formules') + '">' + ICO(PANIER_ICO) + '<span>Formules</span></button>' : '');
    };
    var afficher = function () {
      enRepa = false; tracerPuces();
      var q = champ.value.trim();
      if (tuiles) tuiles.hidden = !!q;
      if (!q) { if (U) return tracer(); liste.hidden = true; liste.innerHTML = ''; aide.textContent = ''; return; }
      liste.hidden = false;
      var r = chercher(q);
      if (!r.length) { liste.innerHTML = '<li class="choix-vide">Rien de précis pour « ' + ech(q) + ' »' + (U ? ' sur cette page. <a href="/#recherche">Chercher dans tout le site</a> ou <a href="/panier.html?kind=devis">décrivez-nous votre besoin</a>.' : '. <a href="/panier.html?kind=devis">Décrivez-nous votre besoin</a>, on vous répond avec un prix.') + '</li>'; aide.textContent = 'Aucun service trouvé'; return; }
      liste.innerHTML = r.map(function (id) { return U && ids0.indexOf(id) >= 0 && !U.sous.some(function (s) { return s.svc.indexOf(id) >= 0; }) ? ligneVoir(id) : ligne(id, !U); }).join(''); liste.scrollTop = 0;
      aide.textContent = r.length === 1 ? '1 service correspond' : r.length + ' services correspondent';
    };

    if (puces) puces.addEventListener('click', function (e) {
      var b = e.target.closest('[data-sous]'); if (!b) return; sous = b.getAttribute('data-sous'); afficher();
      try { var u = new URL(location.href); if (sous) u.searchParams.set('sous', sous); else u.searchParams.delete('sous'); history.replaceState(null, '', u.pathname + u.search + u.hash); } catch (x) {}
    });
    champ.addEventListener('input', function () { if (U) sous = ''; afficher(); });
    champ.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { champ.value = ''; afficher(); }
      if (e.key === 'ArrowDown') { var a = liste.querySelector('.sel-add, .sel-voir a'); if (a) { e.preventDefault(); a.focus(); } }
    });
    bloc.querySelector('form').addEventListener('submit', function (e) {   // Entrée : se placer sur le premier résultat
      e.preventDefault();
      var a = liste.querySelector('.sel-add, .sel-voir a');
      if (champ.value.trim() && a) a.focus(); else if (champ.value.trim()) location.href = '/panier.html?kind=devis';
    });
    liste.addEventListener('click', function (e) {
      var li = e.target.closest('.sel-svc'); if (!li || li.classList.contains('sel-voir') || li.classList.contains('sel-bientot')) return;
      var pk = li.getAttribute('data-pack');
      if (pk) {
        if (!e.target.closest('.sel-add')) return;
        if (Panier.a('pack-' + pk)) Panier.retirer('pack-' + pk); else { Panier.ajouter(articleFormule(pk)); annonce('Formule ajoutée au panier'); }
        return;
      }
      var id = li.getAttribute('data-id'), x = D.svc[id];
      if (e.target.closest('.sel-add')) {
        if (Panier.a(id)) Panier.retirer(id);
        else { Panier.ajouter({ id: id, n: x.n, b: x.b, m: x.m ? 1 : 0, f: x.f, g: x.g, h: x.h, o: optionsDe(id, cochees(id)) }); annonce(x.n + ' ajouté au panier'); }
        return;
      }
      var p = e.target.closest('.sel-prec');
      if (p) { var z = li.querySelector('.sel-opts'), ouvert = z.hidden; z.hidden = !ouvert; p.setAttribute('aria-expanded', ouvert ? 'true' : 'false'); p.textContent = ouvert ? 'Masquer' : 'Préciser'; return; }
      var r = e.target.closest('.sel-repa');
      if (r && repaMonter) {
        var avant = { html: liste.innerHTML, aide: aide.textContent, haut: liste.scrollTop };
        var zone = document.createElement('li'); zone.className = 'repa';
        liste.innerHTML = ''; liste.appendChild(zone); aide.textContent = 'Réparation'; enRepa = true;
        repaMonter(zone, r.getAttribute('data-groupes').split(','), function () { liste.innerHTML = avant.html; aide.textContent = avant.aide; liste.scrollTop = avant.haut; enRepa = false; var b = liste.querySelector('.sel-repa[data-groupes="' + r.getAttribute('data-groupes') + '"]'); if (b) b.focus(); });
      }
    });
    liste.addEventListener('change', function (e) {
      var c = e.target.closest('.sel-opt input'), li = e.target.closest('.sel-svc'); if (!c || !li) return;
      var id = li.getAttribute('data-id'), ids = [].slice.call(li.querySelectorAll('.sel-opt input')).filter(function (i) { return i.checked; }).map(function (i) { return i.value; });
      coches[id] = ids;
      if (Panier.a(id)) Panier.options(id, optionsDe(id, ids)); else majLigne(li);
    });
    Panier.surChangement(function () { if (enRepa) return; liste.querySelectorAll('.sel-svc[data-id], .sel-svc[data-pack]').forEach(majLigne); });

    /* « Je ne sais pas quoi choisir » : pour qui ? quel sujet ? que se passe-t-il ? → le bon service, à ajouter ou à voir dans sa catégorie */
    var SUJETS = {
      moi: [['Mon ordinateur', ['repair', 'install', 'cours']], ['Mon téléphone ou ma tablette', ['mobile', 'mobile', 'cours']], ['Internet, Wi-Fi, TV', ['network', 'starlink', 'multimedia']],
        ['Virus, arnaque, fichiers perdus', ['antivirus', 'sauvegarde', 'comptes']], ['Caméras, alarme, maison connectée', ['camera', 'alarme', 'domotique']], ['Coupures de courant', ['ups', 'ups', 'energie']],
        ['Jeux vidéo', ['console', 'gamer', 'emulation']], ['Photos, drone, annonce immobilière', ['drone', 'drone', 'immobilier']], ['Site, réseaux sociaux, IA', ['maintweb', 'siteweb', 'iapro']]],
      pro: [['Ordinateurs et maintenance', ['maintenance', 'locationpc', 'formation']], ['Réseau, téléphone, cloud', ['reseaupro', 'reseaupro', 'telephonie']], ['Caisse et commerce', ['pos', 'pos', 'pos']],
        ['Cybersécurité et données', ['cyberexpress', 'cyber', 'rgpd']], ['Facture électronique et gestion', ['efacture', 'erp', 'conseil']], ['Cyclones et continuité', ['cyclone', 'cyclone', 'cyclone']], ['Site, application, IA', ['maintweb', 'siteweb', 'iapro']]]
    };
    var CAS = ['Ça ne marche plus ou j’ai un problème', 'Je veux installer ou équiper', 'Je veux apprendre ou être conseillé'];
    var lieu = function (id) { for (var i = 0; i < D.dom.length; i++) for (var j = 0; j < D.dom[i].sous.length; j++) if (D.dom[i].sous[j].svc.indexOf(id) >= 0) return [D.dom[i].id, D.dom[i].sous[j].id]; return [D.dom[0].id, '']; };
    var guide = function () {
      var avant = { champ: champ.value }, g = { pour: '', sujet: -1, svc: '' }, bouton = function (a, t) { return '<button type="button" class="sel-choix" ' + a + '>' + ech(t) + '</button>'; };
      enRepa = true; if (puces) puces.hidden = true; if (tuiles) tuiles.hidden = true; liste.hidden = false;
      var tracerGuide = function () {
        var h = '<li class="sel-guide-zone"><p class="repa-etapes"><button type="button" data-g="fermer">← Revenir au choix des services</button></p>';
        if (!g.pour) h += '<p class="repa-q" tabindex="-1">Pour qui ?</p><div class="sel-choix-liste">' + bouton('data-g="pour" data-v="moi"', 'Pour moi, à la maison') + bouton('data-g="pour" data-v="pro"', 'Pour mon entreprise ou mon commerce') + '</div>';
        else if (g.sujet < 0) h += '<p class="repa-q" tabindex="-1">De quoi s’agit-il ?</p><div class="sel-choix-liste">' + SUJETS[g.pour].map(function (x, i) { return bouton('data-g="sujet" data-v="' + i + '"', x[0]); }).join('') + '</div>';
        else if (!g.svc) h += '<p class="repa-q" tabindex="-1">Que se passe-t-il ?</p><div class="sel-choix-liste">' + CAS.map(function (x, i) { return bouton('data-g="cas" data-v="' + i + '"', x); }).join('') + '</div>';
        else {
          var x = D.svc[g.svc], dedans = !!Panier.a(g.svc);
          h += '<p class="repa-q" tabindex="-1">On vous conseille :</p><div class="sel-conseil"><b>' + ech(x.n) + '</b><small>' + ech(x.d) + '</small><span class="px">' + (x.b ? (x.f ? '' : 'dès ') + '<b>' + eur(x.b) + '</b>' + (x.m ? '/mois' : '') + (x.h === 1 ? ' en agence' : '') : '<b>Gratuit</b>') + '</span>'
            + '<div class="sel-act"><button type="button" class="sel-add" data-g="ajouter" aria-pressed="' + dedans + '">' + (dedans ? '✓ Ajouté' : 'Ajouter au panier') + '</button><button type="button" class="sel-prec" data-g="voir">Voir cette catégorie</button><button type="button" class="sel-prec" data-g="refaire">Recommencer</button></div></div>';
        }
        liste.innerHTML = h + '</li>'; aide.textContent = 'Aide au choix';
        var q = liste.querySelector('.repa-q'); if (q) q.focus();
      };
      var fermer = function () { enRepa = false; liste.removeEventListener('click', clic, true); afficher(); var b = document.getElementById('choixGuide'); if (b) b.focus(); };
      var clic = function (e) {
        var b = e.target.closest('[data-g]'); if (!b) return; e.stopPropagation();
        var a = b.getAttribute('data-g'), v = b.getAttribute('data-v');
        if (a === 'fermer') return fermer();
        if (a === 'pour') g.pour = v; else if (a === 'sujet') g.sujet = +v; else if (a === 'cas') g.svc = SUJETS[g.pour][g.sujet][1][+v];
        else if (a === 'refaire') g = { pour: '', sujet: -1, svc: '' };
        else if (a === 'ajouter') { var x = D.svc[g.svc]; if (Panier.a(g.svc)) Panier.retirer(g.svc); else Panier.ajouter({ id: g.svc, n: x.n, b: x.b, m: x.m ? 1 : 0, f: x.f, g: x.g, h: x.h, o: [] }); }
        else if (a === 'voir') { var l = lieu(g.svc), dd = domaine(l[0]); if (dd) location.href = dd.lien + (l[1] ? '?sous=' + l[1] : ''); return; }
        tracerGuide();
      };
      liste.addEventListener('click', clic, true);
      tracerGuide();
    };
    var gb = document.getElementById('choixGuide'); if (gb) gb.addEventListener('click', function () { champ.value = ''; guide(); });
    afficher();
  }

  /* Réparation : appareil → modèle → panne → prix (données #repaDonnees, générées depuis appareils.js et data.js).
     Le prix affiché = service + option, comme dans le devis ; le lien final ouvre le devis avec tout déjà rempli. */
  var repaMonter = null, repaR = null;
  function ajouterRepa(st, app) {
    var p = st.panne, sv = /[?&]svc=([\w-]+)/.exec(p[4]), op = /[?&]opt=([\w-]+)/.exec(p[4]);
    if (!sv || !repaR.svc[sv[1]]) return;
    var s = repaR.svc[sv[1]], o = op ? s.o.filter(function (x) { return x[0] === op[1]; }) : [];
    Panier.ajouter({ id: sv[1], n: s.n, b: s.b, m: 0, f: s.f, g: s.g, o: o, app: app, panne: p[1] });
  }
  function reparation() {
    var src = document.getElementById('repaDonnees');
    if (!src) return;
    var R; try { R = JSON.parse(src.textContent); } catch (e) { return; }
    repaR = R;
    var ech = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var eur = function (n) { return (Math.round(n * 100) / 100).toString().replace('.', ',') + ' €'; };
    var norm = function (t) { return String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };

    var monter = function (zone, groupes, auRetour) {
      var st = { app: null, marque: '', modele: '', panne: null, ajoute: false };
      var apps = R.appareils.filter(function (a) { return groupes.indexOf(a.id) >= 0; });
      if (apps.length === 1) st.app = apps[0];
      var nomAppareil = function () { return [st.app && (st.app.marque || st.marque), st.modele || (st.app && !st.app.marque && !st.marque ? st.app.nom : '')].filter(Boolean).join(' ') || (st.app ? st.app.nom : ''); };
      var etapes = function () {
        var l = [];
        if (st.app) l.push('<li>Appareil : <b>' + ech(st.app.nom) + '</b> <button type="button" data-retour="app">modifier</button></li>');
        if (st.modele || st.marque) l.push('<li>Modèle : <b>' + ech(st.modele || st.marque) + '</b> <button type="button" data-retour="modele">modifier</button></li>');
        if (st.panne) l.push('<li>Panne : <b>' + ech(st.panne[1]) + '</b> <button type="button" data-retour="panne">modifier</button></li>');
        return l.length ? '<ul class="repa-etapes">' + l.join('') + '</ul>' : '';
      };
      var question = function (t) { return '<p class="repa-q" tabindex="-1">' + t + '</p>'; };
      var afficher = function () {
        var h = (auRetour ? '<ul class="repa-etapes"><li><button type="button" data-fermer="1">← Revenir au choix des services</button></li></ul>' : '') + etapes();
        if (!st.app) {
          h += question('Quel appareil ?') + '<div class="repa-grille">' + apps.map(function (a) { return '<button type="button" data-app="' + a.id + '">' + ech(a.nom) + '</button>'; }).join('') + '</div>';
        } else if (!st.modele && !st.marque) {
          if (st.app.modeles) {
            h += question('Quel modèle de ' + ech(st.app.nom) + ' ?') + '<input class="repa-filtre" type="search" placeholder="Tapez quelques lettres : 13, S23, Air…" aria-label="Chercher le modèle">'
              + '<div class="repa-grille repa-modeles">' + st.app.modeles.map(function (m) { return '<button type="button" data-modele="' + ech(m) + '">' + ech(m) + '</button>'; }).join('')
              + '<button type="button" data-modele="?">Autre modèle / je ne sais pas</button></div>';
          } else {
            h += question('Quelle marque ?') + '<div class="repa-grille">' + (st.app.marques || []).map(function (m) { return '<button type="button" data-marque="' + ech(m) + '">' + ech(m) + '</button>'; }).join('')
              + '<button type="button" data-marque="?">Autre / je ne sais pas</button></div>';
          }
        } else if (!st.panne) {
          h += question('Quelle panne ?') + '<div class="repa-liste">' + R.pannes[st.app.pannes].map(function (p, i) { return '<button type="button" data-panne="' + i + '"><span>' + ech(p[1]) + '</span><span><b>' + eur(p[2]) + '</b>' + (p[3] ? ' + pièce' : '') + '</span></button>'; }).join('') + '</div>';
        } else {
          var p = st.panne, app = nomAppareil();
          var lien = p[4] + '&app=' + encodeURIComponent(app) + '&panne=' + encodeURIComponent(p[1]) + '&kind=rdv';
          var msg = 'Bonjour IloTech, ' + p[1].toLowerCase() + ' sur mon ' + app + '. Pouvez-vous me dire le prix exact de la pièce ?';
          h += '<div class="repa-res"><h3 tabindex="-1">' + ech(app) + ' : ' + ech(p[1].toLowerCase()) + '</h3><dl>'
            + '<dt>Main-d’œuvre en agence</dt><dd><b>' + eur(p[2]) + '</b></dd>'
            + '<dt>Pièce</dt><dd>' + (p[3] ? 'de ' + p[3][0] + ' à ' + p[3][1] + ' € selon le modèle, prix exact confirmé avant la réparation' : 'pas de pièce prévue (sauf si le diagnostic en montre une)') + '</dd>'
            + '<dt>Où</dt><dd>En agence à Ducos ou au Robert (sans frais), ou chez vous (déplacement selon la commune)</dd></dl>'
            + '<div class="actions"><button type="button" class="bt bt-ligne" data-ajouter-repa="1" aria-pressed="' + (st.ajoute ? 'true' : 'false') + '" data-mesure="Réparation : panier">' + (st.ajoute ? '✓ Ajouté au panier' : 'Ajouter au panier') + '</button><a class="bt bt-plein" href="' + ech(lien) + '" data-mesure="Réparation : devis">Choisir une date ' + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>'
            + '<a class="bt bt-wa" href="' + ech(R.wa + '?text=' + encodeURIComponent(msg)) + '" target="_blank" rel="noopener" data-mesure="Réparation : WhatsApp">Demander le prix de la pièce</a></div>'
            + '<p class="note">Devis gratuit. Rien n’est réparé sans votre accord sur le prix total.</p></div>';
        }
        zone.innerHTML = h;
        var f = zone.querySelector('.repa-res h3, .repa-q'); if (f && zone.getAttribute('data-actif')) f.focus({ preventScroll: false });
        zone.setAttribute('data-actif', '1');
        var filtre = zone.querySelector('.repa-filtre');
        if (filtre) filtre.addEventListener('input', function () {
          var q = norm(filtre.value).replace(/\s+/g, '');
          zone.querySelectorAll('[data-modele]').forEach(function (b) { b.hidden = q && b.getAttribute('data-modele') !== '?' && norm(b.textContent).replace(/\s+/g, '').indexOf(q) < 0; });
        });
      };
      zone.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        if (b.hasAttribute('data-fermer')) { auRetour(); return; }
        if (b.hasAttribute('data-ajouter-repa')) { ajouterRepa(st, nomAppareil()); st.ajoute = true; afficher(); annonce('Réparation ajoutée au panier'); return; }
        if (b.hasAttribute('data-app')) { st.app = R.appareils.filter(function (a) { return a.id === b.getAttribute('data-app'); })[0]; }
        else if (b.hasAttribute('data-modele')) { var m = b.getAttribute('data-modele'); st.modele = m === '?' ? 'modèle à préciser' : m; }
        else if (b.hasAttribute('data-marque')) { var k = b.getAttribute('data-marque'); st.marque = k === '?' ? 'marque à préciser' : k; }
        else if (b.hasAttribute('data-panne')) { st.panne = R.pannes[st.app.pannes][+b.getAttribute('data-panne')]; st.ajoute = false; }
        else if (b.hasAttribute('data-retour')) {
          var r = b.getAttribute('data-retour');
          if (r === 'app') { st.app = apps.length === 1 ? apps[0] : null; st.marque = st.modele = ''; st.panne = null; }
          if (r === 'modele') { st.marque = st.modele = ''; st.panne = null; }
          if (r === 'panne') { st.panne = null; st.ajoute = false; }
        } else return;
        afficher();
      });
      afficher();
    };

    // pages de service et de domaine
    document.querySelectorAll('.repa').forEach(function (bloc) {
      if (bloc.closest('.choix')) return;
      monter(bloc.querySelector('.repa-zone'), bloc.getAttribute('data-groupes').split(','));
    });
    repaMonter = monter;   // le sélecteur (accueil et pages de domaine) s'en sert pour « Choisir mon modèle et ma panne »
  }
})();
// Bouton collant « Prendre rendez-vous » (téléphone) : il n'apparaît que lorsque les boutons de l'ouverture ont quitté l'écran, pour ne pas les doubler ni couvrir le contenu
(function () {
  var brancher = function () {
    var b = document.querySelector('.cta-collant'); if (!b) return;
    var o = document.querySelector('main section'), a = o && (o.querySelector('.bt-plein') || o);
    if (!a || !('IntersectionObserver' in window)) { b.classList.add('vu'); return; }
    new IntersectionObserver(function (e) { var x = e[e.length - 1]; b.classList.toggle('vu', !x.isIntersecting && x.boundingClientRect.top < 0); }).observe(a);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', brancher); else brancher();   // site.js est chargé dans l'en-tête
})();
