/* Karibazar v2 : espace vendeur complet (tableau de bord, produits et annonces, enchères, locations, collections, demandes sur mesure, boutique, exports). */
'use strict';
(() => {
  const TK = APP.tk, { rpc, q, ouverte, pluriel, fond, occupe, tagStatut, tagVendeur, STATUT_P, COULEURS, PUBLICS, familles, rayons, monVendeur, photosHtml, ligneVar, MODES, dec, jourLong } = TK;
  const ONG = [['', 'Tableau de bord'], ['produits', 'Produits'], ['commandes', 'Commandes'], ['encheres', 'Enchères'], ['locations', 'Locations'], ['collections', 'Collections'], ['demandes', 'Sur mesure'], ['boutique', 'Boutique']];
  const menu = a => `<div class="puces tabs-v" role="group" aria-label="Espace vendeur">${ONG.map(([k, t]) => `<a href="#/vendeur${k ? '/' + k : ''}" class="${a === k ? 'on' : ''}" ${a === k ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</div>`;
  TK.menuVendeur = menu;
  const csv = (nom, lignes) => { const t = lignes.map(l => l.map(c => '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"').join(';')).join('\r\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + t], { type: 'text/csv;charset=utf-8' })); a.download = nom; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
  let f360 = [], rsForm = [];
  const photos360Html = () => f360.map((x, k) => `<span class="ph"${fond(x)}><button type="button" data-v="ph360-ote" data-k="${k}" aria-label="Retirer l’image ${k + 1}">✕</button></span>`).join('');
  const ligneOpt = (o = {}) => `<div class="ligne3 opt-l"><label>Choix<input name="o_groupe" maxlength="30" value="${esc(o.groupe || '')}" placeholder="Couleur, Broderie…"></label><label>Option<input name="o_libelle" maxlength="40" value="${esc(o.libelle || '')}" placeholder="Rouge, Prénom brodé…"></label>
    <label>Supplément (€)<input name="o_sup" type="number" min="0" max="500" step="0.5" value="${o.supplement ?? 0}"></label><label class="f-liste" style="display:flex;gap:6px"><input type="checkbox" name="o_txt" ${o.texte_libre ? 'checked' : ''} style="position:static;opacity:1;width:auto"> texte libre</label><label>Teinte<input name="o_col" type="color" value="${esc(o.couleur || '#cccccc')}"></label><button type="button" class="btn btn-sec" data-v="opt-ote" aria-label="Retirer cette option">✕</button></div>`;

  // ---------------------------------------------------------------- tableau de bord
  const pageVendeur = ouverte(async (i, sub, id) => {
    const v = await monVendeur(); if (!v) return;
    if (sub === 'produits') return produits(v);
    if (sub === 'produit') return produit(v, id);
    if (sub === 'commandes') return TK.vendeurCommandes(v, i);
    if (sub === 'encheres') return encheres(v);
    if (sub === 'locations') return locations(v);
    if (sub === 'collections') return collections(v);
    if (sub === 'demandes') return demandes(v);
    if (sub === 'boutique') return boutique(v);
    const [s, r] = await Promise.all([rpc('tk_stats_vendeur', { jours: 30 }), rpc('tk_vendeur_resume')]);
    vue(`<div class="wrap tk"><h1>${esc(v.nom)}</h1>${menu('')}
      ${s.a_traiter ? `<a class="avert" href="#/vendeur/commandes" style="display:block;color:var(--encre)"><b>${pluriel(s.a_traiter, 'commande à accepter', 'commandes à accepter')}</b> : répondez vite, le stock est réservé.</a>` : ''}
      ${r.locations_a_traiter ? `<a class="avert" href="#/vendeur/locations" style="display:block;color:var(--encre)"><b>${pluriel(r.locations_a_traiter, 'demande de location', 'demandes de location')}</b> à traiter.</a>` : ''}
      ${r.messages_non_lus ? `<a class="avert" href="#/messages" style="display:block;color:var(--encre)"><b>${pluriel(r.messages_non_lus, 'message non lu', 'messages non lus')}</b>.</a>` : ''}
      ${s.dac7 ? '<div class="avert"><b>DAC7 :</b> vous avez dépassé 30 ventes ou 2 000 € cette année : Karibazar déclare vos ventes à l’administration fiscale.</div>' : ''}
      <div class="chiffres"><div class="chiffre ${s.a_traiter ? 'alerte' : ''}"><span>À accepter</span><b>${s.a_traiter}</b></div><div class="chiffre"><span>En cours</span><b>${s.en_cours}</b></div><div class="chiffre"><span>Ventes, 30 jours</span><b>${eur(s.ventes)}</b></div><div class="chiffre"><span>Produits en vente</span><b>${s.produits}</b></div>
        <div class="chiffre"><span>Enchères ouvertes</span><b>${r.encheres_ouvertes}</b></div><div class="chiffre"><span>Locations en cours</span><b>${r.locations_en_cours}</b></div><div class="chiffre"><span>Sur mesure à traiter</span><b>${r.commandes_perso + r.demandes_ouvertes}</b></div><div class="chiffre"><span>Mes points</span><b>${r.points}</b></div></div>
      <section class="carte"><h2>Commission</h2><p style="margin:0">Taux publié : <b>${dec(s.taux_commission)} %</b> sur le prix des articles, à la fin de chaque vente ou location. À régler à IloTech : <b>${eur(s.commission_due)}</b>${s.commission_payee ? ` (déjà réglé : ${eur(s.commission_payee)})` : ''}. Les réductions de fidélité et les codes sont financés par Karibazar : vous êtes payé du prix plein.</p></section>
      <section class="carte"><h2>Chiffres</h2><p style="margin:0">${s.commandes} commandes en 30 jours, ${s.refusees} refusées ou annulées. ${s.stock_bas ? `<b>${pluriel(s.stock_bas, 'variante presque épuisée', 'variantes presque épuisées')}</b>. ` : ''}${s.nb_avis ? `Note moyenne ★ ${dec(s.note)} (${s.nb_avis} avis).` : 'Pas encore d’avis.'}</p>
        ${s.top.length ? `<p class="petit muted" style="margin:0">Les plus vendus : ${s.top.map(t => esc(t.titre) + ' (' + t.qte + ')').join(', ')}.</p>` : ''}</section>
      <div class="menu-v"><a href="#/vendeur/produit/nouveau">➕ Nouvelle annonce<small>Vente, location ou enchère</small></a><a href="#/vendeur/produits">👟 Mes produits<small>Statuts et stock</small></a><a href="#/vendeur/commandes">📦 Commandes<small>À accepter, en cours</small></a><a href="#/boutique/${v.id}">🏪 Ma boutique en ligne<small>Telle que les acheteurs la voient</small></a></div>
      <div class="actions-r"><button class="btn btn-sec" data-v="export-cmd">⬇ Export comptable (CSV)</button></div></div>`);
  });

  // ---------------------------------------------------------------- produits
  const produits = async v => {
    const [l, bo] = await Promise.all([q(sb.from('tk_produits').select('id, titre, prix, mode, statut, photos, motif_retrait, tk_variantes(stock)').eq('vendeur_id', v.id).order('created_at', { ascending: false })), q(sb.from('tk_boosts').select('produit_id, statut').in('statut', ['demande', 'actif']))]);
    const bst = Object.fromEntries(bo.map(b => [b.produit_id, b.statut]));
    vue(`<div class="wrap tk"><h1>Mes produits</h1>${menu('produits')}<div class="actions-r"><a class="btn btn-p" href="#/vendeur/produit/nouveau">➕ Nouvelle annonce</a><button class="btn btn-sec" data-v="export-prod">⬇ Export (CSV)</button></div>
      ${l.length ? `<section class="carte"><div class="actions-r" role="group" aria-label="Actions groupées"><label class="petit"><input type="checkbox" data-v="tout" style="width:auto"> Tout cocher</label><button class="btn btn-sec btn-s" data-v="lot" data-st="pause">Mettre en pause</button><button class="btn btn-sec btn-s" data-v="lot" data-st="publie">Publier</button></div>
        ${l.map(p => `<div class="lig-p"><label style="display:grid;place-items:center"><input type="checkbox" data-lot value="${p.id}" style="width:20px;height:20px" aria-label="Choisir ${esc(p.titre)}"></label><div style="min-width:0;display:grid;gap:6px"><div style="display:flex;gap:10px;align-items:center"><span class="im" style="width:48px;height:48px;border-radius:10px;flex:none;background:var(--doux-fond) center/cover no-repeat"${fond(p.photos[0])}></span><span style="min-width:0"><b style="overflow-wrap:anywhere">${esc(p.titre)}</b><br>${tag(STATUT_P[p.statut])} <span class="petit muted">${MODES[p.mode]} · ${eur(p.prix)}${p.mode === 'location' ? ' / jour' : ''} · stock ${p.tk_variantes.reduce((n, x) => n + x.stock, 0)}${bst[p.id] ? ' · mise en avant ' + (bst[p.id] === 'actif' ? 'active' : 'demandée') : ''}</span></span></div>
          <div class="actions-r"><a class="btn btn-sec btn-s" href="#/vendeur/produit/${p.id}">Modifier</a>${p.statut === 'publie' ? `<button class="btn btn-sec btn-s" data-act="prod-statut" data-id="${p.id}" data-st="pause">Pause</button><a class="btn btn-sec btn-s" href="#/p/${p.id}">Voir</a>${!bst[p.id] ? `<button class="btn btn-sec btn-s" data-v="boost" data-id="${p.id}">🚀 Mise en avant</button>` : ''}` : p.statut !== 'retire' ? `<button class="btn btn-p btn-s" data-act="prod-statut" data-id="${p.id}" data-st="publie">Publier</button>` : ''}</div></div></div>`).join('')}</section>`
        : '<div class="vide-etat"><span class="ico" aria-hidden="true">👟</span><h3>Aucun produit</h3><p>Ajoutez votre première annonce avec ses photos, ses tailles et son stock.</p><a class="btn btn-p" href="#/vendeur/produit/nouveau">Créer une annonce</a></div>'}</div>`);
    TK.produitsL = l;
  };
  const produit = async (v, id) => {
    const rs = await rayons(), p = id && id !== 'nouveau' ? await q(sb.from('tk_produits').select('*, tk_variantes(*), tk_perso_options(*)').eq('id', id).eq('vendeur_id', v.id).maybeSingle()) : null;
    if (id && id !== 'nouveau' && !p) return vue('<div class="wrap tk"><div class="vide-etat"><h3>Produit introuvable</h3><a class="btn btn-p" href="#/vendeur/produits">Mes produits</a></div></div>');
    rsForm = rs; TK.formP = { id: p ? p.id : null, photos: p ? [...p.photos] : [] }; f360 = p ? [...p.photos360] : [];
    const p7 = await TK.pret7();
    const md = p ? p.mode : (param().mode || 'vente'), flashs = p && p.statut === 'publie' ? await q(sb.from('tk_flash').select('*').eq('produit_id', p.id).gte('fin', new Date().toISOString()).order('debut')) : [];
    const part = v.type_vendeur === 'particulier', loueur = v.type_vendeur === 'loueur', locOk = loueur || !p7;
    const fams = familles(rs), famDe = p && p.rayon ? ((rs.find(r => r.code === p.rayon) || {}).parent || '') : (param().famille || '');
    vue(`<div class="wrap tk"><h1>${p ? 'Modifier l’annonce' : part ? 'Nouvelle annonce' : 'Nouveau produit'}</h1>${menu('produits')}
      ${p && p.statut === 'retire' ? `<div class="avert avert-ko"><b>Retiré par la modération :</b> ${esc(p.motif_retrait || '')}</div>` : ''}
      <form class="f carte" id="fAnn"><fieldset class="choix-2" style="border:0;padding:0;margin:0;grid-template-columns:repeat(3,minmax(0,1fr))" role="radiogroup" aria-label="Type d’annonce">${[['vente', 'Vente', 'Prix fixe'], ['location', 'Location', 'Par jour'], ['enchere', 'Enchère', 'Meilleure offre']].map(([k, t, s]) => `<label><input type="radio" name="mode" value="${k}" ${md === k ? 'checked' : ''} ${k === 'location' && !locOk ? 'disabled' : ''} ${k === 'location' && !locOk ? 'title="Réservé aux loueurs"' : ''}>${t}<small>${k === 'location' && !locOk ? 'Réservé aux loueurs' : s}</small></label>`).join('')}</fieldset>
        ${p7 && !locOk && md !== 'location' ? `<p class="petit muted" id="noteLoueur" style="margin:0">🔑 La <b>location</b> est réservée aux comptes <b>loueurs</b>. ${v.type_vendeur === 'particulier' ? 'Vous voulez louer vos articles ? Devenez loueur : votre boutique et vos annonces restent, le mode Location s’ouvre.' : 'Un compte professionnel garde son statut : écrivez à ilotech.contact@gmail.com pour louer.'} ${v.type_vendeur === 'particulier' ? '<button type="button" class="btn btn-sec btn-s" data-v="devenir-loueur">Devenir loueur</button>' : ''}</p>` : ''}
        <label>Titre<input name="titre" required minlength="3" maxlength="120" value="${esc(p ? p.titre : '')}"></label>
        <label>Grande catégorie<select id="catFam" name="categorie" required><option value="">Choisir…</option>${fams.map(fm => `<option value="${fm.code}" ${famDe === fm.code ? 'selected' : ''}>${esc(fm.icone ? fm.icone + ' ' : '')}${esc(fm.nom)}</option>`).join('')}</select></label>
        <label>Sous-catégorie<select id="catSous" name="rayon" required><option value="">Choisir une grande catégorie d’abord…</option></select></label>
        <div id="zAttr" hidden></div>
        <div class="ligne2"><label>Marque <span class="aide">(vide si sans marque)</span><input name="marque" maxlength="40" value="${esc(p ? p.marque || '' : '')}"></label><label><span id="lPrix">Prix (€)</span><input name="prix" type="number" min="1" max="20000" step="0.01" value="${p ? p.prix : ''}"></label></div>
        <div data-m="location" class="f" ${md === 'location' ? '' : 'hidden'}><div class="ligne3"><label>Prix par jour (€)<input name="prix_jour" type="number" min="1" max="2000" step="0.5" value="${p && p.prix_jour ? p.prix_jour : ''}"></label><label>Caution (€)<input name="caution" type="number" min="0" max="5000" step="1" value="${p && p.caution != null ? p.caution : 0}"></label><label>Jours min. / max.<span class="ligne-ds"><input name="location_min_jours" type="number" min="1" max="60" value="${p ? p.location_min_jours : 1}" style="width:50%"><input name="location_max_jours" type="number" min="1" max="90" value="${p ? p.location_max_jours : 30}" style="width:50%"></span></label></div><p class="petit muted" style="margin:0">La caution est affichée aux locataires et se règle entre vous, hors de l’application. La quantité de chaque taille = nombre d’exemplaires louables en même temps.</p></div>
        <p class="petit muted" data-m="enchere" ${md === 'enchere' ? '' : 'hidden'} style="margin:0">Enregistrez et publiez l’annonce, puis lancez l’enchère depuis l’onglet « Enchères » (prix de départ, pas minimum, durée). Le prix ci-dessus sera remplacé par le prix de départ.</p>
        <label id="lAuth" ${p && p.marque ? '' : 'hidden'} style="display:${p && p.marque ? 'flex' : 'none'};gap:8px;font-weight:700;background:var(--soleil-doux);padding:10px;border-radius:10px"><input type="checkbox" name="authentique" ${p && p.authentique ? 'checked' : ''} style="width:auto"> <span>Je déclare que ce produit est authentique (produit de marque).</span></label>
        <div class="ligne2"><label>Pour qui<select name="public_cible">${Object.entries(PUBLICS).map(([k, t]) => `<option value="${k}" ${p && p.public_cible === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label>État<select name="etat"><option value="neuf" ${p && p.etat === 'neuf' ? 'selected' : ''}>Neuf</option><option value="occasion" ${(p && p.etat === 'occasion') || (!p && part) ? 'selected' : ''}>Occasion</option></select></label></div>
        <label>Description<textarea name="description" maxlength="2000">${esc(p ? p.description : '')}</textarea></label>
        <div><b>Photos</b> <span class="aide">(au moins une pour publier, 8 au plus)</span><div class="photos-f" id="photosF">${photosHtml()}</div><label class="btn btn-sec btn-s" style="margin-top:8px;cursor:pointer">Ajouter une photo<input type="file" accept="image/*" id="phIn" hidden></label></div>
        <div><b>Vue 360°</b> <span class="aide">(facultatif : 6 à 36 photos prises en tournant autour de l’article, dans l’ordre)</span><div class="photos-f" id="p360F">${photos360Html()}</div><label class="btn btn-sec btn-s" style="margin-top:8px;cursor:pointer">Ajouter des images 360°<input type="file" accept="image/*" id="p360In" multiple hidden></label></div>
        <label>Vidéo <span class="aide">(facultatif : adresse https d’un fichier .mp4)</span><input name="video" type="url" maxlength="280" value="${esc(p ? p.video || '' : '')}" placeholder="https://…"></label>
        <div id="zVar"><b>Tailles, couleurs et stock</b><div class="var-l" id="varL">${(p && p.tk_variantes.length ? p.tk_variantes : [{}]).map(ligneVar).join('')}</div><button type="button" class="btn btn-sec btn-s" data-act="var-ajoute" style="margin-top:8px">+ Ajouter une taille ou une couleur</button></div>
        <details class="plus-options" ${p && (p.personnalisable || p.precommande) ? 'open' : ''}><summary>Personnalisation et précommande</summary><div class="f">
          <label class="f-liste" style="display:flex;gap:8px"><input type="checkbox" name="personnalisable" ${p && p.personnalisable ? 'checked' : ''} style="position:static;opacity:1;width:auto"> Article personnalisable (couleurs, broderie, gravure…)</label>
          <div data-m="perso" ${p && p.personnalisable ? '' : 'hidden'} class="f"><label>Délai de fabrication (jours)<input name="delai_perso_jours" type="number" min="1" max="90" value="${p && p.delai_perso_jours ? p.delai_perso_jours : ''}"></label><div id="optL" class="f">${((p && p.tk_perso_options) || []).sort((a, b) => a.ordre - b.ordre).map(ligneOpt).join('')}</div><button type="button" class="btn btn-sec btn-s" data-v="opt-ajoute">+ Ajouter une option</button>
            <p class="petit muted" style="margin:0">Une option = un choix payant (ex. « Broderie » / « Prénom brodé » / +8 € / texte libre). Le prix total est calculé par Karibazar.</p></div>
          <label class="f-liste" style="display:flex;gap:8px"><input type="checkbox" name="precommande" ${p && p.precommande ? 'checked' : ''} style="position:static;opacity:1;width:auto"> Précommande (article pas encore en main)</label><label>Date de disponibilité<input name="date_dispo" type="date" value="${p && p.date_dispo ? p.date_dispo : ''}"></label></div></details>
        <div class="actions-r"><button class="btn btn-sec" value="brouillon" ${p && p.statut === 'publie' ? 'hidden' : ''}>Enregistrer en brouillon</button><button class="btn btn-p" value="publie">${p && p.statut === 'publie' ? 'Enregistrer' : 'Publier'}</button></div></form>
      ${p && p.statut === 'publie' && p.mode === 'vente' ? `<section class="carte"><h2>Vente flash</h2><p class="petit muted">Un prix plus bas pendant une durée limitée (14 jours au plus). Le prix barré sera le plus bas des 30 derniers jours : Karibazar le calcule, vous ne le saisissez pas.</p>
        ${flashs.map(f => `<div class="total-l"><span>${eur(f.prix)} du ${esc(jourHeure(f.debut))} au ${esc(jourHeure(f.fin))}</span><button class="btn btn-sec btn-s" data-act="flash-ote" data-id="${f.id}">Annuler</button></div>`).join('')}
        <form class="f" id="fFlash" data-id="${p.id}"><div class="ligne3"><label>Prix flash (€)<input name="prix" type="number" min="1" step="0.01" required></label><label>Début<input name="debut" type="datetime-local" required></label><label>Fin<input name="fin" type="datetime-local" required></label></div><button class="btn btn-sec">Programmer</button></form></section>` : ''}</div>`);
    // grande catégorie → sous-catégorie (lot 7) ; l'univers de la sous-catégorie choisie décide des champs de l'annonce
    const fFam = document.querySelector('#catFam'), fSous = document.querySelector('#catSous');
    const remplirSous = (code, choisi) => {
      const l = rs.filter(x => x.parent === code);
      fSous.innerHTML = `<option value="">${l.length ? 'Choisir…' : 'Choisir une grande catégorie d’abord…'}</option>` + l.map(x => `<option value="${x.code}" ${x.code === choisi ? 'selected' : ''}>${esc(x.nom)}</option>`).join('');
    };
    const majAttr = () => {
      const zA = document.querySelector('#zAttr'), zV = document.querySelector('#zVar');
      if (!zA || !fSous) return;
      const u = TK.universDuRayon ? TK.universDuRayon(rs, fSous.value) : 'boutique';
      const html = TK.champsHtml ? TK.champsHtml(u, p ? p.attributs : null) : '';
      zA.innerHTML = html; zA.hidden = !html;
      if (zV) zV.hidden = !!html;
    };
    if (fFam && fSous) {
      remplirSous(famDe, p ? p.rayon : '');
      fFam.addEventListener('change', () => { remplirSous(fFam.value, ''); majAttr(); });
      fSous.addEventListener('change', majAttr);
    }
    majAttr();
  };

  // ---------------------------------------------------------------- enchères du vendeur
  const encheres = async v => {
    const [l, ps] = await Promise.all([rpc('tk_encheres_vendeur'), q(sb.from('tk_produits').select('id, titre, prix, tk_variantes(id, taille, couleur, stock)').eq('vendeur_id', v.id).eq('statut', 'publie').eq('mode', 'enchere'))]);
    const libres = ps.filter(p => !l.some(x => x.produit_id === p.id && x.enchere.statut === 'ouverte'));
    vue(`<div class="wrap tk"><h1>Mes enchères</h1>${menu('encheres')}
      ${libres.length ? `<section class="carte"><h2>Lancer une enchère</h2><form class="f" data-vform="enchere"><label>Article<select name="p" required>${libres.map(p => `<option value="${p.id}">${esc(p.titre)}</option>`).join('')}</select></label>
        <label>Taille et couleur<select name="va" required>${libres.flatMap(p => p.tk_variantes.filter(x => x.stock > 0).map(x => `<option value="${x.id}" data-p="${p.id}">${esc(p.titre)} : ${esc(x.taille)}, ${esc(x.couleur)} (${x.stock})</option>`)).join('')}</select></label>
        <div class="ligne3"><label>Prix de départ (€)<input name="depart" type="number" min="1" step="0.5" required value="20"></label><label>Pas minimum (€)<input name="pas" type="number" min="0.5" step="0.5" required value="2"></label><label>Durée<select name="duree"><option value="60">1 heure</option><option value="360">6 heures</option><option value="1440" selected>1 jour</option><option value="4320">3 jours</option><option value="10080">7 jours</option><option value="20160">14 jours</option></select></label></div>
        <button class="btn btn-p">Lancer l’enchère</button><p class="petit muted" style="margin:0">Une pièce est réservée pendant l’enchère. Une offre dans les 2 dernières minutes repousse la fin de 2 minutes. À la fin, le gagnant reçoit une commande à payer à la remise : vous la voyez dans « Commandes ».</p></form></section>`
        : `<div class="avert">Pour lancer une enchère : créez une annonce de type <b>Enchère</b>, publiez-la, puis revenez ici. <a href="#/vendeur/produit/nouveau?mode=enchere">Créer une annonce d’enchère</a></div>`}
      <section class="carte"><h2>Mes enchères</h2>${l.length ? l.map(x => { const e = x.enchere; return `<div class="ligne-ds" style="padding:8px 0;border-top:1px solid var(--ligne)"><span><a href="#/p/${x.produit_id}"><b>${esc(x.titre)}</b></a><br><small class="muted">${e.phase === 'en_cours' ? 'Fin ' + esc(jourHeure(e.fin)) : e.phase === 'programmee' ? 'Début ' + esc(jourHeure(e.debut)) : e.phase === 'annulee' ? 'Annulée' : 'Terminée'} · ${pluriel(e.nb_offres, 'offre', 'offres')} · ${eur(e.courant)}</small></span>
          ${e.statut === 'ouverte' && !e.nb_offres ? `<button class="btn btn-sec btn-s" data-v="enc-annule" data-id="${e.id}">Annuler</button>` : ''}</div>`; }).join('') : '<p class="muted" style="margin:0">Aucune enchère pour l’instant.</p>'}</section></div>`);
  };

  // ---------------------------------------------------------------- locations reçues
  const ST_LOC = { demandee: ['att', 'À traiter'], acceptee: ['info', 'Acceptée'], en_cours: ['info', 'En cours'], retournee: ['ok', 'Rendue'], refusee: ['ko', 'Refusée'], annulee: ['gris', 'Annulée'] };
  const locations = async v => {
    const l = await q(sb.from('tk_locations').select('*').eq('vendeur_id', v.id).order('created_at', { ascending: false }).limit(100));
    const mot = (x, st, lib) => `<details class="plus-options"><summary>${lib}…</summary><form class="f" data-vform="loc" data-id="${x.id}" data-st="${st}"><label>Motif (envoyé au locataire)<input name="motif" required minlength="5" maxlength="300"></label><button class="btn btn-sec">${lib}</button></form></details>`;
    vue(`<div class="wrap tk"><h1>Locations reçues</h1>${menu('locations')}${l.length ? `<div class="liste-c">${l.map(x => `<article class="carte"><div class="ligne" style="display:flex;justify-content:space-between;gap:10px"><b>n° ${x.numero} · ${esc(x.titre)}</b>${tag(ST_LOC[x.statut] || ['gris', x.statut])}</div>
      <span class="petit">Du ${esc(jourLong(x.debut))} au ${esc(jourLong(x.fin))} (${pluriel(x.jours, 'jour', 'jours')}) · ${esc(x.contact_nom)} · <a href="tel:${esc(x.contact_tel)}">${esc(x.contact_tel)}</a></span>${x.note ? `<span class="petit">💬 ${esc(x.note)}</span>` : ''}
      <div class="total-l"><span>Location</span><b>${eur(x.total)}</b></div><div class="total-l"><span>Caution à convenir (hors application)</span><span>${eur(x.caution)}</span></div>${x.fin < new Date().toISOString().slice(0, 10) && x.statut === 'en_cours' ? '<div class="avert avert-ko"><b>Retour en retard</b></div>' : ''}
      <div class="actions-r">${x.statut === 'demandee' ? `<button class="btn btn-p" data-v="loc-st" data-id="${x.id}" data-st="acceptee">Accepter</button>${mot(x, 'refusee', 'Refuser')}` : ''}${x.statut === 'acceptee' ? `<button class="btn btn-p" data-v="loc-st" data-id="${x.id}" data-st="en_cours">Article remis</button>${mot(x, 'annulee', 'Annuler')}` : ''}${x.statut === 'en_cours' ? `<button class="btn btn-p" data-v="loc-st" data-id="${x.id}" data-st="retournee">Article rendu</button>` : ''}</div></article>`).join('')}</div>`
      : '<div class="vide-etat"><span class="ico" aria-hidden="true">📅</span><h3>Aucune location</h3><p>Publiez une annonce de type Location : les demandes arrivent ici.</p><a class="btn btn-p" href="#/vendeur/produit/nouveau?mode=location">Créer une annonce à louer</a></div>'}</div>`);
  };

  // ---------------------------------------------------------------- collections
  const collections = async v => {
    const [cs, ps] = await Promise.all([q(sb.from('tk_collections').select('*').eq('vendeur_id', v.id).order('created_at', { ascending: false })), q(sb.from('tk_produits').select('id, titre').eq('vendeur_id', v.id).eq('statut', 'publie'))]);
    vue(`<div class="wrap tk"><h1>Collections</h1>${menu('collections')}<section class="carte"><h2>Nouvelle collection</h2>${ps.length ? `<form class="f" data-vform="collection"><label>Titre<input name="titre" required minlength="3" maxlength="60"></label><label>Description<input name="description" maxlength="400"></label>
      <label>Fin <span class="aide">(facultatif : collection à durée limitée)</span><input name="fin" type="datetime-local"></label><fieldset class="f-liste" style="border:0;padding:0"><legend>Articles (24 au plus)</legend>${ps.map(p => `<label><input type="checkbox" name="produits" value="${p.id}">${esc(p.titre)}</label>`).join('')}</fieldset><button class="btn btn-p">Créer la collection</button></form>` : '<p class="muted" style="margin:0">Publiez d’abord des articles.</p>'}</section>
      <section class="carte"><h2>Mes collections</h2>${cs.length ? cs.map(c => `<div class="ligne-ds" style="padding:8px 0;border-top:1px solid var(--ligne)"><span><a href="#/collection/${c.id}"><b>${esc(c.titre)}</b></a><br><small class="muted">${pluriel(c.produits.length, 'article', 'articles')}${c.fin ? ' · jusqu’au ' + esc(jourLong(c.fin)) : ''}${c.statut === 'masque' ? ' · masquée par la modération' : ''}</small></span><button class="btn btn-sec btn-s" data-v="coll-suppr" data-id="${c.id}">Supprimer</button></div>`).join('') : '<p class="muted" style="margin:0">Aucune collection.</p>'}</section></div>`);
  };
  // ---------------------------------------------------------------- demandes sur mesure
  const demandes = async v => {
    const l = (await rpc('tk_demandes_liste')).filter(x => !x.a_moi);
    vue(`<div class="wrap tk"><h1>Demandes sur mesure</h1>${menu('demandes')}${l.length ? l.map(x => `<article class="carte"><b>${esc(x.acheteur || 'Client')}</b> ${tag(x.statut === 'repondue' ? ['ok', 'Répondue'] : ['att', 'À traiter'])}${x.budget ? ` <span class="petit muted">budget ${eur(x.budget)}</span>` : ''}<p style="margin:4px 0">${esc(x.texte)}</p>
      ${x.statut === 'repondue' ? `<div class="avert"><b>Votre réponse :</b> ${esc(x.reponse)}${x.prix_propose ? ' · ' + eur(x.prix_propose) : ''}</div>` : `<form class="f" data-vform="repondre" data-id="${x.id}"><label>Votre réponse<textarea name="reponse" required minlength="5" maxlength="1000"></textarea></label><label>Prix proposé (€)<input name="prix" type="number" min="1" step="1"></label><button class="btn btn-p">Répondre</button></form>`}</article>`).join('') : '<div class="vide-etat"><span class="ico" aria-hidden="true">🧵</span><h3>Aucune demande</h3><p>Les demandes d’acheteurs arrivent ici. Les articles personnalisables s’activent dans la fiche produit.</p></div>'}</div>`);
  };
  // ---------------------------------------------------------------- boutique
  const boutique = async v => {
    const [ps, p7] = await Promise.all([q(sb.from('tk_produits').select('id, titre').eq('vendeur_id', v.id).eq('statut', 'publie')), TK.pret7()]);
    vue(`<div class="wrap tk"><h1>Ma boutique</h1>${menu('boutique')}${p7 && v.type_vendeur === 'particulier' ? `<section class="carte"><h2>🔑 Louer vos articles</h2><p style="margin:0 0 8px">Vous voulez proposer vos articles à la location (robes, matériel, véhicules…) ? Devenez loueur : votre boutique garde son nom et ses annonces, et le mode « Location » s’ouvre dans vos annonces.</p><button class="btn btn-p" data-v="devenir-loueur">Devenir loueur</button></section>` : ''}<section class="carte"><h2>Identité (non modifiable ici)</h2><p style="margin:0">${esc(v.nom)} · ${tagVendeur(v.type_vendeur)}<br>${v.siret ? 'SIRET ' + esc(v.siret) + '<br>' : ''}${esc(v.adresse || '')} ${esc(v.commune)}, ${esc(v.territoire)}</p>
      <p class="petit muted" style="margin:0">Pour changer le nom, le SIRET ou l’adresse, écrivez à ilotech.contact@gmail.com : la modération revérifie.</p></section>
      <form class="f carte" id="fBout2"><label>Présentation<textarea name="description" maxlength="800">${esc(v.description)}</textarea></label>
        <div class="ligne2"><div><b>Logo</b><div class="photos-f" id="logoF">${v.logo ? `<span class="ph"${fond(v.logo)}></span>` : ''}</div><label class="btn btn-sec btn-s" style="margin-top:8px;cursor:pointer">Choisir un logo<input type="file" accept="image/*" id="logoIn2" hidden></label><input type="hidden" name="logo" value="${esc(v.logo || '')}"></div>
          <div><b>Bannière</b><div class="photos-f" id="banF">${v.banniere ? `<span class="ph" style="width:140px"${fond(v.banniere)}></span>` : ''}</div><label class="btn btn-sec btn-s" style="margin-top:8px;cursor:pointer">Choisir une bannière<input type="file" accept="image/*" id="banIn" hidden></label><input type="hidden" name="banniere" value="${esc(v.banniere || '')}"></div></div>
        <div class="ligne2"><label>Couleur de la boutique<input name="couleur" type="color" value="${esc(v.couleur || '#C2410C')}"></label><label>Instagram <span class="aide">(sans @)</span><input name="instagram" maxlength="30" value="${esc(v.instagram || '')}"></label></div>
        <fieldset class="f-liste" style="border:0;padding:0"><legend>Coups de cœur (4 au plus)</legend>${ps.map(p => `<label><input type="checkbox" name="vedettes" value="${p.id}" ${(v.vedettes || []).includes(p.id) ? 'checked' : ''}>${esc(p.titre)}</label>`).join('') || '<span class="muted">Publiez des articles pour les mettre en avant.</span>'}</fieldset>
        <label>Téléphone<input name="telephone" type="tel" pattern="[0-9 +.]{6,20}" value="${esc(v.telephone || '')}"></label>
        <fieldset class="f-liste" style="border:0;padding:0"><label><input type="checkbox" name="retrait_ok" ${v.retrait_ok ? 'checked' : ''}>Retrait chez moi</label><label><input type="checkbox" name="livraison_ok" ${v.livraison_ok ? 'checked' : ''}>Livraison</label></fieldset>
        <div class="ligne2"><label>Frais de livraison (€)<input name="frais_livraison" type="number" min="0" max="100" step="0.5" value="${v.frais_livraison}"></label><label>Offerte dès (€) <span class="aide">(vide : jamais)</span><input name="livraison_gratuite_des" type="number" min="1" step="1" value="${v.livraison_gratuite_des || ''}"></label></div>
        <label>Politique de retour<textarea name="politique_retour" maxlength="600">${esc(v.politique_retour)}</textarea></label><button class="btn btn-p">Enregistrer</button></form></div>`);
  };

  // ---------------------------------------------------------------- actions
  const V = {
    'ph360-ote'(b) { f360.splice(Number(b.dataset.k), 1); $('#p360F').innerHTML = photos360Html(); },
    'opt-ote'(b) { b.closest('.opt-l').remove(); },
    'opt-ajoute'() { $('#optL').insertAdjacentHTML('beforeend', ligneOpt()); },
    tout(b) { document.querySelectorAll('[data-lot]').forEach(x => { x.checked = b.checked; }); },
    async lot(b) { const ids = [...document.querySelectorAll('[data-lot]:checked')].map(x => x.value); if (!ids.length) return toast('Cochez d’abord des produits.', true); let n = 0; for (const id of ids) { try { await rpc('tk_produit_statut', { p: id, st: b.dataset.st }); n++; } catch (e) { toast(erreur(e), true); } } toast(pluriel(n, 'produit mis à jour', 'produits mis à jour') + '.'); rendre(); },
    async boost(b) { try { await rpc('tk_boost_demander', { p: b.dataset.id }); toast('Demande envoyée : la modération l’examine. Paiement en ligne à venir ; la mention « Sponsorisé » sera affichée.'); rendre(); } catch (e) { toast(erreur(e), true); } },
    async 'enc-annule'(b) { try { await rpc('tk_enchere_annuler', { e: b.dataset.id }); toast('Enchère annulée.'); rendre(); } catch (e) { toast(erreur(e), true); } },
    async 'loc-st'(b) { await occupe(b, async () => { try { await rpc('tk_location_statut', { loc: b.dataset.id, nouveau: b.dataset.st, motif_l: null }); toast('Étape enregistrée.'); rendre(); } catch (e) { toast(erreur(e), true); } }); },
    async 'devenir-loueur'() { try { await rpc('tk_devenir_loueur'); toast('C’est fait : vous êtes loueur. Le mode Location est ouvert dans vos annonces.'); rendre(); } catch (e) { toast(erreur(e), true); } },
    async 'coll-suppr'(b) { try { await rpc('tk_collection_supprimer', { c: b.dataset.id }); rendre(); } catch (e) { toast(erreur(e), true); } },
    async 'export-prod'() { const l = await q(sb.from('tk_produits').select('titre, marque, mode, prix, statut, rayon, tk_variantes(taille, couleur, stock)').eq('vendeur_id', moi.id)); csv('tropik-produits.csv', [['Titre', 'Marque', 'Mode', 'Prix', 'Statut', 'Rayon', 'Taille', 'Couleur', 'Stock'], ...l.flatMap(p => (p.tk_variantes.length ? p.tk_variantes : [{}]).map(x => [p.titre, p.marque, p.mode, p.prix, p.statut, p.rayon, x.taille, x.couleur, x.stock]))]); },
    async 'export-cmd'() { const l = await q(sb.from('tk_commandes').select('numero, created_at, statut, origine, sous_total, frais, remise, total, tk_lignes(titre, qte)').eq('vendeur_id', moi.id).order('created_at')); csv('tropik-ventes.csv', [['Numéro', 'Date', 'Statut', 'Origine', 'Articles', 'Livraison', 'Réduction financée par Karibazar', 'Total', 'Détail'], ...l.map(c => [c.numero, c.created_at.slice(0, 10), c.statut, c.origine, c.sous_total, c.frais, c.remise, c.total, c.tk_lignes.map(x => x.qte + ' × ' + x.titre).join(' ; ')])]); }
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b && V[b.dataset.v]) { if (b.tagName !== 'INPUT') e.preventDefault(); V[b.dataset.v](b); } });
  document.addEventListener('change', async e => {
    const t = e.target;
    if (t.matches('#fAnn [name=mode]')) { const m = t.value; document.querySelectorAll('#fAnn [data-m=location]').forEach(x => { x.hidden = m !== 'location'; }); document.querySelectorAll('#fAnn [data-m=enchere]').forEach(x => { x.hidden = m !== 'enchere'; }); $('#lPrix').textContent = m === 'enchere' ? 'Prix de départ indicatif (€)' : 'Prix (€)'; }
    else if (t.matches('#fAnn [name=personnalisable]')) { document.querySelector('#fAnn [data-m=perso]').hidden = !t.checked; if (t.checked && !$('#optL .opt-l')) V['opt-ajoute'](); }
    else if (t.id === 'p360In' && t.files.length) { try { for (const f of [...t.files]) { if (f360.length >= 36) { toast('36 images au plus.', true); break; } f360.push(await envoyerPhoto(f)); } $('#p360F').innerHTML = photos360Html(); } catch (x) { toast(erreur(x), true); } t.value = ''; }
    else if (t.id === 'logoIn2' && t.files[0]) { try { const c = await envoyerPhoto(t.files[0]); $('#fBout2 [name=logo]').value = c; $('#logoF').innerHTML = `<span class="ph"${fond(c)}></span>`; } catch (x) { toast(erreur(x), true); } t.value = ''; }
    else if (t.id === 'banIn' && t.files[0]) { try { const c = await envoyerPhoto(t.files[0]); $('#fBout2 [name=banniere]').value = c; $('#banF').innerHTML = `<span class="ph" style="width:140px"${fond(c)}></span>`; } catch (x) { toast(erreur(x), true); } t.value = ''; }
    else if (t.matches('[data-vform=enchere] [name=va]')) { /* la taille choisie fixe l'article */ }
  });
  document.addEventListener('input', e => { if (e.target.name === 'marque' && e.target.closest('#fAnn')) { const l = $('#lAuth'), a = e.target.value.trim() !== ''; l.hidden = !a; l.style.display = a ? 'flex' : 'none'; } });
  document.addEventListener('submit', async e => {
    const f = e.target; if (f.id !== 'fAnn' && f.id !== 'fBout2' && !f.dataset.vform) return; e.preventDefault();
    const btn = e.submitter; if (btn) btn.disabled = true; const d = Object.fromEntries(new FormData(f));
    try {
      if (f.id === 'fAnn') {
        const st = btn ? btn.value : 'brouillon';
        const uRay = TK.universDuRayon ? TK.universDuRayon(rsForm, d.rayon) : 'boutique', contactU = uRay === 'automobile' || uRay === 'immobilier';
        const variantes = contactU ? [] : [...f.querySelectorAll('#varL .ligne')].map(l => ({ id: l.dataset.var || null, taille: l.querySelector('[name=taille]').value.trim(), couleur: l.querySelector('[name=couleur]').value, stock: Number(l.querySelector('[name=stock]').value) })).filter(x => x.taille);
        const options = d.personnalisable ? [...f.querySelectorAll('#optL .opt-l')].map(l => ({ groupe: l.querySelector('[name=o_groupe]').value, libelle: l.querySelector('[name=o_libelle]').value, supplement: Number(l.querySelector('[name=o_sup]').value || 0), texte_libre: l.querySelector('[name=o_txt]').checked, couleur: l.querySelector('[name=o_col]').value })).filter(o => o.groupe && o.libelle) : [];
        const prix = d.mode === 'location' ? Number(d.prix_jour) : Number(d.prix);
        await rpc('tk_annonce_enregistrer', { d: { id: TK.formP.id, statut: st, mode: d.mode, titre: d.titre, rayon: d.rayon, marque: d.marque, prix, prix_jour: d.prix_jour || null, caution: d.caution || 0, location_min_jours: d.location_min_jours, location_max_jours: d.location_max_jours, authentique: !!d.authentique, public_cible: d.public_cible, etat: d.etat, description: d.description,
          photos: TK.formP.photos, photos360: f360, video: d.video, personnalisable: contactU ? false : !!d.personnalisable, delai_perso_jours: d.delai_perso_jours || null, options: contactU ? [] : options, precommande: !!d.precommande, date_dispo: d.date_dispo || null, variantes, attributs: TK.lireChamps ? TK.lireChamps(f) : {} } });
        toast(st === 'publie' ? 'Annonce publiée.' : 'Brouillon enregistré.'); aller(d.mode === 'enchere' && st === 'publie' ? '#/vendeur/encheres' : '#/vendeur/produits');
      } else if (f.id === 'fBout2') {
        await rpc('tk_maj_boutique', { d: { description: d.description, logo: d.logo, telephone: d.telephone, retrait_ok: !!d.retrait_ok, livraison_ok: !!d.livraison_ok, frais_livraison: Number(d.frais_livraison || 0), livraison_gratuite_des: d.livraison_gratuite_des || '', politique_retour: d.politique_retour } });
        await rpc('tk_maj_boutique2', { d: { banniere: d.banniere, couleur: d.couleur, instagram: d.instagram, vedettes: [...f.querySelectorAll('[name=vedettes]:checked')].map(x => x.value) } }); toast('Boutique mise à jour.'); rendre();
      } else if (f.dataset.vform === 'enchere') { await rpc('tk_enchere_creer', { p: d.p, va: d.va, depart: Number(d.depart), pas: Number(d.pas), duree_min: Number(d.duree) }); toast('Enchère lancée.'); rendre(); }
      else if (f.dataset.vform === 'loc') { await rpc('tk_location_statut', { loc: f.dataset.id, nouveau: f.dataset.st, motif_l: d.motif }); toast('Enregistré.'); rendre(); }
      else if (f.dataset.vform === 'collection') { await rpc('tk_collection_enregistrer', { d: { titre: d.titre, description: d.description, fin: d.fin ? new Date(d.fin).toISOString() : null, produits: [...f.querySelectorAll('[name=produits]:checked')].map(x => x.value) } }); toast('Collection créée.'); rendre(); }
      else if (f.dataset.vform === 'repondre') { await rpc('tk_demande_repondre', { d: f.dataset.id, reponse_d: d.reponse, prix_d: d.prix ? Number(d.prix) : null }); toast('Réponse envoyée.'); rendre(); }
    } catch (err) { toast(erreur(err), true); } finally { if (btn && btn.isConnected) btn.disabled = false; }
  });
  // l'enchère choisit son article d'après la taille : on garde le produit cohérent
  document.addEventListener('change', e => { const t = e.target; if (t.matches('[data-vform=enchere] [name=va]')) { const o = t.selectedOptions[0], s = t.form.p; if (o && s) s.value = o.dataset.p; } });
  Object.assign(APP.pages, { vendeur: pageVendeur });
})();
