/* EventPass — billetterie et sorties, aux Antilles et partout ailleurs (IloTech). Même compte que Kaz An Nou.
   Données : Supabase ; règles de sécurité et fonctions de réservation côté base (eventpass.sql). */
'use strict';
if (window.top !== window.self) { try { window.top.location = window.location.href; } catch (e) { document.documentElement.style.display = 'none'; } }

const CFG = window.KAZ_CONFIG || {};
const PRET = !!(CFG.url && CFG.cle && window.supabase);
const sb = PRET ? window.supabase.createClient(CFG.url, CFG.cle, { auth: { flowType: 'pkce', persistSession: true, detectSessionInUrl: true } }) : null;
// « Mot de passe oublié » : lien en flux implicite (les jetons voyagent dans le lien). Avec le flux PKCE de `sb`, il faudrait ouvrir l'email dans le
// navigateur et sur le site qui ont fait la demande : depuis Gmail sur un autre appareil, ou vers Kaz An Nou qui reçoit les liens de toutes les applis, il échoue.
const lienMdp = (email, retour = 'https://immo.ilo-tech.com/?nouveau-mdp=1') => window.supabase.createClient(CFG.url, CFG.cle, { auth: { flowType: 'implicit',
  persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'ilotech-lien-mdp' } }).auth.resetPasswordForEmail(email, { redirectTo: retour });
const WA = '596696482678';   // territoires, fuseaux et indicatifs : commun/territoires.js

const CATS = { concert: ['🎤', 'Concerts'], soiree: ['🪩', 'Soirées'], festival: ['🎪', 'Festivals'], sport: ['🏃', 'Sport'], culture: ['🎭', 'Culture'],
  famille: ['👨‍👩‍👧', 'En famille'], atelier: ['🎨', 'Ateliers'], sortie: ['⛵', 'Sorties'], pro: ['💼', 'Pro et conférences'],
  excursion: ['🏝️', 'Excursions'], nautique: ['🤿', 'Activités nautiques'], visite: ['🗺️', 'Visites guidées'], randonnee: ['🥾', 'Randonnées'],
  gastronomie: ['🍹', 'Gastronomie et rhum'], bien_etre: ['🧘', 'Bien-être'], loisir: ['🎯', 'Loisirs'] };
// expériences (excursions, activités, visites…) : réservables à plusieurs dates ; les autres catégories sont des événements
const CATS_XP = ['excursion', 'nautique', 'visite', 'randonnee', 'gastronomie', 'bien_etre', 'loisir'];
const catsDe = genre => Object.entries(CATS).filter(([k]) => (genre === 'experience') === CATS_XP.includes(k));
const duree = m => m >= 1440 ? `${Math.round(m / 1440)} jour${m >= 2880 ? 's' : ''}` : m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}` : `${m} min`;
const ST_BILLET = { reserve: ['att', 'À payer à l’entrée'], paye: ['ok', 'Valide'], utilise: ['gris', 'Utilisé'], annule: ['ko', 'Annulé'] };
const ST_EV = { brouillon: ['gris', 'Brouillon'], en_attente: ['att', 'En validation'], publie: ['ok', 'En ligne'], refuse: ['ko', 'Refusé'], annule: ['ko', 'Annulé'] };

// ---------------------------------------------------------------- outils
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = n => Number(n) === 0 ? 'Gratuit' : (Math.round(Number(n) * 100) / 100).toLocaleString('fr-FR', { minimumFractionDigits: Number(n) % 1 ? 2 : 0 }) + ' €';
const fmt = (d, o, fuseau = 'America/Martinique') => new Date(d).toLocaleString('fr-FR', { timeZone: fuseau || 'America/Martinique', ...o });
const quand = (d, fuseau) => fmt(d, { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }, fuseau)
  + (fuseau && fuseau !== Intl.DateTimeFormat().resolvedOptions().timeZone ? ' (heure locale)' : '');
const jourMois = (d, fuseau) => ({ j: fmt(d, { day: 'numeric' }, fuseau), m: fmt(d, { month: 'short' }, fuseau).replace('.', '') });
const tag = ([c, t]) => `<span class="tag ${c}">${esc(t)}</span>`;
const photo = p => !p ? '' : /^https:\/\//.test(p) ? p : PRET ? sb.storage.from('photos').getPublicUrl(p).data.publicUrl : '';
const wa = (tel, txt) => `https://wa.me/${telInternational(tel || WA) || WA}?text=${encodeURIComponent(txt)}`;
const lieuEv = e => `${esc(e.lieu)}, ${esc(e.commune)}${e.territoire && e.territoire !== 'Autre pays' ? ' · ' + esc(e.territoire) : ''}`;
const optsCats = (v, genre = CATS_XP.includes(v) ? 'experience' : 'evenement') => catsDe(genre).map(([k, [i, t]]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${i} ${esc(t)}</option>`).join('');
const param = () => Object.fromEntries(new URLSearchParams(location.hash.split('?')[1] || ''));
const aller = h => { if (location.hash === h) rendre(); else location.hash = h; };
// ---------------------------------------------------------------- coquille « appli » (barre d'onglets, retour, transitions, squelettes)
let apRang = 0, apPage = null, apPremier = null, apRestaure = null, apRecul = false;
const apDefil = {};
const vue = h => { $('#app').innerHTML = h; if (apRestaure) window.scrollTo(0, apRestaure); if (apPremier) { const f = apPremier; apPremier = null; f(); } titreBarre(); };
const icoSvg = d => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICO = {
  explorer: icoSvg('<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>'),
  carte: icoSvg('<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'),
  billets: icoSvg('<path d="M3 9a2 2 0 0 1 0 6v3h18v-3a2 2 0 0 1 0-6V6H3z"/><path d="M14 6v12" stroke-dasharray="2 2.5"/>'),
  agenda: icoSvg('<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
  profil: icoSvg('<circle cx="12" cy="8.5" r="3.7"/><path d="M4.5 20c.8-3.6 3.8-5.5 7.5-5.5s6.7 1.9 7.5 5.5"/>'),
  orga: icoSvg('<path d="M4 14v-4a1 1 0 0 1 1-1h3l8-4v14l-8-4H5a1 1 0 0 1-1-1z"/><path d="M19 9.5v5"/>'),
  retour: icoSvg('<path d="M15 5l-7 7 7 7"/>'),
  cloche: icoSvg('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 21h4"/>')
};
// 5 onglets au plus : l'espace organisateur prend la place de l'agenda (l'agenda reste accessible depuis le profil)
const ongletsApp = () => [['#/', 'explorer', 'Explorer'], ['#/carte', 'carte', 'Carte'], ['#/billets', 'billets', 'Billets'],
  moi && estOrga() ? ['#/orga', 'orga', 'Organisateur'] : ['#/agenda', 'agenda', 'Agenda'], [moi ? '#/profil' : '#/connexion', 'profil', moi ? 'Profil' : 'Connexion']];
const estRacine = h => [...ongletsApp().map(o => o[0]), '#/connexion'].includes(h);
const sqCartes = n => `<div class="sq-g">${'<div class="sq sq-c"></div>'.repeat(n)}</div>`;
const sqPage = () => `<div class="wrap squelette" aria-busy="true" aria-label="Chargement"><div class="sq sq-t"></div><div class="sq sq-l"></div><div class="sq sq-l court"></div>${sqCartes(6)}</div>`;
const attenteApp = () => { $('#app').innerHTML = sqPage(); };
function sensApp(prec, h) {
  const st = history.state;
  let s = 'avant';
  if (st && typeof st.rang === 'number') { s = st.rang < apRang ? 'retour' : st.rang === apRang ? 'meme' : 'avant'; apRang = st.rang; }
  else { apRang += 1; try { history.replaceState({ rang: apRang }, ''); } catch (e) { /* historique indisponible */ } }
  apRecul = s === 'retour';
  if (prec === h) return 'meme';
  if (estRacine(h) && (s === 'avant' || estRacine(prec))) return 'onglet';
  return s;
}
// barre du haut sur téléphone : retour + titre de la page sur les pages intérieures
function barreApp(h) {
  const racine = estRacine(h);
  document.body.dataset.racine = racine ? 'oui' : 'non';
  const r = $('#retourApp'); if (r) { r.hidden = racine; if (!r.firstChild) r.innerHTML = ICO.retour; }
}
function titreBarre() {
  const t = $('#titreApp'), h1 = $('#app h1'); if (!t) return;
  t.textContent = h1 ? h1.textContent.replace(/\s+/g, ' ').trim() : '';
}
function revenir() {
  if ((history.state?.rang || 1) > 1) return history.back();
  const [, a] = (location.hash || '#/').split('?')[0].split('/');
  aller(a === 'controle' ? '#/profil' : a === 'imprimer' ? '#/billets' : '#/');
}
// clavier ouvert : la barre du bas s'efface
document.addEventListener('focusin', e => { if (e.target.matches?.('input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=button]):not([type=submit]),textarea')) document.body.classList.add('clavier'); });
document.addEventListener('focusout', () => document.body.classList.remove('clavier'));
// territoire choisi par le visiteur, retenu sur cet appareil ('' = tous)
function terrPrefere(v) { try { if (v !== undefined) localStorage.setItem('evpTerritoire', v); return localStorage.getItem('evpTerritoire') ?? ''; } catch (e) { return v ?? ''; } }
function toast(m, ko = false) { const t = document.createElement('div'); t.className = 'toast' + (ko ? ' ko' : ''); t.textContent = m; t.setAttribute('role', 'status'); document.body.appendChild(t); setTimeout(() => t.remove(), ko ? 6000 : 3500); }
function erreur(e) {
  const m = String(e?.message || e || '');
  if (/row-level security|permission denied/i.test(m)) return 'Action non autorisée pour votre compte.';
  if (/Invalid login credentials/i.test(m)) return 'Email ou mot de passe incorrect.';
  if (/already registered|already exists/i.test(m)) return 'Un compte existe déjà avec cet email.';
  if (/Password should be/i.test(m)) return 'Mot de passe trop court (8 caractères minimum).';
  if (/rate limit|too many/i.test(m)) return 'Trop d’essais, réessayez dans quelques minutes.';
  if (/Failed to fetch|NetworkError/i.test(m)) return 'Connexion impossible. Vérifiez votre internet.';
  return m || 'Une erreur est survenue.';
}
// une page quittée pendant son chargement ne doit pas revenir écraser la suivante : ses lectures (GET) restent sans suite ; les écritures vont toujours au bout
let navJeton = 0;
const qBrut = async p => { const { data, error } = await p; if (error) throw error; return data; };
async function garder(p) {
  const j = navJeton;
  try { const r = await p; if (j === navJeton) return r; } catch (e) { if (j === navJeton) throw e; }
  return new Promise(() => {});
}
const q = p => p?.method === 'GET' ? garder(qBrut(p)) : qBrut(p);
async function reduire(f) {
  if (!/^image\//.test(f.type)) throw new Error('Choisissez une image (JPEG, PNG ou WebP).');
  const img = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return new Promise(r => c.toBlob(r, 'image/jpeg', .85));
}
async function envoyerPhoto(f) {
  const chemin = `${moi.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  await q(sb.storage.from('photos').upload(chemin, await reduire(f), { contentType: 'image/jpeg' })); return chemin;
}
// bibliothèque QR code (lib/qrcode.js), chargée seulement quand un billet s'affiche (Mes billets, impression, invitation)
function chargerQRCode() {
  if (window.qrcode) return Promise.resolve(window.qrcode);
  return new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'lib/qrcode.js?v=1.4.4'; s.onload = () => ok(window.qrcode); s.onerror = ko; document.head.appendChild(s); });
}
const qrSvg = code => { const qr = window.qrcode(0, 'M'); qr.addData(code); qr.make(); return qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); };
const ICO_DRAPEAU = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>';
// base v3 (pass/eventpass3.sql : activités encadrées, annulation motivée) installée ? Sans elle, les écrans gardent l'ancienne façon de faire.
let v3P = null;
const baseV3 = () => v3P ??= (PRET ? sb.from('evenements').select('encadree').limit(1).then(r => !r.error, () => false) : Promise.resolve(false));
const CATS_ENCADREES = ['nautique', 'randonnee'];   // toujours encadrées (la base l'impose aussi)

// organisateur : SIRET (14 chiffres, clé de Luhn ; La Poste : somme des chiffres multiple de 5) ou RNA d'association (W + 9 caractères),
// même règle que la base (identifiant_orga_valide)
const identOrga = s => String(s || '').replace(/[\s.-]/g, '').toUpperCase();
function identOrgaValide(s) {
  const x = identOrga(s);
  if (/^W[0-9A-Z]{9}$/.test(x)) return true;
  if (!/^[0-9]{14}$/.test(x)) return false;
  let somme = 0, chiffres = 0;
  for (let i = 1; i <= 14; i++) { let d = Number(x[14 - i]); chiffres += d; if (i % 2 === 0) { d *= 2; if (d > 9) d -= 9; } somme += d; }
  return somme % 10 === 0 || (x.startsWith('356000000') && chiffres % 5 === 0);
}
const identLisible = s => /^W/.test(s || '') ? 'RNA ' + s : 'SIRET ' + String(s || '').replace(/^(\d{3})(\d{3})(\d{3})(\d{5})$/, '$1 $2 $3 $4');

// « Mes billets » sans réseau : la dernière liste reste sur cet appareil (les QR codes sont dessinés sur place), effacée à la déconnexion
const CLE_BILLETS = 'evpBillets';
function billetsLocaux() { try { const x = JSON.parse(localStorage.getItem(CLE_BILLETS)); return x && Array.isArray(x.b) ? x : null; } catch (e) { return null; } }
function garderBillets(b) { try { localStorage.setItem(CLE_BILLETS, JSON.stringify({ uid: moi?.id, quand: Date.now(), b })); } catch (e) { /* stockage plein ou bloqué */ } }
function oublierBillets() { try { localStorage.removeItem(CLE_BILLETS); } catch (e) { /* stockage indisponible */ } }

// ---------------------------------------------------------------- signaler (règlement européen sur les services numériques) : commun/signalements.sql,
// examiné dans ILO Central (Modération) ; la décision motivée arrive dans les notifications. Bouton [data-signaler] : type, id, univers, nom
const MOTIFS_SIG = [['arnaque', 'Arnaque, faux événement ou prix trompeur'], ['faux', 'Fausse information ou faux organisateur'], ['danger', 'Danger ou sécurité insuffisante'],
  ['harcelement', 'Insulte, harcèlement ou menace'], ['illegal', 'Contenu ou vente illégale (alcool à des mineurs, revente de billets…)'], ['choquant', 'Contenu choquant'],
  ['droits', 'Affiche, photo ou texte copiés sans droit'], ['autre', 'Autre chose']];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function signaler(d) {
  const g = document.createElement('dialog'); g.className = 'dlg'; g.setAttribute('aria-labelledby', 'tSig');
  g.innerHTML = `<form class="f" id="fSig"><div class="dlg-t"><h2 id="tSig">Signaler ${esc(d.nom || 'ce contenu')}</h2><button type="button" class="btn btn-s" data-fermer aria-label="Fermer">✕</button></div>
    <p class="muted petit" style="margin:0">Notre équipe examine chaque signalement et vous envoie sa décision motivée dans vos notifications. En cas de danger immédiat, appelez le 17 ou le 112.</p>
    <fieldset class="opt-g"><legend>Que se passe-t-il ?</legend>${MOTIFS_SIG.map(([k, t]) => `<label class="opt-c"><input type="radio" name="motif" value="${k}" required><span>${esc(t)}</span></label>`).join('')}</fieldset>
    <label>Précisions <span class="aide">(facultatif)</span><textarea name="details" maxlength="1000" style="min-height:70px"></textarea></label>
    <button class="btn btn-p">Envoyer le signalement</button></form>`;
  document.body.append(g); g.showModal();
  g.addEventListener('close', () => g.remove());
  g.addEventListener('click', e => { if (e.target.closest('[data-fermer]') || e.target === g) g.close(); });
  g.querySelector('form').addEventListener('submit', async e => {
    e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)), b = e.target.querySelector('.btn-p'); b.disabled = true;
    try {
      await q(sb.rpc('signaler', { app: 'eventpass', univ: d.univers === 'experiences' ? 'experiences' : 'events', type_objet: d.signaler || 'evenement',
        objet: UUID.test(d.id || '') ? d.id : null, motif_s: f.motif, texte: (f.details || '').trim() }));
      g.close(); toast('Merci : le signalement est envoyé. La décision arrivera dans vos notifications.');
    } catch (err) { toast(erreur(err), true); b.disabled = false; }
  });
}
document.addEventListener('click', e => { const b = e.target.closest('[data-signaler]'); if (!b) return; e.preventDefault(); if (exigeCompte()) signaler(b.dataset); });

// ---------------------------------------------------------------- session
let moi = null, profil = null, joueur = null, nbNotifs = 0, favEv = new Set();
async function chargerMoi() {
  moi = null; profil = null; joueur = null; nbNotifs = 0; favEv = new Set(); if (!PRET) return;
  const s = await sb.auth.getSession();
  moi = s.data?.session?.user || null;
  if (!moi) { if (!s.error) oublierBillets(); return; }   // vraiment déconnecté (pas seulement hors réseau) : la copie des billets part
  const [p, j, n, fv] = await Promise.all([
    qBrut(sb.from('profiles').select('*').eq('id', moi.id).maybeSingle()),
    qBrut(sb.rpc('mon_profil_joueur')).catch(() => []),
    qBrut(sb.from('notifs').select('id').eq('lu', false)).catch(() => []),
    qBrut(sb.from('favoris_ev').select('evenement_id')).catch(() => [])]);
  profil = p; joueur = j?.[0] || null; nbNotifs = n.length; favEv = new Set(fv.map(x => x.evenement_id));
}
// badges du profil joueur (attribués par le serveur selon les entrées réellement validées)
const BADGES = {
  premiere_partie: ['🌟', 'Première sortie', '1re entrée validée'], habitue: ['🎟️', 'Habitué', '5 entrées validées'], legende: ['👑', 'Légende', '20 entrées validées'],
  festivalier: ['🎪', 'Festivalier', 'un festival'], noctambule: ['🌙', 'Noctambule', '3 soirées'], curieux: ['🧭', 'Curieux', '4 catégories différentes'],
  explorateur: ['✈️', 'Explorateur', 'des sorties dans 2 territoires'], collectionneur: ['⭐', 'Collectionneur', '5 événements en favoris'] };
const barreXp = (j, gros) => `<span class="${gros ? 'grosse-barre' : 'barre-xp'}"><i style="width:${Math.max(6, Math.round((j?.xp_niveau || 0) / 3))}%"></i></span>`;
// carte Leaflet (hébergée sur le site), chargée seulement quand on en a besoin
// (nom différent de « leaflet » : la bibliothèque crée une variable globale de ce nom)
function chargerCarte() {
  if (window.L) return Promise.resolve(window.L);
  return new Promise((ok, ko) => {
    const c = document.createElement('link'); c.rel = 'stylesheet'; c.href = 'lib/leaflet/leaflet.css'; document.head.appendChild(c);
    const s = document.createElement('script'); s.src = 'lib/leaflet/leaflet.js'; s.onload = () => ok(window.L); s.onerror = ko; document.head.appendChild(s);
  });
}
function fondCarte(L, el, centre, zoom) {
  const m = L.map(el, { scrollWheelZoom: false }).setView(centre, zoom);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap' }).addTo(m);
  return m;
}
const CENTRES = { Martinique: [14.64, -61.02, 10], Guadeloupe: [16.2, -61.55, 10], Guyane: [4.6, -52.8, 8], 'Saint-Martin': [18.07, -63.06, 12], 'Saint-Barthélemy': [17.9, -62.83, 13],
  'La Réunion': [-21.13, 55.53, 10], Mayotte: [-12.82, 45.15, 11], 'Hexagone et Corse': [46.6, 2.4, 5] };
const estOrga = () => profil && (profil.orga === 'valide' || profil.role === 'admin');
const exigeCompte = () => { if (moi) return true; aller('#/connexion?retour=' + encodeURIComponent(location.hash)); return false; };

function nav() {
  const h = location.hash || '#/', on = p => h.startsWith(p) ? 'on' : '';
  const b = n => n ? `<span class="badge">${n}</span>` : '';
  // l'administration (validation des organisateurs et des événements, signalements) se fait dans ILO Central
  $('#nav').innerHTML = `<a href="#/" class="${h === '#/' ? 'on' : ''}">Sorties</a><a href="#/carte" class="${on('#/carte')}">Carte</a>
    ${moi ? `<a href="#/billets" class="${on('#/billets')}">Billets</a><a href="#/agenda" class="${on('#/agenda')}">Agenda</a><a href="#/orga" class="${on('#/orga')}">${estOrga() ? 'Organisateur' : 'Organiser'}</a>${profil?.role === 'admin' ? '<a href="https://central.ilo-tech.com/" title="Administration de l’écosystème IloTech">ILO Central ↗</a>' : ''}
      <a class="cloche" href="#/notifs" aria-label="Notifications">🔔${b(nbNotifs)}</a>
      <a class="hud" href="#/profil" title="Mon niveau et mes badges"><span class="niv">${joueur?.niveau || 1}</span><span class="px">${joueur?.xp || 0} XP</span>${barreXp(joueur)}</a>`
      : `<a href="#/orga">Organiser</a><a href="#/connexion" class="${on('#/connexion')}">Connexion</a><a class="btn btn-p btn-s" href="#/inscription">Commencer</a>`}`;
  const actif = ([href]) => href === '#/' ? h.split('?')[0] === '#/' : href === '#/connexion' ? on('#/profil') || on('#/connexion') : on(href);
  $('#bas').innerHTML = ongletsApp().map(o => `<a href="${o[0]}" class="${actif(o) ? 'on' : ''}" ${actif(o) ? 'aria-current="page"' : ''}><span>${ICO[o[1]]}</span>${o[2]}</a>`).join('');
  const cl = $('#clocheApp'); if (cl) { cl.hidden = !moi; cl.innerHTML = ICO.cloche + b(nbNotifs); cl.setAttribute('aria-label', nbNotifs ? `Notifications, ${nbNotifs} nouvelle${nbNotifs > 1 ? 's' : ''}` : 'Notifications'); }
}

document.addEventListener('click', async ev => {
  const f = ev.target.closest('[data-favev]'); if (!f) return;
  ev.preventDefault(); ev.stopPropagation(); const id = f.dataset.favev;
  try {
    if (favEv.has(id)) { await q(sb.from('favoris_ev').delete().eq('evenement_id', id)); favEv.delete(id); }
    else { await q(sb.from('favoris_ev').insert({ evenement_id: id })); favEv.add(id); toast('★ Ajouté à votre agenda'); }
    document.querySelectorAll(`[data-favev="${id}"]`).forEach(x => { x.classList.toggle('on', favEv.has(id)); x.textContent = x.dataset.texte ? (favEv.has(id) ? '♥ En favori' : '♡ Favori') : (favEv.has(id) ? '♥' : '♡'); });
  } catch (err) { toast(erreur(err), true); }
});

// ---------------------------------------------------------------- accueil
const coeurEv = e => moi ? `<button class="coeur ${favEv.has(e.id) ? 'on' : ''}" data-favev="${e.id}" aria-label="Favori">${favEv.has(e.id) ? '♥' : '♡'}</button>` : '';
const carteEv = (e, prix, nbDates = 1) => {
  const d = jourMois(e.debut, e.fuseau);
  return `<a class="ev" href="#/evenement/${e.id}"><div class="aff">${e.affiche ? `<img src="${esc(photo(e.affiche))}" alt="Affiche : ${esc(e.titre)}" loading="lazy">` : `<span class="vide">${CATS[e.categorie]?.[0] || '🎉'}</span>`}
    <span class="date"><b>${esc(d.j)}</b><small>${esc(d.m)}</small></span>${coeurEv(e)}</div>
    <div class="corps"><span class="tag">${CATS[e.categorie]?.[0] || ''} ${esc(CATS[e.categorie]?.[1] || '')}</span>${e.statut === 'annule' ? ' ' + tag(ST_EV.annule) : ''}
      <h3>${esc(e.titre)}</h3><div class="muted petit">${esc(fmt(e.debut, { weekday: 'short', hour: '2-digit', minute: '2-digit' }, e.fuseau))}${nbDates > 1 ? ` · <b>+${nbDates - 1} date${nbDates > 2 ? 's' : ''}</b>` : ''}${e.duree_min ? ' · ⏱️ ' + duree(e.duree_min) : ''} · ${lieuEv(e)}</div>
      ${prix ? `<div class="prix">${prix.max === 0 ? 'Gratuit' : 'Dès ' + eur(prix.minPayant) + (prix.min === 0 ? ' · gratuit possible' : '')}</div>` : ''}</div></a>`;
};
async function prixMini(ids) {
  if (!ids.length) return {};
  const t = await q(sb.from('billets_types').select('evenement_id, prix').in('evenement_id', ids));
  const m = {};
  t.forEach(x => { const p = Number(x.prix), o = m[x.evenement_id] || (m[x.evenement_id] = { min: Infinity, max: 0, minPayant: Infinity }); o.min = Math.min(o.min, p); o.max = Math.max(o.max, p); if (p > 0) o.minPayant = Math.min(o.minPayant, p); });
  return m;
}
const videEv = () => `<div class="vide-etat"><div class="ico">🎟️</div><h3>Les premiers événements arrivent</h3>
  <p class="muted">Concerts, soirées, festivals, sorties en mer : les organisateurs publient bientôt ici, aux Antilles, en Guyane, à La Réunion, dans l’Hexagone et ailleurs. Vous organisez un événement ? Vendez vos billets gratuitement.</p>
  <a class="btn btn-p" href="#/orga">Publier mon événement</a></div>`;

async function pageAccueil() {
  const p = param(), xp = p.genre === 'experience';
  vue(`<section class="hero"><div class="wrap">
    <div class="seg-genre"><a href="#/" class="${xp ? '' : 'on'}">🎉 Événements</a><a href="#/?genre=experience" class="${xp ? 'on' : ''}">🌴 Expériences</a></div>
    ${xp ? `<h1>Vivez l’île, <em>réservez l’expérience</em>.</h1>
    <p>Excursions en catamaran, plongée, kayak, visites de distilleries, randonnées, cours de cuisine créole : des guides et prestataires d’ici, vérifiés, avec votre billet QR code sur le téléphone.</p>`
    : `<h1>Sortir près de chez vous, <em>billets en poche</em>.</h1>
    <p>Concerts, soirées, festivals, en Martinique, en Guadeloupe, en Guyane, à La Réunion, dans l’Hexagone et ailleurs : réservez en 2 clics, recevez votre billet avec QR code sur votre téléphone.</p>`}
    <form class="recherche" id="fRech">${xp ? '<input type="hidden" name="genre" value="experience">' : ''}<input name="q" placeholder="${xp ? 'Catamaran, plongée, distillerie…' : 'Artiste, soirée, lieu…'}" value="${esc(p.q || '')}" aria-label="Recherche">
      <select name="territoire" aria-label="Territoire">${optsTerritoires(p.territoire ?? terrPrefere(), 'Tous les territoires')}</select>
      <select name="quand" aria-label="Quand">${[['', 'Toutes les dates'], ['soir', 'Ce soir'], ['we', 'Ce week-end'], ['7', 'Les 7 prochains jours'], ['30', 'Ce mois-ci']].map(([k, t]) => `<option value="${k}" ${k === (p.quand || '') ? 'selected' : ''}>${t}</option>`).join('')}</select>
      <button class="btn btn-p">Rechercher</button></form></div></section>
    <div class="wrap"><div class="puces">${[['', '✨', 'Tout'], ...catsDe(xp ? 'experience' : 'evenement').map(([k, [i, t]]) => [k, i, t])].map(([k, i, t]) => `<a href="#/?${new URLSearchParams({ ...p, cat: k })}" class="${(p.cat || '') === k ? 'on' : ''}">${i} ${esc(t)}</a>`).join('')}</div>
      <section class="section"><div id="liste" class="grille" aria-busy="true">${'<div class="sq sq-ev"></div>'.repeat(6)}</div></section>
      <section class="section"><div class="vide-etat appel-pro">
        <div><h2>${xp ? 'Vous proposez des excursions ou des activités ?' : 'Vous organisez des événements ?'}</h2><p class="muted" style="margin:0">Inscription gratuite : réservations avec billet QR code, plusieurs dates en un clic, paiement sur place, contrôle avec votre téléphone. Commission de 5 % seulement sur les billets payants.</p></div>
        <a class="btn btn-p" href="#/orga">Devenir organisateur</a></div></section></div>`);
  $('#fRech').addEventListener('submit', e => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)); terrPrefere(d.territoire); const u = new URLSearchParams(); Object.entries({ ...d, cat: p.cat || '' }).forEach(([k, v]) => (v || k === 'territoire') && u.set(k, v)); aller('#/?' + u); });
  if (!PRET) return ($('#liste').innerHTML = videEv());
  try {
    let r = sb.from('evenements').select('*').in('statut', ['publie', 'annule']).eq('genre', xp ? 'experience' : 'evenement').gte('debut', new Date(Date.now() - 6 * 36e5).toISOString()).order('debut').limit(xp ? 200 : 60);
    if (p.cat) r = r.eq('categorie', p.cat);
    const terr = p.territoire ?? terrPrefere();
    if (terr) r = r.eq('territoire', terr);
    const fin = (() => {
      const n = new Date(), fz = fuseauDe(terr), [jj] = utcVersLocal(n.toISOString(), fz).split('T');
      const jsem = new Date(jj + 'T12:00:00Z').getUTCDay(), finJour = k => { const x = new Date(jj + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + k); return localVersUTC(x.toISOString().slice(0, 10) + 'T06:00', fz); };
      if (p.quand === 'soir') return finJour(1);
      if (p.quand === 'we') return finJour(((7 - jsem) % 7) + 1);
      if (p.quand) return new Date(n.getTime() + Number(p.quand) * 864e5).toISOString();
      return null;
    })();
    if (fin) r = r.lte('debut', fin);
    let ev = await q(r);
    if (p.q) { const m = p.q.toLowerCase(); ev = ev.filter(e => (e.titre + ' ' + e.lieu + ' ' + e.commune + ' ' + e.description).toLowerCase().includes(m)); }
    // expériences : une carte par expérience (sa prochaine date), avec le nombre de dates proposées
    const nbDates = {};
    if (xp) { ev.forEach(e => { const k = e.serie || e.id; nbDates[k] = (nbDates[k] || 0) + 1; }); const vu = new Set(); ev = ev.filter(e => { const k = e.serie || e.id; if (vu.has(k)) return false; vu.add(k); return true; }); }
    const pm = await prixMini(ev.map(e => e.id));
    $('#liste').className = ev.length ? 'grille' : '';
    $('#liste').innerHTML = ev.length ? ev.map(e => carteEv(e, pm[e.id], nbDates[e.serie || e.id] || 1)).join('') : (p.q || p.cat || p.quand || (p.territoire ?? terrPrefere()) ? '<div class="vide-etat"><div class="ico">🔎</div><h3>Aucun événement pour cette recherche</h3><a href="#/">Tout voir</a></div>' : videEv());
  } catch (e) { $('#liste').innerHTML = `<p>${esc(erreur(e))}</p>`; }
}

// ---------------------------------------------------------------- fiche événement + réservation
async function pageEvenement(id) {
  vue(sqPage());
  const e = await q(sb.from('evenements').select('*').eq('id', id).maybeSingle());
  if (!e) return vue('<div class="wrap vide-etat" style="margin-top:30px"><h3>Événement introuvable</h3><a href="#/">Tous les événements</a></div>');
  const [types, rest, orga] = await Promise.all([
    q(sb.from('billets_types').select('*').eq('evenement_id', id).order('ordre').order('prix')),
    q(sb.rpc('places_restantes', { evt: id })),
    q(sb.from('profiles').select('prenom, orga_nom, avatar, siret').eq('id', e.orga_id).maybeSingle())]);
  const restant = Object.fromEntries(rest.map(r => [r.type_id, r.restantes]));
  const fini = new Date(e.fin || e.debut) < new Date(), ferme = fini || e.statut !== 'publie';
  const choix = {};
  const xp = e.genre === 'experience', nomE = xp ? 'cette expérience' : 'cet événement';
  document.title = `${e.titre} — ${fmt(e.debut, { day: 'numeric', month: 'long' }, e.fuseau)} · ${e.commune} | EventPass`;
  const carte = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([e.lieu, e.adresse, e.commune, e.territoire === 'Autre pays' ? '' : e.territoire].filter(Boolean).join(', '))}`;
  // activité encadrée (nautique, randonnée…) : qualification de l'encadrant, assurance et consignes, affichées avant la réservation (NORME 10.6)
  const securite = xp && (e.encadree || CATS_ENCADREES.includes(e.categorie)) ? `<section class="securite" aria-labelledby="tSecu"><h2 id="tSecu">Activité encadrée : sécurité</h2>
      <div><span aria-hidden="true">🎓</span><p><b>Encadrant</b>${e.encadrant_diplome ? esc(e.encadrant_diplome) : '<span class="muted">non renseigné : demandez-le à l’organisateur</span>'}</p></div>
      <div><span aria-hidden="true">🛡️</span><p><b>Assurance responsabilité civile professionnelle</b>${e.assurance_rc ? esc(e.assurance_rc) : '<span class="muted">non renseignée</span>'}</p></div>
      <div><span aria-hidden="true">⚠️</span><p><b>Consignes de sécurité</b>${e.consignes_securite ? `<span class="consignes">${esc(e.consignes_securite)}</span>` : '<span class="muted">non renseignées</span>'}</p></div></section>` : '';
  const etatE = e.statut === 'annule' ? `<div class="bandeau-annule" role="status"><b>${xp ? 'Cette expérience est annulée' : 'Cet événement est annulé'}</b>${e.motif_annulation ? ` : ${esc(e.motif_annulation)}` : ''}.
      Les billets sont annulés et leurs détenteurs prévenus ; l’organisateur rembourse les billets déjà payés.</div>` : fini ? '<div class="vide-etat">Cet événement est terminé.</div>' : '';
  vue(`<div class="wrap"><div class="fiche">
    <div class="affiche">${e.affiche ? `<img src="${esc(photo(e.affiche))}" alt="Affiche : ${esc(e.titre)}">` : `<span style="position:absolute;inset:0;display:grid;place-items:center;font-size:90px">${CATS[e.categorie]?.[0] || '🎉'}</span>`}</div>
    <div><span class="tag">${CATS[e.categorie]?.[0]} ${esc(CATS[e.categorie]?.[1])}</span> ${e.statut !== 'publie' ? tag(ST_EV[e.statut]) : ''}
      <h1 style="font-size:clamp(28px,4vw,44px);margin-top:10px">${esc(e.titre)}</h1>
      <div class="infos"><div><span>📅</span><span>${esc(quand(e.debut, e.fuseau))}${e.fin ? ` → ${esc(fmt(e.fin, { hour: '2-digit', minute: '2-digit' }, e.fuseau))}` : ''}</span></div>
        <div><span>📍</span><span>${lieuEv(e)}${e.adresse ? `<br><span class="muted petit">${esc(e.adresse)}</span>` : ''}<br><a class="petit" href="${carte}" target="_blank" rel="noopener">Itinéraire ↗</a></span></div>
        <div><span>📣</span><span>Organisé par <b>${esc(orga?.orga_nom || orga?.prenom || 'un organisateur')}</b> <span class="tag ok">✓ Vérifié</span>${orga?.siret ? `<br><span class="muted petit">${esc(identLisible(orga.siret))}</span>` : ''}</span></div>
        ${e.age_min ? `<div><span>🔞</span><span>À partir de ${e.age_min} ans</span></div>` : ''}
        ${e.genre === 'experience' ? `${e.duree_min ? `<div><span>⏱️</span><span>Durée : ${duree(e.duree_min)}</span></div>` : ''}${e.rdv ? `<div><span>🚩</span><span>Rendez-vous : ${esc(e.rdv)}</span></div>` : ''}
          ${e.inclus ? `<div><span>✅</span><span>Inclus : ${esc(e.inclus)}</span></div>` : ''}${e.langues?.length ? `<div><span>🗣️</span><span>Langues : ${esc(e.langues.join(', '))}</span></div>` : ''}` : ''}</div>
        <div id="autresDates"></div>
      <div class="actions" style="margin-bottom:18px">${moi ? `<button class="btn btn-s ${favEv.has(e.id) ? 'btn-p' : ''}" data-favev="${e.id}" data-texte="1">${favEv.has(e.id) ? '♥ En favori' : '♡ Favori'}</button>` : ''}<button class="btn btn-s" id="partager">↗ Partager</button><button class="btn btn-s" id="ics">📅 Ajouter à mon agenda</button></div>
      ${securite}
      <h2 style="font-size:22px">Billets</h2>
      ${etatE}
      <div class="types">${types.map(t => { const r = restant[t.id] ?? 0, venteFinie = t.vente_fin && new Date(t.vente_fin) < new Date(); return `<div class="type">
        <div><b>${esc(t.nom)}</b><span class="prix">${eur(t.prix)}</span>${t.description ? `<div class="muted petit">${esc(t.description)}</div>` : ''}
          <div class="petit ${r <= 10 ? '' : 'muted'}">${r <= 0 ? 'Complet' : venteFinie ? 'Vente terminée' : r <= 10 ? `Plus que ${r} place${r > 1 ? 's' : ''} !` : `${r} places`}${Number(t.prix) > 0 ? ' · paiement à l’entrée' : ''}</div></div>
        ${!ferme && r <= 0 && !venteFinie ? `<button class="btn btn-s btn-j" data-attente="${t.id}">🔔 M’avertir</button>` : ''}${ferme || r <= 0 || venteFinie ? '' : `<div class="qte" data-type="${t.id}" data-max="${Math.min(r, t.max_commande)}"><button type="button" data-d="-1" aria-label="Moins">−</button><output>0</output><button type="button" data-d="1" aria-label="Plus">+</button></div>`}</div>`; }).join('') || '<p class="muted">Les billets ne sont pas encore en vente.</p>'}</div>
      <div class="panier" id="panier" hidden><div><b id="resume"></b></div>
        <div style="display:flex;gap:8px"><input id="promo" maxlength="20" placeholder="Code promo" aria-label="Code promo" style="flex:1;background:var(--fond2);border:2px solid var(--ligne);padding:10px;text-transform:uppercase"><button type="button" class="btn btn-s" id="appliquer">OK</button></div>
        <label class="f" style="display:grid;gap:4px;font-size:14px">Nom sur les billets<input id="titulaire" maxlength="80" value="${esc(profil ? (profil.prenom + ' ' + profil.nom).trim() : '')}" autocomplete="name"></label>
        <button class="btn btn-p" id="reserver">Réserver mes billets</button>
        <p class="muted petit" style="margin:0">Aucun paiement en ligne : les billets payants se règlent à l’entrée. Billet avec QR code dans « Mes billets », lisible même sans réseau.</p>
        <p class="mention">Pas de droit de rétractation pour un loisir à date déterminée (art. L221-28 12° du Code de la consommation). Billet personnel : revente interdite sans l’accord de l’organisateur.
          Si l’organisateur annule, vos billets sont annulés et ceux déjà payés remboursés par lui. <a href="cgu.html" target="_blank" rel="noopener">Conditions</a></p></div>
      <h2 style="font-size:22px;margin-top:26px">À propos</h2><p style="white-space:pre-line">${esc(e.description) || '<span class="muted">—</span>'}</p>
      ${e.lat != null && e.lng != null ? '<div class="minicarte" id="miniCarte"></div>' : ''}
      <p class="petit signaler"><button type="button" class="lien" data-signaler="evenement" data-id="${e.id}" data-univers="${xp ? 'experiences' : 'events'}" data-nom="${nomE}">${ICO_DRAPEAU} Signaler ${nomE}</button></p></div></div></div>`);
  let promo = null;   // { code, remise_pct, remise_eur } validé par le serveur
  if (e.lat != null && e.lng != null) chargerCarte().then(L => { const m = fondCarte(L, 'miniCarte', [e.lat, e.lng], 14); L.marker([e.lat, e.lng]).addTo(m).bindPopup(esc(e.lieu)); }).catch(() => {});
  document.querySelectorAll('[data-attente]').forEach(bt => bt.addEventListener('click', async () => {
    if (!exigeCompte()) return;
    try { await q(sb.from('attente').insert({ type_id: bt.dataset.attente })); toast('🔔 Vous serez prévenu si une place se libère.'); bt.disabled = true; }
    catch (err) { toast(/duplicate|unique/i.test(err.message) ? 'Vous êtes déjà sur la liste d’attente.' : erreur(err), true); }
  }));
  $('#appliquer')?.addEventListener('click', async () => {
    const code = $('#promo').value.trim(); if (!code) return;
    if (!exigeCompte()) return;
    try { const [c] = await q(sb.rpc('tester_code', { evt: id, code_saisi: code })); promo = { code, ...c }; toast(`Code appliqué : −${c.remise_pct ? c.remise_pct + ' %' : eur(c.remise_eur)}`); maj(); }
    catch (err) { promo = null; toast(erreur(err), true); maj(); }
  });
  const maj = () => {
    const n = Object.values(choix).reduce((a, b) => a + b, 0);
    const remise = p => promo ? Math.max(0, Math.round((promo.remise_pct ? p * (100 - promo.remise_pct) / 100 : p - Number(promo.remise_eur)) * 100) / 100) : p;
    const total = types.reduce((s, t) => s + (choix[t.id] || 0) * remise(Number(t.prix)), 0);
    $('#panier').hidden = !n; $('#resume').textContent = `${n} billet${n > 1 ? 's' : ''} · ${total ? eur(total) + ' à régler à l’entrée' : 'gratuit'}`;
  };
  document.querySelectorAll('.qte').forEach(qt => qt.addEventListener('click', ev => {
    const b = ev.target.closest('[data-d]'); if (!b) return;
    const id = qt.dataset.type, max = Number(qt.dataset.max);
    choix[id] = Math.max(0, Math.min(max, (choix[id] || 0) + Number(b.dataset.d))); qt.querySelector('output').textContent = choix[id]; maj();
  }));
  $('#reserver')?.addEventListener('click', async ev => {
    if (!exigeCompte()) return;
    const nom = $('#titulaire').value.trim(); if (!nom) return toast('Indiquez le nom sur les billets.', true);
    ev.target.disabled = true;
    try {
      for (const [type_billet, nombre] of Object.entries(choix)) if (nombre) await q(sb.rpc('reserver_billets', { type_billet, nombre, nom_titulaire: nom, code_saisi: promo?.code || null }));
      toast('🎉 C’est réservé ! Vos billets sont prêts.'); aller('#/billets');
    } catch (err) { toast(erreur(err), true); ev.target.disabled = false; }
  });
  $('#partager').addEventListener('click', async () => {
    const u = location.href;
    try { if (navigator.share) await navigator.share({ title: e.titre, text: `${e.titre} · ${quand(e.debut, e.fuseau)}`, url: u }); else { await navigator.clipboard.writeText(u); toast('Lien copié !'); } } catch (x) { /* partage annulé */ }
  });
  $('#ics').addEventListener('click', () => telechargerIcs(e));
  if (e.serie) {
    const autres = await q(sb.from('evenements').select('id, debut, fuseau').eq('serie', e.serie).eq('statut', 'publie').gte('debut', new Date().toISOString()).order('debut').limit(40)).catch(() => []);
    if (autres.length > 1 && $('#autresDates')) $('#autresDates').innerHTML = `<div class="bloc-dates"><b>📅 Autres dates</b><div class="puces" style="padding:8px 0 0">${autres.map(x => `<a href="#/evenement/${x.id}" class="${x.id === e.id ? 'on' : ''}">${esc(fmt(x.debut, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }, x.fuseau))}</a>`).join('')}</div></div>`;
  }
}
function telechargerIcs(e) {
  const f = d => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const net = s => String(s || '').replace(/[,;\\]/g, m => '\\' + m).replace(/\n/g, '\\n');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//IloTech//EventPass//FR', 'BEGIN:VEVENT', `UID:${e.id}@pass.ilo-tech.com`, `DTSTAMP:${f(Date.now())}`, `DTSTART:${f(e.debut)}`,
    `DTEND:${f(e.fin || new Date(new Date(e.debut).getTime() + 4 * 36e5))}`, `SUMMARY:${net(e.titre)}`, `LOCATION:${net(e.lieu + ', ' + e.commune)}`, `URL:${location.origin + location.pathname}#/evenement/${e.id}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = 'evenement.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------------------------------------------------------------- mes billets
// La liste s'affiche d'abord depuis la copie de cet appareil (aussitôt, même sans réseau à l'entrée), puis la version du serveur la remplace
// et devient la nouvelle copie. Hors connexion, la copie reste, avec ses QR codes ; annuler et le PDF attendent le réseau.
async function pageBillets() {
  await chargerQRCode();   // le QR code n'est chargé qu'ici (et à l'impression), pas au démarrage
  const local = billetsLocaux(), copie = local && (!moi || local.uid === moi.id) ? local : null;
  if (copie) dessinerBillets(copie.b, copie.quand, !moi);
  if (!PRET || !moi) { if (!copie) exigeCompte(); return; }
  if (!copie) vue(sqPage());
  let b;
  try {
    b = await q(sb.from('billets').select(`id, code, statut, prix, titulaire, created_at, evenement_id, billets_types(nom), evenements(id, titre, debut, fin, lieu, commune, territoire, fuseau, statut${await baseV3() ? ', motif_annulation' : ''})`)
      .eq('acheteur', moi.id).order('created_at', { ascending: false }).limit(200));
  } catch (err) {
    if (!copie) throw err;
    if (location.hash.startsWith('#/billets')) dessinerBillets(copie.b, copie.quand, true);
    return;
  }
  garderBillets(b);
  if (location.hash.startsWith('#/billets')) dessinerBillets(b);
}
function dessinerBillets(b, copieDu = null, horsLigne = false) {
  const parEv = {}; b.forEach(x => { if (x.evenements) (parEv[x.evenement_id] = parEv[x.evenement_id] || { e: x.evenements, l: [] }).l.push(x); });
  const groupes = Object.values(parEv).sort((a, c) => new Date(a.e.debut) - new Date(c.e.debut));
  const avenir = groupes.filter(g => new Date(g.e.debut) > new Date(Date.now() - 12 * 36e5)), passes = groupes.filter(g => !avenir.includes(g));
  const bloc = g => `<h2 style="font-size:20px;margin-top:22px"><a href="#/evenement/${g.e.id}">${esc(g.e.titre)}</a></h2><p class="muted" style="margin-top:-6px">${esc(quand(g.e.debut, g.e.fuseau))} · ${lieuEv(g.e)}</p>
    ${g.e.statut === 'annule' ? `<div class="bandeau-annule petit" role="status"><b>Événement annulé par l’organisateur</b>${g.e.motif_annulation ? ` : ${esc(g.e.motif_annulation)}` : ''}. Vos billets sont annulés ; les billets déjà payés vous sont remboursés par l’organisateur.</div>` : ''}
    ${g.l.map(x => `<div class="billet ${x.statut}"><div class="qr" data-plein="${esc(x.code)}" title="Agrandir">${x.statut === 'annule' ? '' : qrSvg(x.code)}</div>
      <div><h3>${esc(x.billets_types?.nom || 'Billet')} · ${eur(x.prix)}</h3><div class="muted">${esc(x.titulaire)}</div><div class="code">${esc(x.code)}</div>
        <div style="margin:6px 0">${tag(ST_BILLET[x.statut])}</div>
        <div class="actions">${x.statut !== 'annule' && x.statut !== 'utilise' ? `<button class="btn btn-s btn-noir" data-plein="${esc(x.code)}">Agrandir pour l’entrée</button>${copieDu ? '' : `<a class="btn btn-s" href="#/imprimer/${x.id}">⬇ PDF</a><button class="btn btn-s btn-ko" data-annuler="${x.id}">Annuler</button>`}` : ''}</div></div></div>`).join('')}`;
  const date = copieDu ? new Date(copieDu).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
  vue(`<div class="wrap" style="padding-top:22px;max-width:760px"><h1>Mes billets</h1>
    ${copieDu ? `<p class="copie-locale${horsLigne ? ' hors' : ''}" role="status">${horsLigne ? `<b>Hors connexion</b> : vos billets enregistrés sur ce téléphone (le ${esc(date)}). Ils restent valables : montrez le QR code à l’entrée.` : `Billets enregistrés sur ce téléphone le ${esc(date)} · mise à jour…`}</p>` : ''}
    ${b.length ? avenir.map(bloc).join('') + (passes.length ? '<h2 style="margin-top:34px" class="muted">Événements passés</h2>' + passes.map(bloc).join('') : '') : '<div class="vide-etat"><div class="ico">🎟️</div><h3>Aucun billet pour l’instant</h3><a class="btn btn-p" href="#/">Trouver une sortie</a></div>'}
    <p class="muted petit">Montrez le QR code à l’entrée, écran à fond. Une fois cette page ouverte, vos billets restent lisibles sur ce téléphone, même sans réseau.</p></div>`);
  $('#app').onclick = async ev => {
    const p = ev.target.closest('[data-plein]'), a = ev.target.closest('[data-annuler]');
    if (p) {
      const d = document.createElement('div'); d.className = 'plein'; d.tabIndex = -1; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Billet ' + p.dataset.plein);
      d.innerHTML = `<div><div class="qr">${qrSvg(p.dataset.plein)}</div><p style="font:800 28px monospace;letter-spacing:3px">${esc(p.dataset.plein)}</p><p>Touchez pour fermer</p></div>`;
      d.onclick = () => d.remove(); d.onkeydown = k => { if (k.key === 'Escape') d.remove(); }; document.body.appendChild(d); d.focus();
    }
    if (a && confirm('Annuler ce billet ? La place sera remise en vente.')) { try { await q(sb.rpc('annuler_billet', { billet: a.dataset.annuler })); toast('Billet annulé.'); pageBillets(); } catch (err) { toast(erreur(err), true); } }
  };
}

// ---------------------------------------------------------------- comptes (même compte que Kaz An Nou)
function pageConnexion() {
  if (moi) return aller('#/billets');
  vue(`<div class="wrap"><div class="carte-f"><h1>Connexion</h1><p class="muted">Même compte que Kaz An Nou.</p>
    <form class="f" id="fCo"><label>Email<input type="email" name="email" required autocomplete="email"></label><label>Mot de passe<input type="password" name="mdp" required autocomplete="current-password"></label><button class="btn btn-p">Se connecter</button></form>
    <p><button class="lien" id="oubli">Mot de passe oublié ?</button></p><p class="muted">Pas de compte ? <a href="#/inscription">Créer un compte</a></p></div></div>`);
  $('#fCo').addEventListener('submit', async e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)), b = e.target.querySelector('button'); b.disabled = true;
    try { await q(sb.auth.signInWithPassword({ email: d.email.trim(), password: d.mdp })); await chargerMoi(); toast('Bienvenue ' + (profil?.prenom || '') + ' !'); aller(decodeURIComponent(param().retour || '') || '#/billets'); }
    catch (err) { toast(erreur(err), true); b.disabled = false; }
  });
  $('#oubli').addEventListener('click', async () => {
    const email = $('#fCo').email.value.trim(); if (!email) return toast('Écrivez d’abord votre email.', true);
    try { await q(lienMdp(email)); toast('Si un compte existe, un email est envoyé.'); } catch (err) { toast(erreur(err), true); }
  });
}
function pageInscription() {
  if (moi) return aller('#/billets');
  vue(`<div class="wrap"><div class="carte-f"><h1>Créer un compte</h1><p class="muted">Un seul compte pour EventPass et Kaz An Nou.</p>
    <form class="f" id="fIns"><div class="ligne2"><label>Prénom<input name="prenom" required maxlength="60" autocomplete="given-name"></label><label>Nom<input name="nom" maxlength="60" autocomplete="family-name"></label></div>
      <label>Email<input type="email" name="email" required autocomplete="email"></label>
      <label>Téléphone <span class="aide">(seulement pour l’organisateur de vos événements)</span><input type="tel" name="telephone" pattern="[0-9 +]{6,20}" autocomplete="tel"></label>
      <label>Mot de passe <span class="aide">(8 caractères minimum)</span><input type="password" name="mdp" required minlength="8" autocomplete="new-password"></label>
      <label style="display:flex;gap:8px;font-weight:400"><input type="checkbox" required style="width:auto"> <span>J’accepte les <a href="cgu.html" target="_blank">conditions</a> et la <a href="confidentialite.html" target="_blank">confidentialité</a>.</span></label>
      <button class="btn btn-p">Créer mon compte</button></form></div></div>`);
  $('#fIns').addEventListener('submit', async e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)), b = e.target.querySelector('button'); b.disabled = true;
    try {
      const r = await q(sb.auth.signUp({ email: d.email.trim(), password: d.mdp, options: { data: { prenom: d.prenom.trim(), nom: d.nom.trim(), telephone: d.telephone.trim() } } }));
      if (r.session) { await chargerMoi(); toast('Compte créé, bienvenue !'); aller(decodeURIComponent(param().retour || '') || '#/'); }
      else vue('<div class="wrap"><div class="carte-f"><h1>Vérifiez vos emails 📩</h1><p>Cliquez sur le lien reçu pour activer votre compte, puis connectez-vous.</p></div></div>');
    } catch (err) { toast(erreur(err), true); b.disabled = false; }
  });
}
async function pageCompte() {
  if (!exigeCompte()) return;
  vue(`<div class="wrap"><div class="carte-f"><h1>Mon compte</h1><p>${esc(profil?.prenom)} ${esc(profil?.nom)}<br><span class="muted">${esc(moi.email)}</span></p>
    <div class="actions"><a class="btn" href="#/billets">Mes billets</a><a class="btn" href="#/orga">Espace organisateur</a><a class="btn" href="https://immo.ilo-tech.com/#/compte">Mon profil (Kaz An Nou)</a><a class="btn btn-ko" href="#/deconnexion">Se déconnecter</a></div></div></div>`);
}

// ---------------------------------------------------------------- espace organisateur
async function dupliquer(id) {
  const e = await q(sb.from('evenements').select('*').eq('id', id).single());
  const types = await q(sb.from('billets_types').select('*').eq('evenement_id', id).eq('cache', false).order('ordre'));
  const decale = d => d ? new Date(new Date(d).getTime() + 7 * 864e5).toISOString() : null;
  // la copie reprend tout le contenu (une expérience reste une expérience, avec son encadrement) ; elle part en brouillon
  const copie = await q(sb.from('evenements').insert({ titre: (e.titre + ' (copie)').slice(0, 120), categorie: e.categorie, debut: decale(e.debut), fin: decale(e.fin), lieu: e.lieu, commune: e.commune, adresse: e.adresse,
    territoire: e.territoire, fuseau: e.fuseau, lat: e.lat, lng: e.lng, affiche: e.affiche, age_min: e.age_min, description: e.description, statut: 'brouillon',
    ...('genre' in e ? { genre: e.genre, duree_min: e.duree_min, rdv: e.rdv, inclus: e.inclus, langues: e.langues } : {}),
    ...('encadree' in e ? { encadree: e.encadree, encadrant_diplome: e.encadrant_diplome, assurance_rc: e.assurance_rc, consignes_securite: e.consignes_securite } : {}) }).select('id').single());
  for (const t of types) await q(sb.from('billets_types').insert({ evenement_id: copie.id, nom: t.nom, description: t.description, prix: t.prix, quantite: t.quantite, max_commande: t.max_commande, ordre: t.ordre }));
  toast('Copie créée (une semaine plus tard) : vérifiez la date.'); aller('#/orga/evenement/' + copie.id);
}
async function pageOrga(sous, id) {
  if (!PRET || !exigeCompte()) return;
  await chargerMoi(); nav();
  if (!estOrga()) return pageDevenirOrga();
  if (sous === 'evenement') return formEvenement(id === 'nouveau' ? null : id);
  if (sous === 'participants') return pageParticipants(id);
  if (sous === 'controle') return aller('#/controle/' + id);
  if (sous === 'agents') return pageAgents(id);
  if (sous === 'promo') return pagePromo(id);
  vue(sqPage());
  const ev = await q(sb.from('evenements').select('*').eq('orga_id', moi.id).order('debut', { ascending: false }));
  const evs = ev;   // la liste, accessible dans le gestionnaire de clic (où « ev » désigne le clic)
  const cm = await sb.rpc('mes_commissions').then(r => r.error || !r.data?.lignes?.length ? null : r.data);   // commission de la billetterie (billets payants)
  const stats = {};
  if (ev.length) {
    const [types, bil] = await Promise.all([q(sb.from('billets_types').select('evenement_id, quantite').in('evenement_id', ev.map(e => e.id))), q(sb.from('billets').select('evenement_id, statut, prix').in('evenement_id', ev.map(e => e.id)))]);
    ev.forEach(e => { const b = bil.filter(x => x.evenement_id === e.id && x.statut !== 'annule'); stats[e.id] = { places: types.filter(t => t.evenement_id === e.id).reduce((s, t) => s + t.quantite, 0), vendus: b.length, entres: b.filter(x => x.statut === 'utilise').length, aEncaisser: b.filter(x => x.statut === 'reserve').reduce((s, x) => s + Number(x.prix), 0) }; });
  }
  vue(`<div class="wrap" style="padding-top:22px"><div class="titre-s"><h1>Espace organisateur</h1><a class="btn btn-p" href="#/orga/evenement/nouveau">+ Événement ou expérience</a></div>
    ${cm ? `<details class="panneau" style="margin-bottom:16px;padding:14px 16px"><summary><b>💶 Commission EventPass</b> · à régler : <b>${eur(cm.due)}</b> <span class="muted petit">· billets payants réglés ce mois : ${eur(cm.ventes_mois)}</span></summary>
      <p class="petit muted">5 % du prix des billets payants (0 % sur les gratuits). Les participants vous paient directement ; la commission est réglée chaque mois.</p>
      ${cm.lignes.map(x => `<div style="display:flex;justify-content:space-between;gap:8px;padding:4px 0"><span>🎟️ Billet de ${eur(x.base)} · ${new Date(x.created_at).toLocaleDateString('fr-FR')}</span><b style="${x.statut === 'annulee' ? 'text-decoration:line-through;opacity:.5' : ''}">${eur(x.montant)}${x.statut === 'payee' ? ' ✓' : ''}</b></div>`).join('')}</details>` : ''}
    ${ev.length ? ev.map(e => { const s = stats[e.id], annuleE = e.statut === 'annule'; return `<div class="ligne-l">${e.affiche ? `<img class="mini" src="${esc(photo(e.affiche))}" alt="">` : '<div class="mini"></div>'}
      <div><b>${esc(e.titre)}</b> ${tag(ST_EV[e.statut])}<div class="muted petit">${esc(quand(e.debut, e.fuseau))} · ${lieuEv(e)}</div>
        <div class="petit">🎟️ ${s.vendus} / ${s.places} réservés · ✅ ${s.entres} entrés${s.aEncaisser ? ` · 💶 ${eur(s.aEncaisser)} à encaisser` : ''}</div>
        ${e.statut === 'refuse' && e.motif_refus ? `<div class="petit motif">Motif : ${esc(e.motif_refus)}</div>` : ''}${annuleE && e.motif_annulation ? `<div class="petit motif">Annulé : ${esc(e.motif_annulation)}</div>` : ''}</div>
      <div class="actions">${annuleE ? '' : `<a class="btn btn-s" href="#/orga/evenement/${e.id}">Modifier</a>${e.genre === 'experience' ? `<button class="btn btn-s btn-j" data-dates="${e.id}">📅 Ajouter des dates</button>` : ''}`}<a class="btn btn-s" href="#/orga/participants/${e.id}">Participants</a>${annuleE ? '' : `<a class="btn btn-s btn-p" href="#/controle/${e.id}">Contrôle entrée</a><a class="btn btn-s" href="#/orga/agents/${e.id}">Agents</a><a class="btn btn-s" href="#/orga/promo/${e.id}">Promo & invitations</a>`}<button class="btn btn-s" data-dupliquer="${e.id}">Dupliquer</button><a class="btn btn-s" href="#/evenement/${e.id}">Voir</a></div></div>`; }).join('')
      : '<div class="vide-etat"><div class="ico">📣</div><h3>Créez votre premier événement</h3><p class="muted">Affiche, date, lieu, types de billets : 5 minutes. Nous le vérifions puis il est en ligne.</p><a class="btn btn-p" href="#/orga/evenement/nouveau">Créer un événement</a></div>'}</div>`);
  $('#app').onclick = async ev => {
    const dt = ev.target.closest('[data-dates]');
    if (dt) {   // plusieurs dates d'un coup : à partir d'un jour, à une heure, chaque jour ou chaque semaine
      const e = evs.find(x => x.id === dt.dataset.dates), ligne = dt.closest('.ligne-l');
      if (ligne.nextElementSibling?.classList.contains('dates-f')) return ligne.nextElementSibling.remove();
      ligne.insertAdjacentHTML('afterend', `<form class="f panneau dates-f" style="margin:-4px 0 14px;padding:14px"><b>📅 Nouvelles dates pour « ${esc(e.titre)} »</b>
        <div class="ligne3"><label>À partir du<input type="date" name="jour" required value="${utcVersLocal(new Date(Date.now() + 864e5).toISOString(), e.fuseau).slice(0, 10)}"></label><label>Heure<input type="time" name="heure" required value="${utcVersLocal(e.debut, e.fuseau).slice(11, 16)}"></label>
          <label>Rythme<select name="rythme"><option value="7">Chaque semaine</option><option value="1">Chaque jour</option></select></label></div>
        <label>Nombre de dates<input type="number" name="nb" min="1" max="60" value="8"></label><button class="btn btn-p">Créer les dates</button>
        <p class="muted petit" style="margin:0">Mêmes billets et même description. ${e.statut === 'publie' ? 'Les dates sont publiées tout de suite.' : 'Les dates seront publiées avec l’expérience, après validation.'}</p></form>`);
      ligne.nextElementSibling.addEventListener('submit', async f => {
        f.preventDefault(); const d = Object.fromEntries(new FormData(f.target)), dates = [];
        for (let i = 0; i < Math.min(60, Number(d.nb) || 1); i++) { const j = new Date(d.jour + 'T12:00:00Z'); j.setUTCDate(j.getUTCDate() + i * Number(d.rythme)); dates.push(localVersUTC(j.toISOString().slice(0, 10) + 'T' + d.heure, e.fuseau)); }
        try { const n = await q(sb.rpc('ajouter_dates', { ev: e.id, dates })); toast(`${n} date${n > 1 ? 's' : ''} ajoutée${n > 1 ? 's' : ''}.`); pageOrga(); } catch (err) { toast(erreur(err), true); }
      });
      return;
    }
    const d = ev.target.closest('[data-dupliquer]'); if (!d) return; d.disabled = true; try { await dupliquer(d.dataset.dupliquer); } catch (err) { toast(erreur(err), true); d.disabled = false; } };
}
// devenir organisateur : nom, SIRET ou RNA (obligatoire, vérifié par la base), présentation ; la demande est examinée dans ILO Central
function pageDevenirOrga() {
  const enCours = profil?.orga === 'demande', refuse = profil?.orga === 'refuse';
  vue(`<div class="wrap"><div class="carte-f" style="max-width:640px"><h1>Vendez vos billets avec EventPass</h1>
    <p class="muted">Gratuit pour démarrer. Billets avec QR code, paiement à l’entrée, contrôle avec votre téléphone, liste des participants. Chaque organisateur est vérifié par l’équipe IloTech avant sa première publication.</p>
    ${enCours ? '<div class="vide-etat" style="text-align:left">⏳ Votre demande est en cours de vérification. La réponse arrive sous 48 h dans vos <a href="#/notifs">notifications</a>.</div>' : `
    ${refuse ? '<div class="bandeau-annule" style="margin-bottom:16px">Votre demande n’a pas été acceptée : le motif est dans vos <a href="#/notifs">notifications</a>. Corrigez ce qui manque, puis renvoyez-la.</div>' : ''}
    <form class="f" id="fOrga"><label>Nom de l’organisateur (association, collectif, entreprise)<input name="orga_nom" required minlength="2" maxlength="80" value="${esc(profil?.orga_nom || '')}" autocomplete="organization"></label>
      <label>SIRET ou numéro RNA<input name="siret" required maxlength="20" value="${esc(profil?.siret || '')}" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-describedby="aideSiret">
        <span class="aide" id="aideSiret">Entreprise : SIRET à 14 chiffres. Association : numéro RNA (W suivi de 9 caractères). Il est vérifié, puis affiché sur vos événements pour informer les participants.</span></label>
      <label>Vos événements en quelques lignes<textarea name="bio" maxlength="1500" required>${esc(profil?.bio || '')}</textarea></label>
      <label style="display:flex;gap:8px;font-weight:400"><input type="checkbox" required style="width:auto"> <span>Je m’engage à publier des événements réels, déclarés, et à respecter les participants (<a href="cgu.html" target="_blank">conditions</a>).</span></label>
      <button class="btn btn-p">Envoyer ma demande</button></form>`}</div></div>`);
  const f = $('#fOrga'); if (!f) return;
  f.siret.addEventListener('input', () => f.siret.setCustomValidity(''));
  f.addEventListener('submit', async e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(f));
    if (!identOrgaValide(d.siret)) { f.siret.setCustomValidity('Vérifiez le numéro : un SIRET a 14 chiffres (avec une clé de contrôle), un numéro RNA commence par W et compte 10 caractères.'); f.siret.reportValidity(); return; }
    const b = f.querySelector('.btn-p'); b.disabled = true;
    try { await q(sb.from('profiles').update({ orga: 'demande', orga_nom: d.orga_nom.trim(), bio: d.bio.trim(), siret: identOrga(d.siret) }).eq('id', moi.id)); await chargerMoi(); toast('Demande envoyée !'); pageDevenirOrga(); }
    catch (err) { toast(erreur(err), true); b.disabled = false; }
  });
}
async function formEvenement(id) {
  const e = id ? await q(sb.from('evenements').select('*').eq('id', id).single()) : { titre: '', categorie: 'soiree', debut: null, fin: null, lieu: '', territoire: profil?.territoire || terrPrefere() || 'Martinique', commune: '', adresse: '', age_min: 0, description: '', affiche: null, statut: 'brouillon' };
  let types = id ? await q(sb.from('billets_types').select('*').eq('evenement_id', id).order('ordre')) : [{ nom: 'Prévente', prix: 10, quantite: 100, max_commande: 6 }];
  let affiche = e.affiche;
  const supprimes = [];   // types retirés à effacer à l'enregistrement
  const v3 = await baseV3(), xpE = e.genre === 'experience', forceE = xpE && CATS_ENCADREES.includes(e.categorie), avecEnc = forceE || !!e.encadree;
  const annuleE = e.statut === 'annule', finiE = !!id && new Date(e.fin || e.debut) < new Date();
  // activité encadrée : qualification, assurance et consignes, exigées par la base avant la validation (pass/eventpass3.sql)
  const blocEnc = v3 ? `<fieldset class="encadre-f" id="encadreF" ${xpE ? '' : 'hidden'}><legend>Sécurité de l’activité</legend>
      <label class="case"><input type="checkbox" name="encadree" id="encadreeC" ${avecEnc ? 'checked' : ''} ${forceE ? 'disabled' : ''}> <span>Activité encadrée : sport, mer ou nature (kayak, plongée, randonnée, quad, canyoning…)</span></label>
      <p class="aide" id="aideEnc" style="margin:0"></p>
      <div class="f" id="champsEnc" ${avecEnc ? '' : 'hidden'}>
        <label>Qualification de l’encadrant <span class="aide">(diplôme ou brevet, n° de carte professionnelle)</span><input name="encadrant_diplome" maxlength="200" value="${esc(e.encadrant_diplome || '')}" placeholder="BPJEPS activités nautiques, carte professionnelle n° …"></label>
        <label>Assurance responsabilité civile professionnelle <span class="aide">(assureur et n° de contrat)</span><input name="assurance_rc" maxlength="160" value="${esc(e.assurance_rc || '')}" placeholder="Nom de l’assureur, contrat n° …"></label>
        <label>Consignes de sécurité <span class="aide">(âge, savoir nager, santé, météo, équipement fourni)</span><textarea name="consignes_securite" maxlength="2000" placeholder="Savoir nager 25 m, gilet fourni et obligatoire, sortie annulée en vigilance orange…">${esc(e.consignes_securite || '')}</textarea></label></div></fieldset>` : '';
  const actions = annuleE ? `<div class="bandeau-annule">${xpE ? 'Cette expérience est annulée' : 'Cet événement est annulé'}${e.motif_annulation ? ` : ${esc(e.motif_annulation)}` : ''}. Il ne se modifie plus : dupliquez-le pour le reprogrammer.</div>
      <div class="actions"><button type="button" class="btn btn-p" id="dupliquerEv">Dupliquer</button><a class="btn" href="#/orga/participants/${id}">Participants</a></div>`
    : `<div class="actions"><button class="btn btn-p" value="en_attente">${id && e.statut === 'publie' ? 'Enregistrer' : 'Enregistrer et envoyer en validation'}</button>${!id || e.statut !== 'publie' ? '<button class="btn" value="brouillon">Garder en brouillon</button>' : ''}
        ${id && ['publie', 'en_attente'].includes(e.statut) && !finiE ? `<button type="button" class="btn btn-ko" id="annulerEv">Annuler ${xpE ? 'cette date' : 'l’événement'}</button>` : ''}</div>
      <div class="annul-f" id="annulF" hidden><label>Motif de l’annulation <span class="aide">(envoyé aux participants)</span><textarea id="motifAnnul" maxlength="300" placeholder="Alerte météo, artiste malade, salle indisponible…"></textarea></label>
        <p class="aide" style="margin:0">Les billets non utilisés sont annulés et leurs détenteurs prévenus dans l’appli. Vous remboursez vous-même les billets déjà payés.</p>
        <div class="actions"><button type="button" class="btn btn-ko" id="confirmerAnnul">Confirmer l’annulation</button><button type="button" class="btn" id="garderEv">Ne pas annuler</button></div></div>
      <p class="muted petit">Changer le titre, la description ou l’affiche d’un événement en ligne le renvoie en validation (sous 48 h).</p>`;
  const ligneType = (t, i) => `<div class="ltype" data-i="${i}"><label>Nom<input name="nom" value="${esc(t.nom)}" required maxlength="60"></label><label>Prix €<input name="prix" type="number" min="0" max="5000" step="0.5" value="${t.prix}"></label>
    <label>Places<input name="quantite" type="number" min="1" max="50000" value="${t.quantite}"></label><label>Max / pers.<input name="max_commande" type="number" min="1" max="20" value="${t.max_commande}"></label>
    <button type="button" class="btn btn-s btn-ko" data-suppr="${i}" aria-label="Retirer">×</button></div>`;
  vue(`<div class="wrap" style="padding:22px 20px;max-width:820px"><a href="#/orga" class="petit">← Espace organisateur</a><h1>${id ? 'Modifier l’événement' : 'Nouvel événement'}</h1>
    <form class="f" id="fEv">
      <label>Titre<input name="titre" required minlength="3" maxlength="120" value="${esc(e.titre)}" placeholder="ex. Soirée zouk au bord de l’eau"></label>
      <label>Type<select name="genre" id="genreEv"><option value="evenement" ${e.genre !== 'experience' ? 'selected' : ''}>🎉 Événement (concert, soirée, festival…)</option><option value="experience" ${e.genre === 'experience' ? 'selected' : ''}>🌴 Expérience (excursion, activité, visite… à plusieurs dates)</option></select></label>
      <div class="ligne2"><label>Catégorie<select name="categorie" id="catEv">${optsCats(e.categorie, e.genre || 'evenement')}</select></label><label>Âge minimum<input type="number" name="age_min" min="0" max="21" value="${e.age_min}"></label></div>
      <div id="champsXp" class="ligne2" ${e.genre === 'experience' ? '' : 'hidden'}><label>Durée (heures)<input name="duree_h" type="number" min="0.25" max="168" step="0.25" value="${e.duree_min ? e.duree_min / 60 : ''}"></label>
        <label>Point de rendez-vous<input name="rdv" maxlength="200" value="${esc(e.rdv || '')}" placeholder="Ponton de la marina, devant l’office du tourisme…"></label>
        <label>Inclus<input name="inclus" maxlength="1000" value="${esc(e.inclus || '')}" placeholder="Masque et tuba, déjeuner créole, rhum arrangé…"></label>
        <label>Langues<input name="langues" maxlength="120" value="${esc((e.langues || ['français']).join(', '))}" placeholder="français, anglais, créole"></label></div>
      ${blocEnc}
      <div class="ligne2"><label>Début <span class="aide">(heure locale du lieu)</span><input type="datetime-local" name="debut" required value="${utcVersLocal(e.debut, e.fuseau || fuseauDe(e.territoire))}"></label><label>Fin <span class="aide">(facultatif)</span><input type="datetime-local" name="fin" value="${utcVersLocal(e.fin, e.fuseau || fuseauDe(e.territoire))}"></label></div>
      <div class="ligne3"><label>Lieu<input name="lieu" required maxlength="120" value="${esc(e.lieu)}" placeholder="ex. Plage de l’Anse Mitan"></label></div>
      <div class="ligne3"><label>Territoire<select name="territoire" required data-villes="villesE">${optsTerritoires(e.territoire)}</select></label><label>Ville<input name="commune" required maxlength="60" list="villesE" value="${esc(e.commune)}">${listeVilles('villesE', e.territoire)}</label><label>Adresse <span class="aide">(facultatif)</span><input name="adresse" maxlength="200" value="${esc(e.adresse || '')}"></label></div>
      <div class="ligne3"><label>Latitude <span class="aide">(carte)</span><input name="lat" type="number" step="any" min="-90" max="90" value="${e.lat ?? ''}"></label><label>Longitude<input name="lng" type="number" step="any" min="-180" max="180" value="${e.lng ?? ''}"></label>
        <label>&nbsp;<button type="button" class="btn btn-s" id="trouver">📍 Trouver le lieu</button></label></div>
      <label>Description<textarea name="description" maxlength="6000" placeholder="Programme, artistes, dress code, parking, navettes…">${esc(e.description)}</textarea></label>
      <div><b>Affiche</b> <span class="aide">(format portrait conseillé)</span><div id="affApercu" style="max-width:200px;margin:8px 0"></div><input type="file" id="affFichier" accept="image/*"></div>
      <div><b>Billets</b> <span class="aide">(prix 0 = gratuit ; ajoutez par ex. « VIP » ou « Navette aller-retour depuis Fort-de-France »)</span><div class="lignes-types" id="types" style="margin-top:8px"></div>
        <button type="button" class="btn btn-s" id="ajType" style="margin-top:8px">+ Ajouter un type de billet</button></div>
      ${actions}</form></div>`);
  const dessinerAff = () => { $('#affApercu').innerHTML = affiche ? `<img src="${esc(photo(affiche))}" alt="Affiche" style="border-radius:12px">` : ''; };
  const lireTypes = () => [...document.querySelectorAll('.ltype')].map(l => { const i = Number(l.dataset.i); const g = n => l.querySelector(`[name=${n}]`).value; return { ...types[i], nom: g('nom').trim(), prix: Number(g('prix')) || 0, quantite: Number(g('quantite')), max_commande: Number(g('max_commande')) }; });
  const dessinerTypes = () => { $('#types').innerHTML = types.map(ligneType).join(''); };
  dessinerAff(); dessinerTypes(); brancherVilles(document.querySelector('#fEv [name=territoire]'), 'villesE');
  // position : recherche OpenStreetMap (Nominatim) à partir du lieu et de la ville
  $('#trouver').addEventListener('click', async () => {
    const f = $('#fEv'), t = f.territoire.value, qs = [f.lieu.value, f.adresse.value, f.commune.value, t === 'Autre pays' ? '' : t.replace('Hexagone et Corse', 'France')].filter(Boolean).join(', ');
    try {
      const r = await (await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&accept-language=fr&q=' + encodeURIComponent(qs))).json();
      if (!r[0]) return toast('Lieu introuvable : précisez la ville ou tapez les coordonnées.', true);
      f.lat.value = Number(r[0].lat).toFixed(5); f.lng.value = Number(r[0].lon).toFixed(5); toast('📍 Lieu trouvé : ' + r[0].display_name.slice(0, 80));
    } catch (err) { toast('Recherche indisponible, réessayez.', true); }
  });
  $('#ajType').addEventListener('click', () => { types = lireTypes(); types.push({ nom: 'VIP', prix: 25, quantite: 50, max_commande: 4 }); dessinerTypes(); });
  $('#types').addEventListener('click', ev => { const b = ev.target.closest('[data-suppr]'); if (!b) return; types = lireTypes(); const t = types.splice(Number(b.dataset.suppr), 1)[0]; if (t.id) supprimes.push(t.id); dessinerTypes(); });
  $('#affFichier').addEventListener('change', async ev => { const f = ev.target.files[0]; if (!f) return; toast('Envoi de l’affiche…'); try { affiche = await envoyerPhoto(f); dessinerAff(); } catch (err) { toast(erreur(err), true); } });
  // annulation motivée (pass/eventpass3.sql) : billets annulés, détenteurs prévenus ; sans la base v3, l'ancienne annulation simple
  $('#annulerEv')?.addEventListener('click', () => { $('#annulF').hidden = false; $('#annulerEv').hidden = true; $('#motifAnnul').focus(); });
  $('#garderEv')?.addEventListener('click', () => { $('#annulF').hidden = true; $('#annulerEv').hidden = false; });
  $('#motifAnnul')?.addEventListener('input', ev => ev.target.setCustomValidity(''));
  $('#confirmerAnnul')?.addEventListener('click', async ev => {
    const m = $('#motifAnnul'), motif = m.value.trim();
    if (motif.length < 5) { m.setCustomValidity('Indiquez le motif (5 caractères au moins) : il est envoyé aux participants.'); m.reportValidity(); return; }
    ev.target.disabled = true;
    try {
      if (v3) { const r = await q(sb.rpc('annuler_evenement', { ev: id, motif })); toast(`Annulé : ${r.billets} billet${r.billets > 1 ? 's' : ''} annulé${r.billets > 1 ? 's' : ''}, ${r.personnes} personne${r.personnes > 1 ? 's' : ''} prévenue${r.personnes > 1 ? 's' : ''}.`); }
      else { await q(sb.from('evenements').update({ statut: 'annule' }).eq('id', id)); toast('Événement annulé.'); }
      aller('#/orga');
    } catch (err) { toast(erreur(err), true); ev.target.disabled = false; }
  });
  $('#dupliquerEv')?.addEventListener('click', async ev => { ev.target.disabled = true; try { await dupliquer(id); } catch (err) { toast(erreur(err), true); ev.target.disabled = false; } });
  // encadrement : visible pour une expérience, imposé pour le nautique et la randonnée
  const majEnc = () => {
    const c = $('#encadreeC'); if (!c) return;
    const x = $('#genreEv').value === 'experience', force = x && CATS_ENCADREES.includes($('#catEv').value);
    $('#encadreF').hidden = !x; if (force) c.checked = true; c.disabled = force;
    $('#aideEnc').textContent = (force ? 'Obligatoire pour les activités nautiques et les randonnées. ' : 'Cochez si un encadrant guide une activité physique. ')
      + 'Ces informations sont vérifiées par l’équipe, puis affichées sur la fiche, avant la réservation.';
    $('#champsEnc').hidden = !c.checked;
  };
  majEnc();
  $('#encadreeC')?.addEventListener('change', majEnc);
  $('#catEv').addEventListener('change', majEnc);
  $('#genreEv').addEventListener('change', ev => { const x = ev.target.value === 'experience'; $('#champsXp').hidden = !x; $('#catEv').innerHTML = optsCats(x ? 'excursion' : 'soiree', x ? 'experience' : 'evenement'); majEnc(); });
  $('#fEv').addEventListener('input', ev => { if (ev.target.name) ev.target.setCustomValidity?.(''); });
  $('#fEv').addEventListener('submit', async ev => {
    ev.preventDefault(); const f = ev.target, d = Object.fromEntries(new FormData(f)), envoi = ev.submitter?.value || 'en_attente';
    const lt = lireTypes(), fz = fuseauDe(d.territoire);
    if (!lt.length) return toast('Ajoutez au moins un type de billet.', true);
    if (d.fin && d.fin <= d.debut) return toast('La fin doit être après le début.', true);
    const xpF = d.genre === 'experience', enc = v3 && xpF && (CATS_ENCADREES.includes(d.categorie) || !!$('#encadreeC')?.checked);
    // ce qui manque à une activité encadrée, signalé à côté du champ (la base refuse de toute façon l'envoi en validation ; un brouillon peut rester incomplet)
    if (enc && ((id && e.statut === 'publie') || envoi !== 'brouillon')) {
      const manque = [['encadrant_diplome', 5, 'Indiquez la qualification de l’encadrant (diplôme, carte professionnelle).'], ['assurance_rc', 5, 'Indiquez l’assureur et le numéro du contrat d’assurance.'],
        ['consignes_securite', 20, 'Écrivez les consignes de sécurité (20 caractères au moins).']].find(([k, n]) => (d[k] || '').trim().length < n || (k === 'assurance_rc' && !/\d/.test(d[k])));
      if (manque) { f[manque[0]].setCustomValidity(manque[2]); f[manque[0]].reportValidity(); return; }
    }
    const ligne = { genre: xpF ? 'experience' : 'evenement', duree_min: xpF && d.duree_h ? Math.round(Number(d.duree_h) * 60) : null, rdv: xpF ? d.rdv.trim() || null : null, inclus: xpF ? d.inclus.trim() || null : null,
      langues: xpF ? d.langues.split(',').map(x => x.trim()).filter(Boolean).slice(0, 6) : ['français'],
      titre: d.titre.trim(), categorie: d.categorie, age_min: Number(d.age_min) || 0, debut: localVersUTC(d.debut, fz), fin: localVersUTC(d.fin, fz), fuseau: fz, territoire: d.territoire, lat: d.lat === '' ? null : Number(d.lat), lng: d.lng === '' ? null : Number(d.lng), lieu: d.lieu.trim(), commune: d.commune.trim(), adresse: d.adresse.trim() || null, description: d.description.trim(), affiche };
    if (v3) Object.assign(ligne, { encadree: enc, encadrant_diplome: enc ? (d.encadrant_diplome || '').trim() || null : null, assurance_rc: enc ? (d.assurance_rc || '').trim() || null : null,
      consignes_securite: enc ? (d.consignes_securite || '').trim() || null : null });
    if (!(id && e.statut === 'publie')) ligne.statut = envoi;
    try {
      const evId = id ? (await q(sb.from('evenements').update(ligne).eq('id', id).select('id').single())).id : (await q(sb.from('evenements').insert(ligne).select('id').single())).id;
      for (const s of supprimes) await q(sb.from('billets_types').delete().eq('id', s));
      for (const [i, t] of lt.entries()) {
        const l = { evenement_id: evId, nom: t.nom, prix: t.prix, quantite: t.quantite, max_commande: t.max_commande, ordre: i };
        if (t.id) await q(sb.from('billets_types').update(l).eq('id', t.id)); else await q(sb.from('billets_types').insert(l));
      }
      toast(envoi === 'brouillon' ? 'Brouillon enregistré.' : 'Enregistré ! Vérification sous 48 h.'); aller('#/orga');
    } catch (err) { toast(erreur(err), true); }
  });
}
async function pageParticipants(id) {
  vue(sqPage());
  const [e, p] = await Promise.all([q(sb.from('evenements').select('titre, debut, fuseau, lieu, commune, territoire, statut').eq('id', id).single()), q(sb.rpc('participants', { evt: id }))]);
  const actifs = p.filter(x => x.statut !== 'annule'), annuleE = e.statut === 'annule';
  vue(`<div class="wrap" style="padding-top:22px"><a href="#/orga" class="petit">← Espace organisateur</a><h1>${esc(e.titre)}</h1><p class="muted">${esc(quand(e.debut, e.fuseau))} · ${lieuEv(e)}</p>
    ${annuleE ? '<div class="bandeau-annule" style="margin-bottom:14px"><b>Événement annulé</b> : les billets non utilisés sont annulés et leurs détenteurs prévenus. Remboursez les billets déjà payés (téléphones ci-dessous).</div>' : ''}
    <div class="stat"><div><b>${actifs.length}</b>billets</div><div><b>${actifs.filter(x => x.statut === 'utilise').length}</b>entrés</div><div><b>${eur(actifs.filter(x => x.statut === 'reserve').reduce((s, x) => s + Number(x.prix), 0)).replace('Gratuit', '0 €')}</b>à encaisser</div><div><b>${eur(actifs.filter(x => x.statut !== 'reserve').reduce((s, x) => s + Number(x.prix), 0)).replace('Gratuit', '0 €')}</b>encaissés</div></div>
    <div class="actions" style="margin-bottom:14px">${annuleE ? '' : `<a class="btn btn-p" href="#/orga/controle/${id}">📷 Contrôle à l’entrée</a>`}<button class="btn" id="csv">⬇ Exporter (CSV)</button></div>
    <div class="tableau"><table class="t"><thead><tr><th>Code</th><th>Titulaire</th><th>Billet</th><th>Prix</th><th>Statut</th><th>Acheteur</th><th></th></tr></thead><tbody>
      ${p.map(x => `<tr><td style="font-family:monospace">${esc(x.code)}</td><td>${esc(x.titulaire)}</td><td>${esc(x.type_nom)}</td><td>${eur(x.prix)}</td><td>${tag(ST_BILLET[x.statut])}</td>
        <td>${esc(x.acheteur_nom)}${x.telephone ? `<br><a class="petit" href="${wa(x.telephone, `Bonjour, à propos de « ${e.titre} » (EventPass).`)}" target="_blank" rel="noopener">${esc(x.telephone)}</a>` : ''}</td>
        <td>${annuleE ? '' : `${x.statut === 'reserve' ? `<button class="btn btn-s btn-ok" data-st="paye" data-b="${x.id}">Payé</button>` : ''}${['reserve', 'paye'].includes(x.statut) ? ` <button class="btn btn-s btn-ko" data-st="annule" data-b="${x.id}">Annuler</button>` : ''}`}</td></tr>`).join('') || '<tr><td colspan="7" class="muted">Aucun billet pour l’instant.</td></tr>'}</tbody></table></div></div>`);
  $('#app').onclick = async ev => {
    const b = ev.target.closest('[data-st]'); if (!b) return;
    if (b.dataset.st === 'annule' && !confirm('Annuler ce billet ?')) return;
    try { await q(sb.rpc('orga_billet', { billet: b.dataset.b, nouveau: b.dataset.st })); pageParticipants(id); } catch (err) { toast(erreur(err), true); }
  };
  $('#csv').addEventListener('click', () => {
    const c = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lignes = [['Code', 'Titulaire', 'Billet', 'Prix', 'Statut', 'Acheteur', 'Téléphone', 'Réservé le'], ...p.map(x => [x.code, x.titulaire, x.type_nom, x.prix, ST_BILLET[x.statut][1], x.acheteur_nom, x.telephone, fmt(x.created_at, {}, e.fuseau)])];
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + lignes.map(l => l.map(c).join(';')).join('\r\n')], { type: 'text/csv' })); a.download = 'participants.csv'; a.click();
  });
}
let flux = null;
// lecteur de QR code : BarcodeDetector quand le navigateur l'a (Chrome sur Android), sinon jsQR 1.4.0 (licence Apache-2.0, hébergé sur le site
// dans lib/jsqr/, chargé seulement ici) : Safari, Firefox, ordinateurs
function chargerJsQR() {
  if (window.jsQR) return Promise.resolve(window.jsQR);
  return new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'lib/jsqr/jsQR.js?v=1.4.0'; s.onload = () => ok(window.jsQR); s.onerror = ko; document.head.appendChild(s); });
}
async function lecteurQR() {
  if ('BarcodeDetector' in window) {
    try {
      if ((await window.BarcodeDetector.getSupportedFormats()).includes('qr_code')) { const det = new window.BarcodeDetector({ formats: ['qr_code'] }); return async v => (await det.detect(v))[0]?.rawValue || null; }
    } catch (e) { /* lecteur du navigateur indisponible : jsQR */ }
  }
  const jsQR = await chargerJsQR(), c = document.createElement('canvas'), ctx = c.getContext('2d', { willReadFrequently: true });
  return async v => {
    if (!v.videoWidth) return null;
    const k = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight));   // image réduite : rapide sur un petit téléphone
    c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
    ctx.drawImage(v, 0, 0, c.width, c.height);
    return jsQR(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: 'dontInvert' })?.data || null;
  };
}
async function pageControle(id) {
  const e = await q(sb.from('evenements').select('titre, fuseau, statut').eq('id', id).single());
  const camera = !!navigator.mediaDevices?.getUserMedia;
  let entres = 0;
  vue(`<div class="wrap" style="padding-top:20px"><a href="${estOrga() ? '#/orga/participants/' + id : '#/controle'}" class="petit">← Retour</a><h1 style="font-size:20px">Contrôle · ${esc(e.titre)}</h1>
    <div class="scan">${e.statut === 'annule' ? '<div class="bandeau-annule" role="alert"><b>Événement annulé</b> : aucun billet ne donne l’entrée.</div>' : ''}
      ${camera ? '<video id="cam" playsinline muted></video><p class="muted petit" id="etatCam" role="status">Ouverture de la caméra…</p>' : '<p class="muted">La caméra n’est pas disponible sur cet appareil : tapez le code du billet.</p>'}
      <form id="fCode" class="recherche" style="grid-template-columns:1fr auto"><input name="code" placeholder="Code du billet (10 caractères)" aria-label="Code du billet" autocomplete="off" autocapitalize="characters" required><button class="btn btn-p">Valider</button></form>
      <div id="verdict" aria-live="assertive"></div><p class="muted petit" id="compteur"></p><h2>Derniers scans</h2><div id="histo" class="petit muted">—</div></div></div>`);
  const histo = async () => {
    const l = await q(sb.from('scans').select('code, resultat, created_at').eq('evenement_id', id).order('created_at', { ascending: false }).limit(12)).catch(() => []);
    const lib = { ok: '✅ OK', a_payer: '💶 à encaisser', deja: '⛔ déjà utilisé', annule: '⛔ annulé', inconnu: '❓ inconnu', evenement_annule: '⛔ événement annulé' };
    $('#histo') && ($('#histo').innerHTML = l.map(s => `<div>${esc(fmt(s.created_at, { hour: '2-digit', minute: '2-digit', second: '2-digit' }, e.fuseau))} · <b>${esc(s.code)}</b> · ${lib[s.resultat] || esc(s.resultat)}</div>`).join('') || 'Aucun scan pour l’instant.');
  };
  histo();
  let dernier = '', occupe = false;
  const valider = async code => {
    code = String(code || '').trim().toUpperCase(); if (!code || occupe || code === dernier) return; occupe = true; dernier = code; setTimeout(() => { if (dernier === code) dernier = ''; }, 4000);
    try {
      const [r] = await q(sb.rpc('valider_billet', { evt: id, code_billet: code }));
      const v = { ok: ['ok', '✅', 'Entrée validée'], a_payer: ['att', '💶', `À encaisser : ${eur(r.prix)}`], deja: ['ko', '⛔', 'Déjà utilisé'], annule: ['ko', '⛔', 'Billet annulé'],
        inconnu: ['ko', '❓', 'Billet inconnu pour cet événement'], evenement_annule: ['ko', '⛔', 'Événement annulé : entrée refusée'] }[r.resultat] || ['ko', '⛔', 'Entrée refusée'];
      if (['ok', 'a_payer'].includes(r.resultat)) entres++;
      $('#verdict').innerHTML = `<div class="verdict ${v[0]}"><big>${v[1]}</big>${esc(v[2])}${r.titulaire ? `<div class="sous">${esc(r.titulaire)} · ${esc(r.type_nom)}${r.resultat === 'deja' ? ` · entré à ${esc(fmt(r.utilise_le, { hour: '2-digit', minute: '2-digit' }, e.fuseau))}` : ''}</div>` : ''}</div>`;
      $('#compteur').textContent = `${entres} entrée${entres > 1 ? 's' : ''} validée${entres > 1 ? 's' : ''} sur cet appareil`; histo();
      try { navigator.vibrate?.(v[0] === 'ok' ? 80 : [80, 60, 80]); } catch (x) { /* vibration facultative */ }
    } catch (err) { toast(erreur(err), true); }
    occupe = false;
  };
  $('#fCode').addEventListener('submit', ev => { ev.preventDefault(); dernier = ''; valider(ev.target.code.value); ev.target.reset(); });
  if (camera && e.statut !== 'annule') {
    const etat = t => { if ($('#etatCam')) $('#etatCam').textContent = t; };
    try {
      const [lire, f] = await Promise.all([lecteurQR(), navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })]);
      flux = f;
      const v = $('#cam'); if (!v) { f.getTracks().forEach(t => t.stop()); return; }   // page quittée pendant l'ouverture
      v.srcObject = f; await v.play(); etat('Visez le QR code du billet, ou tapez son code.');
      const boucle = async () => { if (!document.body.contains(v)) { f.getTracks().forEach(t => t.stop()); return; } try { const c = await lire(v); if (c) await valider(c); } catch (x) { /* image pas prête */ } setTimeout(boucle, 300); };
      boucle();
    } catch (err) { $('#cam')?.remove(); etat('Caméra indisponible ou refusée : tapez le code du billet.'); }
  } else if (camera) { $('#cam')?.remove(); $('#etatCam')?.remove(); }
}

// ---------------------------------------------------------------- administration : dans ILO Central (../control/), l'administration centrale de l'écosystème
// (validation motivée des organisateurs et des événements, signalements, double authentification). Les anciennes adresses #/admin y mènent.
const ADMIN_VERS = { signalements: 'moderation', organisateurs: 'partenaires?type=orga', evenements: 'partenaires?type=evenement' };

// ---------------------------------------------------------------- carte des événements
async function pageCarte() {
  const terr = param().territoire ?? terrPrefere();
  vue(`<div class="wrap" style="padding-top:22px"><div class="titre-s"><h1>Carte</h1>
    <div class="actions"><select id="terrC" aria-label="Territoire" style="background:var(--doux-fond);color:var(--texte);border:2px solid var(--ligne);border-radius:12px;padding:9px;font-weight:700">${optsTerritoires(terr, 'Tous les territoires')}</select><button class="btn btn-s btn-j" id="presDeMoi">📍 Près de moi</button></div></div>
    <div class="carte-plein" id="carte"></div><div id="liste" class="section"></div></div>`);
  let r = sb.from('evenements').select('*').eq('statut', 'publie').gte('debut', new Date(Date.now() - 6 * 36e5).toISOString()).not('lat', 'is', null).order('debut').limit(200);
  if (terr) r = r.eq('territoire', terr);
  const [L, ev] = await Promise.all([chargerCarte(), q(r)]);
  const c = CENTRES[terr] || (ev[0] ? [ev[0].lat, ev[0].lng, 9] : CENTRES.Martinique);
  const m = fondCarte(L, 'carte', [c[0], c[1]], c[2]);
  ev.forEach(e => L.marker([e.lat, e.lng]).addTo(m).bindPopup(`<b>${esc(e.titre)}</b><br>${esc(fmt(e.debut, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }, e.fuseau))}<br><a href="#/evenement/${e.id}">Voir les billets →</a>`));
  const pm = await prixMini(ev.map(e => e.id));
  const lister = l => { $('#liste').innerHTML = l.length ? `<div class="grille">${l.map(e => carteEv(e, pm[e.id])).join('')}</div>` : '<div class="vide-etat"><div class="ico">🗺️</div><h3>Aucun événement placé sur la carte ici pour l’instant</h3><a href="#/">Voir toutes les sorties</a></div>'; };
  lister(ev);
  $('#terrC').addEventListener('change', e => { terrPrefere(e.target.value); aller('#/carte?territoire=' + encodeURIComponent(e.target.value)); });
  $('#presDeMoi').addEventListener('click', () => {
    if (!navigator.geolocation) return toast('Position indisponible sur cet appareil.', true);
    navigator.geolocation.getCurrentPosition(p => {
      const { latitude: a, longitude: o } = p.coords, km = e => { const R = 6371, d = x => x * Math.PI / 180, dl = d(e.lat - a), dg = d(e.lng - o); return 2 * R * Math.asin(Math.sqrt(Math.sin(dl / 2) ** 2 + Math.cos(d(a)) * Math.cos(d(e.lat)) * Math.sin(dg / 2) ** 2)); };
      m.setView([a, o], 12); L.circleMarker([a, o], { radius: 9, color: '#ffe14d' }).addTo(m).bindPopup('Vous êtes ici');
      lister([...ev].sort((x, y) => km(x) - km(y))); toast('📍 Trié par distance');
    }, () => toast('Position refusée : choisissez un territoire.', true), { timeout: 10000 });
  });
}

// ---------------------------------------------------------------- agenda : billets à venir + favoris
async function pageAgenda() {
  if (!exigeCompte()) return;
  vue(sqPage());
  const maintenant = new Date(Date.now() - 6 * 36e5).toISOString();
  const [b, f] = await Promise.all([
    q(sb.from('billets').select('evenement_id, statut, evenements(*)').eq('acheteur', moi.id).neq('statut', 'annule')),
    q(sb.from('favoris_ev').select('evenements(*)'))]);
  const parId = {};
  b.forEach(x => { if (x.evenements && x.evenements.debut >= maintenant) (parId[x.evenement_id] = parId[x.evenement_id] || { e: x.evenements, billets: 0 }).billets++; });
  f.forEach(x => { const e = x.evenements; if (e && e.debut >= maintenant && !parId[e.id]) parId[e.id] = { e, billets: 0 }; });
  const l = Object.values(parId).sort((a, c) => a.e.debut.localeCompare(c.e.debut));
  vue(`<div class="wrap" style="padding-top:22px;max-width:820px"><h1>Mon agenda</h1><p class="muted">Vos billets et vos favoris à venir. Touchez ♡ sur un événement pour l’ajouter.</p>
    ${l.length ? l.map(({ e, billets }) => `<div class="ligne-l">${e.affiche ? `<img class="mini" src="${esc(photo(e.affiche))}" alt="">` : '<div class="mini"></div>'}
      <div><span class="px" style="color:var(--jaune)">${esc(fmt(e.debut, { weekday: 'short', day: 'numeric', month: 'short' }, e.fuseau))}</span><br><b><a href="#/evenement/${e.id}">${esc(e.titre)}</a></b>
        <div class="muted petit">${esc(fmt(e.debut, { hour: '2-digit', minute: '2-digit' }, e.fuseau))} · ${lieuEv(e)}</div></div>
      <div class="actions">${billets ? `<a class="btn btn-s btn-ok" href="#/billets">🎟️ ${billets} billet${billets > 1 ? 's' : ''}</a>` : '<span class="tag">♡ Favori</span>'}<button class="btn btn-s" data-ics="${e.id}">📅 Agenda</button></div></div>`).join('')
      : '<div class="vide-etat"><div class="ico">📅</div><h3>Rien de prévu pour l’instant</h3><a class="btn btn-p" href="#/">Trouver une sortie</a></div>'}</div>`);
  $('#app').onclick = ev => { const x = ev.target.closest('[data-ics]'); if (x) telechargerIcs(parId[x.dataset.ics].e); };
}

// ---------------------------------------------------------------- profil joueur : niveau, XP, badges
async function pageProfil() {
  if (!exigeCompte()) return;
  await chargerMoi(); nav();
  const j = joueur || { xp: 0, niveau: 1, xp_niveau: 0, entrees: 0, badges: [] };
  const nbBillets = (await q(sb.from('billets').select('id').eq('acheteur', moi.id).neq('statut', 'annule'))).length;
  // quêtes : simple suivi (l'XP, elle, ne vient que des entrées validées par le serveur)
  const quetes = [['👋', 'Crée ton compte', '', true, '#/profil'], ['♡', 'Mets un événement en favori', '', favEv.size > 0, '#/'],
    ['🎟️', 'Réserve ton premier billet', '', nbBillets > 0, '#/'], ['🚪', 'Fais valider ton entrée', '+100 XP', j.entrees > 0, '#/billets'],
    ['🧭', 'Essaie une autre catégorie de sortie', '+50 XP', j.xp > j.entrees * 100, '#/'], ['🏅', 'Débloque 3 badges', '', j.badges.length >= 3, '#/profil']];
  vue(`<div class="wrap" style="padding-top:26px;max-width:900px">
    <div class="panneau joueur"><div class="avatar-px">🎉</div><div><span class="px">Ton aventure</span>
      <h1 style="margin:6px 0">${esc(profil?.prenom || 'Toi')} · niveau ${j.niveau}</h1>
      <div class="px">${j.xp} XP · encore ${300 - j.xp_niveau} XP pour le niveau ${j.niveau + 1}</div>${barreXp(j, true)}
      <div class="muted petit">${j.entrees} entrée${j.entrees > 1 ? 's' : ''} validée${j.entrees > 1 ? 's' : ''} · ${j.badges.length} / ${Object.keys(BADGES).length} badges</div></div></div>
    <h2 style="margin-top:28px">Tes quêtes</h2>
    <ul class="quetes">${quetes.map((x, i) => `<li><a class="quete ${x[3] ? 'faite' : quetes.findIndex(y => !y[3]) === i ? 'actuelle' : ''}" href="${x[4]}"><span class="q-coche">${x[3] ? '✓' : ''}</span><span class="q-ico">${x[0]}</span><span class="q-titre">${esc(x[1])}</span>${x[2] ? `<span class="q-xp">${esc(x[2])}</span>` : ''}</a></li>`).join('')}</ul>
    <h2 style="margin-top:28px">Badges</h2>
    <div class="badges">${Object.entries(BADGES).map(([k, [i, t, d]]) => `<div class="badge-j ${j.badges.includes(k) ? '' : 'verrou'}"><span class="ico">${i}</span><b>${esc(t)}</b><span class="petit muted">${esc(d)}</span></div>`).join('')}</div>
    <h2 style="margin-top:28px">Comment gagner de l’XP ?</h2>
    <div class="panneau"><p style="margin:0">🎟️ <b>+100 XP</b> à chaque entrée validée à un événement · 🧭 <b>+50 XP</b> pour chaque nouvelle catégorie de sortie · ✈️ <b>+100 XP</b> pour chaque nouveau territoire.<br>
      <span class="muted petit" style="display:block;margin-top:6px">L’XP est calculée par le serveur à partir des entrées réellement scannées : impossible de tricher. Un niveau tous les 300 XP.</span></p></div>
    <div class="actions" style="margin-top:20px"><a class="btn" href="#/billets">Mes billets</a><a class="btn" href="#/agenda">Mon agenda</a><a class="btn" href="#/controle">Mes contrôles (agent)</a><a class="btn" href="https://immo.ilo-tech.com/#/compte/profil">Modifier mon profil</a><a class="btn btn-ko" href="#/deconnexion">Se déconnecter</a></div></div>`);
}

// ---------------------------------------------------------------- notifications
async function pageNotifs() {
  if (!exigeCompte()) return;
  const n = await q(sb.from('notifs').select('*').order('created_at', { ascending: false }).limit(50));
  vue(`<div class="wrap" style="padding-top:22px;max-width:760px"><h1>Notifications</h1>
    ${n.length ? n.map(x => `<a class="ligne-l" style="grid-template-columns:40px 1fr;text-decoration:none;color:inherit;${x.lu ? 'opacity:.6' : ''}" href="${esc(x.lien && x.lien.startsWith('#/') ? x.lien : '#/')}"><span style="font-size:26px">${x.lu ? '📭' : '📬'}</span>
      <div>${esc(x.texte)}<div class="muted petit">${esc(new Date(x.created_at).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))}</div></div></a>`).join('')
      : '<div class="vide-etat"><div class="ico">🔔</div><h3>Aucune notification</h3><p class="muted">Vous serez prévenu ici quand une place se libère ou quand on vous invite.</p></div>'}</div>`);
  const nonLues = n.filter(x => !x.lu).map(x => x.id);
  if (nonLues.length) { await sb.from('notifs').update({ lu: true }).in('id', nonLues); nbNotifs = 0; nav(); }
}

// ---------------------------------------------------------------- billet imprimable (PDF)
async function pageImprimer(id) {
  if (!exigeCompte()) return;
  await chargerQRCode();
  const x = await q(sb.from('billets').select('*, billets_types(nom), evenements(*)').eq('id', id).maybeSingle());
  if (!x) return vue('<div class="wrap vide-etat" style="margin-top:30px"><h3>Billet introuvable</h3></div>');
  const e = x.evenements;
  vue(`<div class="wrap" style="padding:26px 20px;max-width:720px">
    <div class="actions no-print" style="margin-bottom:16px"><a class="btn btn-s" href="#/billets">← Mes billets</a><button class="btn btn-s btn-p" id="imprimer">⬇ Enregistrer en PDF / imprimer</button></div>
    <div class="billet" style="grid-template-columns:200px 1fr"><div class="qr" style="width:200px;height:200px">${qrSvg(x.code)}</div>
      <div><span class="px" style="font-size:10px">EventPass · billet</span><h3 style="font-size:22px">${esc(e.titre)}</h3>
        <div><b>${esc(quand(e.debut, e.fuseau))}</b></div><div>${lieuEv(e)}${e.adresse ? ' · ' + esc(e.adresse) : ''}</div>
        <div style="margin-top:8px">${esc(x.billets_types?.nom || 'Billet')} · ${eur(x.prix)} · ${esc(x.titulaire)}</div><div class="code">${esc(x.code)}</div>
        <div class="petit">${x.statut === 'reserve' ? 'À régler à l’entrée.' : x.statut === 'paye' ? 'Billet valide.' : esc(ST_BILLET[x.statut][1])} Un seul passage par billet.</div></div></div></div>`);
  $('#imprimer').addEventListener('click', () => window.print());
}

// ---------------------------------------------------------------- agents de contrôle
async function pageMesControles() {
  if (!exigeCompte()) return;
  const [ag, mes] = await Promise.all([q(sb.rpc('mes_controles')), estOrga() ? q(sb.from('evenements').select('*').eq('orga_id', moi.id).eq('statut', 'publie').gte('debut', new Date(Date.now() - 864e5).toISOString()).order('debut')) : []]);
  const l = [...mes, ...ag.filter(e => !mes.some(m => m.id === e.id))];
  vue(`<div class="wrap" style="padding-top:22px;max-width:760px"><h1>Contrôle à l’entrée</h1><p class="muted">Les événements que vous pouvez contrôler, comme organisateur ou comme agent.</p>
    ${l.length ? l.map(e => `<div class="ligne-l">${e.affiche ? `<img class="mini" src="${esc(photo(e.affiche))}" alt="">` : '<div class="mini"></div>'}<div><b>${esc(e.titre)}</b><div class="muted petit">${esc(quand(e.debut, e.fuseau))} · ${lieuEv(e)}</div></div>
      <div class="actions"><a class="btn btn-s btn-p" href="#/controle/${e.id}">▶ Scanner</a></div></div>`).join('')
      : '<div class="vide-etat"><div class="ico">📷</div><h3>Aucun événement à contrôler</h3><p class="muted">Un organisateur doit vous ajouter comme agent (avec l’email de votre compte).</p></div>'}</div>`);
}
async function pageAgents(id) {
  const [e, ag] = await Promise.all([q(sb.from('evenements').select('titre').eq('id', id).single()), q(sb.rpc('liste_agents', { evt: id }))]);
  vue(`<div class="wrap" style="padding-top:22px;max-width:760px"><a href="#/orga" class="petit">← Espace organisateur</a><h1>Agents · ${esc(e.titre)}</h1>
    <p class="muted">Vos agents scannent les billets avec leur propre compte : ils ne voient ni la liste des participants, ni les téléphones, ni vos ventes.</p>
    <form class="recherche" id="fAg" style="grid-template-columns:1fr auto"><input type="email" name="email" required placeholder="Email du compte de l’agent" autocomplete="off"><button class="btn btn-p">+ Ajouter</button></form>
    <div class="section">${ag.length ? ag.map(a => `<div class="ligne-l" style="grid-template-columns:40px 1fr auto"><span style="font-size:24px">👮</span><div><b>${esc(a.nom || 'Agent')}</b><div class="muted petit">${esc(a.email)}</div></div>
      <button class="btn btn-s btn-ko" data-retirer="${a.agent}">Retirer</button></div>`).join('') : '<p class="muted">Aucun agent pour l’instant.</p>'}</div>
    <p class="muted petit">L’agent ouvre EventPass, menu « Contrôle » (ou ilo-tech.com/pass/#/controle), puis « Scanner ».</p></div>`);
  $('#fAg').addEventListener('submit', async ev => { ev.preventDefault(); try { await q(sb.rpc('ajouter_agent', { evt: id, adresse: ev.target.email.value })); toast('Agent ajouté.'); pageAgents(id); } catch (err) { toast(erreur(err), true); } });
  $('#app').onclick = async ev => { const b = ev.target.closest('[data-retirer]'); if (!b || !confirm('Retirer cet agent ?')) return; try { await q(sb.rpc('retirer_agent', { evt: id, qui: b.dataset.retirer })); pageAgents(id); } catch (err) { toast(erreur(err), true); } };
}

// ---------------------------------------------------------------- codes promo et invitations
async function pagePromo(id) {
  const [e, codes, bil] = await Promise.all([q(sb.from('evenements').select('titre, fuseau').eq('id', id).single()), q(sb.from('codes_promo').select('*').eq('evenement_id', id).order('created_at')),
    q(sb.from('billets').select('code_promo, statut').eq('evenement_id', id))]);
  const utilises = c => bil.filter(b => b.code_promo === c && b.statut !== 'annule').length;
  vue(`<div class="wrap" style="padding-top:22px;max-width:860px"><a href="#/orga" class="petit">← Espace organisateur</a><h1>Promo & invitations · ${esc(e.titre)}</h1>
    <h2>Codes promo</h2>
    ${codes.length ? `<div class="tableau"><table class="t"><thead><tr><th>Code</th><th>Remise</th><th>Utilisés</th><th>Fin</th><th></th></tr></thead><tbody>${codes.map(c => `<tr><td class="px">${esc(c.code)}</td><td>${c.remise_pct ? '−' + c.remise_pct + ' %' : '−' + eur(c.remise_eur)}</td>
      <td>${utilises(c.id)}${c.max_utilisations ? ' / ' + c.max_utilisations : ''}</td><td>${c.fin ? esc(fmt(c.fin, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }, e.fuseau)) : '—'}</td>
      <td><button class="btn btn-s ${c.actif ? 'btn-ko' : 'btn-ok'}" data-basculer="${c.id}" data-actif="${c.actif}">${c.actif ? 'Désactiver' : 'Activer'}</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">Aucun code.</p>'}
    <form class="f panneau" id="fCode" style="margin-top:14px"><div class="ligne3"><label>Code<input name="code" required pattern="[A-Za-z0-9]{3,20}" title="3 à 20 lettres ou chiffres" placeholder="ex. ZOUK20" style="text-transform:uppercase"></label>
      <label>Remise<select name="type"><option value="pct">en %</option><option value="eur">en €</option></select></label><label>Valeur<input name="valeur" type="number" min="1" step="0.5" required></label></div>
      <div class="ligne2"><label>Nombre d’utilisations max <span class="aide">(vide = illimité)</span><input name="max" type="number" min="1"></label><label>Valable jusqu’au <span class="aide">(facultatif)</span><input name="fin" type="datetime-local"></label></div>
      <button class="btn btn-p">Créer le code</button></form>
    <h2 style="margin-top:28px">Invitations</h2>
    <p class="muted">Billet gratuit, déjà valide. Si l’invité a un compte EventPass (même email), le billet arrive dans « Mes billets » ; sinon, il s’affiche ici pour que vous l’envoyiez.</p>
    <form class="f panneau" id="fInv"><div class="ligne2"><label>Nom de l’invité<input name="nom" required maxlength="80"></label><label>Email <span class="aide">(facultatif)</span><input name="email" type="email"></label></div><button class="btn btn-j">🎁 Créer l’invitation</button></form>
    <div id="invite" style="margin-top:16px"></div></div>`);
  $('#fCode').addEventListener('submit', async ev => {
    ev.preventDefault(); const d = Object.fromEntries(new FormData(ev.target));
    const l = { evenement_id: id, code: d.code.trim().toUpperCase(), max_utilisations: d.max ? Number(d.max) : null, fin: d.fin ? localVersUTC(d.fin, e.fuseau) : null, ...(d.type === 'pct' ? { remise_pct: Math.min(100, Math.round(Number(d.valeur))) } : { remise_eur: Number(d.valeur) }) };
    try { await q(sb.from('codes_promo').insert(l)); toast('Code créé.'); pagePromo(id); } catch (err) { toast(/duplicate|unique/i.test(err.message) ? 'Ce code existe déjà.' : erreur(err), true); }
  });
  $('#fInv').addEventListener('submit', async ev => {
    ev.preventDefault(); const d = Object.fromEntries(new FormData(ev.target));
    try {
      await chargerQRCode();
      const [b] = await q(sb.rpc('inviter', { evt: id, nom_invite: d.nom, adresse: d.email || null }));
      $('#invite').innerHTML = `<div class="billet"><div class="qr">${qrSvg(b.code)}</div><div><h3>Invitation · ${esc(b.titulaire)}</h3><div class="code">${esc(b.code)}</div>
        <p class="muted">${b.acheteur === moi.id ? 'L’invité n’a pas de compte : faites une capture de ce billet et envoyez-la-lui.' : 'Billet envoyé dans « Mes billets » de l’invité.'}</p></div></div>`;
      ev.target.reset(); toast('Invitation créée.');
    } catch (err) { toast(erreur(err), true); }
  });
  $('#app').onclick = async ev => { const b = ev.target.closest('[data-basculer]'); if (!b) return; try { await q(sb.from('codes_promo').update({ actif: b.dataset.actif !== 'true' }).eq('id', b.dataset.basculer)); pagePromo(id); } catch (err) { toast(erreur(err), true); } };
}

// ---------------------------------------------------------------- routeur
async function afficherPage(a, b, c) {
  const tour = navJeton;
  try {
    if (!a) return await pageAccueil();
    if (!PRET) return vue('<div class="wrap vide-etat" style="margin-top:30px"><h3>Ouverture très bientôt</h3></div>');
    if (a === 'evenement' && b) return await pageEvenement(b);
    if (a === 'billets') return await pageBillets();
    if (a === 'orga') return await pageOrga(b, c);
    if (a === 'controle') return b ? (exigeCompte() && await pageControle(b)) : await pageMesControles();
    if (a === 'carte') return await pageCarte();
    if (a === 'agenda') return await pageAgenda();
    if (a === 'profil') return await pageProfil();
    if (a === 'notifs') return await pageNotifs();
    if (a === 'imprimer' && b) return await pageImprimer(b);
    if (a === 'admin') { location.replace('https://central.ilo-tech.com/#/' + (ADMIN_VERS[b] || '')); return; }
    if (a === 'connexion') return pageConnexion();
    if (a === 'inscription') return pageInscription();
    if (a === 'compte') return await pageCompte();
    if (a === 'deconnexion') { await sb.auth.signOut(); await chargerMoi(); toast('À bientôt !'); return aller('#/'); }
    vue('<div class="wrap vide-etat" style="margin-top:30px"><h3>Page introuvable</h3><a href="#/">Accueil</a></div>');
  } catch (e) { if (tour === navJeton) vue(`<div class="wrap"><p>${esc(erreur(e))}</p></div>`); }
}
async function rendre() {
  const brut = location.hash || '#/', h = brut.split('?')[0], [, a, b, c] = h.split('/');
  const prec = apPage === null ? null : apPage.split('?')[0];
  apDefil[apRang] = scrollY;
  const sens = sensApp(prec, h);
  apPage = brut;
  const tour = ++navJeton;
  const executer = async () => {
    if (tour !== navJeton) return;   // déjà repartie ailleurs : ne rien afficher
    if (flux && !h.startsWith('#/controle/')) { flux.getTracks().forEach(t => t.stop()); flux = null; }
    apRestaure = apRecul ? apDefil[apRang] || null : null;   // en revenant, on retrouve l'endroit de la page ; en avançant, le haut
    nav(); barreApp(h); window.scrollTo(0, 0); document.title = 'EventPass — sorties, concerts et soirées, aux Antilles et ailleurs';
    await afficherPage(a, b, c);
    if (apRestaure) window.scrollTo(0, apRestaure);
    apRestaure = null; titreBarre();
  };
  const anime = prec !== null && sens !== 'meme' && document.startViewTransition && !document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!anime) return executer();
  // la page glisse dès qu'elle a quelque chose à montrer (au plus tard 150 ms : sa forme en attendant les données)
  document.documentElement.dataset.sens = sens;
  let pret; const affichee = new Promise(r => { pret = r; }); apPremier = pret;
  const t = document.startViewTransition(() => { const p = executer(); return Promise.race([affichee, p, new Promise(r => setTimeout(r, 150)).then(() => { if (apPremier === pret) attenteApp(); })]); });
  const fin = () => { if (document.documentElement.dataset.sens === sens) delete document.documentElement.dataset.sens; };
  t.ready.catch(() => {}); t.updateCallbackDone.catch(() => {}); t.finished.then(fin, fin);
}
// appli installable (écran d'accueil) : les fichiers du site restent lisibles sans réseau, jamais les données (sw.js)
/* service worker : enregistré par pwa.js (commun/pwa.js) */
(async () => {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.addEventListener('hashchange', rendre);
  $('#retourApp')?.addEventListener('click', revenir);
  if (PRET) { sb.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT') { moi = null; profil = null; nav(); } }); await chargerMoi().catch(() => {}); }
  rendre();
})();
