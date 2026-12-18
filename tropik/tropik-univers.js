/* Tropik — les univers (5e lot, 13/12/2026).
   Une seule boutique, plusieurs mondes : la boutique et l'occasion s'achètent en ligne ; l'automobile, l'immobilier et les services
   se contactent (pas de panier, pas de taille). Les univers viennent de la base (tk_univers) : tant que tropik5.sql n'est pas installé,
   tk_version() vaut 4 et ce fichier ne montre rien. Rien n'est inventé ici : les champs affichés sont ceux que le serveur a acceptés. */
(() => {
  const TK = APP.tk;
  if (!TK) return;
  const { rpc, rayons, ouverte } = TK;
  const esc = window.esc || (t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));

  // ordre d'affichage des informations d'une annonce ; les valeurs viennent de la base (aucune n'est calculée ici)
  const CHAMPS = {
    automobile: [['annee', ''], ['kilometrage', 'km'], ['carburant', ''], ['boite', ''], ['places', 'places'], ['commune', '']],
    immobilier: [['bien', ''], ['commune', ''], ['surface', 'm²'], ['pieces', 'pièces'], ['chambres', 'ch.'], ['sdb', 'sdb'], ['terrain', 'm² de terrain'], ['dpe', 'DPE']]
  };
  const MOTS = { essence: 'Essence', diesel: 'Diesel', hybride: 'Hybride', electrique: 'Électrique', gpl: 'GPL', manuelle: 'Manuelle', automatique: 'Automatique',
    villa: 'Villa', maison: 'Maison', appartement: 'Appartement', studio: 'Studio', terrain: 'Terrain', local: 'Local', commerce: 'Commerce' };
  const nf = n => Number(n).toLocaleString('fr-FR');
  // 18/12 : raccourcis de filtres sur les pages Auto / Immobilier (valeurs du formulaire vendeur, aucun compteur inventé)
  const RAPIDES = {
    automobile: [['carburant', 'essence'], ['carburant', 'diesel'], ['carburant', 'hybride'], ['carburant', 'electrique'], ['boite', 'automatique'], ['etat', 'occasion']],
    immobilier: [['bien', 'villa'], ['bien', 'maison'], ['bien', 'appartement'], ['bien', 'studio'], ['bien', 'terrain'], ['bien', 'local']]
  };
  MOTS.occasion = 'Occasion';

  let cache = null;
  TK.univers = async () => {
    if (cache) return cache;
    try { cache = await rpc('tk_univers_liste'); } catch (e) { cache = []; }
    // l'univers « services » est retiré de Tropik (décision du 15/12) : même si la base le renvoie encore, l'appli ne l'affiche pas
    cache = Array.isArray(cache) ? cache.filter(z => z && z.code !== 'services') : [];
    return cache;
  };
  TK.universDe = (l, code) => (l || []).find(u => u.code === code) || null;
  TK.contactUnivers = p => !!p && p.mode_univers === 'contact';

  // « 2019 · 68 000 km · Diesel », « 72 m² · 3 pièces · DPE C » : seulement ce que le vendeur a réellement indiqué
  TK.faits = p => {
    const a = p && p.attributs;
    if (!a || !p.univers || !CHAMPS[p.univers]) return '';
    return CHAMPS[p.univers].filter(([k]) => a[k] !== undefined && a[k] !== null && a[k] !== '' && a[k] !== false)
      .map(([k, u]) => {
        const v = a[k];
        if (k === 'kilometrage' || k === 'surface' || k === 'terrain') return nf(v) + ' ' + u;
        if (k === 'dpe') return 'DPE ' + String(v).toUpperCase();
        if (k === 'annee' || k === 'pieces' || k === 'chambres' || k === 'sdb') return v + (u ? ' ' + u : '');
        if (k === 'deplacement') return MOTS[k] || 'se déplace';
        return (MOTS[v] || v) + (u ? ' ' + u : '');
      }).slice(0, 5).join(' · ');
  };

  // tuiles des univers, en haut de l'accueil (rien tant que la base n'a pas les univers)
  TK.blocUnivers = async () => {
    // 17/12 (lot 8) : l'occasion n'est plus un univers à part, c'est le filtre « État » de chaque univers
    const l = (await TK.univers()).filter(z => z.code !== 'occasion');
    if (!l.length) return '';
    return `<section class="sect-s" aria-labelledby="hU"><div class="sect-t"><h2 id="hU">Les univers</h2></div>
      <div class="univers-g">${l.map(u => `<a class="univers-c" href="#/u/${esc(u.code)}">
        <span class="ic" aria-hidden="true">${esc(u.icone || '•')}</span><b>${esc(u.nom)}</b><span class="chapo">${esc(u.chapo || '')}</span>
        <span class="n">${u.n ? u.n + ' annonce' + (u.n > 1 ? 's' : '') : u.mode === 'contact' ? 'Ouvre bientôt' : 'Aucune annonce'}</span></a>`).join('')}</div></section>`;
  };

  // une page par univers : sa présentation, ses rayons, ses dernières annonces
  const pageUnivers = ouverte(async (i, code) => {
    const l = await TK.univers(), u = TK.universDe(l, code);
    if (!u) return vue('<div class="wrap tk"><div class="vide-etat"><h3>Univers introuvable</h3><p>Il n’existe pas ou n’est pas encore ouvert.</p><a class="btn btn-p" href="#/">Retour à l’accueil</a></div></div>');
    const rs = await rayons();
    const fam = rs.filter(r => !r.parent && (r.univers || 'boutique') === (u.code === 'occasion' ? 'boutique' : u.code));
    const f = u.code === 'occasion' ? { univers: 'occasion' } : { univers: u.code };
    let r = { produits: [], total: 0 };
    try { r = await rpc('tk_catalogue', { f: { ...f, limite: 12, decalage: 0 } }); } catch (e) { r = { produits: [], total: 0 }; }
    const contact = u.mode === 'contact';
    vue(`<div class="wrap tk"><nav class="fil" aria-label="Fil d’Ariane"><a href="#/">Accueil</a> › ${esc(u.nom)}</nav>
      <section class="uni-tete"><span class="ic" aria-hidden="true">${esc(u.icone || '•')}</span>
        <div><h1>${esc(u.nom)}</h1><p>${esc(u.chapo || '')}</p>
        <p class="petit muted">${contact ? 'Ici, on ne commande pas en ligne : on prend contact avec le vendeur (prix, rendez-vous, devis).' : 'Ici, on commande en ligne : retrait chez le vendeur ou livraison, paiement à la remise.'}</p></div></section>
      ${TK.liensModes ? TK.liensModes({ univers: u.code }) : `<nav class="r8-nav uni-modes" aria-label="Type d’offre ${esc(u.nom)}"><a class="r8-cat" href="#/recherche?univers=${esc(u.code)}">Tout</a><a class="r8-cat" href="#/recherche?univers=${esc(u.code)}&mode=vente">Achat-Vente</a><a class="r8-cat" href="#/recherche?univers=${esc(u.code)}&mode=location">🔑 Location</a><a class="r8-cat" href="#/recherche?univers=${esc(u.code)}&mode=enchere">🔨 Enchères</a></nav>`}
      ${RAPIDES[u.code] ? `<nav class="r8-nav uni-rapides" aria-label="Filtres rapides ${esc(u.nom)}">${RAPIDES[u.code].map(([k, v]) => `<a class="r8-cat" href="#/recherche?univers=${esc(u.code)}&${k}=${esc(v)}">${esc(MOTS[v] || v)}</a>`).join('')}<a class="r8-cat" href="#/recherche?univers=${esc(u.code)}">Tous les filtres ›</a></nav>` : ''}
      <section class="sect-s"><div class="sect-t"><h2>${r.total ? 'Dernières annonces' : 'Les annonces arrivent'}</h2>${r.total ? `<a href="#/recherche?univers=${esc(u.code)}">Tout voir (${r.total})</a>` : ''}</div>
        ${r.produits.length ? (TK.grille ? TK.grille(r.produits) : TK.rail(r.produits)) : `<p class="vide-etat">Aucune annonce pour l’instant. ${contact ? 'Les premières annonces arriveront avec les vendeurs du territoire.' : ''} <a href="#/recherche?univers=${esc(u.code)}">Préparer ma recherche avec les filtres</a></p>`}</section>
      ${fam.length ? `<section class="sect-s" aria-labelledby="hCat"><div class="sect-t"><h2 id="hCat">Catégories</h2><a href="#/recherche?univers=${esc(u.code)}">Tout voir (${r.total})</a></div>
        <div class="rayons-liste">${fam.map(x => { const sous = rs.filter(y => y.parent === x.code); return `<section class="rayon-bloc"><h2><a href="#/recherche?univers=${esc(u.code)}&rayon=${esc(x.code)}"><span aria-hidden="true">${esc(x.icone || '•')}</span> ${esc(x.nom)}</a></h2>
          ${sous.length ? `<div class="sous-r">${sous.map(y => `<a href="#/recherche?univers=${esc(u.code)}&rayon=${esc(y.code)}">${esc(y.nom)}</a>`).join('')}</div>` : ''}</section>`; }).join('')}</div></section>` : ''}
      <p class="petit"><a href="#/devenir-vendeur">Vendre dans cet univers</a></p></div>`);
  });

  Object.assign(APP.pages, { u: pageUnivers });

  // contact d'une annonce : la messagerie Tropik d'abord, le téléphone du professionnel ensuite
  TK.blocContact = p => {
    const v = p.vendeur || {};
    const tel = v.telephone ? String(v.telephone).replace(/[^0-9+]/g, '') : '';
    const moiVend = typeof moi !== 'undefined' && moi && v.id === moi.id;
    return `<div class="carte contact-v"><h3>Ce bien ou ce service se contacte</h3>
      <p>Pas de panier ici : demandez les photos, l’état, une visite ou un devis au vendeur. Le prix est celui affiché par le vendeur ; Tropik ne le modifie pas.</p>
      <div class="actions-r">
        ${moiVend ? '<span class="petit muted">C’est votre annonce.</span>' : `<a class="btn btn-p" href="#/messages/${v.id}?p=${p.id}">💬 Écrire au vendeur</a>`}
        ${tel ? `<a class="btn btn-sec" href="tel:${esc(tel)}">📞 ${esc(v.telephone)}</a>` : ''}
        <a class="btn btn-sec" href="#/boutique/${v.id}">Voir le vendeur</a></div></div>`;
  };

  // formulaire vendeur : mêmes champs que ceux acceptés par le serveur (tk_attributs), jamais plus
  const FORM = {
    automobile: [['annee', 'Année', 'nombre', { min: 1950, max: 2100, requis: true }],
      ['kilometrage', 'Kilométrage', 'nombre', { min: 0, max: 2000000, requis: true }],
      ['carburant', 'Carburant', 'choix', [['', '—'], ['essence', 'Essence'], ['diesel', 'Diesel'], ['hybride', 'Hybride'], ['electrique', 'Électrique'], ['gpl', 'GPL']]],
      ['boite', 'Boîte', 'choix', [['', '—'], ['manuelle', 'Manuelle'], ['automatique', 'Automatique']]],
      ['places', 'Places', 'nombre', { min: 1, max: 9 }],
      ['commune', 'Commune du véhicule', 'texte', { max: 60 }]],
    immobilier: [['bien', 'Type de bien', 'choix', [['', '—'], ['villa', 'Villa'], ['maison', 'Maison'], ['appartement', 'Appartement'], ['studio', 'Studio'], ['terrain', 'Terrain'], ['local', 'Local'], ['commerce', 'Commerce']]],
      ['commune', 'Commune', 'texte', { max: 60 }],
      ['surface', 'Surface (m²)', 'nombre', { min: 5, max: 5000, requis: true }],
      ['pieces', 'Pièces', 'nombre', { min: 1, max: 30 }],
      ['terrain', 'Terrain (m²)', 'nombre', { min: 0, max: 500000 }],
      ['dpe', 'DPE', 'choix', [['', '—'], ['a', 'A'], ['b', 'B'], ['c', 'C'], ['d', 'D'], ['e', 'E'], ['f', 'F'], ['g', 'G']]]]
  };
  TK.universDuRayon = (rs, rayon) => ((rs || []).find(r => r.code === rayon) || {}).univers || 'boutique';
  TK.champsHtml = (u, a) => {
    const l = FORM[u];
    if (!l) return '';
    a = a || {};
    return `<div class="carte" style="background:var(--doux-fond);border:0"><b>Informations de l’annonce</b><p class="petit muted" style="margin:2px 0 8px">Ce que cherchent les acheteurs. Elles s’affichent sur la fiche et servent à la recherche.</p><div class="ligne2">
      ${l.map(([k, lib, typ, o]) => {
        const v = a[k] === undefined || a[k] === null ? '' : a[k];
        if (typ === 'choix') return `<label>${lib}<select name="att-${k}" data-att="${k}">${o.map(([x, n]) => `<option value="${x}" ${String(v) === x ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`;
        if (typ === 'case') return `<label style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" data-att="${k}" ${v ? 'checked' : ''} style="width:auto"> ${lib}</label>`;
        const attrs = [o.min !== undefined ? `min="${o.min}"` : '', o.max !== undefined ? `max="${o.max}"` : '', o.requis ? 'required' : '',
          k === 'zone' || k === 'commune' ? 'list="lstCommunes"' : ''].join(' ');
        return `<label>${lib}${o.requis ? '' : ' <span class="aide">(facultatif)</span>'}<input data-att="${k}" ${typ === 'nombre' ? 'type="number" inputmode="numeric"' : `maxlength="${o.max || 60}"`} ${attrs} value="${esc(v)}"></label>`;
      }).join('')}</div>${typeof COMMUNES_TOUTES !== 'undefined' ? `<datalist id="lstCommunes">${COMMUNES_TOUTES.map(c => `<option value="${esc(c)}"></option>`).join('')}</datalist>` : ''}</div>`;
  };
  TK.lireChamps = form => {
    const o = {};
    form.querySelectorAll('#zAttr [data-att]').forEach(x => {
      const k = x.dataset.att;
      if (x.type === 'checkbox') { if (x.checked) o[k] = true; return; }
      const v = String(x.value || '').trim();
      if (v !== '') o[k] = x.type === 'number' ? Number(v) : v;
    });
    return o;
  };
})();
