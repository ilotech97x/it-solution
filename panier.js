/* Panier unique d'ilo-tech.com (plan du site v3, docs/PLAN-SITE-V3.md, 05/12/2026).
   Écrans : 1) panier (services de tous les univers, options, totaux) et choix « Devis gratuit » ou « Rendez-vous » ;
   2) finaliser : où (chez moi + commune → frais / en agence / à distance), quand (rendez-vous : places réelles du moteur Google),
      coordonnées, photo ; 3) confirmation avec numéro de suivi, WhatsApp, calendrier.
   L'envoi garde EXACTEMENT le format de l'ancien configurateur (app.js) : moteur Google Apps Script, puis FormSubmit.
   Données : #panierDonnees (générées par generer-site.js depuis data.js). Panier : window.iloPanier (site.js, localStorage « iloPanier »).
   Le bouton retour du téléphone ramène à l'écran précédent (history.pushState). */
(function () {
  'use strict';
  var src = document.getElementById('panierDonnees'), racine = document.getElementById('pn'), P = window.iloPanier;
  if (!src || !racine || !P) return;
  var D; try { D = JSON.parse(src.textContent); } catch (e) { return; }
  var ouvertLe = Date.now(), photo = null, envoi = false, slots = {}, derniereDemande = null;

  /* ---------- outils ---------- */
  var ech = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var eur = function (n) { n = Math.round(n * 100) / 100; return (Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ',')) + ' €'; };
  var SVG = function (c) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + c + '</svg>'; };
  var I = {
    devis: '<path d="M7 3.5h7l4 4v13H7z"/><path d="M14 3.5v4h4M9.5 12h5M9.5 15.5h5"/>',
    rdv: '<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4M8 14h2M14 14h2"/>',
    maison: '<path d="M4 11l8-6.5 8 6.5M6 9.5V19h12V9.5"/><path d="M10 19v-5h4v5"/>',
    agence: '<path d="M4 9.5L6 4.5h12l2 5"/><path d="M4 9.5h16v10H4z"/><path d="M9.5 19.5v-5h5v5"/>',
    distance: '<rect x="3" y="4.5" width="18" height="12" rx="1.8"/><path d="M9 20h6M12 16.5V20"/>',
    ok: '<path d="M5 12.5l4.2 4.2L19 7"/>', fermer: '<path d="M6 6l12 12M18 6L6 18"/>', fleche: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    retour: '<path d="M19 12H5M11 6l-6 6 6 6"/>', wa: '<path d="M4 20l1.3-4.2A8 8 0 1 1 8.4 19z"/><path d="M9 9.5c.3 2 2 4.2 4.6 5l1.2-1.3 2 .9-.4 1.7c-3.6.4-8.3-3.4-8.7-7.6l1.6-.6 1 2z"/>',
    photo: '<path d="M4 8h3.2L9 5.5h6L16.8 8H20v11H4z"/><circle cx="12" cy="13" r="3.4"/>'
  };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var iso = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var parseISO = function (s) { var t = s.split('-'); return new Date(+t[0], +t[1] - 1, +t[2], 12); };
  var ajoute = function (s, n) { var d = parseISO(s); d.setDate(d.getDate() + n); return iso(d); };
  var aujourdhui = function () { return iso(new Date()); };
  var premierJour = function () { return ajoute(aujourdhui(), D.cfg.delaiMinJours || 1); };
  var joursDepuis = function (s) { return Math.round((parseISO(s) - parseISO(aujourdhui())) / 86400000); };
  var frDate = function (s) { return parseISO(s).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); };
  var chiffres = function (t) { return String(t).replace(/\D/g, ''); };
  var commune = function (nom) { return D.communes.filter(function (c) { return c[0] === nom; })[0] || null; };
  var waLien = function (txt) { return 'https://wa.me/' + D.wa + '?text=' + encodeURIComponent(txt); };

  /* ---------- état (sauvé dans la session : un rechargement ne perd rien) ---------- */
  var CLE = 'iloFinaliser';
  var st = { e: 'panier', kind: 'devis', d: { mode: '', commune: '', agence: 'ducos', date: '', creneau: '', type: 'individual', name: '', phone: '', email: '', address: '', pref: 'whatsapp', desc: '', appareil: '', consent: false, retract: false, website: '' }, err: '' };
  try { var s0 = JSON.parse(sessionStorage.getItem(CLE)); if (s0 && s0.d) { Object.keys(st.d).forEach(function (k) { if (k in s0.d && k !== 'website') st.d[k] = s0.d[k]; }); if (s0.kind === 'rdv') st.kind = 'rdv'; } } catch (e) {}
  if (['site', 'atelier', 'distance'].indexOf(st.d.mode) < 0) st.d.mode = '';
  if (!D.agences[st.d.agence]) st.d.agence = 'ducos';
  if (!D.types[st.d.type]) st.d.type = 'individual';
  if (!D.pref[st.d.pref]) st.d.pref = 'whatsapp';
  var garder = function () { try { sessionStorage.setItem(CLE, JSON.stringify({ kind: st.kind, d: st.d })); } catch (e) {} };

  /* ---------- articles : prix recalculés avec les tarifs du jour ---------- */
  var articles = function () {
    var l = P.lire().filter(function (a) { return a.pk ? !!D.packs[a.pk] : !!D.svc[a.id]; });
    var inclus = []; l.forEach(function (a) { if (a.pk) inclus = inclus.concat(Object.keys(D.packs[a.pk].items)); });
    return l.filter(function (a) { return a.pk || inclus.indexOf(a.id) < 0; });   // un service déjà dans la formule n'est pas compté deux fois
  };
  var optsDe = function (a) {   // [[id, libellé, prix]] avec les prix du jour
    var s = D.svc[a.id]; if (!s) return [];
    return a.o.map(function (o) { return s.o.filter(function (x) { return x[0] === o[0]; })[0]; }).filter(Boolean);
  };
  var prixDe = function (a) { if (a.pk) return D.packs[a.pk].p; return D.svc[a.id].b + optsDe(a).reduce(function (t, o) { return t + o[2]; }, 0); };
  var idsServices = function () {   // services concernés (les formules donnent leurs services)
    var ids = [];
    articles().forEach(function (a) { (a.pk ? Object.keys(D.packs[a.pk].items) : [a.id]).forEach(function (id) { if (D.svc[id] && ids.indexOf(id) < 0) ids.push(id); }); });
    return ids;
  };
  var modesPermis = function () {
    var ids = idsServices(), tous = ['site', 'atelier', 'distance'];
    if (!ids.length) return tous;
    var inter = tous.filter(function (m) { return ids.every(function (id) { return D.svc[id].modes.indexOf(m) >= 0; }); });
    return inter.length ? inter : tous.filter(function (m) { return ids.some(function (id) { return D.svc[id].modes.indexOf(m) >= 0; }); });
  };
  var agenceCle = function () {
    var d = st.d;
    if (d.mode === 'site') { var c = commune(d.commune); return c ? c[2] : 'ducos'; }
    if (d.mode === 'atelier') return D.agences[d.agence] ? d.agence : 'ducos';
    return D.cfg.agenceDistance || 'ducos';
  };
  var delaiCle = function (date) { if (!date) return 'standard'; var n = joursDepuis(date); return n <= 0 ? 'urgence' : n <= 2 ? 'rapide' : 'standard'; };

  var dureeTxt = function (m) { var h = Math.floor(m / 60), r = m % 60; return h ? h + ' h' + (r ? ' ' + pad(r) : '') : r + ' min'; };
  var tarifHeure = function (mode) { var H = D.cfg.heure; return mode === 'distance' ? eur(H.distance) + ' la première demi-heure, puis ' + eur(H.quart) + ' par quart d’heure' : eur(H.premiere) + ' la première heure, puis ' + eur(H.quart) + ' par quart d’heure'; };

  // même calcul que l'ancien configurateur (app.js calc) : lignes, déplacement, délai, créneau du samedi
  var calcul = function () {
    var d = st.d, lignes = [], des = false, presta = 0, mensuel = 0, pack = null, savings = 0;
    var mode = st.e === 'panier' ? '' : d.mode, H = D.cfg.heure, minutes = 0, groupes = {}, visites = 1;   // avant le choix du lieu : prix en agence
    var tous = articles(), prix = P.prixListe(tous.map(function (a) { return a.pk ? { b: prixDe(a), o: [] } : { b: D.svc[a.id].b, g: D.svc[a.id].g, app: a.app, o: optsDe(a) }; }));
    tous.forEach(function (a, i) {
      var px = prix[i];
      if (a.pk) { pack = a.pk; var k = D.packs[a.pk]; presta += px; lignes.push({ label: 'Formule « ' + k.n + ' »', detail: (k.i || []).join(' · '), prix: px }); return; }
      var s = D.svc[a.id], o = optsDe(a), det = o.map(function (x) { return x[1]; });
      if (a.app) det.push(a.app + (a.panne ? ' : ' + a.panne : ''));
      if (s.g && !px) det.push('compris dans le forfait ordinateur');
      // chez le client ou à distance : au temps passé (durée habituelle, le devis confirme) ; un même ordinateur n'est compté qu'une fois
      var min = mode === 'site' ? s.hm : mode === 'distance' ? s.hd : 0;
      if (min) {
        var mat = o.reduce(function (t, x) { return t + (s.ag && s.ag.indexOf(x[0]) >= 0 ? 0 : x[2]); }, 0), cle = s.g ? s.g + '|' + (a.app || '') : '';
        if (!cle) minutes += min; else { minutes += Math.max(0, min - (groupes[cle] || 0)); groupes[cle] = Math.max(min, groupes[cle] || 0); }
        presta += mat; lignes.push({ label: s.n, detail: det.filter(function (x) { return x !== 'compris dans le forfait ordinateur'; }).join(', '), prix: mat, temps: true }); return;
      }
      if (s.se) {   // séances : supplément à domicile, un déplacement par séance
        var carnet = o.some(function (x) { return x[0] === 'carnet'; }) ? s.se.carnet : 1, h2 = o.some(function (x) { return x[0] === 'h2'; }) ? s.se.h2 : 1;
        if (mode === 'site') { px += s.se.plus * Math.max(carnet, h2); visites = Math.max(visites, carnet); }
      }
      if (!s.f) des = true;
      if (s.m) { mensuel += px; lignes.push({ label: s.n, detail: det.join(', '), prix: px, mensuel: true }); return; }
      presta += px; lignes.push({ label: s.n, detail: det.join(', '), prix: px });
    });
    var coutTemps = 0;
    if (minutes) {
      var base = mode === 'site' ? 60 : 30, quarts = Math.ceil(Math.max(0, minutes - base) / 15);
      coutTemps = (mode === 'site' ? H.premiere : H.distance) + quarts * H.quart; presta += coutTemps;
      lignes.push({ label: (mode === 'site' ? 'Temps chez vous' : 'Temps à distance') + ', estimé à ' + dureeTxt(minutes), detail: tarifHeure(mode), prix: coutTemps });
    }
    var depl = 0, deplPlein = 0, deplLabel = '', offert = false, c = commune(d.commune);
    if (d.mode === 'site' && c) {
      depl = deplPlein = D.zones[c[1]].prix * visites;
      deplLabel = 'Déplacement à ' + c[0].replace(/^Le /, 'au ').replace(/^Les /, 'aux ') + (visites > 1 ? ' (' + visites + ' séances)' : '');
      deplLabel = deplLabel.replace('à au ', 'au ').replace('à aux ', 'aux ');
      if (depl > 0 && D.cfg.deplacementOffertDes && presta >= D.cfg.deplacementOffertDes) { offert = true; depl = 0; }
    } else if (d.mode === 'atelier') deplLabel = 'Dépôt en agence (' + D.agences[d.agence].nom + ')';
    else if (d.mode === 'distance') deplLabel = 'Intervention à distance';
    var delai = st.kind === 'rdv' ? delaiCle(d.date) : 'standard', urg = D.delais[delai].prix;
    var cren = st.kind === 'rdv' && d.mode === 'site' && d.creneau && D.creneaux[d.creneau] ? D.creneaux[d.creneau].prix : 0;
    var extras = depl + urg + cren;
    return { lines: lignes, des: des, px: prix, presta: presta, minutes: minutes, temps: coutTemps, depl: depl, deplPlein: deplPlein, deplLabel: deplLabel, offert: offert, delai: delai, urg: urg, cren: cren,
      pack: pack, savings: savings, mensuel: mensuel, min: presta ? presta + extras : 0, max: presta ? presta + extras : 0 };
  };
  var texteEstimation = function (r) {
    var seulesFormules = articles().length && !r.des;
    var une = r.min ? (r.minutes ? 'Environ ' + eur(r.min) : seulesFormules ? eur(r.min) : 'À partir de ' + eur(r.min)) : '', mois = r.mensuel ? eur(r.mensuel) + '/mois' : '';
    return [une, mois].filter(Boolean).join(' + ') || (articles().length ? 'Gratuit' : 'Sur devis');
  };

  /* ---------- navigation entre écrans (retour du téléphone respecté) ---------- */
  var aller = function (e, kind, remplacer) {
    st.e = e; if (kind) st.kind = kind; st.err = '';
    var etat = { pn: e, k: st.kind };
    try { if (remplacer) history.replaceState(etat, '', '/panier.html'); else history.pushState(etat, '', '/panier.html'); } catch (x) {}
    garder(); dessiner(true);
  };
  window.addEventListener('popstate', function (ev) {
    var s = ev.state; if (!s || !s.pn) return;
    if (st.e === 'ok') { aller('panier', null, true); return; }
    st.e = s.pn === 'ok' ? 'panier' : s.pn; if (s.k) st.kind = s.k; st.err = ''; dessiner(true);
  });

  /* ---------- liens entrants : ?svc=…&opt=…&app=…&panne=… · ?sel=a:o+o,b · ?pack= · ?panier= (partagé) · ?kind=devis|rdv ---------- */
  var partage = null;
  (function () {
    var q = new URLSearchParams(location.search), h = location.hash;
    var article = function (id, ops) {
      var s = D.svc[id]; if (!s) return null;
      return { id: id, n: s.n, b: s.b, m: s.m ? 1 : 0, f: s.f, g: s.g, h: s.hm ? (s.modes.indexOf('atelier') >= 0 ? 1 : 2) : 0, o: s.o.filter(function (o) { return ops.indexOf(o[0]) >= 0; }).map(function (o) { return [o[0], o[1], o[2]]; }) };
    };
    var analyser = function (txt) {
      var l = [];
      txt = String(txt).replace(/pack-([a-z]+)/g, function (m, k) { return D.anciens[k] || m; });
      String(txt).split(',').forEach(function (part) {
        var t = part.split(':'), id = t[0], ops = t[1] ? t[1].split(/[+ ]/) : [];
        if (/^pack-/.test(id)) { var k = id.slice(5), x = D.packs[k]; if (x && !l.some(function (a) { return a.pk; })) l.push({ id: id, pk: k, n: 'Formule « ' + x.n + ' »', b: x.p, m: 0, o: [], inc: x.i, ids: Object.keys(x.items) }); return; }
        var a = article(id, ops); if (a && !l.some(function (b) { return b.id === id; })) l.push(a);
      });
      return l;
    };
    if (q.get('svc')) { var a = article(q.get('svc'), (q.get('opt') || '').split(/[+, ]/)); if (a) { if (q.get('app')) { a.app = q.get('app').slice(0, 80); a.panne = (q.get('panne') || '').slice(0, 80); } P.ajouter(a); } }
    if (q.get('sel')) analyser(q.get('sel')).forEach(function (x) { if (!P.a(x.id)) P.ajouter(x); });
    if (q.get('pack') && D.anciens[q.get('pack')]) analyser(D.anciens[q.get('pack')]).forEach(function (x) { P.ajouter(x); });   // ancienne formule devenue un forfait
    P.lire().forEach(function (a) { if (a.pk && D.anciens[a.pk]) { P.retirer(a.id); analyser(D.anciens[a.pk]).forEach(function (x) { if (!P.a(x.id)) P.ajouter(x); }); } });
    if (q.get('pack') && D.packs[q.get('pack')]) { var k = q.get('pack'), x = D.packs[k]; P.ajouter({ id: 'pack-' + k, pk: k, n: 'Formule « ' + x.n + ' »', b: x.p, m: 0, o: [], inc: x.i, ids: Object.keys(x.items) }); }
    if (q.get('panier')) { partage = analyser(q.get('panier')); if (!partage.length) partage = null; }
    var kind = q.get('kind');
    if (q.get('besoin')) st.d.desc = q.get('besoin').slice(0, 200) + ' : ';   // demande hors catalogue choisie sur l'accueil
    if (/^#(rdv|devis)$/.test(h)) kind = h.slice(1);
    st.e = 'panier';
    try { history.replaceState({ pn: 'panier', k: st.kind }, '', '/panier.html'); } catch (x) {}
    if (kind === 'devis' || kind === 'rdv') { st.kind = kind; st.e = 'finaliser'; try { history.pushState({ pn: 'finaliser', k: kind }, '', '/panier.html'); } catch (x) {} }
  })();

  /* ---------- écran 1 : le panier ---------- */
  var ecranPanier = function () {
    var l = articles(), r = calcul(), h = '';
    h += '<div class="pn-tete"><h1 tabindex="-1">Mon panier</h1>' + (l.length ? '<p>' + l.length + (l.length > 1 ? ' services choisis' : ' service choisi') + '.</p>' : '') + '</div>';
    if (partage) {
      h += '<div class="pn-partage" role="alertdialog" aria-label="Panier partagé"><p><b>Un panier vous a été partagé :</b> ' + partage.map(function (a) { return ech(a.n); }).join(', ') + '</p>'
        + '<div class="actions"><button type="button" class="bt bt-plein" data-act="partage-oui">Remplacer mon panier</button><button type="button" class="bt bt-ligne" data-act="partage-non">Garder le mien</button></div></div>';
    }
    if (!l.length) {
      h += '<div class="pn-vide"><p><b>Votre panier est vide.</b> Choisissez un besoin pour ajouter des services, ou décrivez simplement votre besoin.</p>'
        + '<ul class="pn-univ">' + D.univers.map(function (u) { return '<li><a href="' + ech(u[2]) + '">' + SVG(D.ico[u[3]] || '') + '<span>' + ech(u[1]) + '</span></a></li>'; }).join('') + '</ul></div>';
    } else {
      h += '<ul class="pn-liste">' + l.map(function (a, i) {
        var s = a.pk ? null : D.svc[a.id], o = optsDe(a), det = a.pk ? (D.packs[a.pk].i || []).join(' · ') : o.map(function (x) { return x[1]; }).join(', ');
        if (a.app) det += (det ? ' · ' : '') + a.app + (a.panne ? ' : ' + a.panne : '');
        var edit = s && s.o.length ? '<button type="button" class="pn-lien" data-act="preciser" data-id="' + ech(a.id) + '" aria-expanded="false">Préciser</button>' : '';
        return '<li class="pn-art" data-id="' + ech(a.id) + '"><div class="pn-art-l"><span class="pn-nom">' + ech(a.pk ? 'Formule « ' + D.packs[a.pk].n + ' »' : s.n) + (det ? '<small>' + ech(det) + '</small>' : '') + '</span>'
          + '<span class="pn-px">' + (s && s.g && !r.px[i] ? '<b>compris</b>' : (a.pk || s.f ? '' : 'dès ') + '<b>' + eur(r.px[i]) + '</b>') + (s && s.m ? '/mois' : '') + (s && s.hm ? '<small>' + (s.modes.indexOf('atelier') >= 0 ? 'en agence' : 'la première heure') + '</small>' : '') + '</span></div>'
          + '<div class="pn-art-act">' + edit + '<button type="button" class="pn-lien pn-retirer" data-act="retirer" data-id="' + ech(a.id) + '" aria-label="Retirer ' + ech(a.n) + '">Retirer</button></div>'
          + (s && s.o.length ? '<div class="pn-opts" hidden>' + s.o.map(function (x) { var c = a.o.some(function (y) { return y[0] === x[0]; }); return '<label class="sel-opt"><input type="checkbox" data-opt="' + ech(x[0]) + '"' + (c ? ' checked' : '') + '><span>' + ech(x[1]) + '</span><em>' + (x[2] ? '+' + eur(x[2]) : 'inclus') + '</em></label>'; }).join('') + '</div>' : '')
          + '</li>';
      }).join('') + '</ul>';
      h += '<div class="pn-totaux">' + (r.presta || !r.mensuel ? '<p><span>Une fois</span><b>' + (r.presta ? (r.des ? 'dès ' : '') + eur(r.presta) : 'Gratuit') + '</b></p>' : '') + (r.mensuel ? '<p><span>Par mois</span><b>' + eur(r.mensuel) + '/mois</b></p>' : '')
        + '<small>' + (l.some(function (a) { return !a.pk && D.svc[a.id].hm; }) ? 'En agence, prix fixe. Chez vous, au temps passé : ' + tarifHeure('site') + '. Le total estimé s’affiche à l’étape suivante.' : r.des ? 'Prix de départ de la main-d’œuvre.' : 'Main-d’œuvre comprise, prix fixe ; seule une pièce ou un matériel à fournir s’ajoute, avec votre accord.') + ' Déplacement selon la commune. Le devis précise le total, gratuit et sans engagement. ' + ech(D.cfg.mentionPrix) + '.</small></div>';
      h += '<p class="pn-plus">Ajouter un service : ' + D.univers.filter(function (u) { return u[0] !== 'boutique'; }).map(function (u) { return '<a href="' + ech(u[2]) + '">' + ech(u[1]) + '</a>'; }).join(' · ') + '</p>';
    }
    h += '<h2 class="pn-q">' + (l.length ? 'Comment voulez-vous continuer ?' : 'Ou décrivez votre besoin') + '</h2>'
      + '<div class="pn-choix">'
      + '<button type="button" class="pn-carte" data-act="finaliser" data-kind="devis">' + SVG(I.devis) + '<b>Demander un devis gratuit</b><span>On vous envoie le prix total, ligne par ligne. Sans engagement.</span></button>'
      + '<button type="button" class="pn-carte" data-act="finaliser" data-kind="rdv">' + SVG(I.rdv) + '<b>Prendre rendez-vous</b><span>Choisissez un créneau : chez vous, en agence ou à distance.</span></button></div>';
    if (l.length) h += '<div class="pn-outils"><a class="bt bt-wa" target="_blank" rel="noopener" href="' + ech(waLien(P.message())) + '" data-mesure="Panier : WhatsApp">' + SVG(I.wa) + ' Envoyer sur WhatsApp</a>'
      + '<button type="button" class="bt bt-ligne" data-act="copier">Copier le lien du panier</button><button type="button" class="pn-lien" data-act="vider">Vider le panier</button></div>';
    return h;
  };

  /* ---------- écran 2 : finaliser ---------- */
  var choixCarte = function (nom, val, actif, titre, sous, ico, off) {
    return '<label class="pn-radio' + (actif ? ' on' : '') + (off ? ' off' : '') + '"><input type="radio" name="' + nom + '" value="' + ech(val) + '"' + (actif ? ' checked' : '') + (off ? ' disabled' : '') + '>'
      + (ico ? SVG(ico) : '') + '<span><b>' + titre + '</b>' + (sous ? '<small>' + sous + '</small>' : '') + '</span></label>';
  };
  var creneauxDe = function (date) {
    if (!date) return [];
    var jour = parseISO(date).getDay(); if (!D.horaires[jour]) return [];
    var cles = jour === 6 ? ['samedi'] : ['matin', 'aprem'], rest = slots[date + '|' + agenceCle()] || {};
    return cles.map(function (k) { return [k, date < premierJour() ? 'Passé' : rest[k] === 0 ? 'Complet' : '', typeof rest[k] === 'number' ? rest[k] : null]; });
  };
  var chargerCreneaux = function (date) {
    var cle = date + '|' + agenceCle();
    if (!D.cfg.endpoint || !date || slots[cle]) return;
    slots[cle] = {};
    fetch(D.cfg.endpoint + '?action=slots&date=' + date + '&agence=' + agenceCle()).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.ok) { var o = j.restants || {}; if (!j.restants && j.complet) Object.keys(j.complet).forEach(function (k) { if (j.complet[k]) o[k] = 0; }); slots[cle] = o; }
      if (st.e === 'finaliser' && st.d.date === date) { var cr = st.d.creneau && creneauxDe(date).filter(function (c) { return c[0] === st.d.creneau; })[0]; if (cr && cr[1]) st.d.creneau = ''; zoneCreneaux(); recap(); }
    }).catch(function () {});
  };
  var zoneCreneaux = function () {
    var z = racine.querySelector('#pnCreneaux'); if (!z) return;
    var l = creneauxDe(st.d.date);
    z.innerHTML = !st.d.date ? '' : !l.length ? '<p class="note">Pas de rendez-vous ce jour-là.</p>' : '<div class="pn-radios" role="radiogroup" aria-label="Créneau">' + l.map(function (c) {
      var cr = D.creneaux[c[0]], px = st.d.mode === 'site' && cr.prix ? ' · +' + eur(cr.prix) : '';
      return choixCarte('creneau', c[0], st.d.creneau === c[0] && !c[1], ech(cr.label) + ' <span class="pn-h">' + ech(cr.heures) + '</span>', c[1] ? ech(c[1]) : (c[2] != null ? c[2] + (c[2] > 1 ? ' places' : ' place') + px : 'Disponible' + px), null, !!c[1]);
    }).join('') + '</div>';
  };
  var joursProposes = function () {
    var l = [], d = premierJour();
    for (var i = 0; l.length < 14 && i < 30; i++, d = ajoute(d, 1)) if (D.horaires[parseISO(d).getDay()]) l.push(d);
    return l;
  };
  var ecranFinaliser = function () {
    var d = st.d, l = articles(), modes = modesPermis(), rdv = st.kind === 'rdv';
    if (modes.indexOf(d.mode) < 0) d.mode = modes[0];
    var h = '<div class="pn-tete"><button type="button" class="pn-retour" data-act="retour">' + SVG(I.retour) + ' Mon panier</button>'
      + '<h1 tabindex="-1">' + (rdv ? 'Prendre rendez-vous' : 'Demander un devis gratuit') + '</h1>'
      + '<p class="pn-bascule">' + (rdv ? 'Juste un prix d’abord ? <button type="button" class="pn-lien" data-act="kind" data-kind="devis">Demander un devis</button>' : 'Vous voulez directement une date ? <button type="button" class="pn-lien" data-act="kind" data-kind="rdv">Prendre rendez-vous</button>') + '</p></div>';
    h += '<form class="pn-form" id="pnForm" novalidate><div class="pn-grille"><div class="pn-etapes">';
    // 1. Où
    h += '<fieldset class="pn-bloc"><legend><span class="pn-n">1</span> Où ?</legend><div class="pn-radios pn-lieux">'
      + (modes.indexOf('site') >= 0 ? choixCarte('mode', 'site', d.mode === 'site', 'Chez moi', 'Un technicien se déplace', I.maison) : '')
      + (modes.indexOf('atelier') >= 0 ? choixCarte('mode', 'atelier', d.mode === 'atelier', 'En agence', 'Ducos ou Le Robert, prix fixe', I.agence) : '')
      + (modes.indexOf('distance') >= 0 ? choixCarte('mode', 'distance', d.mode === 'distance', 'À distance', 'Par internet, sans déplacement', I.distance) : '') + '</div>';
    if (d.mode === 'site') {
      var c = commune(d.commune);
      h += '<div class="pn-champ"><label for="pnCommune">Votre commune <span class="req">*</span></label><select id="pnCommune" data-d="commune" required><option value="">Choisir…</option>'
        + D.communes.map(function (x) { return '<option' + (x[0] === d.commune ? ' selected' : '') + '>' + ech(x[0]) + '</option>'; }).join('') + '</select>'
        + '<p class="pn-frais" id="pnFrais">' + (c ? 'Déplacement : <b>' + eur(D.zones[c[1]].prix) + '</b>, aller-retour' : 'Les frais de déplacement s’affichent dès que la commune est choisie.') + '</p></div>'
        + '<div class="pn-champ"><label for="pnAdresse">Adresse <span class="fac">(facultatif)</span></label><input id="pnAdresse" data-d="address" autocomplete="street-address" value="' + ech(d.address) + '"></div>';
    } else if (d.mode === 'atelier') {
      h += '<div class="pn-radios pn-agences" role="radiogroup" aria-label="Agence">' + Object.keys(D.agences).map(function (k) { var a = D.agences[k]; return choixCarte('agence', k, d.agence === k, 'Agence ' + ech(a.nom), ech(a.detail)); }).join('') + '</div>';
    }
    h += '</fieldset>';
    // 2. Quand (rendez-vous)
    if (rdv) {
      var jours = joursProposes();
      if (d.date && (d.date < premierJour() || jours.indexOf(d.date) < 0)) { d.date = ''; d.creneau = ''; }
      h += '<fieldset class="pn-bloc"><legend><span class="pn-n">2</span> Quand ?</legend><div class="pn-jours" role="radiogroup" aria-label="Jour">' + jours.map(function (j) {
        var dt = parseISO(j);
        return '<label class="pn-jour' + (d.date === j ? ' on' : '') + '"><input type="radio" name="date" value="' + j + '"' + (d.date === j ? ' checked' : '') + '><small>' + dt.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '') + '</small><b>' + dt.getDate() + '</b><small>' + dt.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '') + '</small></label>';
      }).join('') + '</div><div id="pnCreneaux"></div>'
        + '<p class="note">Rendez-vous à partir de demain, ' + D.cfg.places + ' clients au plus par demi-journée. Rendez-vous sous 48 h : +' + eur(D.delais.rapide.prix) + '. Urgence aujourd’hui ? <a href="tel:' + D.telInt + '">Appelez le ' + ech(D.tel) + '</a>.</p></fieldset>';
    }
    // 3. Vous
    var besoinApp = idsServices().some(function (id) { return D.svc[id].app; }) && !articles().some(function (a) { return a.app; });
    h += '<fieldset class="pn-bloc"><legend><span class="pn-n">' + (rdv ? 3 : 2) + '</span> Vos coordonnées</legend>'
      + '<div class="pn-champ"><label for="pnType">Vous êtes</label><select id="pnType" data-d="type">' + Object.keys(D.types).map(function (k) { return '<option value="' + k + '"' + (d.type === k ? ' selected' : '') + '>' + ech(D.types[k]) + '</option>'; }).join('') + '</select></div>'
      + '<div class="pn-2"><div class="pn-champ"><label for="pnNom">Nom et prénom <span class="req">*</span></label><input id="pnNom" data-d="name" autocomplete="name" required value="' + ech(d.name) + '"></div>'
      + '<div class="pn-champ"><label for="pnTel">Téléphone <span class="req">*</span></label><input id="pnTel" data-d="phone" type="tel" inputmode="tel" autocomplete="tel" required value="' + ech(d.phone) + '"></div></div>'
      + '<div class="pn-2"><div class="pn-champ"><label for="pnMail">Email <span class="fac">(facultatif)</span></label><input id="pnMail" data-d="email" type="email" autocomplete="email" value="' + ech(d.email) + '"></div>'
      + '<div class="pn-champ"><label for="pnPref">On vous recontacte par</label><select id="pnPref" data-d="pref">' + Object.keys(D.pref).map(function (k) { return '<option value="' + k + '"' + (d.pref === k ? ' selected' : '') + '>' + ech(D.pref[k]) + '</option>'; }).join('') + '</select></div></div>'
      + (besoinApp ? '<div class="pn-champ"><label for="pnApp">Votre appareil <span class="fac">(marque et modèle, si vous les connaissez)</span></label><input id="pnApp" data-d="appareil" value="' + ech(d.appareil) + '" placeholder="ex. HP Pavilion 15, iPhone 12"></div>' : '')
      + '<div class="pn-champ"><label for="pnDesc">' + (l.length ? 'Précisions <span class="fac">(facultatif)</span>' : 'Votre besoin <span class="req">*</span>') + '</label><textarea id="pnDesc" data-d="desc" rows="3" maxlength="1500" placeholder="' + (l.length ? 'Ce qui se passe, ce que vous voulez, vos questions…' : 'Décrivez ce qu’il vous faut : on vous répond avec un prix.') + '">' + ech(d.desc) + '</textarea></div>'
      + '<div class="pn-photo">' + (photo ? '<img src="' + photo.url + '" alt="Votre photo"><button type="button" class="pn-lien" data-act="sans-photo">Retirer la photo</button>' : '<label class="bt bt-ligne pn-photo-bt">' + SVG(I.photo) + ' Ajouter une photo <span class="fac">(facultatif)</span><input type="file" accept="image/*" id="pnPhoto" hidden></label>') + '</div>'
      + '<div class="sr" aria-hidden="true"><label>Ne pas remplir <input tabindex="-1" autocomplete="off" data-d="website" value=""></label></div>'
      + '<label class="pn-check"><input type="checkbox" data-d="consent"' + (d.consent ? ' checked' : '') + ' required><span>J’accepte qu’IloTech utilise ces informations pour traiter ma demande et me recontacter (<a href="/confidentialite.html" target="_blank" rel="noopener">confidentialité</a>). <span class="req">*</span></span></label>'
      + (d.type === 'individual' ? '<label class="pn-check"><input type="checkbox" data-d="retract"' + (d.retract ? ' checked' : '') + '><span>Je demande que l’intervention commence avant la fin du délai de rétractation de 14 jours ; si je me rétracte ensuite, je paie la part déjà faite (<a href="/cgv.html#retractation" target="_blank" rel="noopener">CGV</a>). <span class="fac">(facultatif)</span></span></label>' : '')
      + '<p class="note">IloTech traite ces informations pour répondre à votre demande (conservées 3 ans). Vos droits : voir la <a href="/confidentialite.html" target="_blank" rel="noopener">politique de confidentialité</a>.</p>'
      + '</fieldset>';
    h += '</div><aside class="pn-recap" id="pnRecap" aria-label="Récapitulatif"></aside></div>'
      + '<p class="pn-err" id="pnErr" role="alert">' + ech(st.err) + '</p>'
      + '<div class="pn-envoi"><button type="submit" class="bt bt-plein bt-grand" id="pnEnvoyer"' + (envoi ? ' disabled' : '') + '>' + (envoi ? 'Envoi…' : (rdv ? 'Envoyer ma demande de rendez-vous' : 'Envoyer ma demande de devis')) + ' ' + SVG(I.fleche) + '</button></div></form>';
    return h;
  };
  var recap = function () {
    var z = racine.querySelector('#pnRecap'); if (!z) return;
    var r = calcul(), d = st.d, l = articles();
    var h = '<h2>Récapitulatif</h2><ul>' + (l.length ? r.lines.map(function (x) { return '<li><span>' + ech(x.label) + (x.detail ? '<small>' + ech(x.detail) + '</small>' : '') + '</span><b>' + (x.prix ? (x.temps ? '+' : '') + eur(x.prix) + (x.mensuel ? '/mois' : '') : x.temps ? 'Au temps passé' : 'Gratuit') + '</b></li>'; }).join('') : '<li><span>Demande libre<small>Le prix vous est donné après échange</small></span><b>Sur devis</b></li>');
    if (r.deplLabel) h += '<li><span>' + ech(r.deplLabel) + '</span><b>' + (r.offert ? 'Offert' : r.depl ? eur(r.depl) : d.mode === 'site' ? '—' : 'Gratuit') + '</b></li>';
    if (r.urg) h += '<li><span>Rendez-vous ' + ech(D.delais[r.delai].label.toLowerCase()) + ' <small>' + ech(D.delais[r.delai].desc) + '</small></span><b>+' + eur(r.urg) + '</b></li>';
    if (r.cren) h += '<li><span>' + ech(D.creneaux[d.creneau].label) + '</span><b>+' + eur(r.cren) + '</b></li>';
    h += '</ul><p class="pn-total"><span>Estimation</span><b>' + ech(texteEstimation(r)) + '</b></p>';
    if (st.kind === 'rdv' && d.date) h += '<p class="pn-quand">' + SVG(I.rdv) + '<span>' + ech(frDate(d.date)) + (d.creneau && D.creneaux[d.creneau] ? ', ' + ech(D.creneaux[d.creneau].label.toLowerCase()) + ' (' + ech(D.creneaux[d.creneau].heures) + ')' : '') + '</span></p>';
    if (r.minutes) h += '<p class="pn-temps">Durée habituelle, à confirmer avec vous. ' + (d.mode === 'site' && modesPermis().indexOf('atelier') >= 0 ? 'Si c’est plus long, on vous prévient avant : on continue avec votre accord, ou on emporte l’appareil au prix fixe de l’agence.' : 'Si c’est plus long, on vous prévient avant de continuer.') + '</p>';
    z.innerHTML = h + '<small>Devis gratuit. Rien n’est fait sans votre accord sur le prix total. ' + ech(D.cfg.mentionPrix) + '.</small>';
  };

  /* ---------- envoi : même demande que l'ancien configurateur ---------- */
  var manque = function () {
    var d = st.d;
    if (!d.mode) return 'Choisissez où se fait l’intervention.';
    if (d.mode === 'site' && !commune(d.commune)) return 'Choisissez votre commune.';
    if (st.kind === 'rdv') {
      if (!d.date) return 'Choisissez un jour.';
      if (!creneauxDe(d.date).some(function (c) { return c[0] === d.creneau && !c[1]; })) return 'Choisissez un créneau disponible.';
    }
    if (!articles().length && d.desc.trim().length < 5) return 'Décrivez votre besoin en quelques mots.';
    if (!d.name.trim()) return 'Indiquez votre nom.';
    if (chiffres(d.phone).length < 10) return 'Le numéro de téléphone n’est pas valide.';
    if (d.email.trim() && !/^\S+@\S+\.\S+$/.test(d.email.trim())) return 'L’adresse email n’est pas valide (vous pouvez aussi la laisser vide).';
    if (d.pref === 'email' && !d.email.trim()) return 'Indiquez votre email, ou choisissez d’être recontacté par appel ou WhatsApp.';
    if (!d.consent) return 'Cochez la case d’accord pour que nous puissions vous recontacter.';
    return '';
  };
  var lieuTexte = function (d) {
    if (d.mode === 'site') return 'Chez le client — ' + d.commune + (d.address ? ', ' + d.address : '');
    if (d.mode === 'atelier') return 'Dépôt en agence — ' + D.agences[d.agence].nom;
    return 'À distance';
  };
  var construire = function () {
    var d = st.d, kind = st.kind, now = new Date(), ag = agenceCle(), cr = kind === 'rdv' ? D.creneaux[d.creneau] : null, r = calcul(), l = articles();
    var hasard = (Math.random().toString(36).slice(2) + 'XXXX').slice(0, 4).toUpperCase();
    var services = [], options = {}, pk = null;
    l.forEach(function (a) {
      if (a.pk) { pk = a.pk; Object.keys(D.packs[a.pk].items).forEach(function (id) { if (services.indexOf(id) < 0) services.push(id); options[id] = (options[id] || []).concat(D.packs[a.pk].items[id]); }); return; }
      if (services.indexOf(a.id) < 0) services.push(a.id);
      options[a.id] = (options[a.id] || []).concat(optsDe(a).map(function (o) { return o[0]; }));
    });
    var appareils = l.filter(function (a) { return a.app; }).map(function (a) { return a.app + (a.panne ? ' : ' + a.panne : ''); });
    var lead = {
      ref: (kind === 'devis' ? 'DEV-' : 'RDV-') + iso(now).slice(2).replace(/-/g, '') + '-' + hasard,
      kind: kind, appType: '', mode: d.mode, commune: d.mode === 'site' ? d.commune : '', agence: ag, creneau: cr ? d.creneau : '', date: cr ? d.date : '',
      type: d.type, budget: 'medium', desc: d.desc.trim(), contrat: false, retract: d.type === 'individual' && !!d.retract, name: d.name.trim(), email: d.email.trim(), phone: d.phone.trim(),
      address: d.mode === 'site' ? d.address.trim() : '', pref: d.pref, consent: !!d.consent, website: d.website || '',
      agenceNom: D.agences[ag].nom, agenceDe: D.agences[ag].de,
      services: services, options: options, pack: pk,
      servicesLabel: l.length ? l.map(function (a) { return a.pk ? 'Formule « ' + D.packs[a.pk].n + ' »' : D.svc[a.id].n; }).join(', ') : 'À préciser (voir le besoin)',
      lieu: lieuTexte(d), dateLabel: cr ? frDate(d.date) : '', creneauLabel: cr ? cr.label + ' (' + cr.heures + ')' : '', heures: cr ? cr.h : null,
      typeLabel: D.types[d.type], estimate: r, date_demande: now.toLocaleString('fr-FR'),
      validite: iso(new Date(now.getTime() + (D.cfg.validiteDevis || 30) * 86400000)),
      delaiLabel: D.delais[r.delai].label, appareil: appareils.concat(d.appareil.trim() ? [d.appareil.trim()] : []).join(' — '),
      hasPhoto: !!photo, source: 'panier'
    };
    var ligneVal = function (x) { return x.mensuel ? eur(x.prix) + '/mois' : eur(x.prix); };
    lead.recap = [
      (kind === 'devis' ? 'Demande de devis' : 'Demande de rendez-vous') + ' ' + lead.ref + ' — IloTech (agence ' + lead.agenceNom + ')',
      'Client : ' + lead.name + ' — ' + lead.phone + ' — ' + lead.email,
      kind === 'rdv' ? 'Rendez-vous : ' + lead.dateLabel + ', ' + lead.creneauLabel : '',
      'Lieu : ' + lead.lieu, '',
    ].concat(r.lines.map(function (x) { return '- ' + x.label + (x.detail ? ' (' + x.detail + ')' : '') + ' : ' + (x.prix ? ligneVal(x) : x.temps ? 'au temps passé' : 'gratuit'); }), [
      r.deplLabel ? '- ' + r.deplLabel + ' : ' + (r.offert ? 'offert' : r.depl ? eur(r.depl) : 'gratuit') : '',
      r.urg ? '- Délai ' + D.delais[r.delai].label.toLowerCase() + ' : +' + eur(r.urg) : '',
      r.cren ? '- ' + D.creneaux[d.creneau].label + ' : +' + eur(r.cren) : '',
      lead.appareil ? '- Appareil : ' + lead.appareil : '',
      lead.hasPhoto ? '- Photo du problème jointe' : '',
      lead.retract ? '- Demande expresse : commencer avant la fin du délai de rétractation' : '',
      '', 'Estimation : ' + texteEstimation(r), 'Recontacter par : ' + D.pref[lead.pref],
      lead.desc ? '\nBesoin : ' + lead.desc : ''
    ]).filter(function (x) { return x !== ''; }).join('\n');
    return lead;
  };
  var parEmail = function (lead, photoDansGoogle) {
    if (!D.cfg.emailReception) return Promise.resolve(false);
    var b = {
      _subject: (lead.kind === 'devis' ? 'Demande de devis' : 'Nouveau rendez-vous') + ' ' + lead.ref + ' — ' + lead.agenceNom + (lead.dateLabel ? ' — ' + lead.dateLabel : ''),
      _template: 'table', _captcha: 'false', _replyto: lead.email,
      _autoresponse: 'Bonjour ' + lead.name + ',\n\nNous avons bien reçu votre demande ' + lead.ref + '. L’agence ' + lead.agenceDe + ' vous recontacte rapidement.\n\n' + lead.recap + '\n\nIloTech — ' + D.agences[lead.agence].tel,
      email: lead.email, 'Référence': lead.ref, 'Demande': lead.kind === 'devis' ? 'Devis' : 'Rendez-vous', 'Agence': lead.agenceNom, 'Client': lead.name, 'Téléphone': lead.phone,
      'Recontacter par': D.pref[lead.pref], 'Rendez-vous': lead.kind === 'rdv' ? lead.dateLabel + ', ' + lead.creneauLabel : '—', 'Lieu': lead.lieu, 'Services': lead.servicesLabel,
      'Estimation': texteEstimation(lead.estimate), 'Appareil': lead.appareil || '—',
      'Photo': lead.hasPhoto ? (photoDansGoogle ? 'Oui — dans le tableau Google' : 'Le client a une photo : demandez-la sur WhatsApp') : 'Non',
      'Description': lead.desc || '—', 'Récapitulatif': lead.recap
    };
    if (D.cfg.emailCopie) b._cc = D.cfg.emailCopie;
    if (!lead.email) { delete b._replyto; delete b._autoresponse; b.email = 'Pas d’email (rappeler au ' + lead.phone + ')'; }
    return fetch('https://formsubmit.co/ajax/' + encodeURIComponent(D.cfg.emailReception), { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(b) })
      .then(function (r) { return r.json(); }).then(function (j) { return j.success === true || j.success === 'true'; }).catch(function () { return false; });
  };
  var erreur = function (t, wa) {   // wa : texte à envoyer sur WhatsApp si l'envoi en ligne a échoué
    st.err = t; var e = racine.querySelector('#pnErr'); if (!e) return;
    e.innerHTML = ''; setTimeout(function () { e.innerHTML = ech(t) + (wa ? ' <a class="bt bt-wa" target="_blank" rel="noopener" href="' + ech(waLien(wa)) + '">' + SVG(I.wa) + ' Envoyer sur WhatsApp</a>' : ''); }, 20);
  };
  var envoyer = function () {
    if (envoi) return;
    var m = manque(); if (m) return erreur(m);
    var lead = construire(), bt = racine.querySelector('#pnEnvoyer');
    envoi = true; if (bt) { bt.disabled = true; bt.firstChild.textContent = 'Envoi… '; }
    var fin = function (msg) { envoi = false; if (bt) { bt.disabled = false; bt.firstChild.textContent = (st.kind === 'rdv' ? 'Envoyer ma demande de rendez-vous' : 'Envoyer ma demande de devis') + ' '; } if (msg) erreur(msg); };
    var google = D.cfg.endpoint ? fetch(D.cfg.endpoint, { method: 'POST', body: JSON.stringify(Object.assign({}, lead, { duree: Date.now() - ouvertLe, photo: photo ? { data: photo.data, type: photo.type } : null })) })
      .then(function (r) { return r.json(); }).catch(function () { return { ok: false, reason: 'reseau' }; }) : Promise.resolve(null);
    google.then(function (g) {
      if (g && !g.ok && g.reason === 'trop') return fin('Trop de demandes envoyées : appelez-nous ou écrivez-nous sur WhatsApp.');
      if (g && !g.ok && g.reason === 'delai') return fin('Les rendez-vous se prennent à partir de demain. Pour une urgence aujourd’hui, appelez-nous.');
      if (g && !g.ok && g.reason === 'complet') { delete slots[st.d.date + '|' + lead.agence]; st.d.creneau = ''; chargerCreneaux(st.d.date); zoneCreneaux(); return fin('Ce créneau vient d’être réservé par un autre client. Choisissez-en un autre.'); }
      return parEmail(lead, !!(g && g.ok)).then(function (mail) {
        var ok = !!(g && g.ok) || mail;
        envoi = false;
        if (!ok) { fin(); return erreur('L’envoi n’a pas abouti (connexion ?). Réessayez, ou envoyez la demande sur WhatsApp :', lead.recap.slice(0, 1800)); }
        try { var l = JSON.parse(localStorage.getItem('iloDemandes') || '[]'); l.unshift({ ref: lead.ref, kind: lead.kind, le: new Date().toISOString(), services: lead.servicesLabel, quand: lead.dateLabel ? lead.dateLabel + ', ' + lead.creneauLabel : '', total: texteEstimation(lead.estimate), agence: lead.agence }); localStorage.setItem('iloDemandes', JSON.stringify(l.slice(0, 20))); } catch (e) {}
        derniereDemande = lead; photo = null;
        P.vider();
        st.d.desc = ''; st.d.creneau = ''; st.d.date = ''; st.d.appareil = ''; garder();
        aller('ok', null, true);
      });
    });
  };

  /* ---------- écran 3 : confirmation ---------- */
  var ics = function (lead) {
    var esc = function (t) { return String(t).replace(/[\\,;]/g, function (c) { return '\\' + c; }).replace(/\n/g, ' '); };
    var j = lead.date.replace(/-/g, ''), h = function (x) { return pad(x + 4) + '0000Z'; };   // Martinique = UTC-4
    var txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//IloTech//Rendez-vous//FR', 'BEGIN:VEVENT', 'UID:' + lead.ref + '@ilo-tech.com', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z',
      'DTSTART:' + j + 'T' + h(lead.heures[0]), 'DTEND:' + j + 'T' + h(lead.heures[1]), 'SUMMARY:' + esc('IloTech (à confirmer) : ' + lead.servicesLabel.slice(0, 120)), 'LOCATION:' + esc(lead.lieu),
      'DESCRIPTION:' + esc('Demande ' + lead.ref + '. IloTech vous appelle pour confirmer. ' + D.tel), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(txt);
  };
  var ecranOk = function () {
    var lead = derniereDemande;
    if (!lead) return ecranPanier();
    var rdv = lead.kind === 'rdv';
    return '<div class="pn-ok"><span class="pn-ok-ico">' + SVG(I.ok) + '</span><h1 tabindex="-1">' + (rdv ? 'Demande de rendez-vous envoyée' : 'Demande de devis envoyée') + '</h1>'
      + '<p>Merci ' + ech(lead.name.split(' ')[0]) + '. L’agence ' + ech(lead.agenceDe) + ' vous recontacte ' + (lead.pref === 'email' ? 'par email' : lead.pref === 'appel' ? 'par téléphone' : 'sur WhatsApp') + (rdv ? ' pour confirmer le rendez-vous.' : ' avec le prix total.') + '</p>'
      + '<p class="pn-ref">Votre numéro de suivi<b>' + ech(lead.ref) + '</b><button type="button" class="pn-lien" data-act="copier-ref" data-ref="' + ech(lead.ref) + '">Copier</button></p>'
      + (rdv ? '<p class="pn-quand">' + SVG(I.rdv) + '<span>' + ech(lead.dateLabel) + ', ' + ech(lead.creneauLabel) + ' · ' + ech(lead.lieu) + '</span></p>' : '')
      + '<div class="actions pn-ok-act">'
      + '<a class="bt bt-wa" target="_blank" rel="noopener" href="' + ech(waLien('Bonjour IloTech, je viens d’envoyer la demande ' + lead.ref + '.')) + '">' + SVG(I.wa) + ' Écrire sur WhatsApp</a>'
      + (rdv && lead.heures ? '<a class="bt bt-ligne" download="rendez-vous-ilotech.ics" href="' + ics(lead) + '">' + SVG(I.rdv) + ' Ajouter au calendrier</a>' : '')
      + '<a class="bt bt-ligne" href="/espace-client.html?ref=' + encodeURIComponent(lead.ref) + '">Suivre ma demande</a>'
      + '<a class="bt bt-plein" href="/">Retour à l’accueil</a></div>'
      + '<details class="pn-detail"><summary>Voir le récapitulatif</summary><pre>' + ech(lead.recap) + '</pre></details></div>';
  };

  /* ---------- dessin et événements ---------- */
  var dessiner = function (focus) {
    racine.innerHTML = st.e === 'finaliser' ? ecranFinaliser() : st.e === 'ok' ? ecranOk() : ecranPanier();
    document.body.classList.toggle('pn-final', st.e === 'finaliser');
    var titre = document.querySelector('.ent-titre');   // titre de l'en-tête (téléphone) : suit l'écran
    if (titre) titre.textContent = st.e === 'finaliser' ? (st.kind === 'rdv' ? 'Prendre rendez-vous' : 'Devis gratuit') : st.e === 'ok' ? 'Demande envoyée' : 'Mon panier';
    if (st.e === 'finaliser') { recap(); zoneCreneaux(); if (st.kind === 'rdv' && st.d.date) chargerCreneaux(st.d.date); }
    if (focus) { var t = racine.querySelector('h1'); if (t) t.focus({ preventScroll: true }); window.scrollTo(0, 0); }
  };
  var garderChamp = function (el) {
    var k = el.getAttribute('data-d'); if (!k) return false;
    st.d[k] = el.type === 'checkbox' ? el.checked : el.value; garder(); return k;
  };
  racine.addEventListener('input', function (e) { var k = garderChamp(e.target); if (k === 'desc' || k === 'name') return; });
  racine.addEventListener('change', function (e) {
    var t = e.target;
    if (t.matches('[data-opt]')) {   // options d'un article du panier
      var li = t.closest('.pn-art'), id = li.getAttribute('data-id'), s = D.svc[id];
      var ids = [].slice.call(li.querySelectorAll('[data-opt]')).filter(function (i) { return i.checked; }).map(function (i) { return i.getAttribute('data-opt'); });
      P.options(id, s.o.filter(function (o) { return ids.indexOf(o[0]) >= 0; }).map(function (o) { return [o[0], o[1], o[2]]; }));
      return;
    }
    if (t.id === 'pnPhoto' && t.files && t.files[0]) return ajouterPhoto(t.files[0]);
    if (t.name === 'mode') { st.d.mode = t.value; st.d.creneau = ''; garder(); dessiner(false); var m = racine.querySelector('input[name="mode"]:checked'); if (m) m.focus(); return; }
    if (t.name === 'agence') { st.d.agence = t.value; st.d.creneau = ''; garder(); racine.querySelectorAll('.pn-agences .pn-radio').forEach(function (l) { l.classList.toggle('on', l.querySelector('input').checked); }); chargerCreneaux(st.d.date); zoneCreneaux(); recap(); return; }
    if (t.name === 'date') { st.d.date = t.value; st.d.creneau = ''; var l = creneauxDe(t.value).filter(function (c) { return !c[1]; }); if (l.length === 1) st.d.creneau = l[0][0]; garder();
      racine.querySelectorAll('.pn-jour').forEach(function (j) { j.classList.toggle('on', j.querySelector('input').checked); }); chargerCreneaux(t.value); zoneCreneaux(); recap(); return; }
    if (t.name === 'creneau') { st.d.creneau = t.value; garder(); racine.querySelectorAll('#pnCreneaux .pn-radio').forEach(function (l) { l.classList.toggle('on', l.querySelector('input').checked); }); recap(); return; }
    var k = garderChamp(t);
    if (k === 'commune') { st.d.creneau = ''; var c = commune(st.d.commune), f = racine.querySelector('#pnFrais');
      if (f) f.innerHTML = c ? 'Déplacement : <b>' + eur(D.zones[c[1]].prix) + '</b>, aller-retour' : '';
      chargerCreneaux(st.d.date); zoneCreneaux(); recap(); }
    if (k === 'type') dessiner(false);
  });
  racine.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return;
    var a = b.getAttribute('data-act');
    if (a === 'finaliser' || a === 'kind') { aller('finaliser', b.getAttribute('data-kind'), a === 'kind'); return; }
    if (a === 'retour') { history.back(); return; }
    if (a === 'retirer') { P.retirer(b.getAttribute('data-id')); return; }
    if (a === 'vider') { if (window.confirm('Vider tout le panier ?')) P.vider(); return; }
    if (a === 'preciser') { var z = b.closest('.pn-art').querySelector('.pn-opts'), o = z.hidden; z.hidden = !o; b.setAttribute('aria-expanded', o ? 'true' : 'false'); b.textContent = o ? 'Masquer' : 'Préciser'; return; }
    if (a === 'partage-oui') { P.remplacer(partage); partage = null; dessiner(false); return; }
    if (a === 'partage-non') { partage = null; dessiner(false); return; }
    if (a === 'sans-photo') { photo = null; dessiner(false); return; }
    if (a === 'copier' || a === 'copier-ref') {
      var txt = a === 'copier' ? P.lienPartage() : b.getAttribute('data-ref'), lib = b.textContent;
      var fait = function () { b.textContent = '✓ Copié'; setTimeout(function () { b.textContent = lib; }, 2500); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(fait, function () { window.prompt('Copiez :', txt); }); else window.prompt('Copiez :', txt);
    }
  });
  racine.addEventListener('submit', function (e) { e.preventDefault(); envoyer(); });
  // flèche Retour de l'en-tête : pendant « finaliser », revenir au panier (un seul retour, pas celui de site.js)
  var fl = document.querySelector('[data-retour]');
  if (fl) fl.addEventListener('click', function (e) { if (st.e !== 'finaliser') return; e.preventDefault(); e.stopImmediatePropagation(); history.back(); }, true);

  // photo réduite à 1280 px dans le navigateur avant l'envoi (comme l'ancien configurateur)
  var ajouterPhoto = function (f) {
    if (!/^image\//.test(f.type)) return erreur('Choisissez une image (photo).');
    var url = URL.createObjectURL(f), img = new Image();
    img.onload = function () {
      URL.revokeObjectURL(url);
      var k = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight)), cv = document.createElement('canvas');
      cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      var du = cv.toDataURL('image/jpeg', 0.75);
      photo = { url: du, data: du.split(',')[1], type: 'image/jpeg' }; dessiner(false);
    };
    img.onerror = function () { URL.revokeObjectURL(url); erreur('Impossible de lire cette image.'); };
    img.src = url;
  };

  P.surChangement(function () { if (st.e === 'panier') dessiner(false); else if (st.e === 'finaliser') recap(); });
  dessiner(false);
})();
