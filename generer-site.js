/* Génère la page d'accueil (index.html) d'ilo-tech.com — refonte du 05/12/2026.
   HTML statique, lisible par Google sans JavaScript ; prix, zones, agences et horaires lus dans data.js (source unique).
   L'outil de devis et de rendez-vous est sur devis.html (ancienne page d'accueil).
   À relancer après un changement de prix ou de texte :  node generer-accueil.js   puis   python ../../source/build.py */
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const dir = __dirname;

const ctx = { console, Date, Math, JSON, URLSearchParams, encodeURIComponent,
  document: { addEventListener() {}, referrer: '' }, location: { protocol: 'file:', search: '', pathname: '', host: '' },
  sessionStorage: { getItem: () => '1', setItem() {} }, navigator: {}, innerWidth: 1366 };
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(dir, 'data.js'), 'utf8'), ctx, { filename: 'data.js' });
const { CONFIG, SERVICES, COMMUNES, ZONES, AGENCES, HORAIRES, ENTREPRISE } = vm.runInContext('({ CONFIG, SERVICES, COMMUNES, ZONES, AGENCES, HORAIRES, ENTREPRISE })', ctx);

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const eur = n => (Number.isInteger(n) ? n : n.toFixed(2).replace('.', ',')) + ' €';
const S = id => { const s = SERVICES.find(x => x.id === id); if (!s) throw new Error('service inconnu : ' + id); return s; };
const des = ids => Math.min(...ids.map(id => S(id).base).filter(b => b > 0));
const TEL = AGENCES.ducos.tel, TEL_INT = '+596' + TEL.replace(/\s/g, '').slice(1);
const WA = 'https://wa.me/' + TEL_INT.slice(1) + '?text=' + encodeURIComponent('Bonjour IloTech, ');
const SITE = CONFIG.siteUrl.replace(/\/?$/, '/');
const V = require('crypto').createHash('md5').update(fs.readFileSync(path.join(dir, 'site.css')) + fs.readFileSync(path.join(dir, 'site.js'))).digest('hex').slice(0, 8);   // version : change avec le contenu

// Pictogrammes (traits simples, 24×24)
const P = {
  fleche: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  ok: '<path d="M5 12.5l4.2 4.2L19 7"/>',
  tel: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  wa: '<path d="M4 20l1.3-4.2A8 8 0 1 1 8.4 19z"/><path d="M9 9.5c.3 2 2 4.2 4.6 5l1.2-1.3-1.8-1-1 .6a4 4 0 0 1-1.9-1.9l.6-1-1-1.8z"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  instagram: '<rect x="4" y="4" width="16" height="16" rx="4.5"/><circle cx="12" cy="12" r="3.6"/><circle cx="16.9" cy="7.1" r=".6"/>',
  tiktok: '<path d="M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 4a4.5 4.5 0 0 0 4.5 4.5"/>',
  youtube: '<rect x="3" y="6" width="18" height="12" rx="3.5"/><path d="M10.5 9.5v5l4.3-2.5z"/>',
};
const ico = (n, cls = '') => `<svg${cls ? ` class="${cls}"` : ''} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;
const MARQUE = '<svg viewBox="0 0 34 34" aria-hidden="true"><rect width="34" height="34" rx="9" fill="#0b4fae"/><path d="M12.2 12.6a7.6 7.6 0 1 0 9.6 0" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><path d="M17 8.5v8" stroke="#f0a43a" stroke-width="2.6" stroke-linecap="round"/></svg>';
const logo = '<a class="logo" href="/" aria-label="IloTech, accueil">' + MARQUE + '<b>Ilo<span>Tech</span></b></a>';

// ---------- les six pôles : ce que le client vient chercher ----------
const POLES = [
  { id: 'depannage', nom: 'Dépannage et réparation', lien: '/depannage.html',
    txt: 'Ordinateur lent ou qui ne démarre plus, écran cassé, virus, compte piraté, fichiers perdus.',
    ex: ['Ordinateur', 'Téléphone et tablette', 'Virus et arnaques', 'Récupération de fichiers'],
    prix: des(['repair', 'antivirus', 'mobile', 'recup']) },
  { id: 'installation', nom: 'Installation', lien: '/installation.html',
    txt: 'Starlink, Wi-Fi dans toute la maison, caméras, alarme, TV et box, onduleur. Posé, réglé, expliqué.',
    ex: ['Starlink', 'Wi-Fi', 'Caméras', 'Alarme', 'Domotique'],
    prix: des(['starlink', 'network', 'camera', 'multimedia']) },
  { id: 'formation', nom: 'Formation et accompagnement', lien: '/formation.html',
    txt: 'Cours à domicile à votre rythme, suivi des seniors, formation des équipes aux arnaques et à l’IA.',
    ex: ['Cours particuliers', 'Seniors', 'Salariés', 'Intelligence artificielle'],
    prix: des(['cours', 'seniors', 'formation']) },
  { id: 'entreprises', nom: 'Entreprises', lien: '/entreprises.html',
    txt: 'Maintenance du parc, réseau, caisse, cybersécurité, facture électronique, plan cyclone.',
    ex: ['Maintenance', 'Réseau', 'Caisse', 'Cybersécurité', 'Facture électronique'],
    prix: des(['maintenance', 'reseaupro', 'pos', 'cyberexpress']) },
  { id: 'digital', nom: 'Sites, applis et marketing', lien: '/digital/',
    txt: 'Site internet, application, réseaux sociaux, automatisation avec l’IA, photos et vidéos par drone.',
    ex: ['Site internet', 'Application', 'Réseaux sociaux', 'Drone'],
    prix: des(['siteweb', 'reseaux', 'drone']), suite: 'Voir le pôle Digital' },
  { id: 'boutique', nom: 'Boutique', lien: '/boutique.html',
    txt: 'Kits Starlink, caméras, onduleurs, vélos et trottinettes électriques. Retrait à Ducos ou au Robert.',
    ex: ['Starlink', 'Caméras', 'Onduleurs', 'Mobilité électrique'],
    prix: null, suite: 'Voir la boutique' },
];

// ---------- les soucis les plus fréquents → l'outil de devis, service déjà coché ----------
const SOUCIS = [
  ['Mon ordinateur ne démarre plus ou rame', 'devis.html?cat=ordi&svc=repair'],
  ['Internet coupe, le Wi-Fi ne passe pas', 'devis.html?cat=wifi&svc=network'],
  ['Je veux installer Starlink', 'devis.html?cat=starlink&svc=starlink'],
  ['Virus, arnaque ou compte piraté', 'devis.html?cat=securite&svc=comptes'],
  ['J’ai perdu des photos ou des fichiers', 'devis.html?cat=donnees&svc=recup'],
  ['Mon téléphone est cassé', 'devis.html?cat=mobile&svc=mobile'],
];

// ---------- sélecteur rapide (en haut de l'accueil) : 6 pôles, recherche avec les mots de tous les jours ----------
const { CATEGORIES, INTENTIONS, POLE_DIGITAL } = vm.runInContext('({ CATEGORIES, INTENTIONS, POLE_DIGITAL })', ctx);
const CHOIX_POLES = [
  { id: 'depannage', nom: 'Dépannage', ico: 'cle', svc: ['repair', 'boost', 'hwportable', 'hwfixe', 'mobile', 'antivirus', 'comptes', 'recup', 'stockage', 'console', 'recyclage'] },
  { id: 'installation', nom: 'Installation', ico: 'antenne', svc: ['starlink', 'network', 'camera', 'alarme', 'domotique', 'multimedia', 'printer', 'install', 'ups', 'reconditionne', 'gamer', 'emulation', 'locsaison', 'energie', 'sauvegarde'] },
  { id: 'formation', nom: 'Formation', ico: 'chapeau', svc: ['cours', 'seniors', 'formation', 'abonnement'] },
  { id: 'entreprises', nom: 'Entreprises', ico: 'mallette', svc: ['maintenance', 'reseaupro', 'telephonie', 'cloudpro', 'pos', 'locationpc', 'cyberexpress', 'cyber', 'rgpd', 'efacture', 'cyclone', 'conseil', 'dsi', 'data', 'erp'] },
  { id: 'digital', nom: 'Sites et marketing', ico: 'globe', svc: ['siteweb', 'maintweb', 'sitepirate', 'appmobile', 'iapro', 'devsurmesure', 'marketing', 'reseaux', 'contenuia', 'drone', 'immobilier'] },
  { id: 'boutique', nom: 'Boutique', ico: 'sac', svc: [] },
];
const lienSvc = id => { if (POLE_DIGITAL.services.includes(id)) return '/digital/?offre=' + id; const c = CATEGORIES.find(x => !x.bientot && x.services.includes(id)); return '/devis.html?cat=' + c.id + '&svc=' + id; };
const rangees = new Set(CHOIX_POLES.flatMap(p => p.svc));
const oublies = SERVICES.filter(x => !rangees.has(x.id) && !CATEGORIES.some(c => c.bientot && c.services.includes(x.id))).map(x => x.id);
if (oublies.length) throw new Error('services absents du sélecteur : ' + oublies.join(', '));
const PICTO = {
  cle: '<path d="M14.5 6.5a4 4 0 0 0-5.3 5.3L4 17l3 3 5.2-5.2a4 4 0 0 0 5.3-5.3l-2.6 2.6-2.4-.6-.6-2.4z"/>',
  antenne: '<path d="M5 12.5a7 7 0 0 1 14 0"/><path d="M8.3 12.5a3.7 3.7 0 0 1 7.4 0"/><circle cx="12" cy="12.6" r="1"/><path d="M12 13.6V20M8.5 20h7"/>',
  chapeau: '<path d="M3 9.5L12 5l9 4.5-9 4.5z"/><path d="M7 11.6V16c0 1.3 2.2 2.5 5 2.5s5-1.2 5-2.5v-4.4"/><path d="M21 9.5V14"/>',
  mallette: '<rect x="3.5" y="7.5" width="17" height="12" rx="2"/><path d="M9 7.5V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v1.5M3.5 12.5h17"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.4 3.5 5.3 3.5 8.5s-1.1 6.1-3.5 8.5c-2.4-2.4-3.5-5.3-3.5-8.5s1.1-6.1 3.5-8.5z"/>',
  sac: '<path d="M5 8h14l-1.2 11.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
  loupe: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>',
  // sous-catégories du sélecteur (catalogue.js)
  portable: '<rect x="5" y="5.5" width="14" height="10" rx="1.5"/><path d="M3 19h18"/>',
  telephone: '<rect x="7.5" y="3.5" width="9" height="17" rx="2"/><path d="M11 17.5h2"/>',
  bouclier: '<path d="M12 3.5l7 2.5v5.5c0 4.2-2.8 7.4-7 9-4.2-1.6-7-4.8-7-9V6z"/><path d="M9 12l2.2 2.2L15.2 10"/>',
  disque: '<ellipse cx="12" cy="6.5" rx="7" ry="2.8"/><path d="M5 6.5v11c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8v-11M5 12c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8"/>',
  recycler: '<path d="M7 7.5l3-3.5 2.5 4M17 7.5l2 4.5-4.2-.4M15 18l-4 .5 1.8-4.2M7 7.5L4.5 12M19 12l-3 5.5M10.5 19L7 17.5"/>',
  wifi: '<path d="M3.5 9.5a12 12 0 0 1 17 0M6.5 13a7.7 7.7 0 0 1 11 0M9.5 16.3a3.4 3.4 0 0 1 5 0"/><circle cx="12" cy="19" r=".8"/>',
  batterie: '<rect x="3.5" y="8" width="15" height="9" rx="2"/><path d="M21 11v3M10.5 9.5l-1.5 3h3l-1.5 3"/>',
  imprimante: '<path d="M7 9V4.5h10V9M7 17H4.5v-6.5h15V17H17"/><rect x="7" y="14" width="10" height="6" rx=".8"/>',
  ecran: '<rect x="3" y="4.5" width="18" height="12" rx="1.8"/><path d="M9 20h6M12 16.5V20"/>',
  camera: '<path d="M4 8.5l11-3 1.3 4.2L5.3 12.7z"/><path d="M10 11.4l1.4 4.6M7 20h8"/>',
  maison: '<path d="M4 11l8-6.5 8 6.5M6 9.5V19h12V9.5"/><path d="M10 19v-5h4v5"/>',
  manette: '<path d="M7 8.5h10a4 4 0 0 1 4 4.4l-.5 3a2.3 2.3 0 0 1-4 1.2L15 15.5H9L7.5 17.1a2.3 2.3 0 0 1-4-1.2l-.5-3A4 4 0 0 1 7 8.5z"/><path d="M8 11.5v3M6.5 13h3M16 12.2h.01M17.8 13.8h.01"/>',
  joystick: '<circle cx="12" cy="6.5" r="2.5"/><path d="M12 9v5M5 20h14v-3a3 3 0 0 0-3-3H8a3 3 0 0 0-3 3z"/>',
  tour: '<rect x="7" y="3.5" width="10" height="17" rx="1.8"/><path d="M10 7.5h4M10 11h4M12 17h.01"/>',
  tableau: '<rect x="3.5" y="4.5" width="17" height="11" rx="1.5"/><path d="M8 20l4-4.5 4 4.5M7 8.5h6M7 11.5h4"/>',
  coeur: '<path d="M12 19.5S4.5 15 4.5 9.7A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7.5 1.7c0 5.3-7.5 9.8-7.5 9.8z"/>',
  etincelle: '<path d="M12 3.5l1.8 5.2 5.2 1.8-5.2 1.8L12 17.5l-1.8-5.2L5 10.5l5.2-1.8z"/><path d="M18.5 16.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
  equipe: '<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0M16 5.8a3 3 0 0 1 0 5.4M17.5 14.2a5.5 5.5 0 0 1 3 4.8"/>',
  calendrier: '<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4M8 14h2M14 14h2"/>',
  reseau: '<rect x="9" y="3.5" width="6" height="4.5" rx="1"/><rect x="3.5" y="16" width="6" height="4.5" rx="1"/><rect x="14.5" y="16" width="6" height="4.5" rx="1"/><path d="M12 8v4M6.5 16v-4h11v4"/>',
  caisse: '<path d="M6 10l1.5-5.5h9L18 10"/><rect x="4" y="10" width="16" height="9.5" rx="1.8"/><path d="M8 14h3M15 14h1"/>',
  document: '<path d="M7 3.5h7l4 4v13H7z"/><path d="M14 3.5v4h4M9.5 12h5M9.5 15.5h5"/>',
  orage: '<path d="M7.5 15.5a4.5 4.5 0 1 1 1-8.9 5.5 5.5 0 0 1 10.4 1.9 3.5 3.5 0 0 1-.9 7"/><path d="M12.5 13l-2.5 4h3l-1.5 3.5"/>',
  application: '<rect x="3.5" y="4" width="17" height="16" rx="2"/><path d="M3.5 9h17M7 6.5h.01M10 6.5h.01"/>',
  partage: '<circle cx="6.5" cy="12" r="2.3"/><circle cx="17" cy="6.5" r="2.3"/><circle cx="17" cy="17.5" r="2.3"/><path d="M8.6 10.9l6.3-3.3M8.6 13.1l6.3 3.3"/>',
  photo: '<path d="M4 8h3.2L9 5.5h6L16.8 8H20v11H4z"/><circle cx="12" cy="13" r="3.4"/>',
  cloche: '<path d="M6 17h12l-1.5-2.2V10.5a4.5 4.5 0 0 0-9 0v4.3z"/><path d="M10 20h4"/>',
  panier: '<path d="M3.5 5h2.7l2 9.5h9.3l1.8-7H7"/><circle cx="10" cy="19" r="1.1"/><circle cx="17" cy="19" r="1.1"/>',
};
Object.assign(P, PICTO);
const POLE_LIEN = { depannage: '/depannage.html', installation: '/installation.html', formation: '/formation.html', entreprises: '/entreprises.html', digital: '/digital/', boutique: '/boutique.html' };

// ---------- tarifs repères ----------
const TARIFS = [
  ['repair', 'Dépannage d’ordinateur', 'chez vous, en agence ou à distance'],
  ['antivirus', 'Virus et nettoyage', 'suppression et protection'],
  ['mobile', 'Téléphone et tablette', 'réparation, transfert, réglages'],
  ['starlink', 'Installation Starlink', 'main-d’œuvre, kit en plus'],
  ['network', 'Internet et Wi-Fi', 'maison ou bureau'],
  ['camera', 'Vidéosurveillance', 'caméras posées et réglées'],
  ['cours', 'Cours d’informatique', 'à domicile, débutants bienvenus'],
  ['maintenance', 'Maintenance entreprise', 'assistance et entretien du parc'],
  ['siteweb', 'Site internet', 'page unique, vitrine ou boutique'],
];
const ligneTarif = ([id, nom, sous]) => { const s = S(id); return `<tr><th scope="row">${esc(nom)}<small>${esc(sous)}</small></th><td>dès <b>${eur(s.base)}</b>${s.mensuel ? '/mois' : ''}</td></tr>`; };

// ---------- zones ----------
const communesDe = z => COMMUNES.filter(c => c[1] === z).map(c => c[0]);
const ZONE_TXT = { agence: 'Ducos et Le Robert', centre: communesDe('centre').slice(0, 5).join(', ') + '…', sud: communesDe('sud').slice(0, 4).join(', ') + '…', nord: communesDe('nord').slice(0, 4).join(', ') + '…' };

// ---------- horaires ----------
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const hh = h => h + ' h';
const horaires = (() => { const sem = HORAIRES[1], sam = HORAIRES[6]; return `Lundi au vendredi, ${hh(sem[0])} – ${hh(sem[1])}` + (sam ? `<br>Samedi, ${hh(sam[0])} – ${hh(sam[1])}` : ''); })();

// ---------- questions ----------
const FAQ = [
  ['Combien coûte un dépannage ?', `La main-d’œuvre commence à ${eur(S('repair').base)}. S’y ajoute le déplacement selon votre commune (de 0 à ${ZONES.nord.prix} €), ou rien si vous passez en agence. Le prix vous est annoncé avant l’intervention, jamais après.`],
  ['Vous venez partout en Martinique ?', 'Oui, dans les ' + COMMUNES.length + ' communes. Nos deux agences, à Ducos et au Robert, couvrent le Centre, le Sud, l’Atlantique et le Nord. Beaucoup de pannes se règlent aussi à distance, sans déplacement.'],
  ['Quand pouvez-vous intervenir ?', 'Les rendez-vous se prennent en ligne à partir du lendemain, le matin ou l’après-midi. Pour une urgence, appelez ou écrivez sur WhatsApp : on vous dit tout de suite ce qui est possible.'],
  ['Comment se passe le paiement ?', `À la fin de l’intervention, ou selon l’échéancier prévu sur le devis. Les projets à partir de ${eur(CONFIG.paiement3fois)} peuvent se régler en 3 fois sans frais. ${esc(CONFIG.mentionPrix)} : les prix affichés sont ceux que vous payez.`],
  ['Vous travaillez avec les entreprises ?', 'Oui : commerces, cabinets, associations, collectivités. Contrat de maintenance, réseau, caisse, cybersécurité, facture électronique. Le devis détaillé arrive par email, à valider en ligne.'],
  ['Mes données restent-elles privées ?', 'Nous n’accédons qu’à ce qui est nécessaire pour la réparation, et uniquement avec votre accord. Les disques repris pour recyclage sont effacés de façon sécurisée.'],
];

const ldBusiness = {
  '@context': 'https://schema.org', '@type': 'LocalBusiness', '@id': SITE + '#ilotech', name: 'IloTech',
  alternateName: ['Ilo Tech', 'Ilo-Tech', 'ILOTECH', 'Ilotech', 'ilo-tech.com', 'IloTech Martinique'],
  legalName: 'EI Erwan Labiche', url: SITE, logo: SITE + 'img/logo-ilo.png', image: SITE + 'img/og-ilotech.jpg',
  telephone: TEL_INT, email: CONFIG.email, priceRange: '€€', taxID: ENTREPRISE.siret.replace(/\s/g, ''),
  address: { '@type': 'PostalAddress', streetAddress: 'Route de Duchesne', postalCode: '97231', addressLocality: 'Le Robert', addressRegion: 'Martinique', addressCountry: 'MQ' },
  areaServed: { '@type': 'AdministrativeArea', name: 'Martinique' },
  openingHoursSpecification: [
    { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: String(HORAIRES[1][0]).padStart(2, '0') + ':00', closes: String(HORAIRES[1][1]).padStart(2, '0') + ':00' },
    ...(HORAIRES[6] ? [{ '@type': 'OpeningHoursSpecification', dayOfWeek: 'Saturday', opens: String(HORAIRES[6][0]).padStart(2, '0') + ':00', closes: String(HORAIRES[6][1]).padStart(2, '0') + ':00' }] : [])
  ],
  sameAs: Object.values(CONFIG.reseaux || {}).filter(Boolean),
};
const ldSite = { '@context': 'https://schema.org', '@type': 'WebSite', '@id': SITE + '#site', name: 'IloTech', url: SITE, inLanguage: 'fr-FR', publisher: { '@id': SITE + '#ilotech' } };
const ldFaq = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(([q, r]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: r.replace(/<[^>]+>/g, '') } })) };
const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

const RES = Object.entries(CONFIG.reseaux || {}).filter(([k, u]) => u && P[k]);
const MENU = [['/depannage.html', 'Dépannage'], ['/installation.html', 'Installation'], ['/formation.html', 'Formation'], ['/entreprises.html', 'Entreprises'], ['/digital/', 'Digital'], ['/boutique.html', 'Boutique']];

// ---------- gabarit commun à toutes les pages du site ----------
const APPLIS = [['Woolib', '/woolib/', 'repas, courses, colis'], ['Sousou', '/sousou/', 'tontine entre proches'], ['Kaz An Nou', 'https://immo.ilo-tech.com/', 'logements et gîtes'],
  ['EventPass', '/pass/', 'sorties et billets'], ['NEXORA', '/nexora/', 'gestion pour entreprises'], ['Travay', '/emploi/', 'offres d’emploi']];
const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://mocntvrlwdndyuiwrxen.supabase.co; object-src 'none'; base-uri 'self'; form-action 'self'; upgrade-insecure-requests";
const tete = o => `<!doctype html>
<html lang="fr" data-app="site" data-gabarit="site" data-theme="light" class="page-claire">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Security-Policy" content="${o.csp || CSP}">
  <meta name="referrer" content="strict-origin-when-cross-origin">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <title>${esc(o.titre)}</title>
  <meta name="description" content="${esc(o.desc)}">
  <link rel="canonical" href="${SITE}${o.url}">
  <meta name="robots" content="${o.robots || 'index,follow,max-image-preview:large'}">
  <meta name="google-site-verification" content="ri9KXFOI63E6awmfpb_6r0VXlEF12sMn3t8WI2xOZtA">
  <meta name="theme-color" content="#f5f3ee">
  <link rel="icon" type="image/png" href="/img/favicon.png">
  <link rel="apple-touch-icon" href="/img/apple-touch-icon.png">
  <link rel="manifest" href="/manifest.webmanifest">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="IloTech">
  <meta property="og:title" content="${esc(o.ogTitre || o.titre)}">
  <meta property="og:description" content="${esc(o.ogDesc || o.desc)}">
  <meta property="og:url" content="${SITE}${o.url}">
  <meta property="og:image" content="${SITE}${o.image || 'img/og-ilotech.jpg'}">
  <meta property="og:locale" content="fr_FR">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="preload" href="/fonts/schibsted-grotesk.woff2" as="font" type="font/woff2" crossorigin>
${(o.cssAvant || []).map(h => `  <link rel="stylesheet" href="${h}">
`).join('')}  <link rel="stylesheet" href="/site.css?v=${V}">${o.css ? `\n  <link rel="stylesheet" href="${o.css}">` : ''}
  <script src="/site.js?v=${V}"></script>${o.js ? `\n  <script src="${o.js}" defer></script>` : ''}
  ${(o.ld || []).map(ld).join('\n  ')}
</head>
<body>
`;
const ENTETE = `<a class="passer" href="#contenu">Aller au contenu</a>
<header class="ent" id="ent">
  <div class="cadre">
    ${logo}
    <nav class="ent-nav" id="menu" aria-label="Menu principal">
      <ul class="menu">${MENU.map(([h, t]) => `<li><a href="${h}">${t}</a></li>`).join('')}<li class="seul-mobile"><a href="/espace-client.html">Espace client</a></li></ul>
    </nav>
    <div class="ent-act">
      <a class="ent-esp" href="/espace-client.html">Espace client</a>
      <a class="ent-tel" href="tel:${TEL_INT}">${TEL}<small>Lun–sam, ${hh(HORAIRES[1][0])}</small></a>
      <a class="bt bt-plein bt-petit" href="/devis.html"><span class="lg">Demander un devis</span><span class="ct">Devis</span></a>
      <button class="burger" type="button" aria-controls="menu" aria-expanded="false" aria-label="Ouvrir le menu">${ico('menu')}</button>
    </div>
  </div>
</header>`;
const PIED = `<footer class="pied2">
  <div class="cadre">
    <div class="pied2-grille">
      <div>
        ${logo}
        <p>Informatique, Internet et numérique pour les particuliers et les entreprises de Martinique.</p>
        ${RES.length ? `<div class="reseaux2">${RES.map(([k, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener me" aria-label="IloTech sur ${k}">${ico(k)}</a>`).join('')}</div>` : ''}
      </div>
      <nav aria-label="Services"><h2>Services</h2><ul>
        <li><a href="/depannage-informatique-martinique.html">Dépannage informatique</a></li>
        <li><a href="/installation-starlink-martinique.html">Installation Starlink</a></li>
        <li><a href="/installation-wifi-internet-martinique.html">Internet et Wi-Fi</a></li>
        <li><a href="/installation-camera-surveillance-martinique.html">Caméras de surveillance</a></li>
        <li><a href="/cours-informatique-seniors-martinique.html">Cours d’informatique</a></li>
        <li><a href="/maintenance-informatique-entreprise-martinique.html">Maintenance entreprise</a></li>
        <li><a href="/services.html">Tous les services et tarifs</a></li>
      </ul></nav>
      <nav aria-label="IloTech"><h2>IloTech</h2><ul>
        <li><a href="/devis.html">Devis et rendez-vous</a></li>
        <li><a href="/devis.html#suivi">Suivre une réparation</a></li>
        <li><a href="/espace-client.html">Espace client</a></li>
        <li><a href="/digital/">Digital et marketing</a></li>
        <li><a href="/boutique.html">Boutique</a></li>
        <li><a href="/conseils.html">Conseils et guides</a></li>
      </ul></nav>
      <nav aria-label="Nos applications"><h2>Nos applications</h2><ul>
        ${APPLIS.map(([n, u, t]) => `<li><a href="${u}">${n}</a> <small>${t}</small></li>`).join('\n        ')}
      </ul></nav>
      <div><h2>Contact</h2><ul>
        <li><a href="tel:${TEL_INT}">${TEL}</a></li>
        <li><a href="${esc(WA)}" target="_blank" rel="noopener">WhatsApp</a></li>
        <li><a href="mailto:${esc(CONFIG.email)}">${esc(CONFIG.email)}</a></li>
        <li>Agences à Ducos et au Robert</li>
      </ul></div>
    </div>
    <div class="pied2-bas">
      <span>© ${new Date().getFullYear()} ${esc(ENTREPRISE.nomCommercial)} · ${esc(ENTREPRISE.exploitant)} · SIRET ${esc(ENTREPRISE.siret)}</span>
      <span><a href="/mentions-legales.html">Mentions légales</a> · <a href="/cgv.html">CGV</a> · <a href="/confidentialite.html">Confidentialité</a> · <a href="/credits-photos.html">Crédits</a></span>
    </div>
  </div>
</footer>
<script src="/config.js?v=1" defer></script>
<script src="/mesure.js?v=2" defer></script>
<script src="/appli.js?v=2" defer></script>
</body>
</html>
`;
const ecrire = (fichier, o) => { const html = tete(o) + ENTETE + '\n\n' + o.corps + '\n\n' + PIED; fs.writeFileSync(path.join(dir, fichier), html); return html.length; };



// =====================================================================================================
// Réparation : appareil → modèle → panne → prix (données : appareils.js ; prix = service + option, comme le devis)
// =====================================================================================================
const { REPARATION } = require('./appareils.js');
const { PAGES } = require('./contenu-pages.js');
const catDe = id => (CATEGORIES.find(c => !c.bientot && c.services.includes(id)) || {}).id;
const REPA = { appareils: REPARATION.appareils, pannes: Object.fromEntries(Object.entries(REPARATION.pannes).map(([g, l]) => [g, l.map(([id, nom, sv, opt, piece]) => {
  const s = S(sv), o = opt ? s.options.find(x => x[0] === opt) : null;
  return [id, nom, s.base + (o ? o[2] : 0), piece, '/devis.html?cat=' + catDe(sv) + '&svc=' + sv + (opt ? '&opt=' + opt : '')];
})])), wa: 'https://wa.me/' + TEL_INT.slice(1) };
REPA.svc = {};   // services visés par les pannes (nom, prix de base, options utilisées) : de quoi remplir le panier sans le catalogue
Object.entries(REPARATION.pannes).forEach(([g, l]) => l.forEach(([id, nom, sv, opt]) => {
  const s = S(sv), e = REPA.svc[sv] || (REPA.svc[sv] = { n: s.nom, b: s.base, o: [] });
  const o = opt && s.options.find(x => x[0] === opt); if (o && !e.o.some(x => x[0] === opt)) e.o.push([o[0], o[1], o[2]]);
}));
const repaDonnees = `<script type="application/json" id="repaDonnees">${JSON.stringify(REPA).replace(/</g, '\\u003c')}</script>`;
const blocRepa = (groupes, titre, sous) => `<div class="repa" data-groupes="${groupes}">
        <div class="repa-tete"><h2>${esc(titre)}</h2><p>${esc(sous)}</p></div>
        <div class="repa-zone" aria-live="polite"><p class="repa-sansjs">Choisissez votre appareil sur la page <a href="/devis.html?cat=mobile&amp;svc=mobile">devis</a> ou appelez le <a href="tel:${TEL_INT}">${TEL}</a>.</p></div>
      </div>`;

// =====================================================================================================
// Sélecteur par catégorie et panier unique (catalogue.js → JSON embarqué, lu par site.js)
// =====================================================================================================
const { CATALOGUE } = require('./catalogue.js');
const { PAGES: PAGES_SEL } = require('./contenu-pages.js');
const PUBLIES = SERVICES.filter(x => !CATEGORIES.some(c => c.bientot && c.services.includes(x.id))).map(x => x.id);
const DANS_CATALOGUE = new Set(CATALOGUE.flatMap(d => d.sous.flatMap(x => x.svc)));
const inconnus = [...DANS_CATALOGUE].filter(id => !SERVICES.some(x => x.id === id));
if (inconnus.length) throw new Error('catalogue.js : services inconnus : ' + inconnus.join(', '));
const absents = PUBLIES.filter(id => !DANS_CATALOGUE.has(id));
if (absents.length) throw new Error('catalogue.js : services publiés non rangés : ' + absents.join(', '));
const PACKS_SEL = vm.runInContext('PACKS', ctx);
const REPA_GROUPES = { mobile: 'iphone,samsung,android,tablette', hwportable: 'portable,mac', hwfixe: 'fixe' };
const CATALOGUE_JSON = {
  dom: CATALOGUE.map(d => ({ id: d.id, nom: d.nom, court: d.court, ico: d.ico, lien: d.lien, packs: PACKS_SEL.filter(k => d.sous.some(x => x.svc.includes(Object.keys(k.items)[0]))).map(k => k.id), sous: d.sous.map(x => ({ id: x.id, nom: x.nom, ico: x.ico, svc: x.svc })) })),
  svc: Object.fromEntries([...DANS_CATALOGUE].map(id => {
    const x = S(id), page = PAGES_SEL.find(p => p.services.includes(id)), o = {
      n: x.nom, d: x.desc || '', b: x.base, o: (x.options || []).map(op => op.slice(0, 4).filter((v, i) => i < 3 || v)) };
    if (x.mensuel) o.m = 1;
    if (page) o.l = '/' + page.slug + '.html';
    if (REPA_GROUPES[id]) o.r = REPA_GROUPES[id];
    return [id, o];
  })),
  mots: INTENTIONS.map(([f, ids]) => [f, ids.filter(id => DANS_CATALOGUE.has(id))]).filter(m => m[1].length),
  // formules à prix fixe : rangées dans chaque catégorie qui contient le premier service de la formule
  packs: Object.fromEntries(PACKS_SEL.map(k => { const v = Object.entries(k.items).reduce((t, [sid, ops]) => t + S(sid).base + ops.reduce((u, o) => u + S(sid).options.find(x => x[0] === o)[2], 0), 0);
    return [k.id, { n: k.nom, p: k.prix, v: k.promo && v > k.prix ? v : 0, i: k.inclus }]; })),
  ico: Object.fromEntries([...new Set([...CATALOGUE.map(d => d.ico), ...CATALOGUE.flatMap(d => d.sous.map(x => x.ico))])].map(n => { if (!P[n]) throw new Error('pictogramme manquant : ' + n); return [n, P[n]]; })),
};
const idsDomaine = id => [...new Set(CATALOGUE.find(d => d.id === id).sous.flatMap(x => x.svc))];
// o.domaine : domaine présélectionné ; o.large : pleine largeur (pages de domaine) ; o.titre ; o.repli : liste affichée sans JavaScript
const selecteurHtml = o => `<div class="choix sel${o.large ? ' sel-large' : ''}" id="choix" role="search" aria-label="Trouver et choisir des services" data-domaine="${o.domaine}">
        <h2 class="choix-q" id="choixTitre">${esc(o.titre)}</h2>
        <form class="choix-rech" action="/devis.html" method="get">
          <label class="sr" for="choixQ">Votre besoin en quelques mots</label>
          ${ico('loupe')}
          <input id="choixQ" name="q" type="search" autocomplete="off" enterkeyhint="search" placeholder="PC lent, Starlink, onduleur, formation IA…" aria-controls="choixRes" aria-describedby="choixAide">
        </form>
        <div class="choix-poles" role="group" aria-label="Choisir un domaine">
          ${CATALOGUE.map(d => `<a class="choix-pole" href="${d.lien}" data-pole="${d.id}" aria-pressed="${d.id === o.domaine ? 'true' : 'false'}" title="${esc(d.nom)}">${ico(d.ico)}<span>${esc(d.court)}</span></a>`).join('\n          ')}
        </div>
        <div class="sel-sous" id="choixSous" role="group" aria-label="Sous-catégories"></div>
        <p class="choix-aide" id="choixAide" aria-live="polite"></p>
        <ul class="choix-res" id="choixRes">${o.repli}</ul>
        <p class="choix-autre"><button type="button" class="sel-guide" id="choixGuide">Je ne sais pas quoi choisir</button> · Autre chose ? <a href="/devis.html">Expliquez votre besoin</a></p>
        <p class="choix-urgence">Urgence : <a href="tel:${TEL_INT}" data-mesure="Urgence : appel">appeler maintenant ${TEL}</a> · <a href="${esc(WA)}" target="_blank" rel="noopener" data-mesure="Urgence : WhatsApp">WhatsApp</a></p>
        ${repaDonnees}
        <script type="application/json" id="catalogueDonnees">${JSON.stringify(CATALOGUE_JSON).replace(/</g, '\u003c')}</script>
      </div>`;

// =====================================================================================================
// Pages de service (35 adresses connues de Google, mêmes textes : contenu-pages.js) et pages de domaine
// =====================================================================================================
const remplir = t => String(t).replace(/\{(\w+)\}/g, (m, id) => { const s = SERVICES.find(x => x.id === id); return s ? (s.base ? 'dès ' + eur(s.base) + (s.mensuel ? '/mois' : '') : 'Gratuit') : m; }).replace(/ à dès /g, ' à ');
const prixTxt = s => s.base ? `dès <b>${eur(s.base)}</b>${s.mensuel ? '/mois' : ''}` : '<b>Gratuit</b>';
const poleDe = ids => CHOIX_POLES.find(p => ids.some(id => p.svc.includes(id))) || CHOIX_POLES[0];
const POLE_PAGE = { depannage: '/depannage.html', installation: '/installation.html', formation: '/formation.html', entreprises: '/entreprises.html', digital: '/digital/', boutique: '/boutique.html' };
const fil = items => `<nav class="fil" aria-label="Fil d’Ariane"><a href="/">Accueil</a>${items.map(([t, h]) => h ? ` <span>›</span> <a href="${h}">${esc(t)}</a>` : ` <span>›</span> <span aria-current="page">${esc(t)}</span>`).join('')}</nav>`;
const filLd = items => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['IloTech', '/'], ...items].map(([t, h], i) => ({ '@type': 'ListItem', position: i + 1, name: t, ...(h ? { item: SITE + h.replace(/^\//, '') } : {}) })) });
const faqLd = l => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: l.map(([q, r]) => ({ '@type': 'Question', name: remplir(q), acceptedAnswer: { '@type': 'Answer', text: remplir(r) } })) });
const lignesSvc = ids => ids.map(id => { const s = S(id); return `<tr><th scope="row">${esc(s.nom)}<small>${esc(s.desc || '')}</small></th><td>${prixTxt(s)}</td><td class="choisir"><a href="${lienSvc(id)}" aria-label="Choisir ${esc(s.nom)}">Choisir ${ico('fleche')}</a></td></tr>`; }).join('');
const finale = (titre, lien) => `<section class="final" aria-label="Demander un devis"><div class="cadre"><div><h2>${esc(titre)}</h2><p>Devis gratuit, prix annoncé avant l’intervention.</p></div>
    <div class="actions"><a class="bt bt-plein" href="${lien}" data-mesure="Devis (bas de page)">Demander un devis ${ico('fleche')}</a><a class="bt bt-ligne" href="tel:${TEL_INT}">${ico('tel')} ${TEL}</a></div></div></section>`;
const REPA_PAGES = { 'reparation-telephone-tablette-martinique': 'iphone,samsung,android,tablette', 'reparation-ordinateur-portable-martinique': 'portable,mac,fixe', 'depannage-informatique-martinique': 'portable,mac,fixe' };

const pageService = p => {
  const pole = poleDe(p.services), s0 = S(p.services[0]), devis = lienSvc(p.services[0]);
  const ariane = [[pole.nom, POLE_PAGE[pole.id]], [p.h1]];
  const corps = `<main id="contenu">
  <section class="sp-ouv">
    <div class="cadre">
      ${fil(ariane)}
      <div class="sp-grille">
        <div>
          ${p.nouveau ? '<p class="sur">Nouveau</p>' : ''}
          <h1>${esc(p.h1)}</h1>
          <p class="chapo">${esc(remplir(p.accroche))}</p>
          <div class="actions">
            <a class="bt bt-plein" href="${devis}" data-mesure="Devis (page service)">Demander un devis ${ico('fleche')}</a>
            <a class="bt bt-wa" href="${esc(WA)}" target="_blank" rel="noopener" data-mesure="WhatsApp (page service)">${ico('wa')} WhatsApp</a>
          </div>
          <ul class="garanties"><li>${ico('ok')} Devis gratuit</li><li>${ico('ok')} Prix annoncé avant</li><li>${ico('ok')} Chez vous, en agence${s0.modes && s0.modes.includes('distance') ? ' ou à distance' : ''}</li></ul>
        </div>
        <aside class="sp-tarifs" aria-label="Tarifs">
          <h2>Tarifs</h2>
          <table class="table"><tbody>${lignesSvc(p.services)}</tbody></table>
          <p class="note">${esc(CONFIG.mentionPrix)}. Matériel et déplacement en plus s’il y en a, toujours indiqués sur le devis.</p>
        </aside>
      </div>
    </div>
  </section>
  ${REPA_PAGES[p.slug] ? `<section class="bloc bloc-blanc"><div class="cadre">${blocRepa(REPA_PAGES[p.slug], 'Votre appareil, votre panne, votre prix', 'Trois clics : le modèle, la panne, et vous voyez le prix de la main-d’œuvre.')}${repaDonnees}</div></section>` : ''}
  <section class="bloc${REPA_PAGES[p.slug] ? '' : ' bloc-blanc'}">
    <div class="cadre sp-texte">
      <div class="sp-intro">${p.intro.map(t => `<p>${esc(remplir(t))}</p>`).join('')}</div>
      <div class="sp-pourquoi"><h2>Ce que nous faisons</h2><ul>${p.pourquoi.map(t => `<li>${ico('ok')}<span>${esc(remplir(t))}</span></li>`).join('')}</ul></div>
    </div>
  </section>
  ${p.exemple ? `<section class="bloc${REPA_PAGES[p.slug] ? ' bloc-blanc' : ''}">
    <div class="cadre">
      <div class="tete"><h2>${esc(p.exemple.titre)}</h2><p>Un cas réel, type de ce que nous rencontrons.</p></div>
      <div class="avap"><div class="avant"><h3>Avant</h3><ul>${p.exemple.avant.map(t => `<li>${esc(remplir(t))}</li>`).join('')}</ul></div>
        <div class="apres"><h3>Après</h3><ul>${p.exemple.apres.map(t => `<li>${esc(remplir(t))}</li>`).join('')}</ul></div></div>
    </div>
  </section>` : ''}
  <section class="bloc bloc-blanc" aria-labelledby="faqTitre">
    <div class="cadre">
      <div class="tete"><h2 id="faqTitre">Questions fréquentes</h2><p>Autre question ? Appelez le <a href="tel:${TEL_INT}">${TEL}</a>.</p></div>
      <div class="faq">${p.faq.map(([q, r], i) => `<details${i === 0 ? ' open' : ''}><summary>${esc(remplir(q))}</summary><p>${esc(remplir(r))}</p></details>`).join('')}</div>
    </div>
  </section>
  ${finale('Un besoin ? On s’en occupe.', devis)}
</main>`;
  const ldSvc = { '@context': 'https://schema.org', '@type': 'Service', name: p.h1, serviceType: s0.nom, provider: { '@id': SITE + '#ilotech' }, url: SITE + p.slug + '.html',
    areaServed: [{ '@type': 'AdministrativeArea', name: 'Martinique' }, ...(p.distance ? ['Guadeloupe', 'Guyane', 'Saint-Martin', 'Saint-Barthélemy'].map(n => ({ '@type': 'AdministrativeArea', name: n })) : [])],
    offers: { '@type': 'Offer', priceCurrency: 'EUR', price: String(s0.base), description: 'Prix de départ, ' + CONFIG.mentionPrix } };
  return ecrire(p.slug + '.html', { url: p.slug + '.html', titre: remplir(p.titre), desc: remplir(p.desc), ld: [ldSvc, filLd(ariane), faqLd(p.faq)], corps });
};
PAGES.forEach(pageService);
console.log(PAGES.length + ' pages de service');

// ---------- pages de domaine ----------
const DOMAINES = {
  depannage: { titre: 'Dépannage et réparation informatique en Martinique | IloTech', h1: 'Dépannage et réparation',
    chapo: 'Ordinateur, téléphone, tablette, virus, fichiers perdus : on répare chez vous, dans nos agences de Ducos et du Robert, ou à distance.', repa: 'iphone,samsung,android,tablette,portable,mac,fixe' },
  installation: { titre: 'Installation Starlink, Wi-Fi, caméras et domotique en Martinique | IloTech', h1: 'Installation',
    chapo: 'Starlink, Wi-Fi dans toute la maison, caméras, alarme, TV, onduleur : posé, réglé et expliqué, à prix annoncé.' },
  gaming: { titre: 'Gaming en Martinique : consoles, PC gamer, rétro | IloTech', h1: 'Gaming',
    chapo: 'Entretien et réparation de consoles, consoles rétro, PC gamer monté et réglé sur mesure : le jeu sans mauvaise surprise.' },
  donnees: { titre: 'Virus, fichiers perdus, sauvegarde et sécurité en Martinique | IloTech', h1: 'Données et sécurité',
    chapo: 'Virus, compte piraté, arnaque, fichiers perdus, sauvegarde : on nettoie, on récupère et on protège, chez vous ou à distance.' },
  cameras: { titre: 'Caméras, alarme et maison connectée en Martinique | IloTech', h1: 'Caméras et alarmes',
    chapo: 'Vidéosurveillance, alarme, accès, domotique et gîtes connectés : posés, réglés et expliqués, à prix annoncé.' },
  drone: { titre: 'Drone, photo et vidéo immobilière en Martinique | IloTech', h1: 'Drone et photo',
    chapo: 'Vues aériennes, photos et vidéos pour vendre ou louer un bien, promouvoir une activité ou garder un souvenir.' },
  formation: { titre: 'Cours d’informatique et formations en Martinique | IloTech', h1: 'Formation et accompagnement',
    chapo: 'Cours à domicile à votre rythme, suivi des seniors, formation des équipes aux arnaques et aux bons réflexes.' },
  entreprises: { titre: 'Informatique pour entreprises en Martinique : maintenance, réseau, cybersécurité | IloTech', h1: 'Entreprises',
    chapo: 'Un seul interlocuteur pour le parc informatique, le réseau, la caisse, la cybersécurité et la facture électronique.' },
};
Object.entries(DOMAINES).forEach(([id, d]) => {
  const ids = idsDomaine(id), pole = { svc: ids }, ariane = [[d.h1]];
  const pagesLiees = PAGES.filter(p => ids.includes(p.services[0]));
  const corps = `<main id="contenu">
  <section class="sp-ouv">
    <div class="cadre">
      ${fil(ariane)}
      <div class="dom-tete"><h1>${esc(d.h1)}</h1><p class="chapo">${esc(d.chapo)}</p>
        <div class="actions"><a class="bt bt-plein" href="/devis.html" data-mesure="Devis (domaine)">Demander un devis ${ico('fleche')}</a><a class="bt bt-wa" href="${esc(WA)}" target="_blank" rel="noopener">${ico('wa')} WhatsApp</a></div></div>
    </div>
  </section>
  <section class="bloc sel-bloc" aria-label="Choisir vos services"><div class="cadre">${selecteurHtml({ domaine: id, large: true, titre: 'Choisissez vos services', repli: ids.map(x => `<li><a href="${lienSvc(x)}"><span>${esc(S(x).nom)}<small>${esc(S(x).desc || '')}</small></span><span class="px">${prixTxt(S(x))}</span></a></li>`).join('') })}</div></section>
  ${d.repa ? `<section class="bloc bloc-blanc"><div class="cadre">${blocRepa(d.repa, 'Réparer un appareil', 'Choisissez l’appareil, le modèle et la panne : le prix de la main-d’œuvre s’affiche tout de suite.')}${repaDonnees}</div></section>` : ''}
  <section class="bloc${d.repa ? '' : ' bloc-blanc'}" aria-labelledby="listeTitre">
    <div class="cadre">
      <div class="tete"><h2 id="listeTitre">Tous nos services</h2><p>${pole.svc.length} services, prix de départ affichés. ${esc(CONFIG.mentionPrix)}.</p></div>
      <table class="table table-svc"><tbody>${lignesSvc(pole.svc)}</tbody></table>
    </div>
  </section>
  ${pagesLiees.length ? `<section class="bloc${d.repa ? ' bloc-blanc' : ''}" aria-labelledby="guidesTitre"><div class="cadre">
      <div class="tete"><h2 id="guidesTitre">En détail</h2><p>Comment on travaille, exemples et questions fréquentes.</p></div>
      <ul class="liens-detail">${pagesLiees.map(p => `<li><a href="/${p.slug}.html"><span>${esc(p.h1)}</span>${ico('fleche')}</a></li>`).join('')}</ul>
    </div></section>` : ''}
  ${finale('Pas sûr de ce qu’il vous faut ?', '/devis.html')}
</main>`;
  const fichier = CATALOGUE.find(x => x.id === id).lien.slice(1);
  ecrire(fichier, { url: fichier, titre: d.titre, desc: d.chapo, ld: [filLd(ariane)], corps });
});
console.log(Object.keys(DOMAINES).length + ' pages de domaine');

// ---------- accueil ----------
const ACCUEIL = `<main id="contenu">
  <section class="ouv">
    <div class="cadre">
      <div class="ouv-titre">
        <p class="sur">Ducos · Le Robert · toute la Martinique</p>
        <h1>Votre technicien informatique <em>en Martinique</em>.</h1>
      </div>
      ${selecteurHtml({ domaine: 'depannage', titre: 'Que voulez-vous faire ?', repli: SOUCIS.map(([t, h]) => `<li><a href="${h.startsWith('/') ? h : '/' + h}" data-mesure="Souci : ${esc(t).slice(0, 30)}"><span>${esc(t)}</span>${ico('fleche')}</a></li>`).join('') })}
      <div class="ouv-suite">
        <p class="chapo">Dépannage, installation de Starlink, du Wi-Fi et des caméras, cours à domicile, maintenance des entreprises. On vient chez vous, vous passez en agence ou on règle ça à distance. Le prix est annoncé avant l’intervention.</p>
        <div class="actions">
          <a class="bt bt-plein" href="devis.html" data-mesure="Devis (ouverture)">Demander un devis gratuit ${ico('fleche')}</a>
          <a class="bt bt-wa" href="${esc(WA)}" target="_blank" rel="noopener" data-mesure="WhatsApp (ouverture)">${ico('wa')} WhatsApp</a>
        </div>
        <ul class="garanties">
          <li>${ico('ok')} Devis gratuit, sans engagement</li>
          <li>${ico('ok')} Rendez-vous dès le lendemain</li>
          <li>${ico('ok')} Dépannage dès ${eur(S('repair').base)}</li>
        </ul>
        <p class="dispo" id="dispo" data-horaires='${esc(JSON.stringify(HORAIRES))}'><i></i><span>${horaires.replace('<br>', ' · ')}</span></p>
      </div>
    </div>
  </section>

  <section class="bloc bloc-blanc" id="poles" aria-labelledby="polesTitre">
    <div class="cadre">
      <div class="tete">
        <h2 id="polesTitre">Ce que nous faisons pour vous</h2>
        <p>Particuliers, commerces et entreprises : un seul interlocuteur pour l’informatique, Internet, la sécurité et le numérique.</p>
      </div>
      <div class="poles">
        ${POLES.map((p, i) => `<article class="pole">
          <span class="num">${String(i + 1).padStart(2, '0')}</span>
          <h3><a href="${p.lien}">${esc(p.nom)}</a></h3>
          <p>${esc(p.txt)}</p>
          <ul>${p.ex.map(e => `<li>${esc(e)}</li>`).join('')}</ul>
          <p class="prix"><span>${p.prix ? `dès <b>${eur(p.prix)}</b>` : 'Commande en ligne'}</span><span>${p.suite || 'En savoir plus'} →</span></p>
        </article>`).join('\n        ')}
      </div>
    </div>
  </section>

  <section class="bloc" aria-labelledby="etapesTitre">
    <div class="cadre">
      <div class="tete">
        <h2 id="etapesTitre">Comment ça se passe</h2>
        <p>Pas de surprise sur la facture : vous validez le prix avant que l’on commence.</p>
      </div>
      <ol class="etapes">
        <li><h3>Vous nous dites ce qui ne va pas</h3><p>En ligne en deux minutes, par téléphone ou sur WhatsApp. Une photo aide souvent.</p></li>
        <li><h3>Vous recevez le prix</h3><p>Main-d’œuvre, matériel et déplacement, ligne par ligne. Gratuit et sans engagement.</p></li>
        <li><h3>On intervient</h3><p>Chez vous, dans l’une de nos agences ou à distance, au créneau que vous avez choisi.</p></li>
        <li><h3>Vous gardez le suivi</h3><p>Facture, garantie et historique dans votre espace client. On reste joignables après.</p></li>
      </ol>
    </div>
  </section>

  <section class="bloc bloc-blanc" id="tarifs" aria-labelledby="tarifsTitre">
    <div class="cadre">
      <div class="tete">
        <h2 id="tarifsTitre">Des prix clairs, affichés</h2>
        <p>Les tarifs de départ de nos interventions les plus demandées. Le détail de chaque service est sur la page <a href="services.html">Services et tarifs</a>.</p>
      </div>
      <div class="tarifs">
        <div>
          <table class="table"><caption>Tarifs de départ</caption><tbody>${TARIFS.map(ligneTarif).join('')}</tbody></table>
          <p class="note">${esc(CONFIG.mentionPrix)}. Prix de main-d’œuvre ; matériel en plus s’il y en a, toujours indiqué sur le devis.</p>
        </div>
        <div class="encart">
          <h3>Frais de déplacement</h3>
          <table class="table"><tbody>${Object.entries(ZONES).map(([k, z]) => `<tr><th scope="row">${esc(k === 'agence' ? 'Communes des agences' : 'Zone ' + z.nom)}<small>${esc(ZONE_TXT[k])}</small></th><td>${z.prix ? `<b>${eur(z.prix)}</b>` : '<b>Offert</b>'}</td></tr>`).join('')}</tbody></table>
          <p>Aller-retour, une fois par intervention. Rien à payer si vous venez en agence ou si on vous aide à distance.</p>
        </div>
      </div>
    </div>
  </section>

  <section class="bloc" id="agences" aria-labelledby="agencesTitre">
    <div class="cadre">
      <div class="tete">
        <h2 id="agencesTitre">Deux agences, toute l’île</h2>
        <p>Déposez votre appareil, venez chercher votre commande ou prenez rendez-vous pour une intervention à domicile.</p>
      </div>
      <div class="agences">
        ${Object.values(AGENCES).map(a => `<div class="agence"><h3>${esc(a.nom)}</h3><p class="zone">${esc(a.detail)}</p><dl><dt>Horaires</dt><dd>${horaires}</dd><dt>Téléphone</dt><dd><a href="tel:${TEL_INT}">${esc(a.tel)}</a></dd></dl></div>`).join('')}
        <div class="agence"><h3>À distance</h3><p class="zone">Partout, sans déplacement</p><dl><dt>Comment</dt><dd>Un lien de télé-assistance sécurisé, vous voyez tout ce que l’on fait.</dd><dt>Email</dt><dd><a href="mailto:${esc(CONFIG.email)}">${esc(CONFIG.email)}</a></dd></dl></div>
      </div>
    </div>
  </section>

  <section class="bloc bloc-blanc" aria-labelledby="faqTitre">
    <div class="cadre">
      <div class="tete"><h2 id="faqTitre">Questions fréquentes</h2><p>Vous ne trouvez pas votre réponse ? Appelez le <a href="tel:${TEL_INT}">${TEL}</a>.</p></div>
      <div class="faq">${FAQ.map(([q, r], i) => `<details${i === 0 ? ' open' : ''}><summary>${esc(q)}</summary><p>${r}</p></details>`).join('')}</div>
    </div>
  </section>

  <section class="final" aria-labelledby="finalTitre">
    <div class="cadre">
      <div><h2 id="finalTitre">Un souci, un projet ? Parlons-en.</h2><p>Du lundi au samedi, par téléphone, WhatsApp ou en ligne.</p></div>
      <div class="actions">
        <a class="bt bt-plein" href="devis.html" data-mesure="Devis (bas)">Demander un devis ${ico('fleche')}</a>
        <a class="bt bt-ligne" href="tel:${TEL_INT}">${ico('tel')} ${TEL}</a>
      </div>
    </div>
  </section>
</main>`;
console.log('index.html', ecrire('index.html', { url: '', titre: 'IloTech | Dépannage informatique, Starlink et Wi-Fi en Martinique',
  desc: `Dépannage informatique dès ${eur(S('repair').base)}, Starlink, Wi-Fi, caméras, cours et entreprises en Martinique. Agences à Ducos et au Robert, prix annoncé avant l’intervention.`,
  ogTitre: 'IloTech, votre technicien informatique en Martinique', ogDesc: 'Dépannage, installation Starlink, Wi-Fi et caméras, formation, entreprises. Agences à Ducos et au Robert.',
  ld: [ldSite, ldBusiness, ldFaq], corps: ACCUEIL }), 'octets');

// ---------- devis et rendez-vous : l'ancien configurateur (app.js) dans le gabarit commun ----------
{
  const vDe = f => (fs.readFileSync(path.join(dir, f), 'utf8').length % 9973) + 1;   // version : change avec le fichier
  const corpsDevis = fs.readFileSync(path.join(dir, '..', '..', 'source', 'site', 'devis-corps.html'), 'utf8');
  const caches = '<div hidden><span id="openStatus"></span><div id="headContact"></div></div>';   // écrits par app.js (ancien en-tête)
  const scripts = ['data.js', 'outils.js', 'scenes.js', 'pages-seo.js', 'app.js'].map(f => `<script src="/${f}?v=${vDe(f)}" defer></script>`).join('\n');
  ecrire('devis.html', { url: 'devis.html', titre: 'Devis gratuit et rendez-vous en ligne | IloTech Martinique',
    desc: 'Choisissez votre intervention, voyez le prix tout de suite et réservez un créneau à Ducos, au Robert, chez vous ou à distance. Devis gratuit, sans engagement.',
    csp: "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' https://mocntvrlwdndyuiwrxen.supabase.co https://script.google.com https://script.googleusercontent.com https://formsubmit.co; form-action 'self' https://formsubmit.co; object-src 'none'; base-uri 'self'; upgrade-insecure-requests",
    cssAvant: ['/style.css?v=' + vDe('style.css')], css: '/devis-clair.css?v=' + vDe('devis-clair.css'),
    corps: caches + '\n' + corpsDevis + '\n' + scripts });
  console.log('devis.html');
}

console.log('site.css?v=' + V);

// Outils du gabarit, réutilisés par les générateurs des autres pages (generer-site-pages.js, generer-site-applis.js).
// Attention : require('./generer-site.js') régénère aussi l'accueil, le devis et les pages de service (rapide, sans effet de bord).
module.exports = { dir, ecrire, tete, ENTETE, PIED, CSP, esc, eur, ico, P, S, SITE, TEL, TEL_INT, WA, CONFIG, SERVICES, ENTREPRISE, AGENCES, ZONES, HORAIRES,
  fil, filLd, faqLd, remplir, finale, prixTxt, lignesSvc, lienSvc, CHOIX_POLES, POLE_PAGE, V };
