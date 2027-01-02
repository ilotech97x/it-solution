/* Génère la page d'accueil (index.html) d'ilo-tech.com — refonte du 05/12/2026.
   HTML statique, lisible par Google sans JavaScript ; prix, zones, agences et horaires lus dans data.js (source unique).
   Devis et rendez-vous : panier unique (panier.html, panier.js) ; devis.html renvoie vers le panier.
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

// ---------- les 7 univers (catalogue.js, plan du site v3) ----------
const { INTENTIONS, CATEGORIES, PACKS, PACKS_ANCIENS, PALIERS, TYPES, CONTACT_PREF, CRENEAUX, DELAIS, SUIVI } = vm.runInContext('({ INTENTIONS, CATEGORIES, PACKS, PACKS_ANCIENS, PALIERS, TYPES, CONTACT_PREF, CRENEAUX, DELAIS, SUIVI })', ctx);
PALIERS.forEach(p => { p.svc.forEach(ref => { const [id, op] = ref.split(':'), px = S(id).base + (op ? S(id).options.find(o => o[0] === op)[2] : 0); if (px !== p.prix) throw new Error(`data.js : ${ref} coûte ${px} € mais il est affiché à ${p.prix} € (PALIERS)`); }); p.ex.forEach(([n, s]) => { if (!p.svc.some(x => x === s || x === s.split(':')[0])) throw new Error('PALIERS : ' + n); }); });
const { CATALOGUE } = require('./catalogue.js');
const CHOIX_POLES = CATALOGUE.map(d => ({ id: d.id, nom: d.nom, ico: d.ico, svc: [...new Set(d.sous.flatMap(x => x.svc))] }));
const POLE_PAGE = Object.fromEntries(CATALOGUE.map(d => [d.id, d.lien]));
const lienSvc = id => '/panier.html?svc=' + id;   // « Choisir » : le service va dans le panier unique, qui s'ouvre
{ // chaque service publié est rangé dans UN SEUL univers
  const bientot = new Set(CATEGORIES.filter(c => c.bientot).flatMap(c => c.services));
  const vus = {};
  CHOIX_POLES.forEach(p => p.svc.forEach(id => { if (vus[id]) throw new Error('catalogue.js : ' + id + ' rangé dans deux univers (' + vus[id] + ', ' + p.id + ')'); vus[id] = p.id; }));
  const oublies = SERVICES.filter(x => !vus[x.id] && !bientot.has(x.id)).map(x => x.id);
  if (oublies.length) throw new Error('catalogue.js : services publiés non rangés : ' + oublies.join(', '));
}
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
  // plan du site v3 : énergie, navigation d'appli
  eclair: '<path d="M13 3L5.5 13.5H12L11 21l7.5-10.5H12z"/>',
  soleil: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
  prise: '<path d="M8 3.5v4M16 3.5v4M6 7.5h12v3a6 6 0 0 1-12 0z"/><path d="M12 16.5V21"/>',
  retour: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  grille: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
  liste: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><path d="M4 6.5l1 1 2-2M4 12l1 1 2-2M4 17.5l1 1 2-2"/>',
  fermer: '<path d="M6 6l12 12M18 6L6 18"/>',
  horloge: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  chevron: '<path d="M7 10l5 5 5-5"/>',
  lune: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>',
  profil: '<circle cx="12" cy="8.2" r="3.7"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>',
  sac: '<path d="M5.5 8h13l1.2 12H4.3z"/><path d="M9 8V6.2a3 3 0 0 1 6 0V8"/>',
};
Object.assign(P, PICTO);

// ---------- tarifs repères ----------
const TARIFS = [
  ['starlink', 'Installation Starlink', 'main-d’œuvre, kit en plus'],
  ['camera', 'Vidéosurveillance', 'caméras posées et réglées'],
  ['demarches', 'Démarches en ligne', 'CAF, impôts, Ameli : une heure avec vous'],
  ['seniors', 'Accompagnement seniors', 'une visite par mois à domicile'],
  ['maintenance', 'Maintenance entreprise', 'assistance et entretien du parc'],
  ['siteweb', 'Site internet', 'page unique, vitrine ou boutique'],
];
const ligneTarif = ([id, nom, sous]) => { const s = S(id); return `<tr><th scope="row">${esc(nom)}<small>${esc(sous)}</small></th><td>${s.fixe ? '' : 'dès '}<b>${eur(s.base)}</b>${s.mensuel ? '/mois' : ''}</td></tr>`; };

// ---------- zones ----------
const communesDe = z => COMMUNES.filter(c => c[1] === z).map(c => c[0]);
const ZONE_TXT = Object.fromEntries(Object.keys(ZONES).map(z => [z, communesDe(z).join(', ')]));
const DEPL = Object.values(ZONES).map(z => z.prix), H = CONFIG.heure;
const HEURE_TXT = `${eur(H.premiere)} la première heure, puis ${eur(H.quart)} par quart d’heure`;

// ---------- horaires ----------
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const hh = h => h + ' h';
const horaires = (() => { const sem = HORAIRES[1], sam = HORAIRES[6]; return `Lundi au vendredi, ${hh(sem[0])} – ${hh(sem[1])}` + (sam ? `<br>Samedi, ${hh(sam[0])} – ${hh(sam[1])}` : ''); })();

// ---------- questions ----------
const FAQ = [
  ['Combien coûte un dépannage ?', `En agence, prix fixe : ${eur(S('repair').base)} pour un ordinateur, quel que soit le souci, ${eur(S('mobile').base)} pour un téléphone ou une imprimante. Chez vous, au temps passé : ${HEURE_TXT}, plus le déplacement selon votre commune (de ${Math.min(...DEPL)} à ${Math.max(...DEPL)} €). Une pièce à remplacer s’ajoute, avec votre accord. Le prix vous est annoncé avant l’intervention, jamais après.`],
  ['Et si c’est plus long que prévu chez moi ?', `On vous le dit avant de continuer, jamais après. Vous choisissez : on continue au quart d’heure, ou on emporte l’ordinateur en agence et vous payez le prix fixe de l’agence, plus le déplacement.`],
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

// ---------- gabarit commun à toutes les pages du site ----------
const APPLIS = [['Woolib', 'https://woolib.ilo-tech.com/', 'repas, courses, colis'], ['Sousou', 'https://sousou.ilo-tech.com/', 'tontine entre proches'], ['Kaz An Nou', 'https://immo.ilo-tech.com/', 'logements et gîtes'],
  ['EventPass', '/pass/', 'sorties et billets'], ['NEXORA', '/nexora/', 'gestion pour entreprises'], ['Travay', '/emploi/', 'offres d’emploi'], ['Actu Outre-mer', '/actu/', 'l’info de votre île'], ['Karibazar', '/tropik/', 'annonces et boutiques'], ['Karimaison', '/lakaynou/', 'services à domicile']];
const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://mocntvrlwdndyuiwrxen.supabase.co; object-src 'none'; base-uri 'self'; form-action 'self'; upgrade-insecure-requests";
const CSP_ENVOI = CSP.replace("connect-src 'self'", "connect-src 'self' https://script.google.com https://script.googleusercontent.com https://formsubmit.co");
const tete = o => `<!doctype html>
<html lang="fr" data-app="site" data-gabarit="site" data-theme="light" class="page-claire"${o.clairSeul ? ' data-clair-seul' : ''}>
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
  <meta name="theme-color" content="#f5f3ee" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#0f141b" media="(prefers-color-scheme: dark)">
  <link rel="icon" type="image/png" href="/img/favicon.png">
  <link rel="apple-touch-icon" href="/img/apple-touch-icon.png">
  <link rel="manifest" href="${o.manifeste || '/manifest.webmanifest'}">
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
// En-tête d'appli : logo (ou, sur téléphone, flèche Retour + titre de la page), 7 univers en menu sur ordinateur,
// Rechercher, Contact, Panier (pastille), Prendre rendez-vous. o.court : titre court ; o.parent : page où revient la flèche.
const entete = o => {
  const interieur = o.url !== '' && o.url !== undefined;
  const court = o.court || String(o.titre || '').split(/ [|—–] /)[0].split(' : ')[0];
  return `<a class="passer" href="#contenu">Aller au contenu</a>
<header class="ent${interieur ? ' ent-int' : ''}" id="ent">
  <div class="cadre">
    ${interieur ? `<a class="ent-retour" href="${o.parent || '/'}" data-retour aria-label="Retour">${ico('retour')}</a>` : ''}
    ${logo}
    ${interieur ? `<p class="ent-titre">${esc(court)}</p>` : ''}
    <div class="ent-act">
      <button class="ent-services" type="button" aria-expanded="false" aria-controls="menuUnivers">${ico('grille')}<span>Services</span>${ico('chevron')}</button>
      <a class="ent-ico ent-loupe" href="/#recherche" aria-label="Rechercher un service">${ico('loupe')}</a>
      <button class="ent-ico ent-theme" type="button" data-theme-bascule aria-label="Passer en mode nuit">${ico('lune')}${ico('soleil')}</button>
      <button class="ent-ico ent-contact" type="button" data-contact aria-label="Nous contacter">${ico('tel')}</button>
      <a class="ent-ico ent-profil" href="/espace-client.html" aria-label="Mon espace client : mes demandes et mes factures" title="Mon espace client"${o.url === 'espace-client.html' ? ' aria-current="page"' : ''}>${ico('profil')}</a>
      <a class="bt bt-plein bt-petit ent-rdv" href="/panier.html?kind=rdv" data-mesure="Rendez-vous (en-tête)">Prendre rendez-vous</a>
    </div>
  </div>
  <nav class="menu-univers" id="menuUnivers" aria-label="Nos services" hidden>
    <div class="cadre">
      <ul>${CATALOGUE.map(d => `<li><a href="${d.lien}"${o.univers === d.id ? ' aria-current="page"' : ''}>${ico(d.ico)}<span><b>${esc(d.nom)}</b><small>${esc(d.accroche)}</small></span></a></li>`).join('')}</ul>
      <p><a href="/services.html">Tous les services et tarifs</a> · <a href="/boutique.html">Boutique</a> · <a href="/panier.html">Mon panier</a> · <a href="/espace-client.html">Mes demandes</a></p>
    </div>
  </nav>
</header>`;
};
const ENTETE = entete({ url: '' });
// Barre du bas (téléphone et appli installée) : Accueil · Rechercher · Panier · Mes demandes · Contact ; feuille Contact.
const ONGLETS = [['accueil', '/', 'maison', 'Accueil'], ['boutique', '/boutique.html', 'sac', 'Boutique'], ['recherche', '/#recherche', 'loupe', 'Rechercher'], ['panier', '/panier.html', 'panier', 'Panier']];   // 15/12 : Boutique entre dans la barre ; « Mes demandes » passe dans l'en-tête (bouton profil). « Services » reste le menu déroulant du haut
const barreApp = onglet => `<nav class="barre-app" aria-label="Navigation principale">
  ${ONGLETS.map(([id, h, i, t]) => `<a href="${h}" data-onglet="${id}"${onglet === id ? ' aria-current="page"' : ''}>${ico(i)}<span>${t}</span>${id === 'panier' ? '<b class="pastille" data-pastille hidden></b>' : ''}</a>`).join('\n  ')}
  <button type="button" data-contact>${ico('tel')}<span>Contact</span></button>
</nav>
<dialog class="feuille" id="contactFeuille" aria-labelledby="contactTitre">
  <div class="feuille-tete"><h2 id="contactTitre">Nous contacter</h2><button type="button" class="feuille-fermer" data-fermer aria-label="Fermer">${ico('fermer')}</button></div>
  <div class="feuille-act">
    <a class="bt bt-plein" href="tel:${TEL_INT}" data-mesure="Contact : appel">${ico('tel')} Appeler le ${TEL}</a>
    <a class="bt bt-wa" href="${esc(WA)}" target="_blank" rel="noopener" data-mesure="Contact : WhatsApp">${ico('wa')} Écrire sur WhatsApp</a>
  </div>
  <ul class="feuille-agences">${Object.values(AGENCES).map(a => `<li><b>Agence ${esc(a.nom)}</b><small>${esc(a.detail)}</small></li>`).join('')}<li><b>À distance</b><small>Partout, sans déplacement</small></li></ul>
  <p class="feuille-horaires">${ico('horloge')}<span>${horaires}</span></p>
  <p class="feuille-mail"><a href="mailto:${esc(CONFIG.email)}">${esc(CONFIG.email)}</a></p>
</dialog>`;
const pied = o => `<footer class="pied2">
  <div class="cadre">
    <div class="pied2-grille">
      <div>
        ${logo}
        <p>Informatique, Internet et numérique pour les particuliers et les entreprises de Martinique.</p>
        ${RES.length ? `<div class="reseaux2">${RES.map(([k, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener me" aria-label="IloTech sur ${k}">${ico(k)}</a>`).join('')}</div>` : ''}
      </div>
      <nav aria-label="Univers"><h2>Nos services</h2><ul>
        ${CATALOGUE.map(d => `<li><a href="${d.lien}">${esc(d.nom)}</a></li>`).join('\n        ')}
        <li><a href="/services.html">Tous les services et tarifs</a></li>
      </ul></nav>
      <nav aria-label="IloTech"><h2>IloTech</h2><ul>
        <li><a href="/panier.html">Mon panier</a></li>
        <li><a href="/espace-client.html">Mes demandes</a></li>
        <li><a href="/digital/">Nos réalisations Digital</a></li>
        <li><a href="/commerces.html">Pour les commerces</a></li>
        <li><a href="/conseils.html">Conseils et guides</a></li>
        <li><a href="/outils-gratuits.html">Outils gratuits</a></li>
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
${barreApp(o.onglet)}
<script src="/config.js?v=1" defer></script>
<script src="/mesure.js?v=2" defer></script>
<script src="/appli.js?v=2" defer></script>${(o.jsFin || []).map(h => `\n<script src="${h}" defer></script>`).join('')}
</body>
</html>
`;
const PIED = pied({});
// onglet actif de la barre du bas, d'après l'adresse
const PAGES_SERVICES = new Set(['services.html', ...CATALOGUE.map(d => d.lien.slice(1))]);
const ongletDe = o => o.onglet || (o.url === '' ? 'accueil' : o.url === 'panier.html' ? 'panier' : o.url === 'boutique.html' ? 'boutique' : o.url === 'espace-client.html' ? 'demandes' : PAGES_SERVICES.has(o.url) || o.service ? 'services' : '');
const ecrire = (fichier, o) => { o.onglet = ongletDe(o); const html = tete(o) + entete(o) + '\n\n' + o.corps + '\n\n' + pied(o); fs.writeFileSync(path.join(dir, fichier), html); return html.length; };



// =====================================================================================================
// Réparation : appareil → modèle → panne → prix (données : appareils.js ; prix = service + option, comme le devis)
// =====================================================================================================
const { REPARATION } = require('./appareils.js');
const { PAGES } = require('./contenu-pages.js');
const REPA = { appareils: REPARATION.appareils, pannes: Object.fromEntries(Object.entries(REPARATION.pannes).map(([g, l]) => [g, l.map(([id, nom, sv, opt, piece]) => {
  const s = S(sv), o = opt ? s.options.find(x => x[0] === opt) : null;
  return [id, nom, s.base + (o ? o[2] : 0), piece, '/panier.html?svc=' + sv + (opt ? '&opt=' + opt : '')];
})])), wa: 'https://wa.me/' + TEL_INT.slice(1) };
REPA.svc = {};   // services visés par les pannes (nom, prix de base, options utilisées) : de quoi remplir le panier sans le catalogue
Object.entries(REPARATION.pannes).forEach(([g, l]) => l.forEach(([id, nom, sv, opt]) => {
  const s = S(sv), e = REPA.svc[sv] || (REPA.svc[sv] = Object.assign({ n: s.nom, b: s.base, o: [] }, s.fixe ? { f: 1 } : {}, s.gr ? { g: s.gr } : {}));
  const o = opt && s.options.find(x => x[0] === opt); if (o && !e.o.some(x => x[0] === opt)) e.o.push([o[0], o[1], o[2]]);
}));
const repaDonnees = `<script type="application/json" id="repaDonnees">${JSON.stringify(REPA).replace(/</g, '\\u003c')}</script>`;
const blocRepa = (groupes, titre, sous) => `<div class="repa" data-groupes="${groupes}">
        <div class="repa-tete"><h2>${esc(titre)}</h2><p>${esc(sous)}</p></div>
        <div class="repa-zone" aria-live="polite"><p class="repa-sansjs">Ajoutez la <a href="/panier.html?svc=mobile">réparation à votre panier</a> ou appelez le <a href="tel:${TEL_INT}">${TEL}</a>.</p></div>
      </div>`;

// =====================================================================================================
// Sélecteur par catégorie et panier unique (catalogue.js → JSON embarqué, lu par site.js)
// =====================================================================================================
const { PAGES: PAGES_SEL } = require('./contenu-pages.js');
const DANS_CATALOGUE = new Set(CATALOGUE.flatMap(d => d.sous.flatMap(x => [...x.svc, ...(x.voir || [])])));
const inconnus = [...DANS_CATALOGUE].filter(id => !SERVICES.some(x => x.id === id));
if (inconnus.length) throw new Error('catalogue.js : services inconnus : ' + inconnus.join(', '));
const REPA_GROUPES = { mobile: 'iphone,samsung,android,tablette', hwportable: 'portable,mac', hwfixe: 'fixe' };
const univDe = id => (CATALOGUE.find(d => d.sous.some(x => x.svc.includes(id))) || {}).id;
// ---------- images des services et des pages (img/photos, toutes marquées « Illustration ») ----------
// PH_SVC : une image par service (miniature des cartes) ; PH_PAGE : l'image d'en-tête de chaque page de service (une version 410 px existe)
const PH_SVC = { repair: 'reparation', boost: 'svc-boost', upgrade: 'svc-gamer', hwfixe: 'svc-hwfixe', hwportable: 'svc-hwportable', antivirus: 'cyber', comptes: 'svc-comptes', sauvegarde: 'cloud', recup: 'svc-recup', stockage: 'svc-stockage',
  recyclage: 'install', install: 'install', printer: 'svc-printer', ups: 'reseau', console: 'gaming', emulation: 'svc-emulation', gamer: 'gaming', camera: 'camera', alarme: 'svc-alarme', domotique: 'domo',
  multimedia: 'multimedia', starlink: 'starlink-carre', network: 'wifi', cours: 'securite', demarches: 'seniors', abonnement: 'svc-abonnement', mobile: 'mobile', siteweb: 'web', appmobile: 'appli',
  maintweb: 'svc-maintweb', sitepirate: 'svc-sitepirate', cyberexpress: 'cyber', cyber: 'svc-cyber', drone: 'drone', impression3d: 'prog', immobilier: 'immo', devsurmesure: 'prog', iapro: 'ia',
  marketing: 'reseaux', reseaux: 'svc-reseaux', contenuia: 'svc-contenuia', reseaupro: 'reseau', cloudpro: 'cloud', pos: 'caisse', maintenance: 'pro', cyclone: 'donnees', telephonie: 'pro',
  efacture: 'caisse', erp: 'pro', rgpd: 'donnees', seniors: 'seniors', formation: 'cyber', locsaison: 'immo', reconditionne: 'mobile', locationpc: 'pro', conseil: 'pro', dsi: 'pro', data: 'donnees', energie: 'install' };
const PH_PAGE = { 'installation-starlink-martinique': 'starlink-carre', 'depannage-informatique-martinique': 'reparation', 'reparation-ordinateur-portable-martinique': 'install', 'virus-arnaque-compte-pirate-martinique': 'securite',
  'recuperation-donnees-sauvegarde-martinique': 'donnees', 'reparation-telephone-tablette-martinique': 'mobile', 'installation-wifi-internet-martinique': 'wifi', 'installation-camera-surveillance-martinique': 'camera',
  'domotique-maison-connectee-martinique': 'domo', 'onduleur-coupure-courant-martinique': 'reseau', 'plan-cyclone-continuite-informatique-martinique': 'donnees', 'facturation-electronique-martinique': 'caisse',
  'accompagnement-numerique-seniors-domicile-martinique': 'seniors', 'location-saisonniere-connectee-martinique': 'immo', 'formation-cybersecurite-salaries-martinique': 'cyber', 'conseil-informatique-dsi-externalise-martinique': 'pro',
  'suivi-consommation-electrique-climatisation-martinique': 'appli', 'cours-informatique-seniors-martinique': 'securite', 'intelligence-artificielle-ia-martinique': 'ia', 'creation-site-internet-martinique': 'web',
  'application-mobile-martinique': 'appli', 'marketing-digital-reseaux-sociaux-martinique': 'reseaux', 'maintenance-informatique-entreprise-martinique': 'pro', 'cybersecurite-entreprise-martinique': 'cyber',
  'caisse-enregistreuse-martinique': 'caisse', 'drone-photo-video-martinique': 'drone', 'pc-gamer-console-martinique': 'gaming', 'installation-tv-box-martinique': 'multimedia',
  'assistant-ia-chatbot-entreprise-martinique': 'prog', 'starlink-gite-entreprise-bateau-martinique': 'drone', 'agence-reseaux-sociaux-contenu-ia-martinique': 'studio', 'automatisation-entreprise-ia-martinique': 'cloud',
  'photo-video-immobilier-martinique': 'immo', 'creation-site-internet-guadeloupe-guyane': 'prog', 'facturation-electronique-guadeloupe-guyane': 'caisse' };
const PH_ALT = { appli: 'Une main tient un téléphone qui affiche une application', caisse: 'Commerçante devant sa caisse enregistreuse tactile', camera: 'Caméra de surveillance sur une façade fleurie', cloud: 'Équipe en visioconférence autour d’un ordinateur',
  cyber: 'Technicienne devant un écran de sécurité informatique', domo: 'Femme qui pilote sa maison depuis son téléphone', donnees: 'Technicien qui sauvegarde des données sur un disque externe', drone: 'Vue aérienne d’une baie de Martinique',
  gaming: 'Joueur avec un casque devant un PC gamer', ia: 'Femme qui travaille avec un ordinateur portable et un téléphone', immo: 'Photographe et son trépied dans un salon qui donne sur la mer', install: 'Technicien qui installe un ordinateur et une imprimante',
  mobile: 'Smartphone ouvert pendant une réparation', multimedia: 'Technicien qui installe la télévision et le son d’un salon', pro: 'Deux collègues devant des écrans de bureau', prog: 'Développeur devant des écrans de code',
  reparation: 'Technicien qui répare un ordinateur portable', reseau: 'Technicien qui câble une baie réseau', reseaux: 'Créatrice de contenu avec une perche à selfie et un ordinateur', securite: 'Technicien et cliente devant un ordinateur protégé',
  seniors: 'Technicien qui aide une dame âgée avec une tablette', 'starlink-carre': 'Installateur qui pose une antenne Starlink sur un toit', studio: 'Studio de montage vidéo', web: 'Commerçante qui gère sa boutique en ligne depuis son ordinateur',
  wifi: 'Technicien qui fixe une borne Wi-Fi au mur' };
for (const [k, b] of [...Object.entries(PH_SVC), ...Object.entries(PH_PAGE)]) if (!fs.existsSync(path.join(dir, 'img', 'photos', b + '-s.webp'))) throw new Error('image manquante : ' + k + ' → ' + b);
const aGrande = b => fs.existsSync(path.join(dir, 'img', 'photos', b + '.webp'));
// vignette de carte (88×64, pas de grande version nécessaire) ; héros = grande version 410 px quand elle existe
const illuHero = (b, cls) => { const g = aGrande(b); return `<span class="illu ${cls}"><img src="/img/photos/${g ? b + '.webp' : b + '-s.webp'}"${g ? ` srcset="/img/photos/${b}-s.webp 246w, /img/photos/${b}.webp 410w" sizes="(max-width: 900px) 100vw, 440px"` : ''} alt="${esc(PH_ALT[b] || '')}" width="410" height="464" fetchpriority="high"><small>Illustration</small></span>`; };
const illuCarte = (b, cls = 'illu-carte') => `<span class="illu ${cls}"><img src="/img/photos/${b}-s.webp" alt="" width="246" height="278" loading="lazy"><small>Illustration</small></span>`;
const CONFIANCE = [['document', 'Prix affiché avant', 'Vous validez le prix avant que l’on commence'], ['calendrier', 'Rendez-vous dès demain', 'Chez vous, en agence ou à distance'],
  ['maison', '2 agences', 'Ducos et Le Robert, partout en Martinique'], ['horloge', 'Suivi et garantie', 'Facture et garantie dans « Mes demandes »']];
const bandeConfiance = () => `<section class="confiance" aria-label="Nos engagements"><div class="cadre"><ul>${CONFIANCE.map(([i, t, d]) => `<li>${ico(i)}<span><b>${esc(t)}</b><small>${esc(d)}</small></span></li>`).join('')}</ul></div></section>`;
const collant = (txt = 'Prendre rendez-vous') => `<a class="cta-collant" href="/panier.html?kind=rdv" data-mesure="Rendez-vous (bouton collant)">${ico('calendrier')} ${txt}</a>`;
// ce que comprend un service, en clair (27/12) : ses options, sans les questions sur le matériel (« J’ai déjà… », « IloTech fournit… »)
const PAS_UNE_PRESTATION = /^(J’ai déjà|Non,|Pas de matériel|IloTech fournit|Autre |Je le commande|Réglage seul|Mise en service seule)/;
const prestations = id => (S(id).options || []).filter(o => !PAS_UNE_PRESTATION.test(o[1])).map(o => [o[0], o[1].replace(/ \([^)]*\)/g, '').replace(/^([^:]{12,}) : .{25,}$/, '$1'), o[2] || 0]);
const CATALOGUE_JSON = {
  dom: CATALOGUE.map(d => ({ id: d.id, nom: d.nom, court: d.court, ico: d.ico, lien: d.lien, packs: PACKS.filter(k => d.sous.some(x => x.svc.includes(Object.keys(k.items)[0]))).map(k => k.id),
    sous: d.sous.map(x => Object.assign({ id: x.id, nom: x.nom, ico: x.ico, svc: x.svc }, x.voir ? { voir: x.voir } : {}, x.bientot ? { bientot: x.bientot } : {})) })),
  svc: Object.fromEntries([...DANS_CATALOGUE].map(id => {
    const x = S(id), page = PAGES_SEL.find(p => p.services.includes(id)), o = {
      n: x.nom, d: x.desc || '', b: x.base, u: univDe(id), i: PH_SVC[id] || '', o: (x.options || []).map(op => op.slice(0, 4).filter((v, i) => i < 3 || v)) };
    const pr = prestations(id).map(p => p[1]); if (pr.length) o.p = pr;
    if (x.mensuel) o.m = 1;
    if (x.fixe) o.f = ['upgrade', 'hwfixe', 'hwportable', 'mobile', 'stockage', 'gamer'].includes(id) ? 2 : 1;   // 2 : pièce en plus
    if (x.gr) o.g = x.gr;
    if (x.maison) o.h = (x.modes || []).includes('atelier') ? 1 : 2;   // au temps passé chez le client (2 : uniquement chez lui)
    if (page) o.l = '/' + page.slug + '.html';
    if (REPA_GROUPES[id]) o.r = REPA_GROUPES[id];
    return [id, o];
  })),
  mots: INTENTIONS.map(([f, ids]) => [f, ids.filter(id => DANS_CATALOGUE.has(id))]).filter(m => m[1].length),
  // formules à prix fixe : rangées dans l'univers qui contient le premier service de la formule
  packs: Object.fromEntries(PACKS.map(k => { const v = Object.entries(k.items).reduce((t, [sid, ops]) => t + S(sid).base + ops.reduce((u, o) => u + S(sid).options.find(x => x[0] === o)[2], 0), 0);
    return [k.id, { n: k.nom, p: k.prix, v: k.promo && v > k.prix ? v : 0, i: k.inclus, s: Object.keys(k.items) }]; })),
  heure: H,
  ico: Object.fromEntries([...new Set([...CATALOGUE.map(d => d.ico), ...CATALOGUE.flatMap(d => d.sous.map(x => x.ico))])].map(n => { if (!P[n]) throw new Error('pictogramme manquant : ' + n); return [n, P[n]]; })),
};
const idsDomaine = id => CHOIX_POLES.find(p => p.id === id).svc;
// Sélecteur. o.univers : sélecteur d'un univers (sous-catégories, recherche limitée) ; sinon accueil (7 tuiles + recherche dans tout).
// o.cote : panier visible sur le côté (ordinateur) ; o.repli : liste affichée sans JavaScript.
// textes des photos (posés à la main sur les pages publiées le 18/12, repris ici le 22/12 : le générateur les effaçait)
const ALT_PHOTO = { reparation: 'Réparation informatique en Martinique', wifi: 'Wi-Fi à domicile en Martinique', install: 'Installation informatique en Martinique', camera: 'Caméras de surveillance en Martinique',
  seniors: 'Accompagnement informatique des seniors', pro: 'Informatique pour entreprises en Martinique', cyber: 'Cybersécurité en Martinique', web: 'Création de site internet en Martinique', mobile: 'Réparation de téléphone en Martinique',
  caisse: 'Caisse et matériel pour commerces en Martinique', gaming: 'Montage de PC gamer en Martinique', 'starlink-carre': 'Installation Starlink en Martinique', domo: 'Maison connectée en Martinique' };
const altPhoto = f => esc(ALT_PHOTO[f.replace(/(-s)?(\.webp)?$/, '')] || '');
const PHOTO_UNIV = f => f.replace('-s.webp', '.webp');   // grande version (≈ 20 Ko) pour les cartes ; la petite sert au mobile
// Accueil : une carte par besoin (photo, verbe, liens directs), en deux groupes « Chez moi » et « Pour mon entreprise », puis la boutique
const lienRaccourci = (d, [, s, ailleurs]) => { const c = ailleurs ? CATALOGUE.find(x => x.id === ailleurs) : d;
  if (!c || !c.sous.some(x => x.id === s)) throw new Error('raccourci inconnu : ' + d.id + ' › ' + s); return c.lien + '?sous=' + s; };
const carteBesoin = d => `<li class="besoin" style="--t:${d.couleur}"><a class="tuile" href="${d.lien}" data-mesure="Tuile : ${esc(d.court)}"><span class="illu illu-tuile"><img class="tuile-photo" src="/img/photos/${d.photo}" srcset="/img/photos/${d.photo} 246w, /img/photos/${PHOTO_UNIV(d.photo)} 410w" sizes="(max-width: 900px) 110px, 300px" alt="${altPhoto(d.photo)}" loading="lazy" width="246" height="278"><small>Illustration</small></span><span class="besoin-txt"><b>${esc(d.court)}</b><small>${esc(d.accroche)}</small></span></a>
            <ul class="besoin-liens">${d.raccourcis.map(r => `<li><a href="${lienRaccourci(d, r)}" data-mesure="Raccourci : ${esc(r[0])}">${esc(r[0])}</a></li>`).join('')}</ul>
            <a class="besoin-tout" href="${d.lien}" aria-label="Tout voir : ${esc(d.nom)}">Tout voir ${ico('fleche')}</a></li>`;
const tuiles = () => { const b = CATALOGUE.find(d => d.id === 'boutique'), groupe = (p, titre) => `<h3 class="besoins-titre">${titre}</h3>
          <ul class="besoins besoins-${p}">${CATALOGUE.filter(d => d.pour === p).map(carteBesoin).join('\n          ')}</ul>`;
  return `<div id="tuiles">
          ${groupe('maison', 'Chez moi')}
          ${groupe('pro', 'Pour mon entreprise')}
          <a class="tuile besoin-boutique" href="${b.lien}" data-mesure="Tuile : ${esc(b.court)}">${ico(b.ico)}<span><b>${esc(b.court)}</b><small>${esc(b.accroche)}</small></span>${ico('fleche')}</a>
        </div>`; };
const selecteurHtml = o => {
  const d = o.univers && CATALOGUE.find(x => x.id === o.univers);
  return `<div class="sel-zone${o.cote ? ' avec-cote' : ''}">
      <div class="choix sel ${d ? 'sel-univ' : 'sel-global'}" id="choix" role="search" aria-label="${d ? 'Choisir vos services : ' + esc(d.nom) : 'Trouver un service'}" data-univers="${d ? d.id : ''}">
        ${o.titre ? `<h2 class="choix-q" id="choixTitre">${esc(o.titre)}</h2>` : ''}
        <form class="choix-rech" action="/services.html" method="get" id="recherche">
          <label class="sr" for="choixQ">${d ? 'Chercher un service sur cette page' : 'Votre besoin en quelques mots'}</label>
          ${ico('loupe')}
          <input id="choixQ" name="q" type="search" autocomplete="off" enterkeyhint="search" placeholder="${d ? 'Chercher sur cette page…' : 'Écran cassé, Wi-Fi lent, caméra, CAF…'}" aria-controls="choixRes" aria-describedby="choixAide">
        </form>
        ${d ? '<div class="sel-sous" id="choixSous" role="group" aria-label="Sous-catégories"></div>' : tuiles()}
        <p class="choix-aide" id="choixAide" aria-live="polite"></p>
        <ul class="choix-res" id="choixRes">${o.repli || ''}</ul>
        ${d ? `<p class="choix-autre">Autre chose ? <a href="/panier.html?kind=devis">Décrivez votre besoin</a> · Urgence : <a href="tel:${TEL_INT}" data-mesure="Urgence : appel">${TEL}</a></p>`
    : `<div class="hesite"><p><b>Vous ne savez pas quoi choisir&nbsp;?</b><span>Expliquez-nous avec vos mots, on vous dit quoi faire et à quel prix.</span></p>
          <div><a class="bt bt-plein" href="tel:${TEL_INT}" data-mesure="Hésite : appel">${ico('tel')} Appeler</a><a class="bt bt-wa" href="${esc(WA)}" target="_blank" rel="noopener" data-mesure="Hésite : WhatsApp">${ico('wa')} WhatsApp</a><button type="button" class="bt bt-ligne" id="choixGuide">M’aider à choisir</button></div></div>`}
        ${repaDonnees}
        <script type="application/json" id="catalogueDonnees">${JSON.stringify(CATALOGUE_JSON).replace(/</g, '\u003c')}</script>
      </div>
      ${o.cote ? '<aside class="panier-cote" id="panierCote" aria-label="Mon panier"></aside>' : ''}
    </div>`;
};

// =====================================================================================================
// Pages de service (35 adresses connues de Google, mêmes textes : contenu-pages.js) et pages de domaine
// =====================================================================================================
const remplir = t => String(t).replace(/\{(\w+)\}/g, (m, id) => { const s = SERVICES.find(x => x.id === id); return s ? (s.base ? (s.fixe ? '' : 'dès ') + eur(s.base) + (s.mensuel ? '/mois' : '') : 'Gratuit') : m; }).replace(/ à dès /g, ' à ');
const ouTxt = s => s.maison ? (s.modes.includes('atelier') ? `<small class="ou">en agence ; chez vous dès ${eur(H.premiere)}</small>` : '<small class="ou">la première heure</small>') : '';
const prixTxt = s => s.base ? `${s.fixe ? '' : 'dès '}<b>${eur(s.base)}</b>${s.mensuel ? '/mois' : ''}${ouTxt(s)}` : '<b>Gratuit</b>';
const poleDe = ids => CHOIX_POLES.find(p => ids.some(id => p.svc.includes(id))) || CHOIX_POLES[0];
const fil = items => `<nav class="fil" aria-label="Fil d’Ariane"><a href="/">Accueil</a>${items.map(([t, h]) => h ? ` <span>›</span> <a href="${h}">${esc(t)}</a>` : ` <span>›</span> <span aria-current="page">${esc(t)}</span>`).join('')}</nav>`;
const filLd = items => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['IloTech', '/'], ...items].map(([t, h], i) => ({ '@type': 'ListItem', position: i + 1, name: t, ...(h ? { item: SITE + h.replace(/^\//, '') } : {}) })) });
const faqLd = l => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: l.map(([q, r]) => ({ '@type': 'Question', name: remplir(q), acceptedAnswer: { '@type': 'Answer', text: remplir(r) } })) });
const lignesSvc = (ids, detail) => ids.map(id => { const s = S(id); return `<tr><th scope="row">${PH_SVC[id] ? illuCarte(PH_SVC[id], 'illu-vig') : ''}<span class="th-txt">${esc(s.nom)}<small>${esc(s.desc || '')}</small>${detail && prestations(id).length ? `<small class="presta">${prestations(id).map(p => esc(p[1])).join(' · ')}</small>` : ''}</span></th><td>${prixTxt(s)}</td><td class="choisir"><a href="${lienSvc(id)}" aria-label="Choisir ${esc(s.nom)}">Choisir ${ico('fleche')}</a></td></tr>`; }).join('');
const finale = (titre, lien) => `<section class="final" aria-label="Demander un devis"><div class="cadre"><div><h2>${esc(titre)}</h2><p>Devis gratuit, prix annoncé avant l’intervention.</p></div>
    <div class="actions"><a class="bt bt-plein" href="${lien}" data-mesure="Devis (bas de page)">Demander un devis ${ico('fleche')}</a><a class="bt bt-ligne" href="tel:${TEL_INT}">${ico('tel')} ${TEL}</a></div></div></section>`;
const REPA_PAGES = { 'reparation-telephone-tablette-martinique': 'iphone,samsung,android,tablette', 'reparation-ordinateur-portable-martinique': 'portable,mac,fixe', 'depannage-informatique-martinique': 'portable,mac,fixe' };

const pageService = p => {
  const pole = Object.assign({}, poleDe(p.services), { couleur: (CATALOGUE.find(d => d.id === poleDe(p.services).id) || {}).couleur }), s0 = S(p.services[0]), devis = lienSvc(p.services[0]);
  const ariane = [[pole.nom, POLE_PAGE[pole.id]], [p.h1]];
  const corps = `<main id="contenu">
  <section class="sp-ouv sp-v4" style="--t:${pole.couleur || ''}">
    <div class="cadre">
      ${fil(ariane)}
      <div class="sp-grille">
        <div>
          <p class="sur sur-univ">${p.nouveau ? 'Nouveau · ' : ''}${esc(pole.nom)}</p>
          <h1>${esc(p.h1)}</h1>
          <p class="chapo">${esc(remplir(p.accroche))}</p>
          <div class="actions">
            <a class="bt bt-plein" href="${devis}" data-mesure="Devis (page service)">Ajouter au panier ${ico('fleche')}</a>
            <a class="bt bt-wa" href="${esc(WA)}" target="_blank" rel="noopener" data-mesure="WhatsApp (page service)">${ico('wa')} WhatsApp</a>
          </div>
          <ul class="garanties"><li>${ico('ok')} Devis gratuit</li><li>${ico('ok')} Prix annoncé avant</li><li>${ico('ok')} Chez vous, en agence${s0.modes && s0.modes.includes('distance') ? ' ou à distance' : ''}</li></ul>
        </div>
        <div class="sp-cote">
        ${PH_PAGE[p.slug] ? illuHero(PH_PAGE[p.slug], 'illu-hero') : ''}
        <aside class="sp-tarifs" aria-label="Tarifs">
          <h2>Tarifs</h2>
          <table class="table"><tbody>${lignesSvc(p.services)}</tbody></table>
          <p class="note">${esc(CONFIG.mentionPrix)}. Matériel et déplacement en plus s’il y en a, toujours indiqués sur le devis.</p>
        </aside>
        </div>
      </div>
    </div>
  </section>
  ${bandeConfiance()}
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
  ${collant()}
</main>`;
  const ldSvc = { '@context': 'https://schema.org', '@type': 'Service', name: p.h1, serviceType: s0.nom, provider: { '@id': SITE + '#ilotech' }, url: SITE + p.slug + '.html',
    areaServed: [{ '@type': 'AdministrativeArea', name: 'Martinique' }, ...(p.distance ? ['Guadeloupe', 'Guyane', 'Saint-Martin', 'Saint-Barthélemy'].map(n => ({ '@type': 'AdministrativeArea', name: n })) : [])],
    offers: { '@type': 'Offer', priceCurrency: 'EUR', price: String(s0.base), description: (s0.fixe ? 'Main-d’œuvre, prix fixe' + (s0.maison ? ' en agence' : '') + ', ' : 'Prix de départ, ') + CONFIG.mentionPrix } };
  return ecrire(p.slug + '.html', { url: p.slug + '.html', service: true, parent: POLE_PAGE[pole.id], court: pole.nom, titre: remplir(p.titre), desc: remplir(p.desc), ld: [ldSvc, filLd(ariane), faqLd(p.faq)], corps });
};
PAGES.forEach(pageService);
console.log(PAGES.length + ' pages de service');

// ---------- pages d'univers (une par univers, chacune son sélecteur) ----------
const UNIV_TXT = {
  informatique: { titre: 'Réparation ordinateur et téléphone, virus, fichiers perdus en Martinique | IloTech', h1: 'Réparer et dépanner',
    chapo: 'Ordinateur, téléphone, tablette, console, imprimante, virus, fichiers perdus : on répare chez vous, dans nos agences de Ducos et du Robert, ou à distance.', repa: 'iphone,samsung,android,tablette,portable,mac,fixe' },
  gaming: { titre: 'Montage PC gamer, amélioration PC, transfert de données en Martinique | IloTech', h1: 'Améliorer et gaming',
    chapo: 'Montage de PC gamer, carte graphique, mémoire, SSD, optimisation de Windows et des jeux, transfert de données, sauvegarde, consoles rétro.' },
  energie: { titre: 'Onduleurs, coupures de courant et facture d’électricité en Martinique | IloTech', h1: 'Énergie',
    chapo: 'Coupures, surtensions, facture qui grimpe : onduleurs et batteries de secours, suivi de la consommation et de la clim. Solaire et bornes de recharge : bientôt.' },
  reseau: { titre: 'Installation Starlink, Wi-Fi, box, TV et ordinateur en Martinique | IloTech', h1: 'Installer', court: 'Installer',
    chapo: 'Starlink, Wi-Fi dans toute la maison, box, TV, ordinateur et imprimante : posé, réglé et expliqué, à prix annoncé.' },
  securite: { titre: 'Caméras, alarme, visiophone et maison connectée en Martinique | IloTech', h1: 'Protéger la maison',
    chapo: 'Caméras, alarme, visiophone, serrure, portail, maison et gîte connectés : posés, réglés et expliqués, à prix annoncé.' },
  formation: { titre: 'Cours d’informatique, aide aux seniors et démarches en ligne en Martinique | IloTech', h1: 'Apprendre et se faire aider',
    chapo: 'Cours à domicile à votre rythme, suivi des seniors, aide aux démarches en ligne (CAF, impôts, Ameli).' },
  entreprises: { titre: 'Informatique pour entreprises en Martinique : maintenance, réseau, cybersécurité | IloTech', h1: 'Informatique d’entreprise',
    chapo: 'Un seul interlocuteur pour les ordinateurs, le réseau, la caisse, la facture électronique, la cybersécurité et le plan cyclone.' },
  digital: { titre: 'Agence marketing, site internet et IA en Martinique | IloTech', h1: 'Marketing, site et IA',
    chapo: 'Site internet, réseaux sociaux, visibilité sur Google, intelligence artificielle et automatisation : trouvez des clients et gagnez du temps.' },
};
CATALOGUE.filter(d => d.sous.length).forEach(d => {
  const t = UNIV_TXT[d.id]; if (!t) throw new Error('texte manquant pour l’univers ' + d.id);
  const ids = idsDomaine(d.id), ariane = [[t.h1]];
  const pagesLiees = PAGES.filter(p => ids.includes(p.services[0]));
  const corps = `<main id="contenu">
  <section class="sp-ouv univ-ouv" style="--t:${d.couleur || ''}">
    <div class="cadre">
      ${fil(ariane)}
      <div class="dom-tete"><div class="dom-txt"><span class="univ-ico">${ico(d.ico)}</span><div><h1>${esc(t.h1)}</h1><p class="chapo">${esc(t.chapo)}</p></div></div>${d.photo ? `<span class="illu illu-univ"><img class="univ-photo" src="img/photos/${d.photo}" alt="" width="246" height="278"><small>Illustration</small></span>` : ''}</div>
    </div>
  </section>
  ${bandeConfiance()}
  <section class="bloc sel-bloc" aria-label="Choisir vos services"><div class="cadre">${selecteurHtml({ univers: d.id, cote: true, repli: ids.map(x => `<li><a href="${lienSvc(x)}"><span>${esc(S(x).nom)}<small>${esc(S(x).desc || '')}</small></span><span class="px">${prixTxt(S(x))}</span></a></li>`).join('') })}</div></section>
  ${t.repa ? `<section class="bloc bloc-blanc"><div class="cadre">${blocRepa(t.repa, 'Réparer un appareil', 'Choisissez l’appareil, le modèle et la panne : le prix de la main-d’œuvre s’affiche tout de suite.')}</div></section>` : ''}
  ${d.id === 'digital' ? `<section class="bloc${t.repa ? '' : ' bloc-blanc'}"><div class="cadre"><a class="lien-large" href="/commerces.html"><span><b>Essayer avec le nom de votre commerce</b><small>Une démonstration : votre commerce répond à un client, même fermé</small></span>${ico('fleche')}</a><a class="lien-large" href="/digital/"><span><b>Découvrir l’agence IloTech Digital</b><small>Ce que l’IA et le marketing peuvent faire pour votre entreprise, les tarifs et les étapes</small></span>${ico('fleche')}</a></div></section>` : ''}
  ${pagesLiees.length ? `<section class="bloc${t.repa || d.id === 'digital' ? '' : ' bloc-blanc'}" aria-labelledby="guidesTitre"><div class="cadre">
      <div class="tete"><h2 id="guidesTitre">En détail</h2><p>Comment on travaille, exemples et questions fréquentes.</p></div>
      <ul class="cartes-detail">${pagesLiees.map(p => `<li><a href="/${p.slug}.html">${PH_PAGE[p.slug] ? illuCarte(PH_PAGE[p.slug]) : ''}<span class="cd-txt"><b>${esc(p.h1)}</b><small>${esc(S(p.services[0]).desc || '')}</small></span>${ico('fleche')}</a></li>`).join('')}</ul>
    </div></section>` : ''}
  ${finale('Pas sûr de ce qu’il vous faut ?', '/panier.html?kind=devis')}
  ${collant()}
</main>`;
  const fichier = d.lien.slice(1);
  ecrire(fichier, { url: fichier, univers: d.id, court: t.h1, titre: t.titre, desc: t.chapo, ld: [filLd(ariane)], corps });
});
console.log(CATALOGUE.filter(d => d.sous.length).length + ' pages d’univers');

// ---------- anciennes adresses : renvoi vers la nouvelle page (GitHub Pages ne fait pas de redirection serveur) ----------
const renvoi = (fichier, cible, titre) => fs.writeFileSync(path.join(dir, fichier), `<!doctype html>
<html lang="fr"><head><meta charset="UTF-8"><title>${esc(titre)} | IloTech</title>
<meta name="robots" content="noindex,follow"><link rel="canonical" href="${SITE}${cible.replace(/^\//, '').replace(/[?#].*$/, '')}">
<meta http-equiv="refresh" content="0; url=${esc(cible)}">
<script src="/site.js?v=${V}"></script></head>
<body><p>Cette page a déménagé : <a href="${esc(cible)}">${esc(titre)}</a>.</p></body></html>
`);
const RENVOIS = [['depannage.html', '/informatique.html', 'Informatique'], 
  ['donnees-securite.html', '/informatique.html?sous=virus', 'Virus et fichiers'], ['installation.html', '/reseau-wifi.html', 'Installer'],
  ['cybersecurite-donnees.html', '/informatique.html?sous=virus', 'Virus, comptes piratés et fichiers perdus'],   // 27/12 : rangement par besoin
  ['cameras-alarmes.html', '/securite-maison.html', 'Protéger la maison'], ['drone-photo.html', '/digital-marketing.html?sous=photo', 'Photo, vidéo et drone'],
  ['devis.html', '/panier.html', 'Devis et rendez-vous']];
RENVOIS.forEach(([f, c, t]) => renvoi(f, c, t));
console.log(RENVOIS.length + ' anciennes adresses renvoyées');

// ---------- accueil : « Que voulez-vous faire ? » → une carte par besoin + une recherche ----------
const FORMULES_ACCUEIL = ['starlink', 'video', 'cyclonemaison'];   // une par grand besoin ; prix et contenu lus dans data.js (PACKS)
const COLLAGE = [['starlink-carre', 'Starlink'], ['reparation', 'Dépannage'], ['wifi', 'Wi-Fi']];
const FORMULE_PHOTO = { video: 'camera', starlink: 'starlink-carre', cyclonemaison: 'domo', wifi: 'wifi' };
const APPLIS_CARTES = [['Woolib', 'https://woolib.ilo-tech.com/', '/img/woolib-logo.svg', 'Repas, courses et colis.'], ['Sousou', 'https://sousou.ilo-tech.com/', '/img/sousou-logo.svg', 'Une tontine entre proches.'],
  ['Karimaison', '/lakaynou/', '/lakaynou/img/logo.svg', 'Services à domicile, réservation sans compte.'], ['EventPass', '/pass/', '/img/events-logo.svg', 'Sorties et billets.'],
  ['Kaz An Nou', 'https://immo.ilo-tech.com/', '/img/immo-logo.svg', 'Logements et gîtes.'], ['NEXORA', '/nexora/', '/nexora/img/logo.svg', 'Gestion pour entreprises.'],
  ['Karibazar', '/tropik/', '/tropik/img/logo.svg', 'Annonces et boutiques des Antilles.'], ['Travay', '/emploi/', '/emploi/img/logo.svg', 'Offres d’emploi de nos îles.'], ['Actu Outre-mer', '/actu/', '/actu/icone.svg', 'L’info de votre île, en direct.']];
// les prix simples des particuliers (data.js → PALIERS) : cinq prix, chaque ligne ajoute le bon service au panier
const PRIX_SIMPLES = `<section class="bloc prix-bloc" id="prix" aria-labelledby="prixTitre">
    <div class="cadre">
      <div class="tete"><h2 id="prixTitre">En agence, un prix fixe. Chez vous, au temps passé.</h2><p>Dans les deux cas, le prix est annoncé avant de commencer.</p></div>
      <ol class="prix-liste">${PALIERS.map(p => `<li class="prix-palier"><p class="prix-n">${eur(p.prix)}</p><div><h3>${esc(p.nom)}</h3><p class="prix-pour">${esc(p.pour)}</p>
        <ul>${p.ex.map(([n, s]) => { const [id, o] = s.split(':'); return `<li><a href="/panier.html?svc=${id}${o ? '&amp;opt=' + o : ''}" data-mesure="Prix ${p.prix} : ${id}"><span>${esc(n)}</span>${ico('fleche')}</a></li>`; }).join('')}</ul></div></li>`).join('')}</ol>
      <dl class="prix-heure">
        <div><dt>Chez vous</dt><dd><b>${eur(H.premiere)}</b> la première heure, puis ${eur(H.quart)} par quart d’heure<small>Ordinateur, téléphone, imprimante, TV. Déplacement de ${Math.min(...DEPL)} à ${eur(Math.max(...DEPL))} selon la <a href="#tarifs">commune</a>.</small></dd></div>
        <div><dt>À distance</dt><dd><b>${eur(H.distance)}</b> la première demi-heure, puis ${eur(H.quart)} par quart d’heure<small>Par internet, sans déplacement.</small></dd></div>
        <div><dt>C’est trop long ?</dt><dd>On emporte l’ordinateur : vous payez le prix fixe de l’agence<small>Plus le déplacement. Rien ne continue sans votre accord.</small></dd></div>
      </dl>
      <p class="prix-note">La pièce ou le matériel à acheter s’ajoute, avec un prix annoncé avant. En agence, plusieurs soucis sur le même ordinateur : un seul forfait.</p>
    </div>
  </section>`;
// Demandes hors catalogue (27/12) : aucun prix ni promesse, un appui ouvre la demande de devis déjà écrite ; on répond oui ou non
const AUTRES = ['Numériser des cassettes ou des photos', 'Soudure sur une carte électronique', 'Impression 3D', 'Autoradio ou caméra de recul', 'Parabole ou antenne TV extérieure', 'Interphone d’immeuble',
  'Internet pour un événement', 'Badgeuse ou contrôle d’accès', 'Salle de visioconférence', 'Musique et sonorisation d’un local', 'Photocopieur', 'Électronique de bateau', 'Flyers, cartes de visite, menu QR code', 'Louer du matériel'];
// Tout ce que nous faisons (27/12) : chaque prestation du catalogue en clair, repliée par besoin ; un appui la met au panier avec son option
const TOUT = `<section class="bloc tout-bloc" id="tout" aria-labelledby="toutTitre">
    <div class="cadre">
      <div class="tete"><h2 id="toutTitre">Tout ce que nous savons faire</h2><p>Ouvrez une rubrique : la liste complète, avec le prix. Un appui ajoute la prestation à votre panier.</p></div>
      <div class="tout">${CATALOGUE.filter(d => d.sous.length).map(d => { const ids = [...new Set(d.sous.flatMap(x => x.svc))], nb = ids.reduce((t, id) => t + Math.max(1, prestations(id).length), 0);
        return `<details style="--t:${d.couleur}"><summary>${ico(d.ico)}<b>${esc(d.nom)}</b><small>${nb} prestations</small></summary><div class="tout-svc">${ids.map(id => { const s = S(id), l = prestations(id);
          return `<div><h3><a href="${lienSvc(id)}">${esc(s.nom)}</a> <span>${prixTxt(s)}</span></h3>${l.length ? `<ul>${l.map(([o, n, px]) => `<li><a href="${lienSvc(id)}&amp;opt=${o}">${esc(n)}${px ? ` <small>+${eur(px)}</small>` : ''}</a></li>`).join('')}</ul>` : `<p>${esc(s.desc || '')}</p>`}</div>`; }).join('')}</div></details>`; }).join('\n      ')}</div>
      <div class="autres"><h3>Pas dans la liste ? Demandez quand même</h3><p>On vous dit si c’est possible et à quel prix, avant tout engagement.</p>
        <div>${AUTRES.map(a => `<a href="/panier.html?kind=devis&amp;besoin=${encodeURIComponent(a)}">${esc(a)}</a>`).join('')}<a class="autres-libre" href="/panier.html?kind=devis">Autre demande</a></div>
        <p>Ou appelez le <a href="tel:${TEL_INT}">${TEL}</a>.</p></div>
    </div>
  </section>`;
const CARTE_ILE = `<svg class="carte-ile" viewBox="0 0 210 240" role="img" aria-labelledby="carteTitre"><title id="carteTitre">Carte stylisée de la Martinique avec les agences de Ducos et du Robert (positions approximatives)</title>
  <path class="ile" d="M62 8L82 14L104 34L126 50L142 66L132 78L148 92L160 108L156 124L172 140L168 158L176 178L160 198L132 206L112 222L90 214L78 196L60 190L52 172L62 158L44 150L40 128L50 116L38 96L44 72L36 52Z"/>
  <g class="pt"><circle cx="100" cy="152" r="7"/><text x="112" y="157">Ducos</text></g><g class="pt"><circle cx="140" cy="104" r="7"/><text x="64" y="94" class="g">Le Robert</text></g></svg>`;
const ACCUEIL = `<main id="contenu">
  <section class="ouv ouv-v3">
    <div class="cadre">
      <div class="ouv-haut">
        <div class="ouv-titre">
          <h1>Dépannage informatique, Starlink et Wi-Fi en Martinique</h1>
          <p class="ouv-promesse">Choisissez votre besoin, voyez le prix, réservez. Un technicien de Ducos ou du Robert s’en occupe, partout en Martinique.</p>
          <p class="ouv-actions"><a class="bt bt-plein" href="/panier.html?kind=rdv" data-mesure="Rendez-vous (accueil)">Prendre rendez-vous ${ico('fleche')}</a><a class="bt bt-ligne" href="tel:${TEL_INT}" data-mesure="Appel (accueil)">${TEL}</a><a class="bt bt-ligne" href="https://wa.me/${TEL_INT.replace('+', '')}?text=Bonjour%20IloTech%2C%20j%27ai%20besoin%20d%27aide" target="_blank" rel="noopener" data-mesure="WhatsApp (accueil)">WhatsApp</a></p>
          <p class="dispo" id="dispo" data-horaires='${esc(JSON.stringify(HORAIRES))}'><i></i><span>${horaires.replace('<br>', ' · ')}</span></p>
        </div>
        <div class="collage">${COLLAGE.map(([f, n], i) => `<span class="illu collage-${i + 1}"><img src="/img/photos/${f}.webp" srcset="/img/photos/${f}-s.webp 246w, /img/photos/${f}.webp 410w" sizes="(max-width: 900px) 40vw, 220px" alt="${altPhoto(f)}" width="410" height="464"${i ? ' loading="lazy"' : ' fetchpriority="high"'}><small>Illustration</small></span>`).join('')}</div>
      </div>
      ${selecteurHtml({ cote: true, titre: 'De quoi avez-vous besoin ?' })}
    </div>
  </section>

  ${bandeConfiance()}

  ${TOUT}

  ${PRIX_SIMPLES}

  <section class="bloc formules-bloc" aria-labelledby="formulesTitre">
    <div class="cadre">
      <div class="tete"><h2 id="formulesTitre">Plus gros projet : matériel et pose ensemble</h2><p>Un seul prix pour le matériel fourni, la pose et les réglages. Déplacement selon la commune.</p></div>
      <ul class="formules">${FORMULES_ACCUEIL.map(k => { const x = CATALOGUE_JSON.packs[k], pk = PACKS.find(z => z.id === k), u = CATALOGUE.find(d => d.id === univDe(x.s[0])) || {}, f = FORMULE_PHOTO[k]; return `<li class="formule" style="--t:${u.couleur || ''}">
        <span class="illu formule-vis"><img src="/img/photos/${f}-s.webp" alt="${altPhoto(f)}" width="246" height="278" loading="lazy"><small>Illustration</small></span>
        <div class="formule-corps"><p class="formule-pour">${esc(pk.pour)}</p><h3>${esc(x.n)}</h3>
        <ul>${x.i.map(t => `<li>${ico('ok')}${esc(t)}</li>`).join('')}</ul>
        <p class="formule-px">${x.v ? `<s>${eur(x.v)}</s> ` : ''}<b>${eur(x.p)}</b></p>
        <a class="bt bt-plein" href="/panier.html?pack=${k}" data-mesure="Formule accueil : ${k}">Ajouter au panier</a></div></li>`; }).join('\n      ')}</ul>
    </div>
  </section>

  <section class="bloc bloc-blanc" id="applis" aria-labelledby="applisTitre">
    <div class="cadre">
      <div class="tete"><h2 id="applisTitre">Nos applis</h2><p>Les applications du groupe, gratuites à ouvrir depuis votre téléphone.</p></div>
      <ul class="applis">${APPLIS_CARTES.map(([n, u, l, t]) => `<li><a class="appli-carte" href="${u}" data-mesure="Appli : ${esc(n)}"><img src="${l}" alt="" width="56" height="56" loading="lazy"><span><b>${esc(n)}</b><small>${esc(t)}</small></span>${ico('fleche')}</a></li>`).join('')}</ul>
    </div>
  </section>

  <section class="bloc bloc-blanc" aria-labelledby="etapesTitre">
    <div class="cadre">
      <div class="tete">
        <h2 id="etapesTitre">Comment ça se passe</h2>
        <p>Pas de surprise sur la facture : vous validez le prix avant que l’on commence.</p>
      </div>
      <ol class="etapes">
        <li><h3>Vous choisissez</h3><p>Ajoutez vos services au panier, autant que vous voulez. Les prix de départ sont affichés.</p></li>
        <li><h3>Devis ou rendez-vous</h3><p>Un devis gratuit, ou directement un créneau : chez vous, en agence ou à distance.</p></li>
        <li><h3>On intervient</h3><p>Au créneau choisi. Rien n’est fait sans votre accord sur le prix total.</p></li>
        <li><h3>Vous gardez le suivi</h3><p>Numéro de suivi, facture et garantie dans « Mes demandes ». On reste joignables après.</p></li>
      </ol>
    </div>
  </section>

  <section class="bloc" id="tarifs" aria-labelledby="tarifsTitre">
    <div class="cadre">
      <div class="tete">
        <h2 id="tarifsTitre">Les autres tarifs et le déplacement</h2>
        <p>Tarifs de départ : le devis gratuit précise le total. Tout le détail : <a href="/services.html">services et tarifs</a>.</p>
      </div>
      <div class="tarifs">
        <div>
          <table class="table"><caption>Tarifs de départ</caption><tbody>${TARIFS.map(ligneTarif).join('')}</tbody></table>
          <p class="note">${esc(CONFIG.mentionPrix)}. Prix de main-d’œuvre ; matériel en plus s’il y en a, toujours indiqué sur le devis.</p>
        </div>
        <div class="encart">
          <h3>Frais de déplacement</h3>
          <table class="table"><tbody>${Object.entries(ZONES).map(([k, z]) => `<tr><th scope="row">${esc(z.nom)}<small>${esc(ZONE_TXT[k])}</small></th><td>${z.prix ? `<b>${eur(z.prix)}</b>` : '<b>Offert</b>'}</td></tr>`).join('')}</tbody></table>
          <p>Aller-retour, une fois par visite. Rien à payer si vous venez en agence ou si on vous aide à distance.</p>
        </div>
      </div>
    </div>
  </section>

  <section class="bloc bloc-blanc" id="agences" aria-labelledby="agencesTitre">
    <div class="cadre">
      <div class="ag-haut">
        <div class="tete">
          <h2 id="agencesTitre">Deux agences, toute l’île</h2>
          <p>Déposez votre appareil, venez chercher votre commande ou prenez rendez-vous pour une intervention à domicile.</p>
        </div>
        ${CARTE_ILE}
      </div>
      <div class="agences">
        ${Object.values(AGENCES).map(a => `<div class="agence"><h3>${esc(a.nom)}</h3><p class="zone">${esc(a.detail)}</p><dl><dt>Horaires</dt><dd>${horaires}</dd><dt>Téléphone</dt><dd><a href="tel:${TEL_INT}">${esc(a.tel)}</a></dd></dl></div>`).join('')}
        <div class="agence"><h3>À distance</h3><p class="zone">Partout, sans déplacement</p><dl><dt>Comment</dt><dd>Un lien de télé-assistance sécurisé, vous voyez tout ce que l’on fait.</dd><dt>Email</dt><dd><a href="mailto:${esc(CONFIG.email)}">${esc(CONFIG.email)}</a></dd></dl></div>
      </div>
    </div>
  </section>

  <section class="bloc" aria-labelledby="faqTitre">
    <div class="cadre">
      <div class="tete"><h2 id="faqTitre">Questions fréquentes</h2><p>Vous ne trouvez pas votre réponse ? Appelez le <a href="tel:${TEL_INT}">${TEL}</a>.</p></div>
      <div class="faq">${FAQ.map(([q, r], i) => `<details${i === 0 ? ' open' : ''}><summary>${esc(q)}</summary><p>${r}</p></details>`).join('')}</div>
    </div>
  </section>
  ${collant()}
</main>`;
console.log('index.html', ecrire('index.html', { url: '', titre: 'IloTech | Dépannage informatique, Starlink et Wi-Fi en Martinique',
  desc: `Dépannage informatique à ${eur(S('repair').base)}, Starlink, Wi-Fi, énergie, caméras, cours, démarches en ligne, entreprises et digital en Martinique. Agences à Ducos et au Robert, prix annoncé avant l’intervention.`,
  ogTitre: 'IloTech, votre technicien informatique en Martinique', ogDesc: 'Dépannage, Starlink, Wi-Fi, caméras, formation, entreprises, digital. Agences à Ducos et au Robert.',
  ld: [ldSite, ldBusiness, ldFaq], corps: ACCUEIL }), 'octets');

// ---------- panier unique : panier → devis ou rendez-vous → finaliser → confirmation (panier.js) ----------
{
  const PANIER_DONNEES = {
    svc: Object.fromEntries(SERVICES.map(x => [x.id, Object.assign({ n: x.nom, b: x.base, modes: x.modes || ['site'], ...(x.maison ? { hm: x.maison } : {}), ...(x.loin ? { hd: x.loin } : {}), ...(x.seance ? { se: x.seance } : {}), ...(x.enAgence ? { ag: x.enAgence } : {}), o: (x.options || []).map(o => [o[0], o[1], o[2] || 0]) }, x.mensuel ? { m: 1 } : {}, x.fixe ? { f: 1 } : {}, x.gr ? { g: x.gr } : {}, x.appareil ? { app: 1 } : {}, univDe(x.id) ? { u: univDe(x.id) } : {})])),
    packs: Object.fromEntries(PACKS.map(k => [k.id, { n: k.nom, p: k.prix, items: k.items, i: k.inclus }])),
    anciens: PACKS_ANCIENS,
    univers: CATALOGUE.map(d => [d.id, d.nom, d.lien, d.ico]),
    ico: Object.fromEntries(CATALOGUE.map(d => [d.ico, P[d.ico]])),
    communes: COMMUNES.map(c => [c[0], c[1], c[2]]), zones: ZONES, agences: Object.fromEntries(Object.entries(AGENCES).map(([k, a]) => [k, { nom: a.nom, de: a.de, detail: a.detail, tel: a.tel }])),
    creneaux: CRENEAUX, delais: DELAIS, horaires: HORAIRES, types: TYPES, pref: CONTACT_PREF,
    cfg: { endpoint: CONFIG.endpoint, emailReception: CONFIG.emailReception, emailCopie: CONFIG.emailCopie, heure: H, validiteDevis: CONFIG.validiteDevis, delaiMinJours: CONFIG.delaiMinJours, places: CONFIG.placesParCreneau, agenceDistance: CONFIG.agenceDistance, mentionPrix: CONFIG.mentionPrix, deplacementOffertDes: CONFIG.deplacementOffertDes },
    tel: TEL, telInt: TEL_INT, wa: TEL_INT.slice(1)
  };
  const vPn = require('crypto').createHash('md5').update(fs.readFileSync(path.join(dir, 'panier.js'))).digest('hex').slice(0, 8);
  const corps = `<main id="contenu" class="pn-page">
  <div class="cadre">
    <div class="pn" id="pn" tabindex="-1"><noscript><p class="note">Le panier a besoin de JavaScript. Appelez le <a href="tel:${TEL_INT}">${TEL}</a> ou écrivez sur <a href="${esc(WA)}">WhatsApp</a>.</p></noscript></div>
  </div>
  <script type="application/json" id="panierDonnees">${JSON.stringify(PANIER_DONNEES).replace(/</g, '\\u003c')}</script>
</main>`;
  ecrire('panier.html', { url: 'panier.html', court: 'Mon panier', titre: 'Mon panier : devis gratuit ou rendez-vous | IloTech Martinique',
    desc: 'Vos services choisis, le prix de départ, puis un devis gratuit ou un rendez-vous chez vous, en agence ou à distance.', robots: 'noindex,follow',
    csp: CSP_ENVOI.replace("img-src 'self' data:", "img-src 'self' data: blob:"), corps, jsFin: ['/panier.js?v=' + vPn] });
  console.log('panier.html');
}

console.log('site.css?v=' + V);

// Outils du gabarit, réutilisés par les générateurs des autres pages (generer-site-pages.js, generer-site-applis.js).
// Attention : require('./generer-site.js') régénère aussi l'accueil, le devis et les pages de service (rapide, sans effet de bord).
module.exports = { prestations, PH_SVC, PH_PAGE, PH_ALT, illuHero, illuCarte, collant, bandeConfiance, dir, ecrire, tete, ENTETE, PIED, CSP, CSP_ENVOI, CATALOGUE, SUIVI, esc, eur, ico, P, S, SITE, TEL, TEL_INT, WA, CONFIG, SERVICES, ENTREPRISE, AGENCES, ZONES, COMMUNES, HORAIRES,
  fil, PRIX_SIMPLES, filLd, faqLd, remplir, finale, prixTxt, lignesSvc, lienSvc, CHOIX_POLES, POLE_PAGE, V };
