/* Génère les pages « service » optimisées pour Google (une page par besoin : Starlink, dépannage, caméras…).
   Le contenu est en HTML statique (lisible par Google sans JavaScript) ; les prix viennent de data.js.
   À relancer après un changement de prix ou de texte :   node generer-pages.js
   Écrit les fichiers *-martinique.html et met à jour sitemap.xml. */
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const dir = __dirname;

// data.js, outils.js et scenes.js chargés comme dans le navigateur
const ctx = { console, Date, Math, JSON, URLSearchParams, encodeURIComponent,
  document: { addEventListener() {}, referrer: '' }, location: { protocol: 'file:', search: '', pathname: '', host: '' },
  sessionStorage: { getItem: () => '1', setItem() {} }, navigator: {}, innerWidth: 1366 };
ctx.window = ctx;
vm.createContext(ctx);
['data.js', 'outils.js', 'scenes.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx, { filename: f }));
const { CONFIG, SERVICES, CATEGORIES, COMMUNES, ZONES, AGENCES, HORAIRES, ENTREPRISE } = vm.runInContext('({ CONFIG, SERVICES, CATEGORIES, COMMUNES, ZONES, AGENCES, HORAIRES, ENTREPRISE })', ctx);
const { esc, eur, svc, ico, scene, waUrl, bandeau, tablePrix } = vm.runInContext('({ esc, eur, svc, ico, scene, waUrl, bandeau, tablePrix })', ctx);
const SITE = CONFIG.siteUrl.replace(/\/?$/, '/');
const RESEAUX = Object.entries(CONFIG.reseaux || {}).filter(([, u]) => u);
const SAMEAS = RESEAUX.map(([, u]) => u);
// autres façons d'écrire le nom (Ilo Tech, ILOTECH…) : déclarées à Google pour être trouvé quelle que soit l'écriture
const NOMS = ['Ilo Tech', 'Ilo-Tech', 'ILOTECH', 'Ilotech', 'ilo-tech.com', 'IloTech Martinique'];
const reseauxHtml = () => RESEAUX.length ? `<p class="reseaux">Suivez-nous : ${RESEAUX.map(([k, u]) => `<a href="${u}" target="_blank" rel="noopener me" aria-label="IloTech sur ${k}">${ico(k)}<span>${({ instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", facebook: "Facebook", linkedin: "LinkedIn" })[k] || k}</span></a>`).join('')}</p>` : '';
const V = (fs.readFileSync(path.join(dir, 'devis.html'), 'utf8').match(/style\.css\?v=(\d+)/) || [])[1] || '1';

/* ---------- Contenu de chaque page ---------- */
const { PAGES, GUIDES } = require('./contenu-pages.js');   // textes des pages (05/12 : sortis dans contenu-pages.js)

/* ---------- Gabarit ---------- */
const prixDe = s => s.base ? 'dès ' + eur(s.base) + (s.mensuel ? '/mois' : '') : 'Gratuit';
const remplir = t => t.replace(/\{(\w+)\}/g, (m, id) => svc(id) ? prixDe(svc(id)) : m).replace(/ à dès /g, ' à ');
const catDe = id => CATEGORIES.find(c => c.id === id);
const lien = p => p.slug + '.html';
// photos réalistes (illustrations) : img/photos/<nom>.jpg, affichées seulement si le fichier existe
const PHOTOS = {"installation-starlink-martinique": "starlink", "starlink-gite-entreprise-bateau-martinique": "starlink", "guide-starlink-martinique": "starlink", "depannage-informatique-martinique": "reparation", "reparation-ordinateur-portable-martinique": "reparation", "installation-camera-surveillance-martinique": "camera", "intelligence-artificielle-ia-martinique": "ia", "assistant-ia-chatbot-entreprise-martinique": "ia", "guide-ia-entreprise-martinique": "ia", "automatisation-entreprise-ia-martinique": "ia", "drone-photo-video-martinique": "drone", "photo-video-immobilier-martinique": "immo", "agence-reseaux-sociaux-contenu-ia-martinique": "studio", "marketing-digital-reseaux-sociaux-martinique": "reseaux", "cours-informatique-seniors-martinique": "seniors", "virus-arnaque-compte-pirate-martinique": "securite", "guide-arnaques-sms-martinique": "securite", "recuperation-donnees-sauvegarde-martinique": "donnees", "reparation-telephone-tablette-martinique": "mobile", "installation-wifi-internet-martinique": "wifi", "domotique-maison-connectee-martinique": "domo", "maintenance-informatique-entreprise-martinique": "pro", "caisse-enregistreuse-martinique": "caisse", "pc-gamer-console-martinique": "gaming", "installation-tv-box-martinique": "multimedia", "creation-site-internet-martinique": "web", "application-mobile-martinique": "appli", "cybersecurite-entreprise-martinique": "cyber"};
const ALT_PHOTOS = {"starlink": "Installation d’une antenne Starlink sur un toit en Martinique", "reparation": "Technicien qui répare un ordinateur portable en atelier", "camera": "Caméra de surveillance installée sur une maison créole", "ia": "Commerçante qui utilise un assistant d’intelligence artificielle", "drone": "Vue aérienne d’une baie de Martinique prise par drone", "reseaux": "Création de vidéos courtes pour les réseaux sociaux", "seniors": "Cours de tablette à domicile pour une personne âgée", "studio": "Studio de création de contenus pour les réseaux sociaux", "securite": "Technicien qui sécurise l’ordinateur portable d’une cliente", "donnees": "Récupération de photos de famille depuis un disque dur", "install": "Installation d’un ordinateur portable et d’une imprimante à domicile", "mobile": "Réparation d’un smartphone ouvert sur un tapis antistatique", "gaming": "Joueur devant un PC gamer à éclairage coloré", "domo": "Climatisation et lumières pilotées depuis un smartphone", "wifi": "Technicien qui installe une borne Wi-Fi dans une villa", "multimedia": "Installation d’une télévision murale dans un salon", "web": "Commerçante qui consulte le site internet de sa boutique", "appli": "Application de réservation sur un smartphone", "prog": "Développeur devant deux écrans de code", "pro": "Technicien qui entretient les postes d’une entreprise", "reseau": "Technicien qui câble une baie réseau", "cloud": "Équipe en réunion avec visioconférence", "cyber": "Consultante en cybersécurité devant un tableau de bord", "caisse": "Paiement par carte sur une caisse tactile de boulangerie", "immo": "Photographe qui photographie l’intérieur d’une villa vue mer"};
const DIMS = fs.existsSync(path.join(dir, 'img/photos/dimensions.json')) ? JSON.parse(fs.readFileSync(path.join(dir, 'img/photos/dimensions.json'), 'utf8')) : {};
const photoDe = slug => { const n = PHOTOS[slug]; return n && fs.existsSync(path.join(dir, 'img/photos', n + '.jpg')) ? n : ''; };
const petite = slug => { const n = photoDe(slug); return !!n && (DIMS[n] || [1600])[0] < 800; };
const photoHtml = slug => {
  const n = photoDe(slug); if (!n) return '';
  const [w, h] = DIMS[n] || [1600, 900];
  return `<figure class="seo-photo${w < 800 ? ' petite' : ''}"><img src="img/photos/${n}.webp" alt="${esc(ALT_PHOTOS[n])}" width="${w}" height="${h}" loading="lazy" decoding="async"><figcaption>Illustration</figcaption></figure>`;
};
const ogImage = slug => photoDe(slug) && fs.existsSync(path.join(dir, 'img/photos', photoDe(slug) + '-og.jpg')) ? SITE + 'img/photos/' + photoDe(slug) + '-og.jpg' : SITE + 'img/og-ilotech.jpg';
const jours = { 1: 'Mo', 2: 'Tu', 3: 'We', 4: 'Th', 5: 'Fr', 6: 'Sa', 0: 'Su' };
const horaires = Object.entries(HORAIRES).map(([j, [a, b]]) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: 'https://schema.org/' + ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][j], opens: String(a).padStart(2, '0') + ':00', closes: String(b).padStart(2, '0') + ':00' }));
const agences = Object.entries(AGENCES).map(([k, a]) => ({ '@type': 'LocalBusiness', '@id': SITE + '#agence-' + k, name: 'IloTech — ' + a.nom, alternateName: NOMS.map(n => n + ' ' + a.nom), telephone: '+596' + a.tel.replace(/\D/g, '').slice(1), url: SITE,
  image: SITE + 'img/og-ilotech.jpg', priceRange: '€', sameAs: SAMEAS, address: { '@type': 'PostalAddress', addressLocality: a.nom, addressRegion: 'Martinique', postalCode: k === 'ducos' ? '97224' : '97231', addressCountry: 'FR' }, openingHoursSpecification: horaires, areaServed: { '@type': 'AdministrativeArea', name: 'Martinique' } }));

function tarifs(ids) {
  return ids.map(svc).filter(Boolean).map(s => `
    <section class="svc-block carte-bloc" style="--t:${(CATEGORIES.find(c => c.services.includes(s.id)) || {}).couleur || '#2b8cff'}">
      <div class="svc-media">${(c => bandeau({ id: 'b-' + s.id, icon: s.icon, badge: c.badge || 'zap', couleur: c.couleur || '#2b8cff' }))(CATEGORIES.find(c => c.services.includes(s.id)) || {})}<span class="svc-prix mono">${prixDe(s)}</span></div>
      <h3>${ico(s.icon)} ${esc(s.nom)}</h3>
      <p class="muted">${esc(s.desc)}.${s.note ? ' ' + esc(s.note) : ''}</p>
      ${s.compris ? `<div class="svc-compris"><div><b>Compris</b><ul>${s.compris.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>${s.pasCompris ? `<div class="non"><b>Pas compris</b><ul>${s.pasCompris.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}</div>` : ''}
      ${tablePrix(s, 'Inclus')}
    </section>`).join('');
}

function page(p) {
  const c = catDe(p.cat), coul = c.couleur, url = SITE + lien(p);
  const s0 = svc(p.services[0]);
  const autres = PAGES.filter(x => x !== p).sort((a, b) => (catDe(b.cat).univers === c.univers) - (catDe(a.cat).univers === c.univers)).slice(0, 8);
  const zones = Object.entries(ZONES).map(([k, z]) => `<li><b>${esc(z.nom)}</b> (${z.prix ? 'déplacement ' + eur(z.prix) : 'déplacement offert'}) : ${COMMUNES.filter(x => x[1] === k).map(x => esc(x[0])).join(', ')}</li>`).join('');
  const faq = p.faq.map(([q, r]) => [q, remplir(r)]);
  const wa = waUrl(AGENCES.ducos.tel, `Bonjour IloTech, je suis intéressé(e) par : ${p.h1}.`);
  const ld = [
    { '@context': 'https://schema.org', '@type': 'Service', name: p.h1, serviceType: p.h1, description: p.desc, url,
      provider: { '@type': 'LocalBusiness', '@id': SITE + '#ilotech', name: 'IloTech', alternateName: NOMS, url: SITE, sameAs: SAMEAS, telephone: '+596' + AGENCES.ducos.tel.replace(/\D/g, '').slice(1) },
      areaServed: [{ '@type': 'AdministrativeArea', name: 'Martinique' }, ...(p.distance ? ['Guadeloupe', 'Guyane', 'Saint-Martin', 'Saint-Barthélemy'].map(n => ({ '@type': 'AdministrativeArea', name: n })) : []), ...COMMUNES.map(x => ({ '@type': 'City', name: x[0] }))],
      offers: p.services.map(svc).filter(Boolean).map(s => ({ '@type': 'Offer', name: s.nom, priceCurrency: 'EUR', price: s.base, priceSpecification: { '@type': 'PriceSpecification', minPrice: s.base, priceCurrency: 'EUR' }, availability: 'https://schema.org/InStock' })) },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, r]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: r } })) },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'IloTech', item: SITE }, { '@type': 'ListItem', position: 2, name: 'Services', item: SITE + 'services.html' }, { '@type': 'ListItem', position: 3, name: p.h1, item: url }] },
    ...agences.map(a => ({ '@context': 'https://schema.org', ...a }))
  ];
  return `<!doctype html>
<html lang="fr" data-app="site">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' https://mocntvrlwdndyuiwrxen.supabase.co https://script.google.com https://script.googleusercontent.com https://formsubmit.co; form-action 'self' https://formsubmit.co; object-src 'none'; base-uri 'self'; upgrade-insecure-requests">
  <meta name="referrer" content="strict-origin-when-cross-origin">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${esc(p.titre)}</title>
  <meta name="description" content="${esc(p.desc)}">
  <link rel="canonical" href="${url}">
  <meta name="robots" content="index,follow,max-image-preview:large">
  <meta name="theme-color" content="#05070d">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="fr_FR">
  <meta property="og:site_name" content="IloTech">
  <meta property="og:title" content="${esc(p.h1)} — IloTech Martinique">
  <meta property="og:description" content="${esc(p.accroche)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${ogImage(p.slug)}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" type="image/png" href="img/favicon.png">
  <link rel="apple-touch-icon" href="img/apple-touch-icon.png">
  <script>try{if(localStorage.getItem('itTheme')==='light')document.documentElement.dataset.theme='light'}catch(e){}</script>
  <link rel="stylesheet" href="style.css?v=${V}">
${ld.map(o => `  <script type="application/ld+json">${JSON.stringify(o)}</script>`).join('\n')}
</head>
<body class="page-doc page-seo">
  <header class="top">
    <a class="brand" href="index.html" aria-label="IloTech — accueil">
      <img class="logo" src="img/logo-ilo.webp" alt="IloTech" width="64" height="38">
      <span class="brand-text"><b>Ilo<span>Tech</span> <em class="it">IT</em></b><span class="mono">Ducos · Le Robert — Martinique</span></span>
    </a>
    <div class="top-actions"><a class="btn btn-head" href="devis.html?cat=${p.cat}">Prendre rendez-vous</a></div>
  </header>

  <main class="doc doc-wide" style="--t:${coul}">
    <nav class="fil" aria-label="Fil d’Ariane"><a href="index.html">Accueil</a> › <a href="services.html">Services</a> › <span>${esc(p.h1)}</span></nav>
    <section class="seo-hero">
      <div>
        ${p.nouveau ? '<span class="neuf-tag">Nouveau</span>' : ''}
        <h1>${esc(p.h1)}</h1>
        <p class="lead">${esc(p.accroche)}</p>
        <p class="seo-prix">${esc(s0.nom)} <b>${prixDe(s0)}</b> · Devis gratuit · Prix annoncé avant</p>
        <div class="actions left">
          <a class="btn btn-primary" href="devis.html?cat=${p.cat}">${ico('calendar')} Prendre rendez-vous en ligne</a>
          <a class="btn btn-wa" href="${esc(wa)}" target="_blank" rel="noopener">${ico('chat')} WhatsApp</a>
          <a class="btn" href="tel:+596${AGENCES.ducos.tel.replace(/\D/g, '').slice(1)}">${ico('phone')} ${esc(AGENCES.ducos.tel)}</a>
        </div>
      </div>
      <figure class="seo-scene">${scene({ id: p.scene, nom: p.h1, couleur: coul })}<figcaption>Exemple : ce que vous obtenez</figcaption></figure>
    </section>

    ${petite(p.slug) ? photoHtml(p.slug) : ''}
    ${p.intro.map(x => `<p class="seo-texte">${esc(x)}</p>`).join('\n    ')}
    ${petite(p.slug) ? '' : photoHtml(p.slug)}

    <section class="seo-exemple" aria-labelledby="ex-titre">
      <h2 id="ex-titre">${esc(p.exemple.titre)}</h2>
      <div class="avant-apres">
        <div class="avant"><b>Avant</b><ul>${p.exemple.avant.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
        <div class="fleche" aria-hidden="true">→</div>
        <div class="apres"><b>Après IloTech</b><ul>${p.exemple.apres.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
      </div>
    </section>

    ${p.cat === 'immo' ? '<p class="seo-guide">Formules, exemples et prix détaillés sur notre site dédié : <a href="https://immo.ilo-tech.com/">IloTech Immobilier →</a></p>' : ''}
    <h2>Pourquoi choisir IloTech</h2>
    <ul class="seo-atouts">${p.pourquoi.map(x => `<li>${esc(x)}</li>`).join('')}</ul>

    <h2>Tarifs</h2>
    <p class="muted">Prix de départ, ${esc(CONFIG.mentionPrix)}. Le prix exact est confirmé avant toute intervention.${CONFIG.paiement3fois ? ` Paiement en 3 fois sans frais dès ${eur(CONFIG.paiement3fois)}.` : ''}</p>
    <div class="svc-list">${tarifs(p.services)}</div>

    <h2>Comment ça se passe</h2>
    <ol class="seo-etapes">
      <li><b>Vous nous expliquez</b> votre besoin en ligne, par WhatsApp ou par téléphone.</li>
      <li><b>Devis gratuit</b> : le prix est annoncé avant, sans surprise.</li>
      <li><b>Rendez-vous</b> à partir du lendemain, chez vous, en agence ou à distance.</li>
      <li><b>Intervention et suivi</b> : on vous explique tout, et on reste joignable.</li>
    </ol>

    <h2>Questions fréquentes</h2>
    <div class="faq">${faq.map(([q, r]) => `<details><summary>${esc(q)}</summary><p>${esc(r)}</p></details>`).join('')}</div>

    <h2>Où intervenons-nous en Martinique ?</h2>
    ${p.distance ? '<p><b>À distance dans toutes les Antilles</b> : ce service se fait aussi entièrement à distance, pour les entreprises de Guadeloupe, de Guyane, de Saint-Martin et de Saint-Barthélemy (échanges en visio, WhatsApp et email).</p>' : ''}
    <p>Nos agences de <b>Ducos</b> et du <b>Robert</b> couvrent toute l’île, un seul numéro : <b>${esc(AGENCES.robert.tel)}</b>. ${CONFIG.deplacementOffertDes ? `Déplacement offert dès ${eur(CONFIG.deplacementOffertDes)} de prestation, gratuit` : 'Déplacement selon la commune, gratuit'} en agence et à distance.</p>
    <ul class="seo-zones">${zones}</ul>

    <section class="seo-cta" style="--t:${coul}">
      <h2>${esc(p.h1)} : parlons-en</h2>
      <p>Réponse rapide sur WhatsApp aux heures d’ouverture. Devis gratuit et sans engagement.</p>
      <div class="actions left"><a class="btn btn-primary" href="devis.html?cat=${p.cat}">Prendre rendez-vous</a><a class="btn btn-wa" href="${esc(wa)}" target="_blank" rel="noopener">WhatsApp</a></div>
    </section>

    <h2>Nos autres services</h2>
    <ul class="seo-liens">${autres.map(x => `<li><a href="${lien(x)}">${esc(x.h1)}</a></li>`).join('')}<li><a href="services.html">Tous nos services et tarifs</a></li></ul>
  </main>
  <footer class="seo-pied">${reseauxHtml()}<p>IloTech — ${esc(ENTREPRISE.nomCommercial)}, entreprise individuelle · SIRET ${esc(ENTREPRISE.siret)} · <a href="mentions-legales.html">Mentions légales</a> · <a href="confidentialite.html">Confidentialité</a></p></footer>
  <script src="config.js?v=1" defer></script>
  <script src="mesure.js?v=2" defer></script>
  <script src="data.js?v=${V}" defer></script>
  <script src="outils.js?v=${V}" defer></script>
</body>
</html>
`;
}

/* ---------- Gabarit commun (en-tête et pied) ---------- */
const enTete = (titre, desc, url, ld, ogTitre, ogDesc, robots = 'index,follow,max-image-preview:large') => `<!doctype html>
<html lang="fr" data-app="site">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' https://mocntvrlwdndyuiwrxen.supabase.co https://script.google.com https://script.googleusercontent.com https://formsubmit.co; form-action 'self' https://formsubmit.co; object-src 'none'; base-uri 'self'; upgrade-insecure-requests">
  <meta name="referrer" content="strict-origin-when-cross-origin">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${esc(titre)}</title>
  <meta name="description" content="${esc(desc)}">
  ${url ? `<link rel="canonical" href="${url}">` : ''}
  <meta name="robots" content="${robots}">
  <meta name="theme-color" content="#05070d">
  <meta property="og:type" content="article">
  <meta property="og:locale" content="fr_FR">
  <meta property="og:site_name" content="IloTech">
  <meta property="og:title" content="${esc(ogTitre)}">
  <meta property="og:description" content="${esc(ogDesc)}">
  ${url ? `<meta property="og:url" content="${url}">` : ''}
  <meta property="og:image" content="${SITE}img/og-ilotech.jpg">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" type="image/png" href="img/favicon.png">
  <link rel="apple-touch-icon" href="img/apple-touch-icon.png">
  <script>try{if(localStorage.getItem('itTheme')==='light')document.documentElement.dataset.theme='light'}catch(e){}</script>
  <link rel="stylesheet" href="style.css?v=${V}">
${ld.map(o => `  <script type="application/ld+json">${JSON.stringify(o)}</script>`).join('\n')}
</head>
<body class="page-doc page-seo">
  <header class="top">
    <a class="brand" href="index.html" aria-label="IloTech — accueil">
      <img class="logo" src="img/logo-ilo.webp" alt="IloTech" width="64" height="38">
      <span class="brand-text"><b>Ilo<span>Tech</span> <em class="it">IT</em></b><span class="mono">Ducos · Le Robert — Martinique</span></span>
    </a>
    <div class="top-actions"><a class="btn btn-head" href="conseils.html">Conseils</a><a class="btn btn-head" href="devis.html">Prendre rendez-vous</a></div>
  </header>
`;
const pied = () => `  <footer class="seo-pied">${reseauxHtml()}<p>IloTech — entreprise individuelle · SIRET ${esc(ENTREPRISE.siret)} · <a href="services.html">Services et tarifs</a> · <a href="conseils.html">Conseils</a> · <a href="outils-gratuits.html">Outils gratuits</a> · <a href="https://ilo-tech.com/digital/">IloTech Digital & Marketing, agence marketing</a> · <a href="https://immo.ilo-tech.com/">IloTech Immobilier</a> · <a href="mentions-legales.html">Mentions légales</a> · <a href="confidentialite.html">Confidentialité</a></p></footer>
  <script src="config.js?v=1" defer></script>
  <script src="mesure.js?v=2" defer></script>
  <script src="data.js?v=${V}" defer></script>
  <script src="outils.js?v=${V}" defer></script>
</body>
</html>
`;
const fil = (titre, parent = ['services.html', 'Services']) => `<nav class="fil" aria-label="Fil d’Ariane"><a href="index.html">Accueil</a> › <a href="${parent[0]}">${parent[1]}</a> › <span>${esc(titre)}</span></nav>`;
const filLd = (titre, url, parent = ['services.html', 'Services']) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
  { '@type': 'ListItem', position: 1, name: 'IloTech', item: SITE }, { '@type': 'ListItem', position: 2, name: parent[1], item: SITE + parent[0] }, { '@type': 'ListItem', position: 3, name: titre, item: url }] });

function guide(g) {
  const url = SITE + g.slug + '.html', srv = PAGES.find(p => p.slug === g.service);
  const ld = [
    { '@context': 'https://schema.org', '@type': 'Article', headline: g.h1, description: g.desc, inLanguage: 'fr-FR', mainEntityOfPage: url, image: SITE + 'img/og-ilotech.jpg',
      datePublished: '2026-10-24', dateModified: new Date().toISOString().slice(0, 10),
      author: { '@type': 'Organization', name: 'IloTech', url: SITE }, publisher: { '@type': 'Organization', name: 'IloTech', logo: { '@type': 'ImageObject', url: SITE + 'img/logo-ilo.png' } } },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: g.faq.map(([q, r]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: r } })) },
    filLd(g.h1, url, ['conseils.html', 'Conseils'])
  ];
  return enTete(g.titre, g.desc, url, ld, g.h1, g.chapo) + `
  <main class="doc doc-wide" style="--t:${g.couleur}">
    ${fil(g.h1, ['conseils.html', 'Conseils'])}
    <article class="guide">
      <section class="seo-hero">
        <div><span class="neuf-tag guide-tag">Guide pratique</span><h1>${esc(g.h1)}</h1><p class="lead">${esc(g.chapo)}</p>
          ${srv ? `<div class="actions left"><a class="btn btn-primary" href="${srv.slug}.html">${esc(srv.h1)}</a><a class="btn" href="devis.html?cat=${g.cat}">Prendre rendez-vous</a></div>` : ''}</div>
        <figure class="seo-scene">${scene({ id: g.scene, nom: g.h1, couleur: g.couleur })}</figure>
      </section>
      <nav class="sommaire" aria-label="Sommaire"><b>Sommaire</b><ol>${g.sections.map(([t], i) => `<li><a href="#s${i + 1}">${esc(t)}</a></li>`).join('')}<li><a href="#faq">Questions fréquentes</a></li></ol></nav>
      ${photoHtml(g.slug)}
      ${g.sections.map(([t, ps], i) => `<section id="s${i + 1}"><h2>${esc(t)}</h2>${ps.map(x => `<p class="seo-texte">${esc(x)}</p>`).join('')}</section>`).join('\n      ')}
      <h2 id="faq">Questions fréquentes</h2>
      <div class="faq">${g.faq.map(([q, r]) => `<details><summary>${esc(q)}</summary><p>${esc(r)}</p></details>`).join('')}</div>
      ${srv ? `<section class="seo-cta" style="--t:${g.couleur}"><h2>Besoin d’un coup de main ?</h2><p>${esc(srv.accroche)}</p>
        <div class="actions left"><a class="btn btn-primary" href="${srv.slug}.html">${esc(srv.h1)}</a><a class="btn btn-wa" href="${esc(waUrl(AGENCES.ducos.tel, `Bonjour IloTech, j’ai lu votre guide « ${g.h1} ».`))}" target="_blank" rel="noopener">WhatsApp</a></div></section>` : ''}
    </article>
    <h2>Autres conseils</h2>
    <ul class="seo-liens">${GUIDES.filter(x => x !== g).map(x => `<li><a href="${x.slug}.html">${esc(x.h1)}</a></li>`).join('')}<li><a href="services.html">Tous nos services</a></li></ul>
  </main>
` + pied();
}

PAGES.forEach(p => {
  if (!catDe(p.cat)) throw new Error('catégorie inconnue : ' + p.cat);
  p.services.forEach(id => { if (!svc(id)) throw new Error('service inconnu : ' + id); });
  let h = page(p);
  const gs = GUIDES.filter(g => g.service === p.slug);
  if (gs.length) h = h.replace('<h2>Nos autres services</h2>', `<p class="seo-guide">À lire aussi : ${gs.map(g => `<a href="${g.slug}.html">${esc(g.h1)}</a>`).join(' · ')}</p>\n    <h2>Nos autres services</h2>`);
  fs.writeFileSync(path.join(dir, lien(p)), h);
});
GUIDES.forEach(g => fs.writeFileSync(path.join(dir, g.slug + '.html'), guide(g)));

// page « Conseils » : liste des guides
fs.writeFileSync(path.join(dir, 'conseils.html'), enTete('Conseils informatique, Starlink et sécurité en Martinique | IloTech',
  'Guides pratiques IloTech : Starlink en Martinique, coupures de courant, arnaques par SMS. Des conseils simples pour vos appareils, votre internet et votre sécurité.',
  SITE + 'conseils.html', [filLd('Conseils', SITE + 'conseils.html')], 'Conseils IloTech', 'Guides pratiques : Starlink, coupures de courant, arnaques.') + `
  <main class="doc doc-wide">
    ${fil('Conseils')}
    <h1>Conseils et guides pratiques</h1>
    <p class="lead">Des explications simples pour bien choisir, bien installer et rester en sécurité, pensées pour la Martinique.</p>
    <div class="guides">${GUIDES.map(g => `<a class="guide-carte" href="${g.slug}.html" style="--t:${g.couleur}">${scene({ id: g.scene, nom: g.h1, couleur: g.couleur })}<b>${esc(g.h1)}</b><span>${esc(g.chapo)}</span></a>`).join('')}</div>
    <h2>Nos services</h2>
    <ul class="seo-liens">${PAGES.map(p => `<li><a href="${lien(p)}">${esc(p.h1)}</a></li>`).join('')}</ul>
  </main>
` + pied());


// page « Outils gratuits » (comme un écosystème : des outils utiles qui font venir des visiteurs)
fs.writeFileSync(path.join(dir, 'outils-gratuits.html'), enTete('Outils gratuits : QR code, mot de passe, onduleur | IloTech',
  'Outils gratuits IloTech : créer un QR code, générer un mot de passe solide, calculer l’onduleur qu’il vous faut contre les coupures de courant. Tout fonctionne dans votre navigateur.',
  SITE + 'outils-gratuits.html', [filLd('Outils gratuits', SITE + 'outils-gratuits.html', ['conseils.html', 'Conseils']),
    { '@context': 'https://schema.org', '@type': 'ItemList', name: 'Outils gratuits IloTech', itemListElement: ['Générateur de QR code', 'Générateur de mot de passe', 'Calculateur d’onduleur'].map((n, i) => ({ '@type': 'ListItem', position: i + 1, name: n, url: SITE + 'outils-gratuits.html#o' + (i + 1) })) }],
  'Outils gratuits IloTech', 'QR code, mot de passe, onduleur : des outils simples et gratuits.')
  .replace("script-src 'self' 'unsafe-inline'", "script-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com") + `
  <main class="doc doc-wide">
    ${fil('Outils gratuits', ['conseils.html', 'Conseils'])}
    <h1>Outils gratuits</h1>
    <p class="lead">Des outils simples pour le quotidien. Tout se passe dans votre navigateur : rien n’est envoyé ni enregistré chez nous.</p>
    <section class="outil" id="o1"><h2>${ico('grid')} Générateur de QR code</h2>
      <p class="muted">Pour votre carte de visite, votre vitrine, un menu ou le Wi-Fi des invités.</p>
      <div class="outil-ligne"><label>Adresse ou texte<input id="qrTexte" value="https://ilo-tech.com" maxlength="500"></label><button type="button" class="btn btn-primary" id="qrBtn">Créer le QR code</button></div>
      <div id="qrRendu" class="qr-rendu" aria-live="polite"></div><a id="qrDl" class="btn" hidden download="qr-code.png">Télécharger l’image</a></section>
    <section class="outil" id="o2"><h2>${ico('lock')} Générateur de mot de passe</h2>
      <p class="muted">Un mot de passe différent et solide pour chaque compte : c’est la meilleure protection contre le piratage.</p>
      <div class="outil-ligne"><label>Longueur <input id="mdpLong" type="number" min="12" max="64" value="16"></label>
        <label class="p-check"><input id="mdpSym" type="checkbox" checked> Symboles</label><button type="button" class="btn btn-primary" id="mdpBtn">Générer</button></div>
      <p class="mdp"><code id="mdpRes">—</code> <button type="button" class="btn btn-sm" id="mdpCopie">Copier</button></p></section>
    <section class="outil" id="o3"><h2>${ico('battery')} Quel onduleur me faut-il ?</h2>
      <p class="muted">Cochez ce que vous voulez garder allumé pendant une coupure de courant.</p>
      <div id="ondListe" class="ond-liste"></div>
      <p class="ond-res" id="ondRes" aria-live="polite"></p>
      <p class="muted small">Estimation indicative. <a href="onduleur-coupure-courant-martinique.html">Nous choisissons et installons le bon modèle</a>.</p></section>
    <h2>Besoin d’aide ?</h2>
    <ul class="seo-liens"><li><a href="guide-arnaques-sms-martinique.html">Reconnaître les arnaques</a></li><li><a href="guide-coupures-courant-martinique.html">Protéger son matériel des coupures</a></li><li><a href="installation-starlink-martinique.html">Installation Starlink</a></li><li><a href="services.html">Tous nos services</a></li></ul>
  </main>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js" integrity="sha384-3zSEDfvllQohrq0PHL1fOXJuC/jSOO34H46t6UQfobFOmxE5BpjjaIJY5F2/bMnU" crossorigin="anonymous" referrerpolicy="no-referrer"></script>
  <script src="outils-gratuits.js?v=${V}"></script>
` + pied());

// page d'erreur (adresse inconnue) : liens absolus, car elle s'affiche à n'importe quelle adresse
fs.writeFileSync(path.join(dir, '404.html'), enTete('Page introuvable | IloTech', 'Cette page n’existe pas ou a été déplacée.', '', [], 'IloTech', 'Page introuvable', 'noindex')
  .replace(/href="(?!https?:|#|tel:|\/)([^"]+)"/g, 'href="/$1"').replace(/src="(?!https?:|\/)([^"]+)"/g, 'src="/$1"') + `
  <main class="doc doc-wide">
    <h1>Oups, cette page n’existe pas</h1>
    <p class="lead">Elle a peut-être été déplacée. Voici où trouver ce que vous cherchez :</p>
    <div class="actions left"><a class="btn btn-primary" href="/devis.html">Prendre rendez-vous</a><a class="btn" href="/services.html">Nos services et tarifs</a><a class="btn" href="/conseils.html">Conseils</a></div>
    <h2>Nos services</h2>
    <ul class="seo-liens">${PAGES.map(p => `<li><a href="/${lien(p)}">${esc(p.h1)}</a></li>`).join('')}</ul>
  </main>
</body>
</html>
`);

// page Services : liens en HTML simple vers chaque page (lisibles par Google sans JavaScript)
const svcHtml = path.join(dir, 'services.html');
let sh = fs.readFileSync(svcHtml, 'utf8');
const bloc = `<!-- PAGES (généré par generer-pages.js) -->
    <nav class="seo-index" aria-label="Tous nos services en détail"><h2>Tous nos services en détail</h2>
      <ul class="seo-liens">${PAGES.map(p => `<li><a href="${lien(p)}">${esc(p.h1)}</a></li>`).join('')}<li><a href="conseils.html">Conseils et guides</a></li><li><a href="outils-gratuits.html">Outils gratuits</a></li></ul></nav>
    <!-- /PAGES -->`;
sh = /<!-- PAGES[\s\S]*?<!-- \/PAGES -->/.test(sh) ? sh.replace(/<!-- PAGES[\s\S]*?<!-- \/PAGES -->/, bloc) : sh.replace('  </main>', '    ' + bloc + '\n  </main>');
fs.writeFileSync(svcHtml, sh);

// sitemap : pages principales, pages service, guides
const jour = new Date().toISOString().slice(0, 10);
const urls = [['', '1.0', 'weekly'], ['services.html', '0.9', 'weekly'], ['devis.html', '0.8', 'monthly'], ...PAGES.map(p => [lien(p), p.nouveau ? '0.9' : '0.8', 'monthly']),
  ['depannage.html', '0.9', 'weekly'], ['installation.html', '0.9', 'weekly'], ['gaming.html', '0.9', 'weekly'], ['donnees-securite.html', '0.9', 'weekly'], ['cameras-alarmes.html', '0.9', 'weekly'], ['drone-photo.html', '0.9', 'weekly'], ['formation.html', '0.9', 'weekly'], ['entreprises.html', '0.9', 'weekly'], ['conseils.html', '0.7', 'monthly'], ['outils-gratuits.html', '0.6', 'monthly'], ...GUIDES.map(g => [g.slug + '.html', '0.7', 'monthly']), ['plaquette.html', '0.6', 'monthly'], ['fiche-tarifs.html', '0.5', 'monthly'], ['digital/', '0.9', 'weekly'], ['boutique.html', '0.8', 'weekly'], ['evenements/', '0.6', 'weekly'], ['pass/', '0.8', 'daily'], ['espace-client.html', '0.5', 'monthly'], ['woolib/', '0.8', 'daily'], ['emploi/', '0.6', 'weekly'], ['tropik/', '0.6', 'weekly'], ['sousou/', '0.6', 'weekly'], ['nexora/', '0.7', 'weekly']];
fs.writeFileSync(path.join(dir, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([u, pr, f]) => `  <url><loc>${SITE}${u}</loc><lastmod>${jour}</lastmod><changefreq>${f}</changefreq><priority>${pr}</priority></url>`).join('\n')}
</urlset>
`);
// liste des pages pour les liens de la page Services
fs.writeFileSync(path.join(dir, 'pages-seo.js'), `// Généré par generer-pages.js : catégorie -> page dédiée (liens « En savoir plus »)\nconst PAGES_SEO = ${JSON.stringify(Object.fromEntries(PAGES.filter(p => !p.pasDeLienCat).map(p => [p.cat, { url: lien(p), titre: p.h1 }]).reverse()))};\n`);
// llms.txt : présentation du site pour les assistants IA (ChatGPT, Perplexity, Copilot, Gemini)
fs.writeFileSync(path.join(dir, 'llms.txt'), `# IloTech

Aussi écrit : Ilo Tech, Ilo-Tech, ILOTECH, Ilotech (site : ilo-tech.com).

> Entreprise informatique martiniquaise (EI Erwan Labiche), deux agences, Ducos et Le Robert, un seul numéro : 0696 48 26 78. Interventions à domicile dans toute la Martinique, en agence ou à distance ; sites, IA, marketing et facture électronique aussi à distance pour la Guadeloupe, la Guyane et Saint-Martin. Devis gratuit, prix annoncé avant toute intervention, rendez-vous en ligne sur ${SITE}.

## Services
${CATEGORIES.map(c => `- ${c.nom} : ${c.services.map(id => svc(id)).filter(Boolean).map(x => `${x.nom} (${prixDe(x)})`).join(', ')}`).join('\n')}

## Autres sites IloTech
- [Kaz An Nou](https://immo.ilo-tech.com/) : réservation de villas, gîtes et appartements et services pour la maison (ménage, accueil, jardin, piscine), aux Antilles, en Guyane, à La Réunion, dans l’Hexagone et ailleurs ; propriétaires et prestataires vérifiés. Offres photo, drone et visite 3D d’IloTech Immobilier en Martinique.
- [IloTech Digital & Marketing](${SITE}digital/) : agence marketing et IA : réseaux sociaux, contenus créés avec l’IA, sites, automatisation.
- [Boutique IloTech](${SITE}boutique.html) : matériel (Starlink, Wi-Fi, caméras, onduleurs, PC reconditionnés) et mobilité électrique sur commande (vélos à assistance, trottinettes, motos électriques légères), retrait à Ducos ou au Robert.
- [EventPass](${SITE}pass/) : billetterie et sorties aux Antilles, en Guyane, à La Réunion, dans l’Hexagone et ailleurs (billets QR code, paiement à l’entrée, organisateurs vérifiés, heure locale de chaque événement).
- [Eventik](${SITE}evenements/) : location de matériel pour événements ; lancement en préparation, liste d’attente ouverte.

## Pages détaillées
${PAGES.map(p => `- [${p.h1}](${SITE}${p.slug}.html) : ${p.desc}`).join('\n')}

## Guides
${GUIDES.map(x => `- [${x.h1 || x.slug}](${SITE}${x.slug}.html)`).join('\n')}

## Contact
- Rendez-vous en ligne : ${SITE}
- WhatsApp et téléphone (Ducos et Le Robert) : 0696 48 26 78
`);
console.log(`${PAGES.length} pages service, ${GUIDES.length} guides, conseils.html, 404.html, sitemap.xml (${urls.length} adresses)`);

// 05/12 : la refonte (generer-site.js) réécrit ensuite l'accueil, le devis, les pages de service et de domaine dans le gabarit unique.
require('./generer-site.js');
require('./generer-site-pages.js');
