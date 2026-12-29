/* Karibazar — refonte de la boutique (lot 8, 17/12/2026).
   Accueil boutique (familles, rails), liste avec une rangée de filtres en haut : chaque filtre ouvre un panneau
   (cases à cocher, nombre d'articles par choix, bouton « Voir N articles ») ; tout est gardé dans l'adresse (partageable, bouton retour).
   Pages Déposer, Fait aux Antilles, Créateur local. Les compteurs viennent de tk_catalogue (calculés en SQL, jamais ici).
   21/12 : la base est au lot 8 partout ; le menu du haut porte la recherche et les rubriques (plus de 2e champ ni de rangée de modes ici).
   Panneau de filtres : sections repliables, choix courts en pastilles, catégories limitées à l'endroit où l'on est. Aucun nom global en plus. */
'use strict';
(() => {
  const TK = APP.tk;
  if (!TK) return;
  const { rpc, rayons, ouverte, pluriel, fond, PUBLICS, TRIS, grille, rail, carte, pastille, nomRayon } = TK;
  const ancUnivers = APP.pages.u;   // Auto et Immobilier gardent leur page d'univers (tropik-univers.js)

  // ---------------------------------------------------------------- vocabulaire
  // 18/12 : libellés des modes côté acheteur (les codes vente|location|enchere restent ceux de la base et des anciens liens)
  const MODES8 = { vente: 'Achat-Vente', location: 'Location', enchere: 'Enchères' };
  const NOMS = {
    public: PUBLICS, etat: { neuf: 'Neuf', occasion: 'Occasion' }, mode: MODES8,
    typev: { particulier: 'Particulier', professionnel: 'Professionnel', loueur: 'Loueur' },
    livr: { livraison: 'Livraison', retrait: 'Retrait chez le vendeur' },
    orig: { fabrique: 'Fabriqué aux Antilles', concu: 'Conçu aux Antilles', artisanal: 'Fait main aux Antilles' },
    bien: { villa: 'Villa', maison: 'Maison', appartement: 'Appartement', studio: 'Studio', terrain: 'Terrain', local: 'Local', commerce: 'Commerce' },
    carburant: { essence: 'Essence', diesel: 'Diesel', hybride: 'Hybride', electrique: 'Électrique', gpl: 'GPL' },
    boite: { manuelle: 'Manuelle', automatique: 'Automatique' }
  };
  // clé de l'adresse → [titre, facette renvoyée par la base, clé du filtre envoyé à la base]
  const LISTES = {
    rayon: ['Catégorie', 'categories', 'rayons'], public: ['Pour', 'publics', 'publics'], marque: ['Marque', 'marques', 'marques'],
    pointure: ['Pointure', 'pointures', 'pointures'], taille: ['Taille', 'tailles', 'tailles'], couleur: ['Couleur', 'couleurs', 'couleurs'],
    etat: ['État', 'etats', 'etats'], typev: ['Vendeur', 'types_vendeur', 'types_vendeur'], livr: ['Livraison', 'livraisons', 'livraisons'],
    commune: ['Commune', 'communes', 'communes'], orig: ['Origine', 'origines', 'origines'], mode: ['Type d’offre', 'modes', 'modes'],
    bien: ['Type de bien', 'biens', 'biens'], carburant: ['Carburant', 'carburants', 'carburants'], boite: ['Boîte', 'boites', 'boites'],
    famille: ['Famille', 'familles', 'familles']
  };
  const NOMBRES = { annee_min: 'annee_min', annee_max: 'annee_max', km_max: 'km_max', surface_min: 'surface_min', chambres_min: 'chambres_min', pmin: 'prix_min', pmax: 'prix_max' };
  const CONTEXTE = ['univers', 'famille', 'vendeur', 'rub', 'ctx'];   // « Tout effacer » garde l'endroit où l'on est (la recherche a sa puce retirable)
  const L = (p, k) => String(p[k] || '').split('|').filter(Boolean);
  // 18/12 : rubriques de la navigation (Objets, Vêtements, Chaussures) = de vrais filtres, plus une recherche de texte « objets » qui ne trouvait rien.
  // Elles sont traduites ici en familles / catégories de la base ; un filtre posé à la main (famille, catégorie) passe devant.
  // 22/12 : rub=mode et rub=objets = les deux espaces (TK.ESPACES) ; vetements, chaussures = sous-rubriques de Mode ; pieces-auto = Auto.
  const RUBS = { objets: 'Objets', mode: 'Mode', vetements: 'Vêtements', chaussures: 'Chaussures', 'pieces-auto': 'Pièces auto' };
  const ES = TK.ESPACES;
  let RS = [], FS = [];
  const famillesObjets = () => ES.objets.fam;
  const VETEMENTS = ['vetements', 'vetements-homme', 'vetements-enfant', 'maillots'];   // les grandes catégories de vêtements (Vêtements enfant : lot 9)
  const rayonsVetements = () => VETEMENTS.filter(c => RS.some(r => r.code === c));
  // les grandes catégories de chaussures de la Mode (aujourd'hui : « Chaussures », avec toutes ses sous-catégories)
  const rayonsChaussures = () => RS.filter(r => !r.parent && /chaussure/i.test(r.nom || '') && TK.espaceDuRayon(r.code, RS) === 'mode').map(r => r.code);
  const effectif = p => {
    const e = { ...p }; delete e.rub; delete e.ctx;
    if (p.rub === 'vetements' && !L(p, 'famille').length && !L(p, 'rayon').length) { const l = rayonsVetements(); if (l.length) e.rayon = l.join('|'); else e.famille = 'mode'; }
    else if (p.rub === 'mode' && !L(p, 'famille').length && !L(p, 'rayon').length) e.famille = ES.mode.fam.join('|');
    else if (p.rub === 'objets' && !L(p, 'famille').length && !L(p, 'rayon').length) e.famille = famillesObjets().join('|');
    else if (p.rub === 'chaussures' && !L(p, 'rayon').length) { const l = rayonsChaussures(); if (l.length) e.rayon = l.join('|'); else if (!p.q) e.q = 'chaussures'; }
    else if (p.rub === 'pieces-auto') { e.univers = 'automobile'; if (!L(p, 'rayon').length) { const l = RS.filter(r => r.univers === 'automobile' && /pi[eè]ce/i.test((r.nom || '') + ' ' + r.code)).map(r => r.code); if (l.length) e.rayon = l.join('|'); else if (!p.q) e.q = 'pièces'; } }
    return e;
  };
  // anciens liens (recherche de texte « objets », « vêtements », « chaussures » ; univers occasion) → la page filtrée équivalente
  const normaliser = p => {
    const q = String(p.q || '').trim().toLowerCase().replace(/[éèê]/g, 'e');
    const n = { ...p };
    if (q === 'objets' || q === 'vetements' || q === 'chaussures') { delete n.q; n.rub = q; if (q === 'objets' && n.famille === 'maison') delete n.famille; if (n.univers === 'boutique') delete n.univers; }
    if (n.univers === 'occasion') { delete n.univers; if (!L(n, 'etat').length) n.etat = 'occasion'; }
    if (n.mode && L(n, 'mode').length >= 3) delete n.mode;   // les trois modes = tout
    return JSON.stringify(n) === JSON.stringify(p) ? null : n;
  };
  const filtres8 = p0 => {
    const p = effectif(p0), f = {};
    for (const [k, [, , fk]] of Object.entries(LISTES)) { const l = L(p, k); if (l.length) f[fk] = l; }
    for (const [k, fk] of Object.entries(NOMBRES)) if (p[k] !== undefined && p[k] !== '' && !isNaN(Number(p[k]))) f[fk] = Number(p[k]);
    if (p.q) f.q = p.q; if (p.univers) f.univers = p.univers; if (p.vendeur) f.vendeur = p.vendeur; if (p.tri) f.tri = p.tri;
    if (p.promo) f.promo = true; if (p.dispo) f.dispo = true; if (p.crea) f.createur = true;
    return f;
  };
  TK.filtres8 = filtres8;
  const hash8 = p => { const u = new URLSearchParams(); for (const [k, v] of Object.entries(p)) if (v !== undefined && v !== null && v !== '') u.set(k, v); const x = u.toString(); return '#/recherche' + (x ? '?' + x : ''); };
  const aller8 = p => { const h = hash8(p); if (location.hash === h) rendre(); else location.hash = h; };
  const nb = n => Number(n || 0).toLocaleString('fr-FR');
  const plur = (n, un, plu) => `${nb(n)} ${Number(n) > 1 ? plu : un}`;
  const voir = n => n ? `Voir ${plur(n, 'annonce', 'annonces')}` : 'Aucune annonce';

  let famP = null;
  const familles8 = () => garderLecture(famP || (famP = TK.rpcPartage('tk_familles_liste').catch(() => { famP = null; return []; })));
  const nomFamille = (fs, c) => ((fs || []).find(f => f.code === c) || {}).nom || c;

  // ---------------------------------------------------------------- libellé d'une valeur de filtre
  const libelle = (k, v) => k === 'rayon' ? (nomRayon(RS, v) || v) : k === 'famille' ? nomFamille(FS, v) : (NOMS[k] && NOMS[k][v]) || v;
  const nbActifs = p => Object.keys(LISTES).filter(k => k !== 'famille').reduce((n, k) => n + L(p, k).length, 0)
    + ['pmin', 'pmax', 'promo', 'dispo', 'crea', 'annee_min', 'annee_max', 'km_max', 'surface_min', 'chambres_min'].filter(k => p[k]).length;

  // ---------------------------------------------------------------- le contenu d'un panneau de filtre
  // 18/12 : univers de la page → filtres pertinents (pas de taille ni de genre sur Auto / Immobilier)
  const uniDeRayon = c => (RS.find(r => r.code === c) || {}).univers || '';
  const famDeRayon = c => { const r = RS.find(x => x.code === c); if (!r) return ''; if (r.famille) return r.famille; const pa = RS.find(x => x.code === r.parent); return (pa && pa.famille) || ''; };
  const genreDe = p => {   // p : paramètres effectifs (rubrique déjà traduite)
    const u = p.univers || L(p, 'rayon').map(uniDeRayon).find(x => x && x !== 'boutique') || '';
    if (u === 'automobile') return 'auto'; if (u === 'immobilier') return 'immo';
    const fams = [...L(p, 'famille'), ...L(p, 'rayon').map(famDeRayon)].filter(Boolean);
    if (fams.length && fams.every(f => f === 'beaute')) return 'beaute';
    if (fams.length && fams.every(f => ES.mode.fam.includes(f))) return 'mode';
    if (fams.length && fams.every(f => !ES.mode.fam.includes(f))) return 'objets';
    return 'tout';
  };
  // valeurs proposées quand la base ne renvoie encore rien : jamais de compteur inventé (pas de nombre affiché)
  const seulEnfant = S => L(S.p, 'public').join() === 'enfant';
  // choix courts : des pastilles à toucher (2 ou 3 par ligne sur téléphone) plutôt qu'une longue liste de cases
  const TOUJOURS = new Set(['public', 'taille', 'pointure', 'etat', 'mode']);
  const PUCES = new Set(['public', 'taille', 'pointure', 'couleur', 'etat', 'typev', 'livr', 'mode', 'bien', 'carburant', 'boite', 'orig']);
  const DEFAUTS = { public: Object.keys(PUBLICS), couleur: TK.COULEURS || ['Noir', 'Blanc', 'Gris', 'Beige', 'Marron', 'Rouge', 'Rose', 'Orange', 'Jaune', 'Vert', 'Bleu', 'Violet', 'Multicolore'],
    taille: S => seulEnfant(S) ? ['3 mois', '6 mois', '12 mois', '18 mois', '2 ans', '3 ans', '4 ans', '6 ans', '8 ans', '10 ans', '12 ans', '14 ans', '16 ans'] : ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    pointure: S => (seulEnfant(S) ? Array.from({ length: 18 }, (_, i) => 18 + i) : Array.from({ length: 12 }, (_, i) => 35 + i)).map(String), mode: Object.keys(MODES8), etat: ['neuf', 'occasion'],
    typev: Object.keys(NOMS.typev), livr: Object.keys(NOMS.livr), bien: Object.keys(NOMS.bien), carburant: Object.keys(NOMS.carburant), boite: Object.keys(NOMS.boite),
    commune: () => { const t = TK.terr(); return t && typeof COMMUNES === 'object' && COMMUNES[t] ? COMMUNES[t] : typeof COMMUNES_TOUTES !== 'undefined' ? COMMUNES_TOUTES : []; } };   // communes du territoire choisi
  const compte = n => n ? `<i>${nb(n)}</i>` : '';
  const motCle = (S, vide) => `${vide ? '<p class="muted f8-rien">Pas encore de marque publiée ici. Tapez une marque ou un modèle :</p>' : '<p class="f8-st">Ou une marque, un modèle</p>'}
    <label class="f8-cherche"><span class="cache-visuel">Marque ou modèle</span><input type="search" data-f8q value="${esc(S.p.q || '')}" placeholder="${S.g === 'auto' ? 'Ex. Toyota Yaris, Peugeot 208…' : 'Ex. Nike, Samsung…'}" autocomplete="off" enterkeyhint="search"></label>`;
  const coches = (k, liste, S) => {
    const sel = L(S.p, k);
    const d = DEFAUTS[k] ? (typeof DEFAUTS[k] === 'function' ? DEFAUTS[k](S) : DEFAUTS[k]).map(String) : null;
    if (d && TOUJOURS.has(k)) {   // toutes les valeurs habituelles restent proposées ; celles sans annonce sont grisées (compteur de la base, jamais inventé)
      const vu = new Map((liste || []).map(x => [String(x.v), x])), avecN = (liste || []).length > 0;
      liste = [...d.map(v => vu.get(v) || { v, n: avecN ? 0 : null }), ...(liste || []).filter(x => !d.includes(String(x.v)))];
    } else if ((!liste || !liste.length) && d) liste = d.map(v => ({ v }));
    liste = [...(liste || [])];
    for (const v of sel) if (!liste.some(x => String(x.v) === v)) liste.unshift({ v });   // un choix coché reste visible (et décochable) même si la base ne le renvoie plus
    if (!liste.length) return k === 'marque' ? motCle(S, true) : '<p class="muted f8-rien">Aucun choix possible avec les autres filtres.</p>';
    const coul = k === 'couleur', puce = PUCES.has(k);
    return `${(k === 'marque' || k === 'commune') && liste.length > 6 ? `<label class="f8-cherche"><span class="cache-visuel">Chercher dans la liste</span><input type="search" data-f8i="cherche" placeholder="${k === 'marque' ? 'Chercher une marque' : 'Chercher une commune'}" autocomplete="off"></label>` : ''}
      <div class="f8-liste${coul ? ' coul' : ''}${puce ? ' f8-puces' : ''}" role="group" aria-label="${esc(LISTES[k][0])}">${liste.map(x => `<label class="f8-c${x.n === 0 ? ' f8-zero' : ''}" data-nom="${esc(String(libelle(k, x.v)).toLowerCase())}">
        <input type="checkbox" data-f8c="${k}" value="${esc(x.v)}" ${sel.includes(String(x.v)) ? 'checked' : ''}>${coul ? pastille(x.v) : ''}<span>${esc(libelle(k, x.v))}</span>${compte(x.n)}</label>`).join('')}</div>
      ${k === 'marque' && (S.g === 'auto' || S.g === 'tout') ? motCle(S, false) : ''}`;
  };
  // grandes catégories de l'endroit où l'on est (quand la base ne renvoie pas encore de facette)
  const racinesDe = (pe, g) => RS.filter(r => !r.parent && (
    g === 'auto' ? r.univers === 'automobile' : g === 'immo' ? r.univers === 'immobilier'
      : L(pe, 'famille').length ? L(pe, 'famille').includes(r.famille) : (r.univers || 'boutique') === 'boutique'));
  // catégories : celles de l'endroit où l'on est (Chaussures : seulement les chaussures, Auto : seulement l'auto…),
  // et les sous-catégories de la catégorie choisie (ou de la seule catégorie proposée)
  const perimetre = S => {
    if (S.p.rub === 'chaussures') { const l = rayonsChaussures(); return l.filter(c => !l.includes((RS.find(r => r.code === c) || {}).parent)); }
    if (S.p.rub === 'vetements') return rayonsVetements();
    if (S.g === 'auto' || S.g === 'immo' || L(S.p, 'famille').length) return racinesDe(S.pe, S.g).map(r => r.code);
    if (S.p.rub === 'mode' || S.p.rub === 'objets') return RS.filter(r => !r.parent && ES[S.p.rub].fam.includes(r.famille)).map(r => r.code);
    return null;
  };
  const categories = S => {
    const fa = S.r.facettes, sel = L(S.p, 'rayon'), nS = Object.fromEntries((fa.rayons || []).map(x => [x.v, x.n])), nG = Object.fromEntries((fa.categories || []).map(x => [x.v, x.n]));
    let g = perimetre(S) || (fa.categories || []).filter(x => x.v).map(x => x.v);
    if (!g.length) g = racinesDe(S.pe, S.g).map(r => r.code);
    if (!g.length) g = RS.filter(r => !r.parent).map(r => r.code);
    if (!g.length) return '<p class="muted f8-rien">Aucune catégorie avec les autres filtres.</p>';
    for (const c of sel) if (!g.includes(c) && !RS.some(r => r.code === c && g.includes(r.parent))) g.unshift(c);   // un choix coché reste visible (et décochable)
    const n = c => nG[c] != null ? nG[c] : nS[c];
    const ligne = (c, sous) => `<label class="f8-c${sous ? ' f8-sous' : ''}"><input type="checkbox" data-f8c="rayon" value="${esc(c)}" ${sel.includes(c) ? 'checked' : ''}><span>${esc(nomRayon(RS, c) || c)}</span>${compte(sous ? nS[c] : n(c))}</label>`;
    return `<div class="f8-liste" role="group" aria-label="Catégorie">${g.map(c => {
      const enfants = RS.filter(r => r.parent === c), ouvert = g.length === 1 || sel.includes(c) || enfants.some(e => sel.includes(e.code));
      return ligne(c, false) + (ouvert ? enfants.map(e => ligne(e.code, true)).join('') : '');
    }).join('')}</div>`;
  };
  const prix = S => {
    const fa = S.r.facettes, p = S.p, t = fa.prix_tranches || [];
    const on = x => String(p.pmin || '') === String(x.min == null ? '' : x.min) && String(p.pmax || '') === String(x.max == null ? '' : x.max);
    return `<div class="f8-prix"><label>Minimum<input type="number" min="0" inputmode="numeric" data-f8n="pmin" value="${esc(p.pmin || '')}" placeholder="${fa.prix && fa.prix.min != null ? Math.floor(fa.prix.min) + ' €' : '€'}"></label>
        <label>Maximum<input type="number" min="0" inputmode="numeric" data-f8n="pmax" value="${esc(p.pmax || '')}" placeholder="${fa.prix && fa.prix.max != null ? Math.ceil(fa.prix.max) + ' €' : '€'}"></label></div>
      ${t.some(x => x.n) ? `<p class="f8-st">Ou une tranche</p><div class="f8-tranches">${t.map(x => `<button type="button" class="f8-puce ${on(x) ? 'on' : ''}" aria-pressed="${on(x)}" data-f8="tranche" data-min="${x.min == null ? '' : x.min}" data-max="${x.max == null ? '' : x.max}" ${x.n ? '' : 'disabled'}>${x.min == null ? 'Moins de ' + x.max + ' €' : x.max == null ? 'Plus de ' + x.min + ' €' : x.min + ' à ' + x.max + ' €'}<i>${nb(x.n)}</i></button>`).join('')}</div>` : ''}
      ${S.g !== 'auto' && S.g !== 'immo' || p.promo ? `<label class="f8-c f8-seul"><input type="checkbox" data-f8b="promo" ${p.promo ? 'checked' : ''}><span>Seulement les promotions</span>${compte(fa.promos)}</label>` : ''}`;
  };
  const nombres = (S, l) => `<div class="f8-prix">${l.map(([k, lib, ph]) => `<label>${lib}<input type="number" min="0" inputmode="numeric" data-f8n="${k}" value="${esc(S.p[k] || '')}" placeholder="${esc(ph || '')}"></label>`).join('')}</div>`;
  const createurBloc = S => `<label class="f8-c f8-seul"><input type="checkbox" data-f8b="crea" ${S.p.crea ? 'checked' : ''}><span>Créateur local vérifié par Karibazar</span>${compte(S.r.facettes.createur)}</label>
    ${(S.r.facettes.origines || []).length || L(S.p, 'orig').length ? coches('orig', S.r.facettes.origines, S) : ''}`;

  // 18/12 : les filtres proposés dépendent de l'univers et restent proposés même quand le catalogue est vide (valeurs par défaut, sans compteur)
  const PAR_GENRE = {
    auto: ['rayon', 'marque', 'prix', 'annee', 'km', 'carburant', 'boite', 'etat', 'commune', 'typev'],
    immo: ['rayon', 'bien', 'prix', 'surface', 'commune', 'typev'],
    mode: ['rayon', 'public', 'pointure', 'taille', 'prix', 'couleur', 'marque', 'etat', 'typev', 'livr', 'commune', 'crea'],
    beaute: ['rayon', 'public', 'prix', 'marque', 'etat', 'typev', 'livr', 'commune', 'crea'],
    objets: ['rayon', 'prix', 'etat', 'marque', 'livr', 'commune', 'typev', 'crea'],
    tout: ['rayon', 'public', 'pointure', 'taille', 'prix', 'couleur', 'marque', 'etat', 'typev', 'livr', 'commune', 'crea']
  };
  const proposes = (fa, p, g) => {
    let a = PAR_GENRE[g] || PAR_GENRE.tout;
    const ray = L(p, 'rayon'), tous = d => ray.length > 0 && ray.every(x => x.startsWith(d));   // 28/12 : le rayon compte aussi, pas seulement la rubrique
    if (p.rub === 'chaussures' || tous('chaussures')) a = a.filter(k => k !== 'taille');
    if (p.rub === 'vetements' || tous('vetements')) a = a.filter(k => k !== 'pointure');
    if (g === 'objets') a = a.filter(k => k !== 'marque' || (fa.marques || []).length || L(p, k).length);
    a = [...a];
    if (g === 'tout' || g === 'objets' || g === 'mode') {   // résultats mélangés : on ajoute ce que la base trouve, et ce qu'un lien a déjà posé (retirable)
      for (const k of ['bien', 'carburant', 'boite']) if ((fa[LISTES[k][1]] || []).length || L(p, k).length) a.push(k);
      if ((fa.annees && fa.annees.max != null) || p.annee_min || p.annee_max) a.push('annee');
      if ((fa.km && fa.km.max != null) || p.km_max) a.push('km');
      if ((fa.surfaces && fa.surfaces.max != null) || p.surface_min || p.chambres_min) a.push('surface');
    }
    return [...new Set(a)];
  };
  const TITRES = { prix: 'Prix', annee: 'Année', km: 'Kilométrage', surface: 'Surface et chambres', crea: 'Fait aux Antilles' };
  const titreDe = k => TITRES[k] || LISTES[k][0];
  const blocDe = (k, S) => {
    const fa = S.r.facettes;
    if (k === 'rayon') return categories(S);
    if (k === 'prix') return prix(S);
    if (k === 'annee') return nombres(S, [['annee_min', 'À partir de', fa.annees && fa.annees.min != null ? String(Math.floor(fa.annees.min)) : ''], ['annee_max', 'Jusqu’à', fa.annees && fa.annees.max != null ? String(Math.ceil(fa.annees.max)) : '']]);
    if (k === 'km') return nombres(S, [['km_max', 'Kilométrage maximum', fa.km && fa.km.max != null ? 'jusqu’à ' + nb(Math.round(fa.km.max)) + ' km' : '']]);
    if (k === 'surface') return nombres(S, [['surface_min', 'Surface minimum (m²)', ''], ['chambres_min', 'Chambres minimum', '']]);
    if (k === 'crea') return createurBloc(S);
    return coches(k, fa[LISTES[k][1]], S);
  };
  const clesDe = k => k === 'prix' ? ['pmin', 'pmax', 'promo'] : k === 'annee' ? ['annee_min', 'annee_max'] : k === 'km' ? ['km_max'] : k === 'surface' ? ['surface_min', 'chambres_min'] : k === 'crea' ? ['crea', 'orig'] : [k];
  const actifDe = (k, p) => clesDe(k).reduce((n, c) => n + (LISTES[c] ? L(p, c).length : p[c] ? 1 : 0), 0);
  // ce qui est choisi dans une section, en clair, sous son titre replié (« Enfant », « 30, 31 », « 20 à 50 € »)
  const resume = (k, p) => {
    if (k === 'prix') return p.pmin && p.pmax ? `${p.pmin} à ${p.pmax} €` : p.pmin ? `Dès ${p.pmin} €` : p.pmax ? `Jusqu’à ${p.pmax} €` : p.promo ? 'Promotions' : '';
    if (!LISTES[k]) return '';
    const l = L(p, k).map(v => libelle(k, v));
    return l.length > 3 ? l.slice(0, 3).join(', ') + '…' : l.join(', ');
  };

  // ---------------------------------------------------------------- le panneau (bas de l'écran sur téléphone, à droite sur ordinateur)
  let S = null, tmr = null, retourFocus = null, seq = 0;
  const inertes = [];   // pendant que le panneau est ouvert, le reste de la page est inerte (le clavier reste dans le panneau)
  const feuille = () => $('#f8');
  const rendreFeuille = () => {
    const f = feuille(); if (!f || !S) return;
    S.pe = effectif(S.p); S.g = S.gPage || genreDe(S.pe);
    const corps = f.querySelector('.f8-corps'), haut = corps ? corps.scrollTop : 0;
    const ae = document.activeElement, cle = ae && ae.dataset ? (ae.dataset.f8c ? 'c:' + ae.dataset.f8c + ':' + ae.value : ae.dataset.f8b ? 'b:' + ae.dataset.f8b : ae.dataset.f8n ? 'n:' + ae.dataset.f8n : ae.dataset.f8q !== undefined ? 'q:' : '') : '';
    const tout = S.cle === 'tout', cles = tout ? S.liste : [S.cle];
    if (tout && !S.ouv) S.ouv = new Set(cles.filter((k, i) => i < 3 || actifDe(k, S.p)));
    const sec = (k, titre, corps) => { const a = k === 'tri' ? 0 : actifDe(k, S.p), res = k === 'tri' ? '' : resume(k, S.p);
      return `<details class="f8-sec" data-sec="${k}" ${S.ouv.has(k) ? 'open' : ''}><summary><h3>${esc(titre)}</h3>${a ? `<b class="f8-nb" aria-label="${a} choisi${a > 1 ? 's' : ''}">${a}</b>` : ''}<span class="f8-res">${esc(res)}</span></summary><div class="f8-bloc">${corps}</div></details>`; };
    const tris = `<div class="f8-tranches">${[...TRIS, ['fin_proche', 'Enchères : fin proche']].map(([v, t]) => `<button type="button" class="f8-puce ${(S.p.tri || 'pertinence') === v ? 'on' : ''}" aria-pressed="${(S.p.tri || 'pertinence') === v}" data-f8="tri-p" data-v="${v}">${t}</button>`).join('')}</div>`;
    f.innerHTML = `<div class="f8-voile" data-f8="fermer"></div><section class="f8-feuille" role="dialog" aria-modal="true" aria-labelledby="f8T">
      <div class="f8-tete"><span class="f8-poignee" aria-hidden="true"></span><h2 id="f8T">${tout ? 'Filtres' : esc(titreDe(S.cle))}</h2><button type="button" class="f8-x" data-f8="fermer" aria-label="Fermer">✕</button></div>
      <div class="f8-corps">${tout ? cles.map(k => sec(k, titreDe(k), blocDe(k, S))).join('') + sec('tri', 'Trier par', tris) : blocDe(S.cle, S)}</div>
      <div class="f8-pied"><button type="button" class="btn btn-sec" data-f8="effacer-p">${tout ? 'Tout effacer' : 'Effacer'}</button><button type="button" class="btn btn-p f8-voir" data-f8="voir" ${S.r.total ? '' : 'aria-disabled="true"'}>${voir(S.r.total)}</button></div></section>`;
    if (f.hidden) for (let e = f; e && e.parentElement && e !== document.body; e = e.parentElement) for (const x of e.parentElement.children) if (x !== e && !x.inert && x.tagName !== 'SCRIPT') { x.inert = true; inertes.push(x); }
    f.hidden = false; document.body.classList.add('f8-ouvert');
    const c2 = f.querySelector('.f8-corps'); if (c2) c2.scrollTop = haut;
    const [t, a, b] = cle.split(':');
    const cible = t === 'c' ? f.querySelector(`[data-f8c="${a}"][value="${CSS.escape(b || '')}"]`) : t === 'b' ? f.querySelector(`[data-f8b="${a}"]`) : t === 'n' ? f.querySelector(`[data-f8n="${a}"]`) : t === 'q' ? f.querySelector('[data-f8q]') : null;
    (cible || f.querySelector('.f8-x')).focus({ preventScroll: true });
  };
  const recompter = async (complet = true) => {
    const moiS = S; if (!moiS) return;
    const n = ++seq; let r;   // deux cases cochées vite : seule la dernière réponse compte
    try { r = await rpc('tk_catalogue', { f: { ...filtres8(moiS.p), limite: 0 } }); } catch (e) { toast(erreur(e), true); if (S === moiS && !moiS.r) fermer(); return; }
    if (S !== moiS || n !== seq) return;
    moiS.r = r || { total: 0 }; if (!moiS.r.facettes) moiS.r.facettes = {};
    if (complet) rendreFeuille(); else { const v = feuille() && feuille().querySelector('.f8-voir'); if (v) { v.textContent = voir(r.total); if (r.total) v.removeAttribute('aria-disabled'); else v.setAttribute('aria-disabled', 'true'); } }
  };
  const ouvrir = async (cle, liste, b) => {
    retourFocus = b || null;
    S = { p: { ...param() }, cle, liste, r: null, gPage: TK.r8 && TK.r8.g };
    await recompter();
  };
  const fermer = () => { const f = feuille(); S = null; inertes.splice(0).forEach(x => { x.inert = false; }); if (f) { f.hidden = true; f.innerHTML = ''; } document.body.classList.remove('f8-ouvert'); if (retourFocus && retourFocus.isConnected) retourFocus.focus(); retourFocus = null; };
  window.addEventListener('hashchange', () => { if (S) fermer(); });
  document.addEventListener('toggle', e => { const d = e.target; if (S && S.ouv && d.matches && d.matches('details[data-sec]')) S.ouv[d.open ? 'add' : 'delete'](d.dataset.sec); }, true);

  // ---------------------------------------------------------------- la liste (recherche)
  const intro = (uni, seul, p) => uni && uni.mode === 'contact' ? `<p class="muted r8-intro">${esc(uni.chapo || '')} Ici, on ne commande pas en ligne : ouvrez une annonce pour écrire au vendeur.</p>`
    : seul === 'enchere' ? `<p class="muted r8-intro">Une offre dans les 2 dernières minutes repousse la fin de 2 minutes. Le gagnant paie à la remise ou au retrait.${moi ? ' <a href="#/mes-encheres">Mes enchères</a>' : ''}</p>`
    : seul === 'location' ? `<p class="muted r8-intro">Choisissez vos dates sur la fiche : le loueur accepte ou refuse, la caution se règle avec lui.${moi ? ' <a href="#/locations">Mes locations</a>' : ''}</p>`
    : p.crea ? '<p class="muted r8-intro">Des créations de vendeurs dont Karibazar a vérifié l’atelier aux Antilles. <a href="#/fait-aux-antilles">Découvrir les créateurs</a></p>' : '';
  const pageRecherche8 = ouverte(async () => {
    const p0 = param(), pn = normaliser(p0);
    if (pn) return location.replace(hash8(pn));   // ancien lien : même page, adresse propre (le bouton retour ne boucle pas)
    const p = p0, lim = 24;
    const [rs, fs] = await Promise.all([rayons(), familles8()]);
    RS = rs; FS = fs;
    const pe = effectif(p);
    const [unis, r] = await Promise.all([TK.univers(), rpc('tk_catalogue', { f: { ...filtres8(p), limite: lim, decalage: 0 } })]);
    const uni = p.univers ? TK.universDe(unis, p.univers) : null, contact = !!uni && uni.mode === 'contact', fa = r.facettes || {};
    const g = genreDe(pe);
    const seul = L(p, 'mode').length === 1 ? L(p, 'mode')[0] : '', fams = L(pe, 'famille'), rays = L(pe, 'rayon'), raysP = L(p, 'rayon');
    const titre = raysP.length === 1 ? nomRayon(rs, raysP[0]) : L(p, 'famille').length === 1 ? nomFamille(fs, L(p, 'famille')[0]) : p.rub && RUBS[p.rub] ? RUBS[p.rub] + (L(p, 'public').length === 1 ? ' ' + (PUBLICS[L(p, 'public')[0]] || '').toLowerCase() : '') : L(p, 'famille').length === 1 ? nomFamille(fs, L(p, 'famille')[0]) : uni ? uni.nom : p.q ? '« ' + p.q + ' »'
      : seul === 'enchere' ? 'Enchères' : seul === 'location' ? 'Location' : seul === 'vente' ? 'Achat-Vente' : p.crea ? 'Fait aux Antilles' : p.promo ? 'Promotions' : L(p, 'etat').join() === 'occasion' ? 'Seconde main' : p.vendeur ? 'Articles de la boutique' : 'Toutes les annonces';
    // navigation dans l'arbre : les grandes catégories de l'endroit, puis les sous-catégories de la grande catégorie choisie
    const g1 = rays.length === 1 ? (rs.find(x => x.code === rays[0]) || {}) : null, gcode = g1 ? (g1.parent || g1.code) : '';
    const sousNav = gcode ? rs.filter(x => x.parent === gcode) : [];
    const cnt = Object.fromEntries((fa.rayons || []).map(x => [x.v, x.n])), cntG = Object.fromEntries((fa.categories || []).map(x => [x.v, x.n]));
    let nav = '';
    if (sousNav.length) nav = `<a class="r8-cat ${rays[0] === gcode ? 'on' : ''}" href="${hash8({ ...p, rayon: gcode })}">Tout</a>${sousNav.map(x => `<a class="r8-cat ${rays.includes(x.code) ? 'on' : ''}" href="${hash8({ ...p, rayon: x.code })}">${esc(x.nom)} ${compte(cnt[x.code])}</a>`).join('')}`;
    else if (!raysP.length && (fams.length || contact || rays.length > 1)) {
      const gs = rays.length > 1 ? rs.filter(x => rays.includes(x.code)) : rs.filter(x => !x.parent && (contact ? x.univers === uni.code : fams.includes(x.famille)));
      if (gs.length) nav = gs.map(x => `<a class="r8-cat" href="${hash8({ ...p, rayon: x.code })}">${esc(x.nom)} ${compte(cntG[x.code] != null ? cntG[x.code] : cnt[x.code])}</a>`).join('');
    }
    // fil d'Ariane : Espace › grande catégorie (quand on est dans une sous-catégorie) — on sait toujours où l'on est et comment remonter
    const esp = TK.espaceDe(location.hash), g0 = raysP.length === 1 ? rs.find(x => x.code === raysP[0]) : null, pa = g0 && g0.parent ? rs.find(x => x.code === g0.parent) : null;
    const etapes = [esp && esp !== 'accueil' ? `<a href="${ES[esp].lien}">${esc(ES[esp].nom)}</a>` : '', p.rub === 'vetements' || p.rub === 'chaussures' ? (raysP.length || L(p, 'public').length ? `<a href="${hash8({ rub: p.rub })}">${esc(RUBS[p.rub])}</a>` : '') : '',
      pa ? `<a href="${hash8({ ...p, rayon: pa.code })}">${esc(pa.nom)}</a>` : ''].filter(Boolean);
    const fil = etapes.length ? `<nav class="fil r8-fil" aria-label="Fil d’Ariane">${etapes.join(' <span aria-hidden="true">›</span> ')}</nav>` : '';
    const liste = proposes(fa, p, g), n = nbActifs(p);
    const boutiqueLike = g !== 'auto' && g !== 'immo';
    const puces = `<button type="button" class="r8-p r8-tout ${n ? 'on' : ''}" data-f8="ouvrir" data-k="tout" aria-haspopup="dialog"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2.3"/><circle cx="10" cy="17" r="2.3"/></svg>Filtres${n ? ` <b>${n}</b>` : ''}</button>`
      + (boutiqueLike ? `<button type="button" class="r8-p ${p.promo ? 'choisi' : ''}" data-f8="bascule" data-k="promo" aria-pressed="${!!p.promo}"><span aria-hidden="true">🏷️</span> Promotions</button>` : '')
      + liste.map(k => { const a = actifDe(k, p); return `<button type="button" class="r8-p ${a ? 'choisi' : ''}" data-f8="ouvrir" data-k="${k}" aria-haspopup="dialog">${esc(titreDe(k))}${a ? ' · ' + a : ''}<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>`; }).join('');
    const actifs = [];
    if (p.q) actifs.push(['q', '', '« ' + p.q + ' »']);
    for (const k of Object.keys(LISTES)) if (k !== 'famille' && k !== 'mode') for (const v of L(p, k)) actifs.push([k, v, libelle(k, v)]);   // mode : déjà rubrique active du menu haut (pas de chip doublé)
    for (const [k, t] of [['pmin', 'Dès ' + p.pmin + ' €'], ['pmax', 'Jusqu’à ' + p.pmax + ' €'], ['promo', 'Promotions'], ['dispo', 'En stock'], ['crea', 'Créateur local'], ['annee_min', 'Année dès ' + p.annee_min], ['annee_max', 'Année jusqu’à ' + p.annee_max], ['km_max', 'Jusqu’à ' + nb(p.km_max) + ' km'], ['surface_min', 'Dès ' + p.surface_min + ' m²'], ['chambres_min', 'Dès ' + p.chambres_min + ' chambre(s)']]) if (p[k]) actifs.push([k, '', t]);
    const total = r.total || 0, dernier = actifs[actifs.length - 1];
    const unite = g === 'auto' ? ['véhicule', 'véhicules'] : g === 'immo' ? ['bien', 'biens'] : ['annonce', 'annonces'];
    const ailleurs = p.q && (p.univers || p.rub || L(p, 'famille').length || raysP.length);
    const vide = `<div class="vide-etat"><span class="ico" aria-hidden="true">🔎</span><h3>${actifs.length ? 'Aucune annonce avec ces filtres' : 'Pas encore d’annonce ici'}</h3>
      <p>${actifs.length ? 'Retirez un filtre, élargissez le prix ou choisissez « Tout » dans le type d’offre.' : 'Les annonces arrivent au fur et à mesure que les vendeurs publient, après vérification.'}</p>
      <div class="actions-r v8-act">${dernier ? `<button type="button" class="btn btn-sec" data-f8="retire" data-k="${dernier[0]}" data-v="${esc(dernier[1])}">Retirer ${esc(dernier[2])}</button>` : '<a class="btn btn-p" href="#/recherche">Voir toutes les annonces</a>'}
        ${ailleurs ? `<a class="btn btn-sec" href="${hash8({ q: p.q })}">Chercher « ${esc(p.q)} » partout</a>` : ''}</div>
      ${TK.terrVide()}<p class="petit muted">Vous vendez ? <a href="#/deposer">Déposez depuis Profil › Espace créateur</a>.</p></div>`;
    vue(`<div class="wrap tk r8" data-genre="${g}">
      <div class="r8-tete"><div class="r8-puces" role="toolbar" aria-label="Filtres">${puces}</div></div>
      ${fil}<h1 class="r8-titre">${esc(titre)}</h1>${intro(uni, seul, p)}
      ${nav ? `<nav class="r8-nav" aria-label="Catégories">${nav}</nav>` : ''}
      ${actifs.length ? `<div class="r8-actifs" role="group" aria-label="Filtres actifs">${actifs.map(([k, v, t]) => `<button type="button" class="r8-a" data-f8="retire" data-k="${k}" data-v="${esc(v)}" aria-label="Retirer le filtre ${esc(t)}">${esc(t)}<span aria-hidden="true">✕</span></button>`).join('')}<button type="button" class="r8-eff" data-f8="tout-effacer">Tout effacer</button></div>` : ''}
      <div class="r8-res"><b id="nbRes" aria-live="polite">${total ? plur(total, unite[0], unite[1]) : 'Aucune annonce'}</b><label>Trier <select data-f8s="tri" aria-label="Trier par">${[...TRIS, ['fin_proche', 'Enchères : fin proche']].map(([k, t]) => `<option value="${k}" ${(p.tri || 'pertinence') === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>
      ${r.suggestion ? `<p class="suggest-m">Aucun résultat exact. Vous cherchiez peut-être <a href="${hash8({ ...p, q: r.suggestion })}">${esc(r.suggestion)}</a> ?</p>` : ''}
      ${total ? `<div id="resultats">${grille(r.produits || [])}</div>${total > lim ? `<button class="btn btn-sec btn-plein" data-f8="plus" data-n="${(r.produits || []).length}" data-total="${total}">Voir plus d’annonces</button>` : ''}` : vide}
      ${actifs.length ? `<p class="r8-sauv"><button type="button" class="btn btn-sec btn-s" data-f8="sauver">🔔 Être prévenu des nouvelles annonces</button></p>` : ''}
      <p class="expl">${(p.tri || 'pertinence') === 'pertinence' ? 'Classement par pertinence, puis les plus récents. Aucun vendeur ne paie pour être mieux placé. ' : ''}<a href="#/aide">Comment ça marche</a></p>
      <div id="f8" hidden></div></div>`);
    const ip = liste.indexOf('prix');   // type d'offre (achat, location, enchères) juste après le prix
    TK.r8 = { liste: ip < 0 ? ['mode', ...liste] : [...liste.slice(0, ip + 1), 'mode', ...liste.slice(ip + 1)], g };
    APP.apresNav && APP.apresNav();   // catégories maintenant connues : la bonne rubrique s'allume (sous-catégorie → sa grande catégorie)
    TK.apresVue && TK.apresVue('recherche');
  });

  // ---------------------------------------------------------------- accueil de la boutique
  const section = (id, titre, lien, texte, corps) => corps ? `<section class="sect-s b8-s" aria-labelledby="${id}"><div class="sect-t"><h2 id="${id}">${titre}</h2>${lien ? `<a href="${lien}">${texte}</a>` : ''}</div>${corps}</section>` : '';
  const carteCreateur = c => `<a class="b8-crea" href="#/boutique/${c.id}"><span class="b8-crea-im"${c.banniere ? fond(c.banniere) : c.logo ? fond(c.logo) : ''}>${c.banniere || c.logo ? '' : esc((c.marque || c.nom || '?').slice(0, 1))}</span>
    <b>${esc(c.marque || c.nom)}</b><span>${esc(NOMS.orig[c.savoir] || 'Créateur local')} · ${esc(c.commune)}</span><span class="muted">${pluriel(c.n, 'création', 'créations')}</span></a>`;
  // 22/12 : l'accueil d'un espace (Mode, Objets) — ses grandes catégories avec leur nombre d'annonces (base) ; les accès rapides sont les rubriques de l'en-tête ;
  // puis ses nouveautés, promotions et enchères : uniquement des articles de cet espace (avant, « Boutique » montrait tout le catalogue).
  const accueilEspace = esp => ouverte(async () => {
    const e = ES[esp];
    const [rs, fs] = await Promise.all([rayons(), familles8()]); RS = rs; FS = fs;
    const cat = x => rpc('tk_catalogue', { f: { ...filtres8({ rub: esp, ...x }), limite: 12, decalage: 0 } }).catch(() => ({ produits: [], total: 0, facettes: {} }));
    const [r, pr, en, crs] = await Promise.all([cat({ tri: 'recents' }), cat({ promo: '1', tri: 'promos' }), cat({ mode: 'enchere', tri: 'fin_proche' }), esp === 'mode' ? rpc('tk_createurs', { lim: 12 }).catch(() => []) : []]);
    const nG = Object.fromEntries(((r.facettes || {}).categories || []).map(x => [x.v, x.n]));
    const racines = rs.filter(x => !x.parent && e.fam.includes(x.famille));
    const lien = x => hash8({ rub: esp, ...x });
    vue(`<div class="wrap tk b8 esp8" data-esp="${esp}">
      <header class="esp-tete"><h1>${esc(e.nom)}</h1><p>${esc(e.chapo)}</p></header>
      <section class="b8-s" aria-labelledby="hCat"><div class="sect-t"><h2 id="hCat">Catégories</h2><a href="${lien({})}">Tout voir${r.total ? ' (' + nb(r.total) + ')' : ''}</a></div>
        <div class="esp-cats">${racines.map(x => { const n = nG[x.code] || 0, sous = rs.filter(y => y.parent === x.code);
          return `<a class="esp-c${n ? '' : ' esp-vide'}" href="${lien({ rayon: x.code })}"><span class="esp-ic" aria-hidden="true">${esc(x.icone || '•')}</span><span class="esp-t"><b>${esc(x.nom)}</b><small>${sous.slice(0, 4).map(y => esc(y.nom)).join(' · ')}</small></span><i>${n ? plur(n, 'annonce', 'annonces') : 'Bientôt'}</i></a>`; }).join('')}</div></section>
      ${section('hN', 'Nouveautés', lien({ tri: 'recents' }), 'Tout voir', (r.produits || []).length ? rail(r.produits) : '')}
      ${section('hP', 'Promotions', lien({ promo: '1', tri: 'promos' }), 'Tout voir', (pr.produits || []).length ? rail(pr.produits) : '')}
      ${section('hE', 'Enchères en cours', lien({ mode: 'enchere', tri: 'fin_proche' }), 'Toutes les enchères', (en.produits || []).length ? rail(en.produits) : '')}
      ${section('hCr', 'Fait aux Antilles', '#/fait-aux-antilles', 'Tous les créateurs', crs.length ? `<div class="rail-h b8-creas">${crs.map(carteCreateur).join('')}</div>` : '')}
      ${r.total ? `<a class="btn btn-sec btn-plein" href="${lien({})}">Voir les ${plur(r.total, 'annonce', 'annonces')} ${esp === 'mode' ? 'Mode' : 'Objets'}</a>`
        : `<div class="vide-etat"><span class="ico" aria-hidden="true">${esp === 'mode' ? '👗' : '📦'}</span><h3>Les premiers vendeurs arrivent</h3><p>Le catalogue se remplit au fur et à mesure que les vendeurs publient, après vérification.</p>${TK.terrVide()}<a class="btn btn-p" href="#/deposer">Déposer une annonce</a></div>`}
      </div>`);
    TK.apresVue && TK.apresVue('espace');
  });
  const pagesEspace = { mode: accueilEspace('mode'), objets: accueilEspace('objets') };

  // ---------------------------------------------------------------- Déposer
  const DEPOTS = [
    ['produit', 'Un article', 'Vêtements, high-tech, maison, beauté…', '#/vendeur/produit/nouveau?mode=vente', '🛍️'],
    ['vehicule', 'Un véhicule', 'Voiture, moto, utilitaire, pièces', '#/vendeur/produit/nouveau?famille=auto-voitures', '🚗'],
    ['immo', 'Un bien immobilier', 'Vente, location, local professionnel', '#/vendeur/produit/nouveau?famille=immo-ventes', '🏡'],
    ['location', 'Une location', 'Louer un objet ou du matériel à la journée', '#/vendeur/produit/nouveau?mode=location', '🔑'],
    ['enchere', 'Une enchère', 'Laisser les acheteurs faire monter le prix', '#/vendeur/produit/nouveau?mode=enchere', '🔨'],
    ['annonce', 'Une petite annonce', 'Occasion entre particuliers, vérifiée avant publication', '#/annonce', '📣'],
    ['creation', 'Une création', 'Vous fabriquez aux Antilles : badge Fait aux Antilles', '#/createur', '🌴']
  ];
  APP.pages.deposer = ouverte(async i => {
    const v = moi ? await q(sb.from('tk_vendeurs').select('*').eq('id', moi.id).maybeSingle()).catch(() => null) : null;
    const lien = cible => !moi ? '#/connexion?retour=' + encodeURIComponent(cible) : !v || v.statut === 'refuse' ? '#/devenir-vendeur' : cible;
    const msg = !moi ? '<p class="muted">Connectez-vous ou créez votre compte : c’est gratuit, et le même compte sert pour acheter et vendre.</p>'
      : !v ? '<div class="bandeau-b">Première annonce ? Présentez-vous en une minute (particulier, professionnel ou loueur) : Karibazar vérifie chaque vendeur avant la mise en ligne.</div>'
      : v.statut === 'demande' ? '<div class="avert">Votre espace vendeur est en cours de vérification. Vous pourrez publier dès qu’il sera validé ; vous serez prévenu.</div>'
      : v.statut === 'suspendu' ? '<div class="avert avert-ko">Votre espace vendeur est suspendu : vous ne pouvez pas publier.</div>' : '';
    const bloque = v && (v.statut === 'demande' || v.statut === 'suspendu');
    vue(`<div class="wrap tk d8"><h1>Que souhaitez-vous proposer&nbsp;?</h1>${msg}
      <div class="d8-g">${DEPOTS.map(([k, t, s, c, ic]) => `<a class="d8-c" href="${k === 'annonce' ? c : bloque && k !== 'creation' ? '#/vendeur' : lien(c)}" data-depot="${k}"><span class="d8-ic" aria-hidden="true">${ic}</span><b>${t}</b><span>${s}</span></a>`).join('')}</div>
      <p class="petit muted">Déposer est gratuit. ${i && i.commission_pct ? `Une commission de ${i.commission_pct} % est prélevée seulement sur les ventes en ligne terminées.` : ''} Les véhicules et les biens immobiliers se contactent : pas de commission sur ces annonces.</p>
      ${v && v.statut === 'valide' ? '<p><a class="btn btn-sec" href="#/vendeur">Mon espace vendeur</a></p>' : ''}</div>`);
  });

  // ---------------------------------------------------------------- Fait aux Antilles
  APP.pages['fait-aux-antilles'] = ouverte(async () => {
    const [crs, r] = await Promise.all([rpc('tk_createurs', { lim: 60 }), rpc('tk_catalogue', { f: { createur: true, limite: 24, tri: 'recents' } })]);
    vue(`<div class="wrap tk fa8"><h1>Fait aux Antilles</h1>
      <p class="fa8-chapo">Des créateurs, artisans et petites marques des Antilles. Le badge n’est pas donné parce qu’un vendeur habite ici : Karibazar vérifie d’abord ce qu’il fabrique, où et comment.</p>
      <ul class="fa8-sens"><li><b>Fabriqué aux Antilles</b> : produit fabriqué sur place.</li><li><b>Conçu aux Antilles</b> : dessiné ici, fabriqué ailleurs.</li><li><b>Fait main aux Antilles</b> : fabrication artisanale sur place.</li></ul>
      ${crs.length ? `<section class="sect-s"><div class="sect-t"><h2>Les créateurs</h2></div><div class="b8-creas-g">${crs.map(carteCreateur).join('')}</div></section>` : ''}
      ${r.total ? `<section class="sect-s"><div class="sect-t"><h2>Leurs créations</h2><a href="#/recherche?crea=1">Filtrer (${nb(r.total)})</a></div>${grille(r.produits)}</section>`
        : '<div class="vide-etat"><span class="ico" aria-hidden="true">🌴</span><h3>Les premiers créateurs arrivent</h3><p>Les créateurs vérifiés et leurs créations apparaîtront ici.</p></div>'}
      <section class="cta-b"><h2>Vous créez aux Antilles ?</h2><p>Bijoux, vêtements, cosmétiques, décoration, art : demandez le badge « Créateur local » pour faire connaître votre atelier.</p><a class="btn" href="#/createur">Demander le badge</a></section></div>`);
    TK.apresVue && TK.apresVue('fait-aux-antilles');
  });

  // ---------------------------------------------------------------- Créateur local (demande, puis origine de chaque article)
  APP.pages.createur = ouverte(async () => {
    if (!moi) return vue(`<div class="wrap tk"><div class="vide-etat"><span class="ico" aria-hidden="true">🌴</span><h3>Créateur local</h3><p>Connectez-vous pour demander le badge.</p><a class="btn btn-p" href="#/connexion?retour=${encodeURIComponent('#/createur')}">Me connecter</a></div></div>`);
    const v = await q(sb.from('tk_vendeurs').select('*').eq('id', moi.id).maybeSingle()).catch(() => null);
    if (!v) return vue('<div class="wrap tk"><div class="vide-etat"><span class="ico" aria-hidden="true">🏪</span><h3>Ouvrez d’abord votre espace vendeur</h3><p>Le badge « Créateur local » s’ajoute à un espace vendeur validé (particulier ou professionnel).</p><a class="btn btn-p" href="#/devenir-vendeur">Ouvrir mon espace vendeur</a></div></div>');
    const st = v.createur_statut || 'aucun';
    if (st === 'valide') {
      const ps = await q(sb.from('tk_produits').select('id, titre, origine, statut').eq('vendeur_id', v.id).neq('statut', 'retire').order('created_at', { ascending: false }).limit(100));
      return vue(`<div class="wrap tk"><h1>Créateur local vérifié</h1><div class="bandeau-b">🌴 ${esc(v.createur_marque || v.nom)} porte le badge « Créateur local ». Indiquez l’origine de chacune de vos créations : elle s’affiche sur la carte et dans le filtre « Fait aux Antilles ».</div>
        ${ps.length ? `<section class="carte"><h2>Origine de mes articles</h2><div class="liste-c">${ps.map(x => `<label class="o8-l"><span>${esc(x.titre)}</span><select data-f8o="${x.id}" aria-label="Origine : ${esc(x.titre)}"><option value="">Non indiquée</option>${Object.entries(NOMS.orig).map(([k, t]) => `<option value="${k}" ${x.origine === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`).join('')}</div></section>`
          : '<div class="vide-etat"><h3>Aucun article</h3><p>Publiez vos créations, puis revenez indiquer leur origine.</p><a class="btn btn-p" href="#/vendeur/produit/nouveau?mode=vente">Publier une création</a></div>'}</div>`);
    }
    vue(`<div class="wrap tk"><h1>Demander le badge « Créateur local »</h1>
      ${st === 'demande' ? '<div class="avert">Votre demande est en cours de vérification. Vous serez prévenu de la décision.</div>' : ''}
      ${st === 'refuse' ? `<div class="avert avert-ko"><b>Demande refusée :</b> ${esc(v.createur_motif || '')} Vous pouvez la corriger et la renvoyer.</div>` : ''}
      <p class="muted">Le badge est réservé à ceux qui fabriquent, conçoivent ou créent à la main aux Antilles. Être installé ici ne suffit pas : la modération lit votre présentation et peut vous demander des photos de l’atelier.</p>
      <form class="f carte" data-f8form="createur">
        <label>Nom de votre marque ou de votre atelier<input name="marque" required minlength="2" maxlength="60" value="${esc(v.createur_marque || '')}"></label>
        <label>Ce que vous faites<select name="savoir" required><option value="">Choisir…</option>${Object.entries(NOMS.orig).map(([k, t]) => `<option value="${k}" ${v.createur_savoir === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label>Votre histoire et votre savoir-faire<textarea name="histoire" required minlength="40" maxlength="1500" rows="6" placeholder="Ce que vous créez, avec quelles matières, où se trouve votre atelier, depuis quand…">${esc(v.createur_histoire || '')}</textarea></label>
        <button class="btn btn-p">${st === 'demande' ? 'Mettre à jour ma demande' : 'Envoyer ma demande'}</button></form></div>`);
  });

  // ---------------------------------------------------------------- modération des créateurs
  APP.pages['createurs-file'] = ouverte(async () => {
    let l; try { l = await rpc('tk_createurs_file'); } catch (e) { return vue('<div class="wrap tk"><div class="vide-etat"><h3>Réservé à la modération</h3><a class="btn btn-p" href="#/compte">Mon compte</a></div></div>'); }
    vue(`<div class="wrap tk"><h1>Créateurs à vérifier</h1>${l.length ? l.map(c => `<section class="carte"><h2>${esc(c.marque)} <small class="muted">· ${esc(c.nom)}, ${esc(c.commune)} (${esc(c.territoire)})</small></h2>
        <p><b>${esc(NOMS.orig[c.savoir] || c.savoir)}</b></p><p style="white-space:pre-line">${esc(c.histoire)}</p>
        <form class="f" data-f8form="decider" data-id="${c.id}"><label>Motif en cas de refus (envoyé au vendeur)<input name="motif" maxlength="500"></label>
        <div class="actions-r"><button class="btn btn-p" name="ok" value="1">Donner le badge</button><button class="btn btn-sec" name="ok" value="0">Refuser</button><a class="btn btn-sec" href="#/boutique/${c.id}">Voir la boutique</a></div></form></section>`).join('')
      : '<div class="vide-etat"><span class="ico" aria-hidden="true">✔</span><h3>Aucune demande en attente</h3></div>'}</div>`);
  });

  // ---------------------------------------------------------------- univers : la boutique change, l'occasion devient un filtre
  APP.pages.u = async (code, ...reste) => {
    if (code === 'occasion') return location.replace('#/recherche?etat=occasion');
    if (code === 'boutique') { const q = location.hash.split('?')[1]; return location.replace(q ? '#/recherche?rub=mode&' + q : '#/u/mode'); }   // ancien nom de l'espace Mode (filtres gardés)
    if (pagesEspace[code]) return pagesEspace[code]();
    return ancUnivers(code, ...reste);
  };
  APP.pages.recherche = pageRecherche8;

  // ---------------------------------------------------------------- actions
  const A = {
    async ouvrir(b) { if (b.dataset.k === 'tout') return ouvrir('tout', (TK.r8 && TK.r8.liste) || [], b); return ouvrir(b.dataset.k, null, b); },
    fermer() { fermer(); },
    voir() { if (!S) return; const p = S.p; fermer(); aller8(p); },
    'effacer-p'() { if (!S) return; if (S.cle === 'tout') { const g = {}; for (const k of CONTEXTE) if (S.p[k]) g[k] = S.p[k]; S.p = g; } else for (const c of clesDe(S.cle)) delete S.p[c]; recompter(); },
    tranche(b) { if (!S) return; const on = b.getAttribute('aria-pressed') === 'true'; if (on) { delete S.p.pmin; delete S.p.pmax; } else { S.p.pmin = b.dataset.min; S.p.pmax = b.dataset.max; } recompter(); },
    'tri-p'(b) { if (!S) return; if (b.dataset.v === 'pertinence') delete S.p.tri; else S.p.tri = b.dataset.v; recompter(); },
    retire(b) { const p = param(), k = b.dataset.k; if (LISTES[k]) p[k] = L(p, k).filter(x => x !== b.dataset.v).join('|'); else delete p[k]; aller8(p); },
    bascule(b) { const p = param(), k = b.dataset.k; if (p[k]) delete p[k]; else p[k] = '1'; aller8(p); },
    'tout-effacer'() { const p = param(), g = {}; for (const k of CONTEXTE) if (p[k]) g[k] = p[k]; aller8(g); },
    async plus(b) {
      const f = filtres8(param()), n = Number(b.dataset.n), total = Number(b.dataset.total);
      b.disabled = true;
      try { const r = await rpc('tk_catalogue', { f: { ...f, limite: 24, decalage: n } }); $('#resultats .prod-g').insertAdjacentHTML('beforeend', r.produits.map(carte).join('')); b.dataset.n = n + r.produits.length; if (n + r.produits.length >= total) b.remove(); TK.apresVue && TK.apresVue('plus'); }
      catch (e) { toast(erreur(e), true); } finally { if (b.isConnected) b.disabled = false; }
    },
    async sauver() {
      if (!moi) return aller('#/connexion?retour=' + encodeURIComponent(location.hash));
      const p = param(), nom = (p.q || nomRayon(RS, L(p, 'rayon')[0]) || nomFamille(FS, L(p, 'famille')[0]) || 'Ma recherche').slice(0, 50);
      try { await rpc('tk_recherche_sauver', { nom_r: nom, f: filtres8(p), alerte_r: true }); toast('Recherche enregistrée : vous serez prévenu des nouveaux articles.'); } catch (e) { toast(erreur(e), true); }
    }
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-f8]'); if (b && A[b.dataset.f8]) { e.preventDefault(); if (b.getAttribute('aria-disabled') === 'true') return; A[b.dataset.f8](b, e); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && S) { e.preventDefault(); fermer(); } });
  document.addEventListener('change', async e => {
    const t = e.target;
    if (t.matches('[data-f8c]') && S) { const k = t.dataset.f8c, l = L(S.p, k); S.p[k] = (t.checked ? [...l, t.value] : l.filter(x => x !== t.value)).join('|'); if (!S.p[k]) delete S.p[k]; recompter(); }
    else if (t.matches('[data-f8b]') && S) { if (t.checked) S.p[t.dataset.f8b] = '1'; else delete S.p[t.dataset.f8b]; recompter(); }
    else if (t.matches('[data-f8s="tri"]')) { const p = param(); if (t.value === 'pertinence') delete p.tri; else p.tri = t.value; aller8(p); }
    else if (t.matches('[data-f8o]')) { try { await rpc('tk_produit_origine', { p: t.dataset.f8o, o: t.value }); toast('Origine enregistrée.'); } catch (err) { toast(erreur(err), true); rendre(); } }
  });
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.matches('[data-f8n]') && S) { const v = t.value.trim(); if (v === '' || isNaN(Number(v))) delete S.p[t.dataset.f8n]; else S.p[t.dataset.f8n] = v; clearTimeout(tmr); tmr = setTimeout(() => recompter(false), 350); }
    else if (t.matches('[data-f8q]') && S) { const v = t.value.trim(); if (v) S.p.q = v; else delete S.p.q; clearTimeout(tmr); tmr = setTimeout(() => recompter(false), 350); }
    else if (t.matches('[data-f8i="cherche"]')) { const m = t.value.trim().toLowerCase(); t.closest('.f8-corps, .f8-sec').querySelectorAll('.f8-c[data-nom]').forEach(l => { l.hidden = !!m && !l.dataset.nom.includes(m); }); }
  });
  document.addEventListener('submit', async e => {
    const f = e.target;
    const k = f.dataset.f8form; if (!k) return; e.preventDefault();
    const d = Object.fromEntries(new FormData(f)), btn = e.submitter;
    try {
      if (btn) btn.disabled = true;
      if (k === 'createur') { await rpc('tk_createur_demander', { d: { marque: d.marque, histoire: d.histoire, savoir: d.savoir } }); toast('Demande envoyée : la modération vous répond rapidement.'); rendre(); }
      else if (k === 'decider') { const ok = btn && btn.value === '1'; await rpc('tk_createur_decider', { cible: f.dataset.id, ok, motif_d: d.motif || null }); toast(ok ? 'Badge donné.' : 'Demande refusée.'); rendre(); }
    } catch (err) { toast(erreur(err), true); } finally { if (btn && btn.isConnected) btn.disabled = false; }
  });
})();
