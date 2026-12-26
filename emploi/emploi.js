/* Travay : les offres d'emploi du groupe. Les entreprises publient depuis NEXORA (nexora/recrutement.sql) ; le public consulte, filtre, garde des favoris,
   crée des alertes, postule avec le compte commun et suit ses candidatures. Les règles (offres visibles, loi, étapes, RGPD) sont dans la base
   (emploi/emploi.sql : fonctions emp_*) ; ce fichier les affiche. Base commune : commun/base.js. Tout est dans une fonction : aucun nom global en plus de APP. */
'use strict';

const APP = {
  nom: 'Travay', titre: 'Travay — offres d’emploi en Martinique et dans les outre-mer', accueilConnecte: '#/', apresInscription: '#/', pourTel: 'que les entreprises puissent vous répondre',
  texteConnexion: 'Un seul compte pour Travay, Woolib, EventPass, Sousou et Kaz An Nou.',
  menu: () => [], pages: {}, racines: ['#/', '#/entreprises', '#/favoris', '#/candidatures'],
  enteteRail: () => '<a class="rail-logo" href="#/" aria-label="Travay, accueil">Travay</a>',
  menuBas: () => [['#/', APP.icones().offres, 'Offres'], ['#/entreprises', APP.icones().entreprises, 'Entreprises'], ['#/favoris', APP.icones().coeur, 'Favoris'],
    ['#/candidatures', APP.icones().candidatures, 'Candidatures'], [moi ? '#/compte' : '#/connexion', APP.icones().compte, 'Profil']],
  ongletDe: h => {
    const p = h.split('?')[0];
    if (/^#\/(entreprises|entreprise)/.test(p)) return '#/entreprises';
    if (p === '#/favoris') return '#/favoris';
    if (/^#\/(candidatures|postuler)/.test(p)) return '#/candidatures';
    if (/^#\/(mes-annonces|relecture)/.test(p)) return '#/compte';
    if (/^#\/(compte|connexion|inscription)/.test(p)) return moi ? '#/compte' : '#/connexion';
    return '#/';
  },
  parent: h => /^#\/postuler\//.test(h) ? h.replace('#/postuler/', '#/offre/') : /^#\/entreprise\//.test(h) ? '#/entreprises' : /^#\/(mes-annonces|relecture)/.test(h) ? '#/compte' : '#/'
};

(() => {
  const svg = d => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const IC = {
    offres: svg('M3 8h18v12H3zM8 8V5h8v3M3 13h18'), entreprises: svg('M4 21V5l8-2v18M12 9h8v12M7 9h2M7 13h2M7 17h2M15 13h2M15 17h2'),
    coeur: svg('M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z'), candidatures: svg('M9 4h6v3H9zM7 5H5v16h14V5h-2M9 14l2 2 4-4'),
    cloche: svg('M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 21h4'), compte: svg('M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0'), retour: svg('M15 6l-6 6 6 6'),
    partage: svg('M12 3v12M7 8l5-5 5 5M5 14v6h14v-6'), croix: svg('M6 6l12 12M18 6L6 18'), coche: svg('M5 12l4 4 10-10')
  };
  APP.icones = () => IC;

  const CONTRATS = { CDI: 'CDI', CDD: 'CDD', interim: 'Intérim', alternance: 'Alternance', stage: 'Stage', saisonnier: 'Saisonnier', freelance: 'Freelance' };
  const SECTEURS = { commerce: 'Commerce', restauration: 'Restauration', batiment: 'Bâtiment', sante: 'Santé et social', numerique: 'Numérique', transport: 'Transport et logistique', tourisme: 'Tourisme et hôtellerie',
    services: 'Services', education: 'Éducation', agriculture: 'Agriculture et pêche', industrie: 'Industrie', administration: 'Administration', autre: 'Autre' };
  const TELE = { partiel: 'Télétravail partiel', total: 'Télétravail total' };
  const opts = (liste, cur, vide) => (vide ? `<option value="">${esc(vide)}</option>` : '') + Object.entries(liste).map(([k, t]) => `<option value="${esc(k)}" ${k === cur ? 'selected' : ''}>${esc(t)}</option>`).join('');
  // la seule table des pays et des territoires (groupes des filtres et des listes déroulantes) ; « francais » : toujours proposés, même sans annonce
  const PAYS = [['Antilles-Guyane', ['Martinique', 'Guadeloupe', 'Guyane', 'Saint-Martin', 'Saint-Barthélemy'], 'francais'], ['Océan Indien', ['La Réunion', 'Mayotte'], 'francais'],
    ['Pacifique et Atlantique Nord', ['Nouvelle-Calédonie', 'Polynésie française', 'Wallis-et-Futuna', 'Saint-Pierre-et-Miquelon'], 'francais'], ['France hexagonale', ['Hexagone et Corse'], 'francais'],
    ['Europe', ['Belgique', 'Luxembourg', 'Suisse', 'Allemagne', 'Espagne', 'Italie', 'Portugal', 'Pays-Bas', 'Royaume-Uni', 'Irlande', 'Europe']], ['Ailleurs', ['Canada', 'Caraïbe', 'Autre pays']]];
  const TERRITOIRES = PAYS.flatMap(g => g[1]);
  const nomPays = t => t === 'Europe' ? 'Autre pays d’Europe' : t || '';
  const optsPays = (cur, vide) => `<option value="">${esc(vide)}</option>` + PAYS.map(([g, l]) => `<optgroup label="${esc(g)}">${l.map(t => `<option value="${esc(t)}" ${t === cur ? 'selected' : ''}>${esc(nomPays(t))}</option>`).join('')}</optgroup>`).join('');
  // la seule table des niveaux ; « libre » sert à filtrer, jamais au dépôt ni aux alertes
  const FORMATIONS = { aucun: 'Sans diplôme', cap: 'CAP, BEP', bac: 'Bac', bac2: 'Bac +2', bac3: 'Bac +3 ou +4', bac5: 'Bac +5 et plus', libre: 'Niveau non précisé' };
  const { libre, ...DIPLOMES } = FORMATIONS;
  const mesure = e => { try { return fmt(e, { day: 'numeric', month: 'long', year: 'numeric' }); } catch (x) { return ''; } };
  const depuis = d => { const j = Math.floor((Date.now() - new Date(d)) / 864e5); return j <= 0 ? 'Publiée aujourd’hui' : j === 1 ? 'Publiée hier' : j < 30 ? `Publiée il y a ${j} jours` : `Publiée le ${mesure(d)}`; };
  const nombre = n => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(Number(n));
  const salaire = o => {
    if (o.salaire_selon_profil) return 'Salaire selon profil';
    const u = { heure: 'h', mois: 'mois', an: 'an' }[o.salaire_periode] || 'mois';
    if (o.salaire_min != null && o.salaire_max != null && Number(o.salaire_max) !== Number(o.salaire_min)) return `${nombre(o.salaire_min)} – ${nombre(o.salaire_max)} € brut / ${u}`;
    const v = o.salaire_min ?? o.salaire_max; return v != null ? `${nombre(v)} € brut / ${u}` : 'Salaire selon profil';
  };
  const initiale = s => (String(s || '?').trim()[0] || '?').toUpperCase();
  const logo = e => `<span class="o-logo" aria-hidden="true">${e.logo ? `<img src="${esc(photo(e.logo))}" alt="" loading="lazy">` : esc(initiale(e.nom))}</span>`;

  APP.quitter = h => {
    const a = document.getElementById('app'); if (a) a.oninput = a.onsubmit = a.onclick = a.onchange = null;   // réactions propres à une page
    document.querySelectorAll('dialog.feuille-f').forEach(d => d.remove());   // retour du navigateur avec une feuille ouverte
    document.body.dataset.page = h.split('?')[0].split('/')[1] || 'accueil';   // pied de page et écosystème seulement sur l'accueil
  };

  // interrupteur : tant que la base n'a pas emploi.sql, « ouverture prochaine »
  const ouvert = uneFois(() => q(sb.rpc('emp_version')).then(() => true), false);   // redemandé si le réseau a coupé
  const prochainement = () => vue(`<div class="wrap emp"><div class="vide-etat"><span class="ico">${IC.offres}</span><h3>Ouverture prochaine</h3><p class="muted">Travay, les offres d’emploi des entreprises de Martinique et des outre-mer, ouvre très bientôt.</p></div></div>`);

  // Travay 2 et 3 (travay/emploi2.sql, emploi3.sql) : toutes les annonces et les filtres. Lecture impossible : « Connexion impossible » et « Réessayer ».
  let i2 = null, i2pour = '';
  const infos2 = async () => { const qui = moi?.id || 'public'; if (!i2 || i2pour !== qui) { i2 = await q(sb.rpc('emp2_infos')).catch(() => null); i2pour = qui; } return i2; };

  const panne = m => `<div class="vide-etat" style="grid-column:1/-1"><h3>Connexion impossible</h3><p class="muted">${esc(m || 'Vérifiez votre internet.')}</p><button class="btn btn-p" type="button" data-reessayer>Réessayer</button></div>`;
  const horsLigne = () => { vue(`<div class="wrap emp">${panne()}</div>`); $('#app').onclick = e => { if (e.target.closest('[data-reessayer]')) rendre(); }; };

  // favoris (identifiants), rechargés à la connexion
  let favoris = null;
  const chargerFavoris = async () => { favoris = new Set(moi ? (await q(sb.rpc('emp_mes_favoris')).catch(() => [])).map(o => o.id) : []); return favoris; };
  APP.apresConnexion = () => { favoris = null; };

  // ---------------------------------------------------------------- cartes
  // carte : « temps plein » n'est pas répété (c'est le cas courant), la fiche le dit
  const tagsOffre = (o, carte) => [['gris', CONTRATS[o.contrat]], ...(o.temps === 'partiel' ? [['gris', 'Temps partiel']] : carte ? [] : [['gris', 'Temps plein']]),
    ...(TELE[o.teletravail] ? [['gris', TELE[o.teletravail]]] : []), ...(o.debutant_accepte ? [['ok', 'Débutant accepté']] : [])];
  // trois étiquettes visibles au plus sur téléphone, puis « … » (theme.css)
  const etiquettes = l => l.map(tag).join('') + (l.length > 3 ? '<span class="tag gris t-plus" aria-hidden="true">…</span>' : '');
  // « Lyon · Rhône (69) » dans l'Hexagone, « Fort-de-France · Martinique » ailleurs
  const lieu = o => [o.commune, o.territoire === 'Hexagone et Corse' && o.zone ? o.zone : nomPays(o.territoire)].filter(Boolean).join(' · ');
  const carteOffre = o => `<article class="offre"><a class="o-lien" href="#/offre/${esc(o.id)}"><div class="o-tete">${logo(o.entreprise)}<div><span class="o-titre">${esc(o.intitule)}</span><span class="o-ent">${esc(o.entreprise.nom)}</span></div></div>
    <div class="o-tags">${etiquettes(tagsOffre(o, true))}</div><div class="o-meta"><span>📍 ${esc(lieu(o))}</span><span class="o-sal">${esc(salaire(o))}</span></div>
    <small class="muted">${esc(depuis(o.publiee_at))}${o.date_limite ? ' · avant le ' + esc(mesure(o.date_limite + 'T12:00:00')) : ''}</small></a>
    <button class="fav" type="button" data-fav="${esc(o.id)}" aria-pressed="${favoris?.has(o.id) ? 'true' : 'false'}" aria-label="Garder l’offre ${esc(o.intitule)} en favoris">${IC.coeur}</button></article>`;
  const carteEntreprise = e => `<a class="offre o-lien" style="padding-right:14px" href="#/entreprise/${esc(e.slug)}"><div class="o-tete">${logo(e)}<div><span class="o-titre">${esc(e.nom)}</span><span class="o-ent">${esc(SECTEURS[e.secteur] || '')}${e.commune ? ' · ' + esc(e.commune) : ''}</span></div></div>
    <p class="muted petit" style="margin:0">${esc(e.resume || '')}${(e.resume || '').length >= 160 ? '…' : ''}</p><span class="tag ok" style="justify-self:start">${e.nb} offre${e.nb > 1 ? 's' : ''} en ligne</span></a>`;

  // ---------------------------------------------------------------- annonces (Travay 2)
  const GENRES = { offre: 'Je recrute', candidat: 'Je cherche un emploi', activite: 'Je fais connaître mon activité' };
  const CONTRATS2 = { ...CONTRATS, public: 'Fonction publique' };
  const ONGLETS = [['', 'Offres'], ['alternance', 'Alternance'], ['cherche', 'Ils cherchent'], ['activites', 'Activités']];
  const onglets2 = cur => `<nav class="onglets-s" aria-label="Types d’annonces">${ONGLETS.map(([k, t]) => `<a href="#/${k}" ${k === cur ? 'aria-current="true"' : ''}>${esc(t)}</a>`).join('')}</nav>`;
  const lienChaine = () => i2?.chaine ? `<a class="btn btn-sec btn-plein" href="${esc(i2.chaine)}" target="_blank" rel="noopener noreferrer">🔔 Suivre la chaîne WhatsApp Travay</a>` : '';
  const tagsAnnonce = a => [...(a.source === 'csp' ? [['info', 'Offre publique']] : a.genre === 'candidat' ? [['info', 'Cherche']] : a.genre === 'activite' ? [['info', 'Activité']] : []),
    ...(a.contrat ? [['gris', CONTRATS2[a.contrat]]] : []), ...(a.formation ? [['gris', FORMATIONS[a.formation]]] : []), ...(a.temps === 'partiel' ? [['gris', 'Temps partiel']] : []),
    ...(a.teletravail ? [['gris', 'Télétravail']] : []), ...(a.debutant ? [['ok', 'Débutant accepté']] : []), ...(a.secteur !== 'autre' && a.source === 'membre' ? [['gris', SECTEURS[a.secteur]]] : [])];
  const carteAnnonce = a => `<article class="offre"><a class="o-lien" style="padding-right:0" href="#/annonce/${esc(a.id)}"><div class="o-tete">${logo({ nom: a.nom })}<div><span class="o-titre">${esc(a.titre)}</span><span class="o-ent">${esc(a.nom)}</span></div></div>
    <div class="o-tags">${etiquettes(tagsAnnonce(a))}</div><div class="o-meta"><span>📍 ${esc(lieu(a))}</span></div>
    <small class="muted">${esc(depuis(a.publiee_at))}${a.source !== 'membre' && !a.sans_limite && a.expire_le ? ' · avant le ' + esc(mesure(a.expire_le + 'T12:00:00')) : ''}</small></a></article>`;

  // favori : un clic sur le cœur (sans quitter la page)
  async function basculerFavori(b) {
    if (!exigeCompte()) return;
    const id = b.dataset.fav, actif = b.getAttribute('aria-pressed') !== 'true';
    try { await q(sb.rpc('emp_favori', { oid: id, actif })); (favoris ||= new Set())[actif ? 'add' : 'delete'](id); document.querySelectorAll(`[data-fav="${id}"]`).forEach(x => x.setAttribute('aria-pressed', String(actif))); toast(actif ? 'Ajoutée à vos favoris.' : 'Retirée de vos favoris.'); }
    catch (e) { toast(erreur(e), true); }
  }

  // ---------------------------------------------------------------- listes et filtres (les quatre onglets)
  // « cles » : les gros boutons ; « plus » : le contenu de « Plus de filtres »
  const TOUT_PLUS = ['secteur', 'temps', 'teletravail', 'debutant', 'depuis', 'salaire_min'];
  const LISTES = {
    '': { f: { genre: 'offre' }, cles: ['ou', 'ville', 'contrat', 'formation'], plus: TOUT_PLUS, mot: 'offre', alerte: true, vide: 'Les premières offres arrivent' },
    alternance: { titre: 'Alternance', f: { contrat: ['alternance'] }, cles: ['ou', 'ville', 'formation'], plus: TOUT_PLUS, mot: 'annonce', alerte: true, depot: 'candidat', bouton: 'Je cherche une alternance', vide: 'Aucune annonce d’alternance pour le moment' },
    cherche: { titre: 'Ils cherchent un emploi', f: { genre: 'candidat' }, cles: ['ou', 'ville', 'contrat', 'formation'], plus: TOUT_PLUS, mot: 'annonce', depot: 'candidat', bouton: 'Je cherche un emploi', vide: 'Soyez la première personne à vous présenter' },
    activites: { titre: 'Activités à découvrir', f: { genre: 'activite' }, cles: ['ou', 'ville'], plus: ['secteur'], mot: 'annonce', depot: 'activite', bouton: 'Faire connaître mon activité', vide: 'Soyez la première activité présentée' }
  };
  const vides = () => ({ territoire: '', zone: '', ville: '', contrat: [], formation: [], secteur: '', temps: '', teletravail: false, debutant: false, depuis: 0, salaire_min: 0, tri: 'recent' });
  const TRIS = { recent: 'Les plus récentes', salaire: 'Salaire décroissant', limite: 'Date limite proche' };
  const DEPUIS = { 1: 'Aujourd’hui', 7: 'Cette semaine', 30: 'Ce mois-ci' };
  // choix gardés sur l'appareil (jamais les mots tapés) ; un contenu ancien ou abîmé est ignoré champ par champ
  const relire = () => {
    let s = null; try { s = JSON.parse(localStorage.getItem('travayFiltres')); } catch (e) { /* abîmé ou navigation privée */ }
    const f = vides(); if (!s || typeof s !== 'object') return f;
    const connu = (table, v) => typeof v === 'string' && Object.hasOwn(table, v);
    if (TERRITOIRES.includes(s.territoire)) f.territoire = s.territoire;
    for (const k of ['zone', 'ville']) if (typeof s[k] === 'string') f[k] = s[k].slice(0, 80);
    for (const [k, t] of [['contrat', CONTRATS2], ['formation', FORMATIONS]]) if (Array.isArray(s[k])) f[k] = s[k].filter(v => connu(t, v));
    if (connu(SECTEURS, s.secteur)) f.secteur = s.secteur;
    if (s.temps === 'plein' || s.temps === 'partiel') f.temps = s.temps;
    if (connu(TRIS, s.tri)) f.tri = s.tri;
    f.teletravail = s.teletravail === true; f.debutant = s.debutant === true;
    if ([1, 7, 30].includes(s.depuis)) f.depuis = s.depuis;
    if (Number.isFinite(s.salaire_min) && s.salaire_min > 0) f.salaire_min = s.salaire_min;
    return f;
  };
  let F = relire(), mot = '', alertePre = null;
  const garder = () => { try { localStorage.setItem('travayFiltres', JSON.stringify(F)); } catch (e) { /* navigation privée */ } };
  const requete = (L, c) => {
    const f = { q: mot, territoire: c.territoire, zone: c.zone, ville: c.ville, tri: c.tri, nexora: true };
    for (const k of ['contrat', 'formation']) if (L.cles.includes(k)) f[k] = c[k];
    for (const k of L.plus) f[k] = c[k];
    return { ...f, ...L.f };
  };
  const resume = (l, table, rien) => !l.length ? rien : l.length > 2 ? `${l.length} choisis` : l.map(k => table[k]).join(', ');
  const BOUTONS = { ou: ['Où ?', () => nomPays(F.territoire), 'Partout'], ville: ['Ville', () => F.ville || F.zone, 'Toutes'],
    contrat: ['Contrat', () => resume(F.contrat, CONTRATS2, ''), 'Tous'], formation: ['Formation', () => resume(F.formation, FORMATIONS, ''), 'Toutes'] };
  const nbPlus = L => L.plus.filter(k => F[k]).length;
  const choix = L => [mot && `« ${mot} »`, nomPays(F.territoire), F.ville || F.zone,
    ...(L.cles.includes('contrat') ? F.contrat.map(k => CONTRATS2[k]) : []), ...(L.cles.includes('formation') ? F.formation.map(k => FORMATIONS[k]) : []),
    ...L.plus.map(k => !F[k] ? '' : ({ secteur: SECTEURS[F.secteur], temps: F.temps === 'partiel' ? 'Temps partiel' : 'Temps plein', teletravail: 'Télétravail', debutant: 'Débutant accepté', depuis: DEPUIS[F.depuis], salaire_min: `dès ${nombre(F.salaire_min)} € / mois` })[k])].filter(Boolean);

  async function pageListe(cle) {
    const L = LISTES[cle];
    if (!await infos2()) return horsLigne();
    if (!cle && !await ouvert()) return prochainement();
    if (favoris === null) await chargerFavoris();
    let liste = [], total = 0, tour = 0, minu = null;
    vue(`<div class="wrap emp liste-p">${cle ? `${onglets2(cle)}<h1>${esc(L.titre)}</h1><a class="btn btn-sec" href="#/deposer/${L.depot}">${esc(L.bouton)}</a>`
        : `<section class="hero-e"><h1>Trouvez votre prochain emploi</h1><p>Offres, alternance et profils. Gratuit.</p></section>${onglets2('')}`}
      <form class="recherche" id="fF" role="search" novalidate><input type="search" name="q" value="${esc(mot)}" placeholder="Quel métier ?" aria-label="Métier ou mot-clé" maxlength="100" autocomplete="off"><button class="btn btn-p">Chercher</button></form>
      <div class="quatre n${L.cles.length}">${L.cles.map(k => `<button type="button" class="gros" data-f="${k}" aria-haspopup="dialog"><small>${BOUTONS[k][0]}</small><b></b>${IC.coche}</button>`).join('')}</div>
      <div class="ligne-plus"><button type="button" class="lien-f" data-f="plus" aria-haspopup="dialog"></button><button type="button" class="lien-f" id="raz" hidden>Effacer</button></div>
      <div class="ligne-res"><b id="nbRes" aria-live="polite"></b><label class="petit">Trier <select id="tri">${opts(TRIS, F.tri)}</select></label></div>
      <div class="liste-o deux" id="res" aria-busy="true"></div><div class="plus-o" id="plusO"></div><div id="sousL"></div>
      ${cle ? lienChaine() : `<section class="carte"><h2>Déposez votre annonce</h2><p class="muted" style="margin:0 0 10px">Gratuit. Relue avant d’être en ligne.</p><div class="actions-r">${Object.entries(GENRES).map(([k, t]) => `<a class="btn btn-sec" href="#/deposer/${k}">${esc(t)}</a>`).join('')}</div>${lienChaine() ? '<div style="margin-top:10px">' + lienChaine() + '</div>' : ''}</section>
      <section class="carte"><h2>Vous recrutez ?</h2><p class="muted" style="margin:0 0 10px">Publiez vos offres gratuitement depuis NEXORA, le logiciel de gestion d’IloTech : page entreprise, offres et suivi des candidatures au même endroit.</p><a class="btn btn-sec" href="../nexora/#/recrutement">Publier mes offres avec NEXORA</a></section>`}</div>`);

    const maj = () => {
      for (const k of L.cles) {
        const b = $(`.gros[data-f="${k}"]`), [, lire, rien] = BOUTONS[k], v = lire();
        b.classList.toggle('choisi', !!v); b.querySelector('b').textContent = v || rien;
      }
      const n = nbPlus(L); $('[data-f="plus"]').textContent = 'Plus de filtres' + (n ? ` (${n})` : '');
      $('#raz').hidden = !choix(L).some(x => x !== `« ${mot} »`);
    };
    const bAlerte = texte => L.alerte ? `<button class="btn btn-sec btn-plein" type="button" data-alerte>${texte}</button>` : '';
    const dessiner = () => {
      const c = choix(L);
      $('#nbRes').textContent = total ? `${nombre(total)} ${L.mot}${total > 1 ? 's' : ''}` : `Aucune ${L.mot}`;
      $('#res').innerHTML = liste.length ? liste.map(o => o.genre ? carteAnnonce(o) : carteOffre(o)).join('')
        : `<div class="vide-etat" style="grid-column:1/-1">${c.length ? `<h3>Aucune ${L.mot} ne correspond</h3><p class="muted">Vos choix : ${esc(c.join(' · '))}</p><button class="btn btn-p" type="button" data-raz>Effacer les filtres</button>${bAlerte('Créer une alerte avec ces choix')}` : `<h3>${esc(L.vide)}</h3>${bAlerte('Créer une alerte')}`}</div>`;
      $('#res').setAttribute('aria-busy', 'false');
      $('#plusO').innerHTML = liste.length < total ? `<button class="btn btn-sec" type="button" id="plus">Voir plus d’${L.mot}s</button>` : '';
      $('#sousL').innerHTML = liste.length ? bAlerte(c.length ? 'Créer une alerte avec ces choix' : 'Créer une alerte') : '';
    };
    const chercher = async (suite = false) => {
      const t = ++tour; clearTimeout(minu); maj(); garder();
      $('#res').setAttribute('aria-busy', 'true');
      try {
        const r = await q(sb.rpc('emp2_annonces', { f: { ...requete(L, F), limite: 20, decalage: suite ? liste.length : 0 } }));
        if (t !== tour || !$('#res')) return;   // une recherche plus récente est partie
        liste = suite ? liste.concat(r.annonces) : r.annonces; total = r.total; dessiner();
      } catch (e) {
        if (t !== tour || !$('#res')) return;
        $('#res').setAttribute('aria-busy', 'false');
        if (suite) return toast(erreur(e), true);   // les offres déjà affichées restent
        $('#res').innerHTML = panne(erreur(e)); $('#nbRes').textContent = ''; $('#plusO').innerHTML = $('#sousL').innerHTML = '';
      }
    };
    const effacer = tout => { F = { ...vides(), tri: F.tri }; if (tout) { mot = ''; $('#fF [name=q]').value = ''; } chercher(); };
    const creerAlerte = () => {
      alertePre = { mots: mot, contrat: cle === 'alternance' ? 'alternance' : F.contrat.length === 1 ? F.contrat[0] : '', formation: F.formation.length === 1 && F.formation[0] !== 'libre' ? F.formation[0] : '',
        territoire: F.territoire, commune: F.ville, salaire_min: F.salaire_min || '', teletravail: F.teletravail, debutant: F.debutant };
      aller(moi ? '#/favoris' : '#/connexion?retour=' + encodeURIComponent('#/favoris'));
    };
    $('#app').oninput = e => { if (e.target.name !== 'q') return; mot = e.target.value.trim(); clearTimeout(minu); minu = setTimeout(() => { if ($('#res')) chercher(); }, 300); };
    $('#app').onchange = e => { if (e.target.id === 'tri') { F.tri = e.target.value; chercher(); } };
    $('#app').onsubmit = e => { e.preventDefault(); mot = $('#fF [name=q]').value.trim(); chercher(); };
    $('#app').onclick = e => {
      const f = e.target.closest('[data-fav]'); if (f) return basculerFavori(f);
      const b = e.target.closest('[data-f]'); if (b) return feuille(L, b.dataset.f, b, chercher);
      if (e.target.closest('#plus')) return chercher(true);
      if (e.target.closest('#raz')) return effacer(false);
      if (e.target.closest('[data-raz]')) return effacer(true);
      if (e.target.closest('[data-alerte]')) return creerAlerte();
      if (e.target.closest('[data-reessayer]')) chercher();
    };
    maj();
    await chercher();
  }

  // ---------------------------------------------------------------- feuilles de choix (en bas sur téléphone, au centre sur ordinateur)
  // « ou » et « ville » : un seul choix, qui ferme aussitôt ; les autres travaillent sur un brouillon appliqué par « Voir les N offres »
  const TITRES = { ou: 'Où ?', ville: 'Ville', contrat: 'Contrat', formation: 'Formation', plus: 'Plus de filtres' };
  function feuille(L, cle, origine, appliquer) {
    const multi = cle !== 'ou' && cle !== 'ville', brouillon = { ...F, contrat: [...F.contrat], formation: [...F.formation] };
    const d = document.createElement('dialog'); d.className = `feuille feuille-f f-${cle}`; d.setAttribute('aria-labelledby', 'fTitre');
    d.innerHTML = `<div class="f-tete"><h2 id="fTitre">${TITRES[cle]}</h2><button type="button" class="btn-icone" data-fermer aria-label="Fermer">${IC.croix}</button></div>
      ${cle === 'ville' ? '<div class="f-cherche"><input class="champ" type="search" id="fVille" placeholder="Chercher une ville" aria-label="Chercher une ville" maxlength="60" autocomplete="off"></div>' : ''}
      <div class="f-corps"><div class="f-etat" role="status"></div><form class="f-liste" novalidate></form></div>
      ${multi ? `<div class="f-pied"><button type="button" class="btn btn-p btn-plein" id="fVoir">Voir les ${L.mot}s</button></div>` : ''}`;
    document.body.appendChild(d);
    const etat = d.querySelector('.f-etat'), corps = d.querySelector('.f-liste'), voir = d.querySelector('#fVoir');
    let tour = 0, minu = null, pret = false, rangs = [], cv = '';

    // une ligne d'un choix unique : ce qu'elle change, son nom, le nombre d'annonces
    const ligne = (val, nom, n, actif, sous) => `<button type="button" class="ligne-c${n ? '' : ' zero'}" data-i="${rangs.push(val) - 1}" aria-pressed="${actif}"><span class="t">${esc(nom)}${sous ? `<small>${esc(sous)}</small>` : ''}</span>${actif ? IC.coche : ''}<span class="nb">${nombre(n)}</span></button>`;
    const pays = x => {
      const n = Object.fromEntries(x.territoires.map(t => [t.v, t.n]));
      return ligne({ territoire: '' }, 'Partout', x.territoires.reduce((s, t) => s + t.n, 0), !F.territoire)
        + PAYS.map(([g, l, francais]) => { const vus = l.filter(t => francais || n[t] || F.territoire === t); return vus.length ? `<h3>${esc(g)}</h3>` + vus.map(t => ligne({ territoire: t }, nomPays(t), n[t] || 0, F.territoire === t)).join('') : ''; }).join('');
    };
    const villes = x => {
      const n = Object.fromEntries(x.territoires.map(t => [t.v, t.n])), toutes = F.territoire ? n[F.territoire] || 0 : x.territoires.reduce((s, t) => s + t.n, 0);
      const provinces = x.zones.length && x.zones.every(z => z.territoire === 'Belgique' || z.territoire === 'Nouvelle-Calédonie');
      let h = ligne({ zone: '', ville: '' }, 'Toutes les villes', toutes, !F.ville && !F.zone);
      if (x.zones.length > 1 || (F.zone && !F.ville)) h += `<h3>${provinces ? 'Provinces' : 'Départements'}</h3>` + x.zones.map(z => ligne({ territoire: z.territoire, zone: z.v, ville: '' }, z.v, z.n, !F.ville && F.zone === z.v, F.territoire ? '' : nomPays(z.territoire))).join('');
      if (x.villes.length) h += '<h3>Villes</h3>' + x.villes.map(v => ligne({ territoire: v.territoire, zone: v.zone || '', ville: v.v }, v.v, v.n, F.ville === v.v && F.zone === (v.zone || ''), [v.zone, F.territoire ? '' : nomPays(v.territoire)].filter(Boolean).join(' · '))).join('');
      return h + (cv && !x.villes.length && !x.zones.length ? '<p class="muted">Aucune ville trouvée.</p>' : '');
    };
    const caseC = (name, val, nom, coche) => `<label class="ligne-c"><input type="checkbox" name="${name}" value="${val}" ${coche ? 'checked' : ''}><span class="t">${esc(nom)}</span><span class="nb" data-nb="${val}"></span></label>`;
    const construire = () => {
      if (cle === 'contrat') return Object.entries(CONTRATS2).map(([k, t]) => caseC('contrat', k, t, brouillon.contrat.includes(k))).join('');
      if (cle === 'formation') return `<p class="muted petit">${L.f.genre === 'candidat' ? 'Le niveau de la personne.' : 'Le niveau demandé par l’employeur.'}</p>` + Object.entries(FORMATIONS).map(([k, t]) => caseC('formation', k, t, brouillon.formation.includes(k))).join('');
      const a = k => L.plus.includes(k);
      return `<div class="f"><label>Métier<select name="secteur">${opts(SECTEURS, brouillon.secteur, 'Tous les métiers')}</select></label>
        ${a('temps') ? `<fieldset><legend>Temps de travail</legend><div class="chips">${[['', 'Tous'], ['plein', 'Temps plein'], ['partiel', 'Temps partiel']].map(([k, t]) => `<label><input type="radio" name="temps" value="${k}" ${brouillon.temps === k ? 'checked' : ''}>${t}</label>`).join('')}</div></fieldset>` : ''}
        ${a('teletravail') ? `<div>${caseC('teletravail', 'teletravail', 'Télétravail possible', brouillon.teletravail)}${caseC('debutant', 'debutant', 'Débutant accepté', brouillon.debutant)}</div>` : ''}
        ${a('depuis') ? `<label>Publiée<select name="depuis">${opts(DEPUIS, String(brouillon.depuis), 'À tout moment')}</select></label>` : ''}
        ${a('salaire_min') ? `<label id="fSal" hidden>Salaire minimum (€ brut / mois)<input type="number" name="salaire_min" min="0" step="100" inputmode="numeric" value="${brouillon.salaire_min || ''}" placeholder="Ex. 1800"></label>` : ''}</div>`;
    };
    // les nombres à côté des choix, sans reconstruire la feuille (le clavier garde sa place)
    const compter = x => {
      const n = cle === 'plus' ? { teletravail: x.teletravail, debutant: x.debutant } : Object.fromEntries(x[cle + 's'].map(c => [c.v, c.n]));
      d.querySelectorAll('[data-nb]').forEach(e => { const v = n[e.dataset.nb] || 0; e.textContent = nombre(v); e.closest('.ligne-c').classList.toggle('zero', !v); });
      if (cle === 'plus') {
        const s = Object.fromEntries(x.secteurs.map(c => [c.v, c.n]));
        for (const o of corps.elements.secteur.options) if (o.value) o.textContent = `${SECTEURS[o.value]} (${nombre(s[o.value] || 0)})`;
        const sal = d.querySelector('#fSal'); if (sal) sal.hidden = !(x.nexora > 0 || brouillon.salaire_min);
      }
      voir.textContent = x.total === 1 ? `Voir l’${L.mot}` : `Voir ${x.total ? 'les ' : ''}${nombre(x.total)} ${L.mot}${x.total ? 's' : ''}`;
    };
    const charger = async () => {
      const t = ++tour; d.setAttribute('aria-busy', 'true');
      if (!pret) etat.innerHTML = '<p class="muted">Chargement…</p>';
      try {
        const x = await q(sb.rpc('emp2_facettes', { f: { ...requete(L, brouillon), cherche_ville: cv } }));
        if (t !== tour || !d.isConnected) return;   // une réponse plus récente est attendue
        etat.innerHTML = ''; d.setAttribute('aria-busy', 'false');
        if (!multi) { rangs = []; corps.innerHTML = cle === 'ou' ? pays(x) : villes(x); }
        else { if (!pret) corps.innerHTML = construire(); compter(x); }
        pret = true;
      } catch (e) {
        if (t !== tour || !d.isConnected) return;
        d.setAttribute('aria-busy', 'false'); if (!multi) { corps.innerHTML = ''; pret = false; }
        etat.innerHTML = `<div class="vide-etat"><p>${esc(erreur(e))}</p><button type="button" class="btn btn-p" data-re>Réessayer</button></div>`;
      }
    };
    const lire = () => {
      if (!pret) return;
      const fd = new FormData(corps);
      if (cle !== 'plus') { brouillon[cle] = fd.getAll(cle); return; }
      const de = { secteur: () => fd.get('secteur') || '', temps: () => fd.get('temps') || '', teletravail: () => fd.has('teletravail'), debutant: () => fd.has('debutant'), depuis: () => Number(fd.get('depuis')) || 0, salaire_min: () => Math.max(0, Number(fd.get('salaire_min')) || 0) };
      for (const k of L.plus) brouillon[k] = de[k]();
    };
    const fermer = () => { d.close(); d.remove(); if (origine.isConnected) origine.focus(); };
    const valider = () => { F = brouillon; fermer(); appliquer(); };
    d.addEventListener('close', () => { d.remove(); if (origine.isConnected) origine.focus(); });   // touche Échap, bouton retour d'Android
    d.addEventListener('click', e => {
      if (e.target === d || e.target.closest('[data-fermer]')) return fermer();   // le fond ou la croix
      if (e.target.closest('[data-re]')) return charger();
      if (e.target.closest('#fVoir')) { lire(); return valider(); }
      const b = e.target.closest('[data-i]'); if (!b) return;
      const v = rangs[Number(b.dataset.i)];
      if (cle === 'ou' && v.territoire !== brouillon.territoire) Object.assign(brouillon, { zone: '', ville: '' });   // changer de pays efface la ville et le département
      Object.assign(brouillon, v); valider();
    });
    d.addEventListener('input', e => {
      if (e.target.id === 'fVille') { cv = e.target.value.trim(); clearTimeout(minu); tour++; minu = setTimeout(charger, 300); }
      else if (e.target.name === 'salaire_min') { lire(); clearTimeout(minu); minu = setTimeout(charger, 300); }
    });
    d.addEventListener('change', e => { if (e.target.id !== 'fVille' && e.target.name !== 'salaire_min') { lire(); charger(); } });
    d.addEventListener('submit', e => e.preventDefault());
    d.showModal(); charger();
  }

  // ---------------------------------------------------------------- fiche d'une offre
  async function offre(id) {
    if (!await ouvert()) return prochainement();
    if (favoris === null) await chargerFavoris();
    attente();
    const o = await q(sb.rpc('emp_offre', { oid: id }));
    if (!o) return vue('<div class="wrap emp"><div class="vide-etat"><h3>Cette offre n’est plus disponible</h3><p class="muted">Elle a été pourvue, mise en pause ou retirée.</p><a class="btn btn-p" href="#/">Voir les autres offres</a></div></div>');
    const e = o.entreprise, deja = o.candidature;
    document.title = `${o.intitule} — ${e.nom} — Travay`;
    vue(`<div class="wrap emp fiche-o"><article class="carte"><div class="o-tete">${logo(e)}<div><a class="o-ent" href="#/entreprise/${esc(e.slug)}">${esc(e.nom)}</a></div></div>
      <h1 style="margin-top:10px">${esc(o.intitule)}</h1><div class="o-tags" style="margin:8px 0">${tagsOffre(o).map(tag).join('')}</div>
      <dl class="dl-e"><dt>Lieu</dt><dd>${esc(o.commune || '')}${o.territoire ? ' · ' + esc(o.territoire) : ''}</dd><dt>Salaire</dt><dd>${esc(salaire(o))}</dd>
        ${o.date_debut ? `<dt>Début</dt><dd>${esc(mesure(o.date_debut + 'T12:00:00'))}</dd>` : ''}${o.date_limite ? `<dt>Candidater avant le</dt><dd>${esc(mesure(o.date_limite + 'T12:00:00'))}</dd>` : ''}</dl></article>
      <section class="carte"><h2>Les missions</h2><p class="bloc">${esc(o.missions)}</p></section>
      ${o.profil ? `<section class="carte"><h2>Le profil recherché</h2><p class="bloc">${esc(o.profil)}</p></section>` : ''}
      <section class="carte"><div class="actions-f">${o.membre ? '<p class="avert" style="grid-column:1/-1;margin:0">Vous faites partie de cette entreprise : vous ne pouvez pas postuler à sa propre offre.</p>'
        : deja ? `<a class="btn btn-p" href="#/candidatures">Vous avez postulé (${esc(({ nouvelle: 'envoyée', a_rencontrer: 'à rencontrer', entretien: 'entretien', retenue: 'retenue', non_retenue: 'non retenue', retiree: 'retirée' })[deja.statut])}) : voir le suivi</a>`
        : `<a class="btn btn-p" id="postuler" href="#/postuler/${esc(o.id)}">Postuler à cette offre</a>`}
        <button class="btn btn-sec" type="button" data-fav="${esc(o.id)}" aria-pressed="${o.favori || favoris?.has(o.id) ? 'true' : 'false'}" id="favB">♡ Favori</button><button class="btn btn-sec" type="button" id="signaler">🚩 Signaler</button></div></section>
      <p class="legal-o">${esc(depuis(o.publiee_at))}. Annonce de ${esc(e.nom)}${e.siret ? ' (SIRET ' + esc(e.siret) + ')' : ''}. Cette offre s’adresse à toutes et tous (H/F) : aucun critère d’âge, de sexe, d’origine, de situation familiale ou de santé n’est admis (Code du travail L1132-1). Une annonce qui ne respecte pas ces règles peut être signalée.</p></div>`);
    const fb = $('#favB'); const maj = () => { fb.textContent = (fb.getAttribute('aria-pressed') === 'true' ? '♥ ' : '♡ ') + 'Favori'; }; maj();
    $('#app').onclick = async ev => {
      const f = ev.target.closest('[data-fav]'); if (f) { await basculerFavori(f); return maj(); }
      if (ev.target.closest('#signaler')) {
        if (!exigeCompte()) return;
        const motif = prompt('Pourquoi signalez-vous cette offre ?\nTapez : faux, arnaque, illegal, harcelement ou autre', 'faux'); if (!motif) return;
        const m = { faux: 'faux', arnaque: 'arnaque', illegal: 'illegal', harcelement: 'harcelement', autre: 'autre' }[motif.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')]; if (!m) return toast('Motif non reconnu.', true);
        try { await q(sb.rpc('signaler', { app: 'emploi', univ: 'emploi', type_objet: 'offre', objet: o.id, motif_s: m, texte: '' })); toast('Merci, le signalement est transmis à la modération.'); } catch (x) { toast(erreur(x), true); }
      }
    };
  }

  // ---------------------------------------------------------------- postuler
  async function postuler(id) {
    if (!exigeCompte()) return;
    if (!await ouvert()) return prochainement();
    attente(); const o = await q(sb.rpc('emp_offre', { oid: id }));
    if (!o) return vue('<div class="wrap emp"><div class="vide-etat"><h3>Cette offre n’est plus disponible</h3><a class="btn btn-p" href="#/">Voir les offres</a></div></div>');
    if (o.candidature) return aller('#/candidatures');
    vue(`<div class="wrap emp"><a href="#/offre/${esc(o.id)}">‹ Retour à l’offre</a><section class="carte"><h1>Postuler</h1><p class="muted" style="margin:4px 0 12px">${esc(o.intitule)} · ${esc(o.entreprise.nom)}</p>
      <form class="f" id="fP"><label>Votre message à l’entreprise<textarea name="message" required minlength="10" maxlength="2000" rows="6" placeholder="Présentez-vous en quelques lignes : votre parcours, ce qui vous motive, vos disponibilités."></textarea></label>
        <label>Téléphone <span class="aide">(l’entreprise vous appelle pour un entretien)</span><input type="tel" name="tel" required pattern="[0-9 +.\\-]{6,20}" value="${esc(contact?.telephone || '')}" autocomplete="tel"></label>
        <label>CV en PDF <span class="aide">(3 Mo au plus, lu seulement par cette entreprise)</span><input type="file" name="cv" accept="application/pdf"></label>
        <label>ou lien vers votre CV <span class="aide">(https://…, facultatif)</span><input type="url" name="cv_url" pattern="https://.+" maxlength="300" placeholder="https://"></label>
        <label style="display:flex;gap:8px;font-weight:600"><input type="checkbox" name="consent" required style="width:auto"> <span>J’accepte que ces informations soient transmises à ${esc(o.entreprise.nom)} pour traiter ma candidature. Elles sont conservées 2 ans au plus ; je peux les consulter et les supprimer à tout moment dans « Candidatures » (<a href="confidentialite.html" target="_blank">confidentialité</a>).</span></label>
        <button class="btn btn-p">Envoyer ma candidature</button></form></section></div>`);
    $('#fP').onsubmit = async ev => {
      ev.preventDefault(); const d = new FormData(ev.target), b = ev.target.querySelector('.btn-p'), fichier = d.get('cv'); b.disabled = true; let chemin = null;
      try {
        if (fichier && fichier.size) {
          if (fichier.type !== 'application/pdf') throw new Error('Le CV doit être un fichier PDF.');
          if (fichier.size > 3 * 1024 * 1024) throw new Error('Le CV dépasse 3 Mo : réduisez-le ou envoyez un lien.');
          chemin = `${moi.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.pdf`;
          await q(sb.storage.from('cv').upload(chemin, fichier, { contentType: 'application/pdf' }));
        }
        try { await q(sb.rpc('emp_postuler', { oid: o.id, message_s: d.get('message'), tel_s: d.get('tel'), cv_url_s: d.get('cv_url') || null, cv_chemin_s: chemin, consentement: d.has('consent') })); }
        catch (x) { if (chemin) await sb.storage.from('cv').remove([chemin]).catch(() => {}); throw x; }
        toast('Candidature envoyée. Bonne chance !'); aller('#/candidatures');
      } catch (x) { toast(erreur(x), true); b.disabled = false; }
    };
  }

  // ---------------------------------------------------------------- mes candidatures
  const ETAPES = [['nouvelle', 'Envoyée'], ['a_rencontrer', 'À rencontrer'], ['entretien', 'Entretien'], ['decision', 'Décision']];
  const rang = s => ({ nouvelle: 0, a_rencontrer: 1, entretien: 2, retenue: 3, non_retenue: 3, retiree: 0 })[s];
  async function candidatures() {
    if (!exigeCompte()) return;
    if (!await ouvert()) return prochainement();
    attente(); const l = await q(sb.rpc('emp_mes_candidatures'));
    const fin = s => ['retenue', 'non_retenue', 'retiree'].includes(s);
    vue(`<div class="wrap emp"><h1>Mes candidatures</h1>${l.length ? `<div class="liste-o">${l.map(c => `<article class="carte cand"><div><b><a href="${c.offre_en_ligne ? '#/offre/' + esc(c.offre_id) : '#/candidatures'}">${esc(c.intitule)}</a></b><br><span class="muted">${esc(c.entreprise)} · envoyée le ${esc(mesure(c.created_at))}</span></div>
      ${c.statut === 'retiree' ? '<span class="tag gris" style="justify-self:start">Candidature retirée</span>' : `<ol class="etapes" aria-label="Suivi">${ETAPES.map(([k, t], i) => {
        const r = rang(c.statut), cl = i <= r ? (i === 3 && c.statut === 'non_retenue' ? 'ko' : 'fait') : ''; const txt = i === 3 ? (c.statut === 'retenue' ? 'Retenue' : c.statut === 'non_retenue' ? 'Non retenue' : 'Décision') : t;
        return `<li class="${cl}">${esc(txt)}${cl ? '<span class="sr"> (atteint)</span>' : ''}</li>`; }).join('')}</ol>`}
      ${c.motif ? `<p class="petit" style="margin:0"><b>Motif :</b> ${esc(c.motif)}</p>` : ''}${c.reponse ? `<div class="reponse-e"><b>Message de ${esc(c.entreprise)}</b><br>${esc(c.reponse)}</div>` : ''}
      <div class="actions-r">${fin(c.statut) ? '' : `<button class="btn btn-sec btn-s" data-retirer="${esc(c.id)}">Retirer ma candidature</button>`}<button class="btn btn-sec btn-s" data-suppr="${esc(c.id)}">Supprimer mes données</button></div></article>`).join('')}</div>`
      : `<div class="vide-etat"><span class="ico">${IC.candidatures}</span><h3>Aucune candidature</h3><p class="muted">Quand vous postulez, vous suivez ici chaque étape : envoyée, à rencontrer, entretien, décision.</p><a class="btn btn-p" href="#/">Voir les offres</a></div>`}
      <p class="muted petit">Vos candidatures sont conservées 2 ans au plus puis supprimées automatiquement. « Supprimer mes données » efface la candidature et le CV déposé.</p></div>`);
    $('#app').onclick = async ev => {
      const r = ev.target.closest('[data-retirer]'), s = ev.target.closest('[data-suppr]');
      try {
        if (r) { if (!confirm('Retirer cette candidature ? L’entreprise verra qu’elle est retirée.')) return; await q(sb.rpc('emp_retirer_candidature', { cid: r.dataset.retirer })); toast('Candidature retirée.'); rendre(); }
        if (s) { if (!confirm('Supprimer définitivement cette candidature et votre CV ? Cette action est irréversible.')) return;
          const chemin = await q(sb.rpc('emp_supprimer_candidature', { cid: s.dataset.suppr })); if (chemin) await sb.storage.from('cv').remove([chemin]).catch(() => {}); toast('Candidature et CV supprimés.'); rendre(); }
      } catch (x) { toast(erreur(x), true); }
    };
  }

  // ---------------------------------------------------------------- entreprises
  async function entreprises() {
    if (!await ouvert()) return prochainement();
    const f = { secteur: '', territoire: '', q: '' }; let l = [];
    vue(`<div class="wrap emp"><h1>Les entreprises qui recrutent</h1><form class="f" id="fE" novalidate><div class="recherche"><input type="search" name="q" placeholder="Nom de l’entreprise…" aria-label="Nom de l’entreprise" autocomplete="off"></div>
      <div class="g-f" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px"><label>Secteur<select name="secteur">${opts(SECTEURS, '', 'Tous')}</select></label><label>Territoire<select name="territoire">${optsPays('', 'Tous')}</select></label></div></form>
      <div class="liste-o deux" id="resE" aria-busy="true"></div></div>`);
    const chercher = async () => { Object.assign(f, Object.fromEntries(new FormData($('#fE'))));
      try { l = await q(sb.rpc('emp_entreprises', { f })); $('#resE').innerHTML = l.length ? l.map(carteEntreprise).join('') : `<div class="vide-etat" style="grid-column:1/-1"><h3>${f.q || f.secteur || f.territoire ? 'Aucune entreprise ne recrute avec ces critères' : 'Les premières entreprises arrivent'}</h3><p class="muted">${f.q || f.secteur || f.territoire ? 'Essayez un autre secteur ou un autre territoire.' : 'Vous recrutez ? Publiez vos offres gratuitement : votre entreprise s’affichera ici.'}</p><a class="btn btn-sec" href="../nexora/#/recrutement">Publier une offre</a></div>`; $('#resE').setAttribute('aria-busy', 'false'); }
      catch (e) { $('#resE').innerHTML = `<p>${esc(erreur(e))}</p>`; } };
    let minu = null; $('#app').oninput = () => { clearTimeout(minu); minu = setTimeout(chercher, 300); }; $('#app').onchange = chercher; $('#app').onsubmit = e => { e.preventDefault(); chercher(); };
    await chercher();
  }
  async function entreprise(slug) {
    if (!await ouvert()) return prochainement();
    if (favoris === null) await chargerFavoris();
    attente(); const e = await q(sb.rpc('emp_entreprise', { slug_s: slug }));
    if (!e) return vue('<div class="wrap emp"><div class="vide-etat"><h3>Entreprise introuvable</h3><a class="btn btn-p" href="#/entreprises">Les entreprises qui recrutent</a></div></div>');
    document.title = `${e.nom} recrute — Travay`;
    vue(`<div class="wrap emp"><section class="carte"><div class="o-tete">${logo(e)}<div><h1 style="font-size:22px">${esc(e.nom)}</h1><span class="o-ent">${esc(SECTEURS[e.secteur] || '')} · ${esc(e.commune || '')}${e.territoire ? ', ' + esc(e.territoire) : ''} · ${esc(e.taille)} personnes</span></div></div>
      <p class="bloc" style="white-space:pre-line;overflow-wrap:anywhere;margin:12px 0 0">${esc(e.presentation)}</p>
      ${(e.valeurs || []).length ? `<h2 style="margin-top:14px">Nos valeurs</h2><div class="o-tags">${e.valeurs.map(v => tag(['gris', v])).join('')}</div>` : ''}
      ${(e.avantages || []).length ? `<h2 style="margin-top:14px">Les avantages</h2><div class="o-tags">${e.avantages.map(v => tag(['ok', v])).join('')}</div>` : ''}
      <p class="legal-o" style="margin:12px 0 0">${e.siret ? 'SIRET ' + esc(e.siret) + '. ' : ''}${e.site_web ? `<a href="${esc(e.site_web)}" target="_blank" rel="noopener noreferrer">Site web</a>` : ''}</p></section>
      <h2>${e.offres.length} offre${e.offres.length > 1 ? 's' : ''} en ligne</h2><div class="liste-o deux">${e.offres.map(carteOffre).join('') || '<div class="vide-mini"><b>Aucune offre en ce moment</b></div>'}</div></div>`);
    $('#app').onclick = ev => { const f = ev.target.closest('[data-fav]'); if (f) basculerFavori(f); };
  }

  // ---------------------------------------------------------------- favoris et alertes
  async function pageFavoris() {
    if (!await ouvert()) return prochainement();
    if (!moi) return vue(`<div class="wrap emp"><h1>Favoris et alertes</h1><div class="vide-etat"><span class="ico">${IC.coeur}</span><h3>Gardez les offres qui vous plaisent</h3><p class="muted">Avec un compte, gardez des offres en favoris et recevez une notification quand une nouvelle offre correspond à votre recherche.</p><a class="btn btn-p" href="#/connexion?retour=${encodeURIComponent('#/favoris')}">Se connecter</a></div></div>`);
    attente(); const [fav, al] = await Promise.all([q(sb.rpc('emp_mes_favoris')), q(sb.from('emp_alertes').select('*').order('created_at'))]); favoris = new Set(fav.map(o => o.id));
    const texteAlerte = a => [a.mots && `« ${a.mots} »`, a.contrat && CONTRATS2[a.contrat], a.formation && FORMATIONS[a.formation], nomPays(a.territoire), a.commune, a.teletravail && 'télétravail', a.debutant && 'débutant accepté', a.salaire_min && `dès ${nombre(a.salaire_min)} €/mois`].filter(Boolean).join(' · ') || 'Toutes les offres';
    vue(`<div class="wrap emp"><h1>Favoris et alertes</h1><section><h2>Mes favoris</h2>${fav.length ? `<div class="liste-o deux">${fav.map(carteOffre).join('')}</div>` : '<div class="vide-mini"><b>Aucun favori</b><span>Touchez le cœur d’une offre pour la retrouver ici.</span></div>'}</section>
      <section class="carte"><h2>Mes alertes d’emploi</h2><p class="muted petit" style="margin:0 0 10px">Vous êtes prévenu dans l’appli (cloche) quand une nouvelle offre correspond. 5 alertes au plus.</p>
        ${al.length ? `<ul class="alertes-l">${al.map(a => `<li><span>🔔 ${esc(texteAlerte(a))}</span><button class="btn btn-sec btn-s" data-sup="${esc(a.id)}" aria-label="Supprimer l’alerte">Supprimer</button></li>`).join('')}</ul>` : ''}
        <details class="plus-options" style="margin-top:10px"><summary>Créer une alerte</summary><form class="f" id="fA" style="margin-top:10px"><label>Mots-clés<input name="mots" maxlength="100" placeholder="Ex. cuisinier"></label>
          <div class="ligne2"><label>Contrat<select name="contrat">${opts(CONTRATS2, '', 'Tous')}</select></label><label>Formation<select name="formation">${opts(DIPLOMES, '', 'Toutes')}</select></label></div>
          <label>Territoire<select name="territoire">${optsPays('', 'Tous')}</select></label>
          <div class="ligne2"><label>Commune<input name="commune" maxlength="80"></label><label>Salaire minimum (€ / mois)<input type="number" name="salaire_min" min="0" step="100"></label></div>
          <label class="case-e"><input type="checkbox" name="teletravail"> Télétravail possible</label><label class="case-e"><input type="checkbox" name="debutant"> Débutant accepté</label><button class="btn btn-p">Créer l’alerte</button></form></details></section></div>`);
    $('#app').onclick = async ev => {
      const f = ev.target.closest('[data-fav]'); if (f) { await basculerFavori(f); return rendre(); }
      const s = ev.target.closest('[data-sup]'); if (s) { try { await q(sb.from('emp_alertes').delete().eq('id', s.dataset.sup)); toast('Alerte supprimée.'); rendre(); } catch (x) { toast(erreur(x), true); } }
    };
    if (alertePre) {   // « Créer une alerte avec ces choix » : le formulaire arrive rempli
      const form = $('#fA'), det = form.closest('details');
      for (const [k, x] of Object.entries(alertePre)) { const c = form.elements[k]; if (c.type === 'checkbox') c.checked = x; else c.value = x; }
      alertePre = null; det.open = true; det.scrollIntoView({ block: 'start' });
    }
    $('#fA').onsubmit = async ev => {
      ev.preventDefault(); const d = new FormData(ev.target);
      try { await q(sb.from('emp_alertes').insert({ mots: d.get('mots').trim() || null, contrat: d.get('contrat') || null, formation: d.get('formation') || null, territoire: d.get('territoire') || null, commune: d.get('commune').trim() || null, teletravail: d.has('teletravail'), debutant: d.has('debutant'), salaire_min: Number(d.get('salaire_min')) || null }));
        toast('Alerte créée.'); rendre(); } catch (x) { toast(erreur(x), true); }
    };
  }

  // ---------------------------------------------------------------- profil
  async function compte() {
    if (!moi) return aller('#/connexion');
    const v2 = await infos2();
    vue(`<div class="wrap emp"><h1>Profil</h1><section class="carte profil-l"><div style="display:flex;gap:12px;align-items:center"><span class="pastille" aria-hidden="true">${esc(initiale(profil?.prenom))}</span><div><b>${esc(((profil?.prenom || '') + ' ' + (profil?.nom || '')).trim() || 'Mon compte')}</b><br><span class="muted petit">${esc(moi.email || '')}</span></div></div>
      <p class="petit muted" style="margin:0">Votre compte est le même pour Travay, Woolib, EventPass, Sousou et Kaz An Nou : nom, téléphone et mot de passe se changent dans le compte commun.</p><a class="btn btn-sec btn-plein" href="https://ilo-tech.com/pass/#/compte">Gérer mon compte commun</a></section>
      ${v2 ? `<section class="carte"><ul class="menu-liens"><li><a href="#/mes-annonces">Mes annonces et messages <span aria-hidden="true">›</span></a></li><li><a href="#/deposer">Déposer une annonce <span aria-hidden="true">›</span></a></li>${v2.moderateur ? '<li><a href="#/relecture">Annonces à relire <span aria-hidden="true">›</span></a></li>' : ''}</ul></section>` : ''}
      <section class="carte"><h2>Mes données (RGPD)</h2><p class="muted petit" style="margin:0 0 10px">Vous pouvez à tout moment télécharger tout ce que Travay garde sur vous, ou supprimer vos candidatures.</p><div class="actions-r"><button class="btn btn-sec" id="export">Télécharger mes données</button><a class="btn btn-sec" href="#/candidatures">Mes candidatures</a></div></section>
      <section class="carte"><h2>Vous recrutez ?</h2><a class="btn btn-sec btn-plein" href="../nexora/#/recrutement">Publier des offres avec NEXORA</a></section>
      <section class="carte"><ul class="menu-liens"><li><a href="#/notifs">Notifications <span aria-hidden="true">›</span></a></li><li><a href="cgu.html">Conditions d’utilisation <span aria-hidden="true">›</span></a></li><li><a href="confidentialite.html">Confidentialité <span aria-hidden="true">›</span></a></li></ul></section>
      <a class="btn btn-sec btn-plein" href="#/deconnexion">Se déconnecter</a></div>`);
    $('#app').onclick = async ev => {
      if (!ev.target.closest('#export')) return;
      try { const d = await q(sb.rpc(v2 ? 'emp2_mes_donnees' : 'emp_mes_donnees')), u = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' })), a = document.createElement('a');
        a.href = u; a.download = 'travay-mes-donnees.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); toast('Fichier téléchargé.'); } catch (x) { toast(erreur(x), true); }
    };
  }

  // ---------------------------------------------------------------- Travay 2 : listes, fiche, dépôt, messages, relecture
  // fiche des annonces importées : bouton et mention selon la source (jamais « membre »)
  const SOURCES = {
    csp: [null, 'Source : Choisir le Service Public (data.gouv.fr, Licence Ouverte 2.0)'],
    nc: ['Voir et postuler sur emploi.nc', 'Source : emploi.nc (data.gouv.nc, Licence Ouverte 2.0)'],
    forem: ['Voir et postuler sur leforem.be', 'Source : Le Forem (Belgique), CC BY-SA 4.0'],
    lba: ['Voir et postuler sur La bonne alternance', 'Source : La bonne alternance'],
    ft: ['Voir et postuler sur francetravail.fr', 'Source : France Travail']
  };

  async function annonce(id) {
    if (!await infos2()) return horsLigne();
    attente(); const a = await q(sb.rpc('emp2_annonce', { p_id: id })).catch(() => null);
    if (!a) return vue('<div class="wrap emp"><div class="vide-etat"><h3>Cette annonce n’est plus en ligne</h3><a class="btn btn-p" href="#/">Voir les offres</a></div></div>');
    document.title = `${a.titre} — Travay`;
    const importee = a.source !== 'membre', src = SOURCES[a.source] || ['Voir et postuler sur le site d’origine', 'Source : site partenaire'], exacte = /\/offre-emploi\//.test(a.lien || '');
    vue(`<div class="wrap emp fiche-o"><article class="carte"><div class="o-tete">${logo({ nom: a.nom })}<div><span class="o-ent">${esc(a.nom)}</span></div></div>
      <h1 style="margin-top:10px">${esc(a.titre)}</h1><div class="o-tags" style="margin:8px 0">${tagsAnnonce(a).map(tag).join('')}</div>
      <dl class="dl-e"><dt>Lieu</dt><dd>${esc(lieu(a))}</dd>${a.formation ? `<dt>Formation</dt><dd>${esc(FORMATIONS[a.formation])}</dd>` : ''}${a.temps ? `<dt>Temps de travail</dt><dd>${a.temps === 'partiel' ? 'Temps partiel' : 'Temps plein'}</dd>` : ''}
        ${importee && !a.sans_limite && a.expire_le ? `<dt>Candidater avant le</dt><dd>${esc(mesure(a.expire_le + 'T12:00:00'))}</dd>` : ''}${importee && a.reference ? `<dt>Référence</dt><dd style="overflow-wrap:anywhere">${esc(a.reference)}</dd>` : ''}</dl></article>
      ${a.texte ? `<section class="carte"><h2>${importee ? 'Le poste' : 'L’annonce'}</h2><p class="bloc">${esc(a.texte)}</p></section>` : ''}
      <section class="carte">${importee ? `<a class="btn btn-p btn-plein" href="${esc(a.lien)}" target="_blank" rel="noopener noreferrer">${(/^https:\/\/candidat\.francetravail\.fr\//.test(a.lien) ? SOURCES.ft[0] : src[0]) || (exacte ? 'Voir et postuler sur le site officiel' : 'Chercher cette offre sur le site officiel')}</a>`
        : a.a_moi ? '<a class="btn btn-p btn-plein" href="#/mes-annonces">Gérer mon annonce</a>' : a.repondu ? '<a class="btn btn-sec btn-plein" href="#/mes-annonces">Vous avez répondu : voir mes messages</a>'
        : moi ? `<h2>Répondre</h2><form class="f" id="fR"><label>Votre nom<input name="nom" required minlength="2" maxlength="80" value="${esc(((profil?.prenom || '') + ' ' + (profil?.nom || '')).trim())}" autocomplete="name"></label>
          <label>Votre message <span class="aide">(lu seulement par cette personne)</span><textarea name="message" required minlength="10" maxlength="1500" rows="5" placeholder="Présentez-vous et dites comment vous joindre."></textarea></label><button class="btn btn-p">Envoyer</button></form>`
        : `<a class="btn btn-p btn-plein" href="#/connexion?retour=${encodeURIComponent('#/annonce/' + a.id)}">Se connecter pour répondre</a>`}
        <div class="actions-r" style="margin-top:10px"><button class="btn btn-sec btn-s" type="button" id="partA">Partager</button>${a.a_moi ? '' : '<button class="btn btn-sec btn-s" type="button" id="sigA">🚩 Signaler</button>'}</div></section>
      <p class="legal-o">${esc(depuis(a.publiee_at || Date.now()))}. ${importee ? src[1] + '. L’offre a pu être pourvue depuis : seul le site officiel fait foi.' : 'Annonce d’un membre, relue avant sa mise en ligne. Ne versez jamais d’argent pour obtenir un emploi.'}${a.genre === 'offre' ? ' Cette offre s’adresse à toutes et tous (H/F).' : ''}</p></div>`);
    if ($('#fR')) $('#fR').onsubmit = async ev => {
      ev.preventDefault(); const d = new FormData(ev.target), b = ev.target.querySelector('button'); b.disabled = true;
      try { await q(sb.rpc('emp2_repondre', { p_id: a.id, p_nom: d.get('nom'), p_message: d.get('message') })); toast('Message envoyé.'); rendre(); } catch (x) { toast(erreur(x), true); b.disabled = false; }
    };
    $('#app').onclick = async ev => {
      if (ev.target.closest('#partA')) {
        const url = location.origin + location.pathname + '#/annonce/' + a.id;
        try { if (navigator.share) await navigator.share({ title: a.titre, url }); else { await navigator.clipboard.writeText(url); toast('Lien copié.'); } } catch (x) { /* partage annulé */ }
      }
      if (ev.target.closest('#sigA')) {
        if (!exigeCompte()) return;
        const m = prompt('Qu’est-ce qui ne va pas dans cette annonce ?'); if (!m) return;
        try { await q(sb.rpc('emp2_signaler', { p_id: a.id, p_motif: m })); toast('Merci, le signalement est enregistré.'); } catch (x) { toast(erreur(x), true); }
      }
    };
  }

  async function deposer(genre) {
    if (!await infos2()) return horsLigne();
    if (!GENRES[genre]) return vue(`<div class="wrap emp"><h1>Déposer une annonce</h1><div class="liste-o">${Object.entries(GENRES).map(([k, t]) => `<a class="btn btn-sec btn-plein" href="#/deposer/${k}">${esc(t)}</a>`).join('')}</div></div>`);
    if (!exigeCompte()) return;
    const ex = { offre: ['Ex. Serveur ou serveuse en salle', 'Les missions, les horaires, le salaire, ce que vous attendez.', 'Nom de l’entreprise'],
      candidat: ['Ex. Cherche alternance BTS commerce', 'Votre parcours, ce que vous savez faire, vos disponibilités.', 'Nom affiché (prénom et initiale)'],
      activite: ['Ex. Traiteur créole à domicile', 'Ce que vous proposez, pour qui, dans quelle zone.', 'Nom de l’activité'] }[genre];
    const nom = genre === 'candidat' && profil?.prenom ? profil.prenom + (profil.nom ? ' ' + profil.nom[0].toUpperCase() + '.' : '') : '';
    vue(`<div class="wrap emp"><section class="carte"><h1>${esc(GENRES[genre])}</h1><form class="f" id="fD"><label>Titre<input name="titre" required minlength="5" maxlength="120" placeholder="${esc(ex[0])}"></label>
      <label>${esc(ex[2])}<input name="nom" required minlength="2" maxlength="80" value="${esc(nom)}"></label>
      <div class="ligne2">${genre === 'activite' ? '' : `<label>${genre === 'candidat' ? 'Je cherche' : 'Contrat'}<select name="contrat" required>${opts(CONTRATS, '', 'Choisir')}</select></label>`}<label>Secteur<select name="secteur">${opts(SECTEURS, 'autre')}</select></label></div>
      <div class="ligne2"><label>Pays ou territoire<select name="territoire" required>${optsPays('', 'Choisir')}</select></label><label>Commune ou ville<input name="commune" maxlength="80"></label></div>
      ${genre === 'activite' ? '' : `<div class="ligne2"><label>${genre === 'candidat' ? 'Ma formation' : 'Formation demandée'}<select name="formation">${opts(DIPLOMES, '', 'Non précisée')}</select></label><label>Temps de travail<select name="temps">${opts({ plein: 'Temps plein', partiel: 'Temps partiel' }, '', 'Non précisé')}</select></label></div>`}
      ${genre === 'offre' ? '<label class="case-e"><input type="checkbox" name="debutant"> Débutant accepté</label>' : ''}
      <label>Votre annonce<textarea name="texte" required minlength="30" maxlength="2000" rows="7" placeholder="${esc(ex[1])}"></textarea></label>
      ${genre === 'candidat' ? '' : '<label>SIRET <span class="aide">(14 chiffres, vu seulement par la modération)</span><input name="siret" required inputmode="numeric" maxlength="20" pattern="[0-9 ]{14,20}"></label>'}
      <p class="muted petit" style="margin:0">Pas de téléphone, d’e-mail ni de lien dans l’annonce : on vous répond dans Travay. En ligne 60 jours après relecture. Votre annonce peut être reprise dans la chaîne WhatsApp Travay.</p>
      <button class="btn btn-p">Envoyer mon annonce</button></form></section></div>`);
    $('#fD').onsubmit = async ev => {
      ev.preventDefault(); const b = ev.target.querySelector('button'); b.disabled = true;
      try { await q(sb.rpc('emp2_deposer', { p: { genre, ...Object.fromEntries(new FormData(ev.target)) } })); toast('Merci ! Votre annonce est en relecture.'); aller('#/mes-annonces'); }
      catch (x) { toast(erreur(x), true); b.disabled = false; }
    };
  }

  const STATUTS = { a_valider: ['att', 'En relecture'], publiee: ['ok', 'En ligne'], refusee: ['ko', 'Refusée'], retiree: ['gris', 'Retirée'], expiree: ['gris', 'Terminée'] };
  async function mesAnnonces() {
    if (!exigeCompte()) return;
    if (!await infos2()) return horsLigne();
    attente(); const d = await q(sb.rpc('emp2_mes_annonces'));
    vue(`<div class="wrap emp"><h1>Mes annonces et messages</h1><a class="btn btn-p" href="#/deposer">Déposer une annonce</a>
      <div class="liste-o">${d.annonces.map(a => `<article class="carte"><b><a href="#/annonce/${esc(a.id)}">${esc(a.titre)}</a></b><div class="o-tags" style="margin:8px 0">${tag(STATUTS[a.statut])}${a.reponses.length ? tag(['info', `${a.reponses.length} réponse${a.reponses.length > 1 ? 's' : ''}`]) : ''}</div>
        ${a.motif ? `<p class="petit"><b>Motif :</b> ${esc(a.motif)}</p>` : ''}
        ${a.reponses.map(r => `<div class="reponse-e" style="margin-top:8px"><b>${esc(r.nom)}</b> <small class="muted">${esc(mesure(r.le))}</small><br><span style="white-space:pre-line;overflow-wrap:anywhere">${esc(r.message)}</span>
          ${r.retour ? `<p class="petit" style="margin:6px 0 0"><b>Votre réponse :</b> ${esc(r.retour)}</p>` : `<form class="f" data-retour="${esc(r.id)}" style="margin-top:8px"><textarea name="m" required minlength="2" maxlength="1500" rows="2" aria-label="Répondre à ${esc(r.nom)}" placeholder="Votre réponse"></textarea><button class="btn btn-sec btn-s">Répondre</button></form>`}</div>`).join('')}
        ${['a_valider', 'publiee'].includes(a.statut) ? `<button class="btn btn-sec btn-s" style="margin-top:10px" data-ret="${esc(a.id)}">Retirer l’annonce</button>` : ''}</article>`).join('') || '<div class="vide-mini"><b>Aucune annonce</b></div>'}</div>
      ${d.envoyees.length ? `<h2>Mes réponses envoyées</h2><div class="liste-o">${d.envoyees.map(r => `<article class="carte"><b><a href="#/annonce/${esc(r.annonce)}">${esc(r.titre)}</a></b><p class="petit" style="white-space:pre-line;overflow-wrap:anywhere">${esc(r.message)}</p>${r.retour ? `<div class="reponse-e"><b>${esc(r.nom)}</b><br>${esc(r.retour)}</div>` : '<span class="muted petit">Pas encore de réponse</span>'}</article>`).join('')}</div>` : ''}</div>`);
    $('#app').onclick = async ev => {
      const b = ev.target.closest('[data-ret]'); if (!b || !confirm('Retirer cette annonce ?')) return;
      try { await q(sb.rpc('emp2_retirer', { p_id: b.dataset.ret })); toast('Annonce retirée.'); rendre(); } catch (x) { toast(erreur(x), true); }
    };
    $('#app').onsubmit = async ev => {
      const f = ev.target.closest('[data-retour]'); if (!f) return; ev.preventDefault();
      try { await q(sb.rpc('emp2_retour', { p_reponse: f.dataset.retour, p_message: f.elements.m.value })); toast('Réponse envoyée.'); rendre(); } catch (x) { toast(erreur(x), true); }
    };
  }

  async function relecture() {
    if (!exigeCompte()) return;
    const v2 = await infos2(); if (!v2) return horsLigne();
    if (!v2.moderateur) return aller('#/');
    attente(); const l = await q(sb.rpc('emp2_a_relire'));
    vue(`<div class="wrap emp"><h1>Annonces à relire</h1><div class="liste-o">${l.map(a => `<article class="carte" data-a="${esc(a.id)}"><div class="o-tags">${tag(['info', GENRES[a.genre]])}${tagsAnnonce(a).slice(a.genre === 'offre' ? 0 : 1).map(tag).join('')}</div><h2 style="margin:8px 0 2px">${esc(a.titre)}</h2>
      <p class="muted petit" style="margin:0">${esc(a.nom)} · ${esc(a.commune ? a.commune + ', ' : '')}${esc(a.territoire)}${a.siret ? ' · SIRET ' + esc(a.siret) : ''}</p><p style="white-space:pre-line;overflow-wrap:anywhere">${esc(a.texte)}</p>
      ${a.signalements.length ? `<p class="avert"><b>Signalée :</b> ${a.signalements.map(esc).join(' · ')}</p>` : ''}
      <div class="actions-r"><button class="btn btn-p btn-s" data-ok="1">Publier</button><button class="btn btn-sec btn-s" data-ok="0">Refuser</button></div></article>`).join('') || '<div class="vide-mini"><b>Rien à relire</b></div>'}</div></div>`);
    $('#app').onclick = async ev => {
      const b = ev.target.closest('[data-ok]'); if (!b) return; const oui = b.dataset.ok === '1';
      const motif = oui ? null : prompt('Pourquoi ? (une phrase, envoyée à la personne)'); if (!oui && !motif) return;
      try { await q(sb.rpc('emp2_decider', { p_id: b.closest('[data-a]').dataset.a, p_ok: oui, p_motif: motif })); toast(oui ? 'Annonce publiée.' : 'Annonce refusée.'); rendre(); } catch (x) { toast(erreur(x), true); }
    };
  }

  Object.assign(APP.pages, { '': () => pageListe(''), offre, postuler, candidatures, entreprises, entreprise, favoris: pageFavoris, compte,
    // lien de la chaîne WhatsApp : la liste déjà filtrée sur un territoire
    offres: t => { try { t = decodeURIComponent(t || ''); } catch (e) { t = ''; } F = { ...vides(), territoire: TERRITOIRES.includes(t) ? t : '', tri: F.tri }; mot = ''; garder(); return rediriger('#/'); },
    alternance: () => pageListe('alternance'), cherche: () => pageListe('cherche'), activites: () => pageListe('activites'), annonce, deposer, 'mes-annonces': mesAnnonces, relecture });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  demarrer();
})();
