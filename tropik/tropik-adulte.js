/* Karibazar — rayon « Adulte 18+ » (bien-être intime), 12/12/2026. Chargé seulement par adulte.html (page non référencée, noindex), jamais par l'accueil.
   Porte d'âge : déclaration « j'ai 18 ans ou plus » gardée dans le navigateur ET, une fois connecté, dans la base (tk_majorite) ; rien n'est demandé à la base avant.
   Textes et visuels sobres : pictogrammes seulement, aucune photo. Prix, panier et totaux : calculés par la base (tropik4.sql : tk_adulte_liste, tk_adulte_panier,
   tk_adulte_commander). Dropshipping : la commande crée une ligne « à transmettre au fournisseur » ; aucun paiement ni appel automatique.
   Tout est dans une fonction : aucun nom global ajouté. Chargé AVANT tropik-ui.js (qui démarre l'appli). */
(() => {
  'use strict';
  // 15/12/2026 — FERMETURE de l'espace (audit sécurité) : la simple case « j'ai 18 ans » n'est pas un controle d'age fiable,
  // et tk_adulte_declarer() peut etre appelee directement. L'espace reste ferme cote interface tant qu'une verification
  // d'identite adaptee n'est pas mise en place et validee. Rien a toucher cote base : rouvrir = passer OUVERT a true.
  const OUVERT = false;
  const CLE_AGE = 'tropik-18', CLE_PAN = 'tropik-adulte-panier';
  const TERR = ['Martinique', 'Guadeloupe', 'Guyane', 'La Réunion', 'Mayotte'];
  let version = null, famille = '';
  const v4 = async () => { if (version !== null) return version; const r = await q(sb.rpc('tk_version')).then(v => Number(v) >= 4, () => false); version = r; return r; };   // jamais la promesse en mémoire : une page périmée ne rendrait jamais la main
  const lireAge = () => { try { return localStorage.getItem(CLE_AGE) === '1'; } catch (e) { return false; } };
  const ecrireAge = () => { try { localStorage.setItem(CLE_AGE, '1'); } catch (e) { /* navigation privée : redemandé à la prochaine visite */ } };
  let panierMem = [];
  const lirePan = () => { try { const x = JSON.parse(localStorage.getItem(CLE_PAN) || '[]'); return Array.isArray(x) ? x.filter(l => l && typeof l.r === 'string') : []; } catch (e) { return panierMem; } };
  const ecrirePan = l => { panierMem = l; try { localStorage.setItem(CLE_PAN, JSON.stringify(l)); } catch (e) { /* navigation privée */ } };
  const nbPan = () => lirePan().reduce((n, l) => n + (Number(l.q) || 0), 0);
  const entete = (actif) => `<nav class="ad-nav" aria-label="Espace 18+"><a href="#/adulte"${actif === 'liste' ? ' aria-current="page"' : ''}>Sélection</a>
    <a href="#/adulte/panier"${actif === 'panier' ? ' aria-current="page"' : ''}>Panier${nbPan() ? ` (${nbPan()})` : ''}</a><a href="#/adulte/commandes"${actif === 'commandes' ? ' aria-current="page"' : ''}>Mes commandes</a>
    <a href="#/" class="ad-quitter">Quitter</a></nav>`;
  const bandeau = () => `<ul class="ad-garanties"><li><span aria-hidden="true">📦</span> Colis discret : emballage neutre, sans mention du contenu</li>
    <li><span aria-hidden="true">🚚</span> Livraison comprise dans le prix, Antilles et outre-mer</li><li><span aria-hidden="true">🔒</span> Messages et notifications sans nom d’article</li></ul>`;
  const mentions = () => `<p class="petit muted ad-mentions">Vente réservée aux personnes majeures. Expédié par un fournisseur partenaire, sans stock chez Karibazar : délai indicatif de 8 à 20 jours.
    Droit de rétractation de 14 jours, <b>sauf</b> pour les articles d’hygiène descellés après la livraison (article L221-28, 5°, du Code de la consommation). Les accessoires de bien-être ne soignent aucune maladie ;
    en cas de doute, demandez conseil à un professionnel de santé. <a href="cgu.html#adulte">Conditions</a></p>`;

  // ---------------------------------------------------------------- porte d'âge : rien d'autre n'est affiché ni demandé avant la déclaration
  const porte = () => vue(`<div class="wrap tk"><section class="carte ad-porte" aria-labelledby="adT"><h1 id="adT">Espace réservé aux adultes</h1>
    <p>Cet espace propose des accessoires de bien-être intime. Il est réservé aux personnes de 18 ans ou plus.</p>
    <p class="petit muted">Votre déclaration est gardée sur cet appareil et, si vous avez un compte, sur votre compte. Les produits ne sont jamais mis en avant ailleurs sur Karibazar.</p>
    <div class="ad-actions"><button class="btn btn-p" type="button" data-act="ad-majeur">J’ai 18 ans ou plus</button><a class="btn btn-sec" href="#/">Quitter</a></div></section></div>`);
  const declarer = async () => { ecrireAge(); if (moi) { try { await q(sb.rpc('tk_adulte_declarer')); } catch (e) { /* la déclaration est redemandée à la commande */ } } };
  const majeur = async () => { if (lireAge()) return true; if (!moi) return false; try { const m = await q(sb.rpc('tk_adulte_majeur')); if (m) ecrireAge(); return !!m; } catch (e) { return false; } };
  const garde = async () => {
    attente();
    if (!OUVERT) { vue('<div class="wrap tk"><div class="vide-etat"><span class="ico" aria-hidden="true">🔒</span><h3>Espace momentanément fermé</h3><p>Cet espace n’est pas ouvert pour le moment.</p><a class="btn btn-p" href="#/">Retour à l’accueil</a></div></div>'); return false; }
    if (!(await v4())) { vue('<div class="wrap tk"><div class="vide-etat"><h3>Bientôt disponible</h3><a class="btn btn-p" href="#/">Retour</a></div></div>'); return false; }
    if (!(await majeur())) { porte(); return false; }
    return true;
  };

  // ---------------------------------------------------------------- la sélection
  const carte = a => `<li class="ad-carte"><div class="ad-pic" aria-hidden="true">${esc(a.pictogramme || '✨')}</div><div class="ad-corps"><h3>${esc(a.titre)}</h3>
    <p class="petit muted">${esc(a.description)}</p><p class="petit muted">Livraison comprise · ${esc(a.delai)}</p></div>
    <div class="ad-bas"><b class="ad-prix">${eur(a.prix)}</b><button class="btn btn-p btn-s" type="button" data-act="ad-ajouter" data-ref="${esc(a.ref)}" aria-label="Ajouter au panier : ${esc(a.titre)}">Ajouter</button></div></li>`;
  APP.pages.adulte = async (sous, extra) => {
    if (sous === 'panier') return pagePanier();
    if (sous === 'commandes') return pageCommandes();
    if (sous === 'transmettre') return pageTransmettre();
    if (sous === 'merci') return pageMerci(extra);
    if (!(await garde())) return;
    let r;
    try { r = await q(sb.rpc('tk_adulte_liste', { majeur: true })); } catch (e) { return vue(`<div class="wrap tk"><div class="vide-etat"><h3>Un instant…</h3><p>${esc(erreur(e))}</p><a class="btn btn-p" href="#/adulte">Réessayer</a></div></div>`); }
    const fams = [...new Set(r.articles.map(a => a.categorie))];
    const liste = r.articles.filter(a => !famille || a.categorie === famille);
    vue(`<div class="wrap tk ad">${entete('liste')}<h1>Adulte 18+</h1><p class="muted">Bien-être, détente et complicité. Sélection simple, prix tout compris.</p>${bandeau()}
      ${r.articles.length ? `<div class="ad-filtres" role="group" aria-label="Familles"><button type="button" data-act="ad-fam" data-fam="" aria-pressed="${!famille}">Tout</button>${fams.map(f => `<button type="button" data-act="ad-fam" data-fam="${esc(f)}" aria-pressed="${famille === f}">${esc(f)}</button>`).join('')}</div>
      <ul class="ad-grille">${liste.map(carte).join('')}</ul>` : '<div class="vide-etat"><h3>Sélection en préparation</h3><p class="muted">Les premiers articles arrivent bientôt.</p></div>'}${mentions()}</div>`);
  };

  // ---------------------------------------------------------------- panier et commande
  const pagePanier = async () => {
    if (!(await garde())) return;
    const lignes = lirePan().map(l => ({ ref: l.r, qte: l.q }));
    if (!lignes.length) return vue(`<div class="wrap tk ad">${entete('panier')}<div class="vide-etat"><h3>Votre panier est vide</h3><a class="btn btn-p" href="#/adulte">Voir la sélection</a></div></div>`);
    let p;
    try { p = await q(sb.rpc('tk_adulte_panier', { lignes, majeur: true })); } catch (e) { return vue(`<div class="wrap tk ad">${entete('panier')}<p class="muted">${esc(erreur(e))}</p></div>`); }
    ecrirePan(p.lignes.map(l => ({ r: l.ref, q: l.qte })));   // retire les articles qui ne sont plus proposés
    if (!p.lignes.length) return vue(`<div class="wrap tk ad">${entete('panier')}<div class="vide-etat"><h3>Ces articles ne sont plus proposés</h3><a class="btn btn-p" href="#/adulte">Voir la sélection</a></div></div>`);
    vue(`<div class="wrap tk ad">${entete('panier')}<h1>Votre panier</h1>
      <ul class="ad-lignes">${p.lignes.map(l => `<li><span class="ad-pic ad-pic-s" aria-hidden="true">${esc(l.pictogramme || '✨')}</span><span class="ad-l-t">${esc(l.titre)}<small class="muted"> · ${eur(l.prix)}</small></span>
        <span class="ad-qte"><button type="button" data-act="ad-moins" data-ref="${esc(l.ref)}" aria-label="Retirer un exemplaire">−</button><b>${l.qte}</b><button type="button" data-act="ad-plus" data-ref="${esc(l.ref)}" aria-label="Ajouter un exemplaire">+</button></span>
        <b>${eur(l.total)}</b></li>`).join('')}</ul>
      <p class="ad-total"><span>Total, livraison comprise</span><b>${eur(p.total)}</b></p>
      <form class="carte ad-form" id="adForm" autocomplete="on" novalidate><h2>Livraison discrète</h2>
        <label>Nom pour la livraison<input name="nom" required maxlength="80" autocomplete="name"></label>
        <label>Téléphone<input name="tel" type="tel" required maxlength="20" autocomplete="tel" inputmode="tel"></label>
        <label>Adresse de livraison<input name="adresse" required maxlength="300" autocomplete="street-address"></label>
        <label>Territoire<select name="territoire">${TERR.map(t => `<option>${esc(t)}</option>`).join('')}</select></label>
        <label class="ad-coche"><input type="checkbox" name="majeur" required> Je déclare avoir 18 ans ou plus et j’accepte les <a href="cgu.html#adulte" target="_blank" rel="noopener">conditions</a>, dont l’exclusion du droit de rétractation pour les articles d’hygiène descellés.</label>
        <p class="petit muted">Le règlement n’est pas demandé maintenant : nous vous contactons après votre commande. Nous ne gardons aucune note libre ni le détail des articles dans les messages.</p>
        <button class="btn btn-p" type="submit">Commander</button></form>${mentions()}</div>`);
  };
  const changer = (ref, d) => { const l = lirePan(), x = l.find(y => y.r === ref); if (x) x.q = Math.max(0, Math.min(5, (Number(x.q) || 0) + d)); ecrirePan(l.filter(y => y.q > 0)); };
  const pageMerci = n => vue(`<div class="wrap tk ad">${entete('')}<section class="carte"><h1>Commande enregistrée</h1><p>Votre commande n° <b>${esc(n || '')}</b> est bien reçue.</p>
    <p>Nous vous contactons par téléphone pour le règlement, puis le colis part dans un emballage neutre. Les messages que vous recevrez ne citent jamais le nom des articles.</p>
    <a class="btn btn-p" href="#/adulte/commandes">Mes commandes</a></section></div>`);
  const STATUT = { nouvelle: 'À régler', payee: 'Réglée', transmise: 'En préparation', expediee: 'Expédiée', livree: 'Livrée', annulee: 'Annulée' };
  const pageCommandes = async () => {
    if (!exigeCompte()) return;
    if (!(await garde())) return;
    let l;
    try { l = await q(sb.rpc('tk_adulte_mes_commandes')); } catch (e) { return vue(`<div class="wrap tk ad">${entete('commandes')}<p class="muted">${esc(erreur(e))}</p></div>`); }
    vue(`<div class="wrap tk ad">${entete('commandes')}<h1>Mes commandes</h1>${l.length ? `<ul class="ad-cmds">${l.map(c => `<li class="carte"><b>Commande n° ${esc(c.numero)}</b> <span class="tag gris">${esc(STATUT[c.statut] || c.statut)}</span>
      <p class="petit muted">${esc(new Date(c.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Martinique' }))} · ${esc(c.territoire)}</p>
      <ul>${c.lignes.map(x => `<li>${esc(x.qte)} × ${esc(x.titre)}</li>`).join('')}</ul><p><b>${eur(c.total)}</b> · livraison comprise</p></li>`).join('')}</ul>` : '<div class="vide-etat"><h3>Aucune commande</h3><a class="btn btn-p" href="#/adulte">Voir la sélection</a></div>'}</div>`);
  };

  // ---------------------------------------------------------------- administration : lignes à transmettre au fournisseur (à la main, après règlement)
  const pageTransmettre = async () => {
    if (!(await garde())) return;   // 15/12 : la page de transmission passe aussi par la porte (sinon OUVERT=false se contournait par #/adulte/transmettre)
    if (!exigeCompte()) return;
    let l;
    try { l = await q(sb.rpc('tk_adulte_a_transmettre')); } catch (e) { return vue(`<div class="wrap tk ad"><p class="muted">${esc(erreur(e))}</p></div>`); }
    const parCmd = {}; l.forEach(x => (parCmd[x.commande] = parCmd[x.commande] || []).push(x));
    vue(`<div class="wrap tk ad"><h1>À transmettre au fournisseur</h1><p class="petit muted">Encaissez d’abord, marquez « payée », puis passez la commande chez le fournisseur avec l’adresse du client (colis neutre) et notez le suivi.</p>
      ${Object.keys(parCmd).length ? Object.entries(parCmd).map(([n, xs]) => `<section class="carte"><h2>Commande n° ${esc(n)} <span class="tag gris">${esc(STATUT[xs[0].commande_statut] || xs[0].commande_statut)}</span></h2>
        <p class="petit">${esc(xs[0].client)} · ${esc(xs[0].tel)}<br>${esc(xs[0].adresse)}, ${esc(xs[0].territoire)}</p>
        <ul>${xs.map(x => `<li>${esc(x.qte)} × ${esc(x.titre)} <small class="muted">(${esc(x.fournisseur)}, coût ${eur(x.cout_ht)} HT, ${esc(x.statut)})</small>
          <span class="ad-actions"><button class="btn btn-sec btn-s" type="button" data-act="ad-tr" data-id="${esc(x.id)}" data-st="transmise">Transmise</button>
          <button class="btn btn-sec btn-s" type="button" data-act="ad-tr" data-id="${esc(x.id)}" data-st="expediee">Expédiée</button></span></li>`).join('')}</ul>
        ${xs[0].commande_statut === 'nouvelle' ? `<button class="btn btn-p btn-s" type="button" data-act="ad-paye" data-id="${esc(xs[0].commande_id)}">Marquer payée</button>` : ''}</section>`).join('') : '<div class="vide-etat"><h3>Rien à transmettre</h3></div>'}</div>`);
  };

  // ---------------------------------------------------------------- actions (aucun JS en ligne : tout passe par data-act)
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-act^="ad-"]'); if (!b) return;
    const act = b.dataset.act;
    try {
      if (act === 'ad-majeur') { await declarer(); return aller('#/adulte'); }
      if (act === 'ad-fam') { famille = b.dataset.fam || ''; return APP.pages.adulte(); }
      if (act === 'ad-ajouter') { const l = lirePan(), x = l.find(y => y.r === b.dataset.ref); if (x) x.q = Math.min(5, x.q + 1); else l.push({ r: b.dataset.ref, q: 1 }); ecrirePan(l); toast('Ajouté au panier'); return; }
      if (act === 'ad-plus' || act === 'ad-moins') { changer(b.dataset.ref, act === 'ad-plus' ? 1 : -1); return pagePanier(); }
      if (act === 'ad-tr') { await q(sb.rpc('tk_adulte_transmission', { a: b.dataset.id, st: b.dataset.st })); toast('Enregistré'); return pageTransmettre(); }
      if (act === 'ad-paye') { await q(sb.rpc('tk_adulte_marquer_paye', { cmd: b.dataset.id })); toast('Marquée payée'); return pageTransmettre(); }
    } catch (err) { toast(erreur(err), true); }
  });
  document.addEventListener('submit', async e => {
    const f = e.target.closest('#adForm'); if (!f) return;
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f));
    if (!d.majeur) return toast('Cochez la déclaration de majorité', true);
    if (!moi) { aller('#/connexion?retour=' + encodeURIComponent('#/adulte/panier')); return; }
    const btn = f.querySelector('button[type=submit]'); btn.disabled = true;
    try {
      await q(sb.rpc('tk_adulte_declarer'));
      const r = await q(sb.rpc('tk_adulte_commander', { lignes: lirePan().map(l => ({ ref: l.r, qte: l.q })), adresse_c: d.adresse, nom_c: d.nom, tel_c: d.tel, territoire_c: d.territoire }));
      ecrirePan([]); aller('#/adulte/merci/' + encodeURIComponent(r.numero));
    } catch (err) { toast(erreur(err), true); btn.disabled = false; }
  });

  // page d'entrée de adulte.html : l'adresse vide mène à l'espace 18+ ; jamais de page référencée (noindex dans le HTML)
  if (document.documentElement.dataset.adulte && !location.hash) location.hash = '#/adulte';
})();
