/* Page d'accueil d'ilo-tech.com (refonte du 05/12/2026).
   1) Anciens liens de l'outil de devis (/?cat=…, /?svc=…, /#filtre=…, /#suivi) : envoyés vers devis.html, qui les comprend toujours.
   2) Menu sur téléphone. 3) « Ouvert maintenant » ou prochain horaire d'ouverture, heure de Martinique. */
(function () {
  'use strict';
  var q = location.search, h = location.hash;
  if (/^\/(index\.html)?$/.test(location.pathname) && (/[?&](cat|svc|pole|ref|offre|q)=/.test(q) || /^#(filtre=|suivi|devis|rdv)/.test(h))) { location.replace('/devis.html' + q + h); return; }

  document.addEventListener('DOMContentLoaded', function () {
    var ent = document.getElementById('ent'), bt = ent && ent.querySelector('.burger');
    if (bt) {
      bt.addEventListener('click', function () {
        var ouvert = ent.classList.toggle('ouvert');
        bt.setAttribute('aria-expanded', ouvert ? 'true' : 'false');
        bt.setAttribute('aria-label', ouvert ? 'Fermer le menu' : 'Ouvrir le menu');
      });
      ent.addEventListener('click', function (e) { if (e.target.closest('.menu a')) { ent.classList.remove('ouvert'); bt.setAttribute('aria-expanded', 'false'); } });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ent.classList.contains('ouvert')) { ent.classList.remove('ouvert'); bt.setAttribute('aria-expanded', 'false'); bt.focus(); } });
    }

    reparation();
    selecteur();
    panierBarre();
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
    window.addEventListener('storage', function (e) { if (e.key === CLE) avertir(); });
    return {
      lire: lire, prix: prix,
      a: function (id) { return lire().filter(function (x) { return x.id === id; })[0] || null; },
      ajouter: function (art) { var l = lire().filter(function (x) { return x.id !== art.id && !(art.pk && x.pk); }); l.push(art); ecrire(l); },   // une seule formule par demande
      remplacer: function (items) { ecrire(items); },
      retirer: function (id) { ecrire(lire().filter(function (x) { return x.id !== id; })); },
      options: function (id, o) { var l = lire(); l.forEach(function (x) { if (x.id === id) x.o = o; }); ecrire(l); },
      vider: function () { ecrire([]); },
      totaux: function () { var t = { n: 0, once: 0, mois: 0 }; lire().forEach(function (a) { t.n++; if (a.m) t.mois += prix(a); else t.once += prix(a); }); return t; },
      surChangement: function (f) { ecouteurs.push(f); },
      sel: function (avecFormule) { return lire().filter(function (x) { return avecFormule || !x.pk; }).map(function (x) { return x.id + (x.o.length ? ':' + x.o.map(function (o) { return o[0]; }).join('+') : ''); }).join(','); },
      lien: function (kind) {
        var l = lire(), app = l.filter(function (x) { return x.app; })[0], pk = l.filter(function (x) { return x.pk; })[0];
        return '/devis.html?sel=' + this.sel(false) + (pk ? '&pack=' + encodeURIComponent(pk.pk) : '') + '&kind=' + kind
          + (app ? '&app=' + encodeURIComponent(app.app) + '&panne=' + encodeURIComponent(app.panne || '') : '');
      },
      lienPartage: function () { return location.origin + '/?panier=' + encodeURIComponent(this.sel(true)).replace(/%2C/g, ',').replace(/%3A/g, ':').replace(/%2B/g, '+'); },
      message: function () {
        var l = lire(), t = this.totaux();
        return 'Bonjour IloTech, voici ma demande :\n' + l.map(function (a) { return '- ' + a.n + (a.o.length ? ' (' + a.o.map(function (o) { return o[1]; }).join(', ') + ')' : '') + (a.app ? ' [' + a.app + ' : ' + (a.panne || '') + ']' : '') + ' : dès ' + eur(prix(a)) + (a.m ? '/mois' : ''); }).join('\n')
          + '\nTotal : ' + texteTotal(t) + '\nMerci de me recontacter.';
      }
    };
  })();
  window.iloPanier = Panier;
  var texteTotal = function (t) {
    if (t.once && t.mois) return 'dès ' + eur(t.once) + ' + ' + eur(t.mois) + '/mois';
    if (t.mois) return 'dès ' + eur(t.mois) + '/mois';
    return t.once ? 'dès ' + eur(t.once) : 'gratuit';
  };

  /* Barre fixe en bas d'écran dès qu'il y a un article ; le détail s'ouvre en touchant le compteur. Absente de devis.html (l'outil de devis
     reprend la sélection) et de la boutique (qui a son propre panier). */
  function panierBarre() {
    if (/\/(devis|boutique)\.html$/.test(location.pathname)) return;
    var b = document.createElement('div');
    b.className = 'panier'; b.id = 'panier'; b.hidden = true;
    b.innerHTML = '<div class="panier-detail" id="panierDetail" role="region" aria-label="Détail du panier" tabindex="-1" hidden>'
      + '<div class="panier-tete"><h2>Mon panier</h2><button type="button" class="panier-vider">Vider le panier</button><button type="button" class="panier-fermer" aria-label="Fermer le panier">' + ICO('<path d="M6 6l12 12M18 6L6 18"/>') + '</button></div>'
      + '<ul class="panier-liste"></ul><p class="panier-totaux"></p>'
      + '<div class="panier-outils"><a class="bt bt-wa panier-wa" target="_blank" rel="noopener" data-mesure="Panier : WhatsApp" href="#">Envoyer mon panier sur WhatsApp</a><button type="button" class="bt bt-ligne panier-copier">Copier le lien du panier</button></div>'
      + '<p class="panier-urgence">Urgence : <a href="#" class="panier-appel">appeler maintenant</a></p></div>'
      + '<div class="panier-barre"><button type="button" class="panier-compteur" aria-expanded="false" aria-controls="panierDetail">' + ICO(PANIER_ICO) + '<span class="panier-txt"></span></button>'
      + '<a class="bt bt-ligne" data-kind="devis" data-mesure="Panier : devis" href="/devis.html">Devis gratuit</a><a class="bt bt-plein" data-kind="rdv" data-mesure="Panier : rendez-vous" href="/devis.html">Rendez-vous</a></div>'
      + '<p class="sr" id="panierVoix" aria-live="polite"></p>';
    document.body.appendChild(b);
    var det = b.querySelector('.panier-detail'), cpt = b.querySelector('.panier-compteur'), voix = b.querySelector('#panierVoix'), dernier = -1;
    var ouvrir = function (oui, focus) {
      det.hidden = !oui; cpt.setAttribute('aria-expanded', oui ? 'true' : 'false');
      if (oui) det.focus(); else if (focus) cpt.focus();
      calage();
    };
    var calage = function () { document.body.style.paddingBottom = b.hidden ? '' : b.querySelector('.panier-barre').offsetHeight + 'px'; };
    var dessiner = function () {
      var l = Panier.lire(), t = Panier.totaux();
      b.hidden = !l.length;
      document.body.classList.toggle('a-panier', !!l.length);
      if (!l.length) { ouvrir(false, false); calage(); dernier = 0; return; }
      b.querySelector('.panier-txt').textContent = 'Mon panier (' + t.n + ') · ' + texteTotal(t);
      b.querySelector('[data-kind="devis"]').href = Panier.lien('devis');
      b.querySelector('[data-kind="rdv"]').href = Panier.lien('rdv');
      var tel = document.querySelector('a.ent-tel'), num = tel ? tel.getAttribute('href').replace(/^tel:\+?/, '') : '';
      b.querySelector('.panier-wa').href = 'https://wa.me/' + num + '?text=' + encodeURIComponent(Panier.message());
      b.querySelector('.panier-appel').href = tel ? tel.getAttribute('href') : '#';
      b.querySelector('.panier-liste').innerHTML = l.map(function (a) {
        var det2 = (a.inc ? ech(a.inc.join(' · ')) : '') + a.o.map(function (o) { return ech(o[1]); }).join(', ') + (a.app ? (a.o.length ? ' · ' : '') + ech(a.app + ' : ' + (a.panne || '')) : '');
        return '<li><span class="panier-nom">' + ech(a.n) + (det2 ? '<small>' + det2 + '</small>' : '') + '</span><span class="panier-px">dès <b>' + eur(Panier.prix(a)) + '</b>' + (a.m ? '/mois' : '') + '</span>'
          + '<button type="button" class="panier-retirer" data-id="' + ech(a.id) + '" aria-label="Retirer ' + ech(a.n) + ' du panier">' + ICO('<path d="M6 6l12 12M18 6L6 18"/>') + '</button></li>';
      }).join('');
      b.querySelector('.panier-totaux').innerHTML = (t.once || !t.mois ? '<span>Une fois : <b>' + (t.once ? 'dès ' + eur(t.once) : 'gratuit') + '</b></span>' : '') + (t.mois ? '<span>Par mois : <b>' + eur(t.mois) + '/mois</b></span>' : '')
        + '<small>Prix de départ : le devis précise le total, devis gratuit et sans engagement.</small>';
      if (t.n !== dernier) { if (dernier >= 0) voix.textContent = 'Panier : ' + t.n + (t.n > 1 ? ' articles' : ' article') + ', ' + texteTotal(t); dernier = t.n; }
      calage();
    };
    cpt.addEventListener('click', function () { ouvrir(det.hidden, false); });
    b.querySelector('.panier-fermer').addEventListener('click', function () { ouvrir(false, true); });
    b.querySelector('.panier-vider').addEventListener('click', function () { Panier.vider(); });
    b.querySelector('.panier-copier').addEventListener('click', function () {
      var url = Panier.lienPartage(), fin = function () { voix.textContent = ''; setTimeout(function () { voix.textContent = 'Lien du panier copié'; }, 30); b.querySelector('.panier-copier').textContent = '✓ Lien copié'; setTimeout(function () { b.querySelector('.panier-copier').textContent = 'Copier le lien du panier'; }, 2500); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(fin, function () { window.prompt('Copiez ce lien :', url); });
      else window.prompt('Copiez ce lien :', url);
    });
    b.addEventListener('click', function (e) { var r = e.target.closest('.panier-retirer'); if (r) Panier.retirer(r.getAttribute('data-id')); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !det.hidden) { e.preventDefault(); ouvrir(false, true); } });
    window.addEventListener('resize', calage);
    Panier.surChangement(dessiner);
    dessiner();
  }

  /* ---------- SÉLECTEUR PAR CATÉGORIE ----------
     Ligne 1 : recherche (mots de tous les jours, fautes de frappe). Ligne 2 : domaines. Ligne 3 : sous-catégories du domaine.
     Puis la liste : « Ajouter » / « Préciser » (options) sur chaque ligne ; le panier est celui de toute la page.
     Sans JavaScript : les domaines sont des liens et la liste de repli du serveur reste visible. */
  function selecteur() {
    var bloc = document.getElementById('choix'), src = document.getElementById('catalogueDonnees');
    if (!bloc || !src) return;
    var D; try { D = JSON.parse(src.textContent); } catch (e) { return; }
    var champ = document.getElementById('choixQ'), liste = document.getElementById('choixRes'), aide = document.getElementById('choixAide'), puces = document.getElementById('choixSous');
    var onglets = bloc.querySelectorAll('.choix-pole');
    var dom = bloc.getAttribute('data-domaine') || D.dom[0].id, sous = '', coches = {}, enRepa = false;
    liste.setAttribute('tabindex', '0'); liste.setAttribute('aria-label', 'Services proposés');
    var domaine = function (id) { return D.dom.filter(function (x) { return x.id === id; })[0]; };
    var packsDe = function (d) { return (d.packs || []).filter(function (k) { return D.packs[k]; }); };
    var nomDom = {}; D.dom.forEach(function (d) { d.sous.forEach(function (s) { s.svc.forEach(function (id) { if (!nomDom[id]) nomDom[id] = d.nom; }); }); });

    // index de recherche : nom, description, formulations de INTENTIONS
    var index = {};
    Object.keys(D.svc).forEach(function (id) { index[id] = norm(D.svc[id].n + ' ' + D.svc[id].d); });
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
    var prixLigne = function (id) { var x = D.svc[id], ch = cochees(id); return '<span class="px">' + (!x.b && !x.o.length ? '<b>Gratuit</b>' : (ch.length ? '' : 'dès ') + '<b>' + eur(x.b + optionsDe(id, ch).reduce(function (t, o) { return t + o[2]; }, 0)) + '</b>' + (x.m ? '/mois' : '')) + '</span>'; };
    var ligne = function (id, avecDom) {
      var x = D.svc[id], dedans = !!Panier.a(id), ch = cochees(id), nom = ech(x.n);
      var opts = x.o.map(function (o) {
        var note = o[3] ? ech(o[3]) : (o[2] ? '+' + eur(o[2]) : 'inclus');
        return '<label class="sel-opt"><input type="checkbox" value="' + ech(o[0]) + '"' + (ch.indexOf(o[0]) >= 0 ? ' checked' : '') + '><span>' + ech(o[1]) + '</span><em>' + (o[3] && o[2] ? '+' + eur(o[2]) + ' · ' : '') + note + '</em></label>';
      }).join('');
      return '<li class="sel-svc" data-id="' + id + '"><div class="sel-lig"><div class="sel-txt"><b>' + nom + '</b><small>' + ech(x.d) + (avecDom ? ' · ' + ech(nomDom[id]) : '') + '</small></div>' + prixLigne(id) + '</div>'
        + '<div class="sel-act">' + (x.o.length ? '<button type="button" class="sel-prec" aria-expanded="false" aria-controls="opt-' + id + '">Préciser</button>' : '')
        + (x.r ? '<button type="button" class="sel-repa" data-groupes="' + x.r + '">Choisir mon modèle et ma panne</button>' : '')
        + (x.l ? '<a class="sel-plus" href="' + ech(x.l) + '" aria-label="En savoir plus sur ' + nom + '">En savoir plus</a>' : '')
        + '<button type="button" class="sel-add" aria-pressed="' + dedans + '" aria-label="' + (dedans ? 'Retirer ' : 'Ajouter ') + nom + (dedans ? ' du panier' : ' au panier') + '" data-mesure="Sélecteur : ajouter">' + (dedans ? '✓ Ajouté' : 'Ajouter') + '</button></div>'
        + (x.o.length ? '<div class="sel-opts" id="opt-' + id + '" hidden>' + opts + '</div>' : '') + '</li>';
    };
    var articleFormule = function (k) { var x = D.packs[k]; return { id: 'pack-' + k, pk: k, n: 'Formule « ' + x.n + ' »', b: x.p, m: 0, o: [], inc: x.i }; };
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
    var tracer = function () {   // domaine + sous-catégorie → liste
      var d = domaine(dom), ids = [], html = '', fm = packsDe(d || {});
      if (!d || !d.sous.length) return;
      if (sous === 'formules') {
        liste.innerHTML = fm.map(ligneFormule).join(''); liste.scrollTop = 0;
        aide.textContent = 'Formules à prix fixe : ' + fm.length + ' (une seule formule par demande)'; return;
      }
      d.sous.forEach(function (s) {
        if (sous && s.id !== sous) return;
        var l = s.svc.filter(function (id) { return ids.indexOf(id) < 0; }); ids = ids.concat(l);
        if (!sous && l.length) html += '<li class="sel-grp" role="presentation">' + ICO(D.ico[s.ico] || '') + '<span>' + ech(s.nom) + '</span></li>';
        html += l.map(function (id) { return ligne(id, false); }).join('');
      });
      if (!sous && fm.length) html += '<li class="sel-grp" role="presentation">' + ICO(PANIER_ICO) + '<span>Formules à prix fixe</span></li>' + fm.map(ligneFormule).join('');
      liste.innerHTML = html; liste.scrollTop = 0;
      aide.textContent = d.nom + ' : ' + ids.length + (ids.length > 1 ? ' services' : ' service');
    };
    var tracerPuces = function () {
      var d = domaine(dom);
      if (!d || !d.sous.length || champ.value.trim()) { puces.hidden = true; puces.innerHTML = ''; return; }
      puces.hidden = false;
      puces.innerHTML = '<button type="button" class="sel-puce" data-sous="" aria-pressed="' + (sous === '') + '">Tout</button>' + d.sous.map(function (s) {
        return '<button type="button" class="sel-puce" data-sous="' + s.id + '" aria-pressed="' + (sous === s.id) + '">' + ICO(D.ico[s.ico] || '') + '<span>' + ech(s.nom) + '</span></button>';
      }).join('') + (packsDe(d).length ? '<button type="button" class="sel-puce sel-puce-f" data-sous="formules" aria-pressed="' + (sous === 'formules') + '">' + ICO(PANIER_ICO) + '<span>Formules</span></button>' : '');
    };
    var appuyer = function () { for (var i = 0; i < onglets.length; i++) onglets[i].setAttribute('aria-pressed', !champ.value.trim() && onglets[i].getAttribute('data-pole') === dom ? 'true' : 'false'); };
    var afficher = function () {
      enRepa = false; appuyer(); tracerPuces();
      var q = champ.value.trim();
      if (!q) return tracer();
      var r = chercher(q);
      if (!r.length) { liste.innerHTML = '<li class="choix-vide">Rien de précis pour « ' + ech(q) + ' ». <a href="/devis.html">Décrivez-nous votre besoin</a>, on vous répond avec un prix.</li>'; aide.textContent = 'Aucun service trouvé'; return; }
      liste.innerHTML = r.map(function (id) { return ligne(id, true); }).join(''); liste.scrollTop = 0;
      aide.textContent = r.length === 1 ? '1 service correspond' : r.length + ' services correspondent';
    };

    for (var i = 0; i < onglets.length; i++) onglets[i].addEventListener('click', function (e) {
      var id = this.getAttribute('data-pole'), d = domaine(id);
      if (!d || !d.sous.length) return;   // Boutique : vrai lien
      e.preventDefault(); champ.value = ''; dom = id; sous = ''; afficher();
    });
    puces.addEventListener('click', function (e) { var b = e.target.closest('[data-sous]'); if (!b) return; sous = b.getAttribute('data-sous'); afficher(); });
    champ.addEventListener('input', function () { sous = ''; afficher(); });
    champ.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { champ.value = ''; afficher(); }
      if (e.key === 'ArrowDown') { var a = liste.querySelector('.sel-add'); if (a) { e.preventDefault(); a.focus(); } }
    });
    bloc.querySelector('form').addEventListener('submit', function (e) {   // Entrée : se placer sur le premier résultat
      e.preventDefault();
      var a = liste.querySelector('.sel-add');
      if (champ.value.trim() && a) a.focus(); else if (champ.value.trim()) location.href = '/devis.html';
    });
    liste.addEventListener('click', function (e) {
      var li = e.target.closest('.sel-svc'); if (!li) return;
      var pk = li.getAttribute('data-pack');
      if (pk) {
        if (!e.target.closest('.sel-add')) return;
        if (Panier.a('pack-' + pk)) Panier.retirer('pack-' + pk); else Panier.ajouter(articleFormule(pk));
        return;
      }
      var id = li.getAttribute('data-id'), x = D.svc[id];
      if (e.target.closest('.sel-add')) {
        if (Panier.a(id)) Panier.retirer(id);
        else Panier.ajouter({ id: id, n: x.n, b: x.b, m: x.m ? 1 : 0, o: optionsDe(id, cochees(id)) });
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
    Panier.surChangement(function () { if (enRepa) return; liste.querySelectorAll('.sel-svc').forEach(majLigne); });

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
      enRepa = true; puces.hidden = true;
      var tracerGuide = function () {
        var h = '<li class="sel-guide-zone"><p class="repa-etapes"><button type="button" data-g="fermer">← Revenir au choix des services</button></p>';
        if (!g.pour) h += '<p class="repa-q" tabindex="-1">Pour qui ?</p><div class="sel-choix-liste">' + bouton('data-g="pour" data-v="moi"', 'Pour moi, à la maison') + bouton('data-g="pour" data-v="pro"', 'Pour mon entreprise ou mon commerce') + '</div>';
        else if (g.sujet < 0) h += '<p class="repa-q" tabindex="-1">De quoi s’agit-il ?</p><div class="sel-choix-liste">' + SUJETS[g.pour].map(function (x, i) { return bouton('data-g="sujet" data-v="' + i + '"', x[0]); }).join('') + '</div>';
        else if (!g.svc) h += '<p class="repa-q" tabindex="-1">Que se passe-t-il ?</p><div class="sel-choix-liste">' + CAS.map(function (x, i) { return bouton('data-g="cas" data-v="' + i + '"', x); }).join('') + '</div>';
        else {
          var x = D.svc[g.svc], dedans = !!Panier.a(g.svc);
          h += '<p class="repa-q" tabindex="-1">On vous conseille :</p><div class="sel-conseil"><b>' + ech(x.n) + '</b><small>' + ech(x.d) + '</small><span class="px">' + (x.b ? 'dès <b>' + eur(x.b) + '</b>' + (x.m ? '/mois' : '') : '<b>Gratuit</b>') + '</span>'
            + '<div class="sel-act"><button type="button" class="sel-add" data-g="ajouter" aria-pressed="' + dedans + '">' + (dedans ? '✓ Ajouté' : 'Ajouter au panier') + '</button><button type="button" class="sel-prec" data-g="voir">Voir cette catégorie</button><button type="button" class="sel-prec" data-g="refaire">Recommencer</button></div></div>';
        }
        liste.innerHTML = h + '</li>'; aide.textContent = 'Aide au choix';
        var q = liste.querySelector('.repa-q'); if (q) q.focus();
      };
      var fermer = function () { enRepa = false; liste.removeEventListener('click', clic); afficher(); var b = document.getElementById('choixGuide'); if (b) b.focus(); };
      var clic = function (e) {
        var b = e.target.closest('[data-g]'); if (!b) return; e.stopPropagation();
        var a = b.getAttribute('data-g'), v = b.getAttribute('data-v');
        if (a === 'fermer') return fermer();
        if (a === 'pour') g.pour = v; else if (a === 'sujet') g.sujet = +v; else if (a === 'cas') g.svc = SUJETS[g.pour][g.sujet][1][+v];
        else if (a === 'refaire') g = { pour: '', sujet: -1, svc: '' };
        else if (a === 'ajouter') { var x = D.svc[g.svc]; if (Panier.a(g.svc)) Panier.retirer(g.svc); else Panier.ajouter({ id: g.svc, n: x.n, b: x.b, m: x.m ? 1 : 0, o: [] }); }
        else if (a === 'voir') { var l = lieu(g.svc); dom = l[0]; sous = l[1]; champ.value = ''; fermer(); return; }
        tracerGuide();
      };
      liste.addEventListener('click', clic, true);
      tracerGuide();
    };
    var gb = document.getElementById('choixGuide'); if (gb) gb.addEventListener('click', function () { champ.value = ''; guide(); });

    /* panier partagé : /?panier=id:opt+opt,pack-x → proposition de remplacer le panier */
    (function () {
      var par = new URLSearchParams(location.search).get('panier'); if (!par) return;
      var items = [];
      par.split(',').forEach(function (part) {
        var t = part.split(':'), id = t[0], ops = t[1] ? t[1].split(/[+ ]/) : [];
        if (/^pack-/.test(id)) { var k = id.slice(5), x = D.packs[k]; if (x && !items.some(function (a) { return a.pk; })) items.push({ id: id, pk: k, n: 'Formule « ' + x.n + ' »', b: x.p, m: 0, o: [], inc: x.i }); return; }
        var s = D.svc[id]; if (!s || items.some(function (a) { return a.id === id; })) return;
        items.push({ id: id, n: s.n, b: s.b, m: s.m ? 1 : 0, o: s.o.filter(function (o) { return ops.indexOf(o[0]) >= 0; }).map(function (o) { return [o[0], o[1], o[2] || 0]; }) });
      });
      var nettoyer = function () { try { var u = new URL(location.href); u.searchParams.delete('panier'); history.replaceState(null, '', u.pathname + u.search + u.hash); } catch (e) {} };
      if (!items.length) return nettoyer();
      var ba = document.createElement('div'); ba.className = 'sel-partage'; ba.setAttribute('role', 'alertdialog'); ba.setAttribute('aria-label', 'Panier partagé'); ba.tabIndex = -1;
      ba.innerHTML = '<p><b>Remplacer mon panier par celui-ci ?</b><span>' + items.map(function (a) { return ech(a.n); }).join(', ') + '</span></p><div><button type="button" class="bt bt-plein" data-p="oui">Remplacer mon panier</button><button type="button" class="bt bt-ligne" data-p="non">Non, garder le mien</button></div>';
      bloc.insertBefore(ba, bloc.firstChild);
      ba.addEventListener('click', function (e) { var b = e.target.closest('[data-p]'); if (!b) return; if (b.getAttribute('data-p') === 'oui') Panier.remplacer(items); ba.remove(); nettoyer(); });
      ba.addEventListener('keydown', function (e) { if (e.key === 'Escape') { ba.remove(); nettoyer(); } });
    })();
    afficher();
  }

  /* Réparation : appareil → modèle → panne → prix (données #repaDonnees, générées depuis appareils.js et data.js).
     Le prix affiché = service + option, comme dans le devis ; le lien final ouvre le devis avec tout déjà rempli. */
  var repaMonter = null, repaR = null;
  function ajouterRepa(st, app) {
    var p = st.panne, sv = /[?&]svc=([\w-]+)/.exec(p[4]), op = /[?&]opt=([\w-]+)/.exec(p[4]);
    if (!sv || !repaR.svc[sv[1]]) return;
    var s = repaR.svc[sv[1]], o = op ? s.o.filter(function (x) { return x[0] === op[1]; }) : [];
    Panier.ajouter({ id: sv[1], n: s.n, b: s.b, m: 0, o: o, app: app, panne: p[1] });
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
          h += question('Quelle panne ?') + '<div class="repa-liste">' + R.pannes[st.app.pannes].map(function (p, i) { return '<button type="button" data-panne="' + i + '"><span>' + ech(p[1]) + '</span><span>dès <b>' + eur(p[2]) + '</b></span></button>'; }).join('') + '</div>';
        } else {
          var p = st.panne, app = nomAppareil();
          var lien = p[4] + '&app=' + encodeURIComponent(app) + '&panne=' + encodeURIComponent(p[1]);
          var msg = 'Bonjour IloTech, ' + p[1].toLowerCase() + ' sur mon ' + app + '. Pouvez-vous me dire le prix exact de la pièce ?';
          h += '<div class="repa-res"><h3 tabindex="-1">' + ech(app) + ' : ' + ech(p[1].toLowerCase()) + '</h3><dl>'
            + '<dt>Main-d’œuvre</dt><dd><b>' + eur(p[2]) + '</b></dd>'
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
        if (b.hasAttribute('data-ajouter-repa')) { ajouterRepa(st, nomAppareil()); st.ajoute = true; afficher(); return; }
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
