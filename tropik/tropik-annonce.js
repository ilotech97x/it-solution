/* Tropik — « Déposer une annonce » (20/12/2026) : petite annonce entre particuliers, vérifiée avant publication.
   Écrit dans la file de validation du réseau (commun/reseau2.sql : rs_annonce_deposer, rs_mes_annonces). Toutes les règles (titre, prix, commune,
   arnaques, liens, numéros, quota) sont contrôlées par la base ; ici on ne fait que les afficher. Aucun prix calculé dans le navigateur.
   Photos : compressées par envoyerPhoto (base.js) puis rangées dans le bucket « photos », dossier <uid>/. Noms globaux : tous préfixés « ann ». */
'use strict';
(() => {
  const TK = APP.tk;
  if (!TK) return;
  const { rpc, ouverte, fond } = TK;
  const annCats = [['vehicule', 'Véhicule'], ['immobilier', 'Immobilier'], ['electronique', 'Électronique'], ['maison', 'Maison et jardin'], ['mode', 'Mode'], ['emploi', 'Emploi'], ['services', 'Services'], ['animaux', 'Animaux'], ['loisirs', 'Loisirs'], ['autre', 'Autre']];
  const annEtats = [['neuf', 'Neuf'], ['comme_neuf', 'Comme neuf'], ['bon_etat', 'Bon état'], ['usage', 'Usagé'], ['a_reparer', 'À réparer']];
  const annStatuts = { a_valider: ['att', 'À valider'], validee: ['ok', 'Validée'], epinglee: ['ok', 'Validée'], refusee: ['ko', 'Refusée'], expiree: ['gris', 'Expirée'], vendue: ['info', 'Vendue'] };
  let annPhotos = [], annRecue = false;
  const annOpt = l => l.map(([k, t]) => `<option value="${k}">${esc(t)}</option>`).join('');
  const annPhotosHtml = () => annPhotos.map((x, k) => `<span class="ph"${fond(x)}><button type="button" data-act="ann-ote" data-k="${k}" aria-label="Retirer la photo ${k + 1}">✕</button></span>`).join('');
  const annPrix = a => a.prix == null ? '' : Number(a.prix).toLocaleString('fr-FR') + ' ' + (a.devise === 'EUR' || !a.devise ? '€' : esc(a.devise));
  const annListe = l => l.length ? l.map(a => `<div class="lig-p"><span class="im" style="width:48px;height:48px;border-radius:10px;background:var(--doux-fond) center/cover no-repeat"${fond((a.photos || [])[0])}></span>
      <span style="min-width:0"><b style="overflow-wrap:anywhere">${esc(a.titre)}</b><br>${tag(annStatuts[a.statut] || ['gris', a.statut])} <span class="petit muted">${annPrix(a)} · ${esc(a.commune)} · ${new Date(a.cree_le).toLocaleDateString('fr-FR')}</span>
      ${a.statut === 'refusee' && a.motif_refus ? `<br><span class="petit">Motif : ${esc(a.motif_refus)}</span>` : ''}</span></div>`).join('')
    : '<p class="muted petit">Vous n’avez encore déposé aucune annonce.</p>';

  APP.pages.annonce = ouverte(async () => {
    if (!moi) return vue(`<div class="wrap tk"><div class="vide-etat"><span class="ico" aria-hidden="true">📣</span><h3>Déposer une annonce</h3><p>Connectez-vous avec votre compte pour déposer une annonce. C’est gratuit, et le même compte sert pour acheter et vendre.</p><a class="btn btn-p" data-ann="connexion" href="#/connexion?retour=${encodeURIComponent('#/annonce')}">Se connecter</a><a class="btn btn-sec" href="#/inscription">Créer un compte</a></div></div>`);
    const mes = await rpc('rs_mes_annonces').catch(() => null);
    const communes = (typeof COMMUNES === 'object' && COMMUNES.Martinique) || [];
    annPhotos = [];
    vue(`<div class="wrap tk"><h1>Déposer une annonce</h1>
      ${annRecue ? '<div class="bandeau-b" id="annRecue" role="status"><b>Annonce reçue, elle sera vérifiée avant publication.</b> Vous voyez son état dans « Mes annonces » ci-dessous.</div>' : ''}
      <p class="muted">Gratuit. Chaque annonce est lue par la modération avant d’être publiée. Pas de numéro de téléphone dans le texte : les acheteurs vous contactent par Tropik.</p>
      <form class="f carte" id="fAnn">
        <label>Titre<input name="titre" required minlength="5" maxlength="120" autocomplete="off"></label>
        <div class="ligne2"><label>Prix (€)<input name="prix" type="number" inputmode="decimal" min="0.01" max="999999" step="0.01" required></label>
          <label>Commune<select name="commune" required><option value="">Choisir…</option>${communes.map(c => `<option>${esc(c)}</option>`).join('')}</select></label></div>
        <div class="ligne2"><label>Catégorie<select name="categorie" required><option value="">Choisir…</option>${annOpt(annCats)}</select></label>
          <label>État<select name="etat" required><option value="">Choisir…</option>${annOpt(annEtats)}</select></label></div>
        <label>Description <span class="aide">(2 000 caractères au plus)</span><textarea name="description" maxlength="2000"></textarea></label>
        <div><b>Photos</b> <span class="aide">(1 à 6)</span><div class="photos-f" id="annPhotosF"></div>
          <label class="btn btn-sec btn-s" style="margin-top:8px;cursor:pointer">Ajouter des photos<input type="file" accept="image/*" id="annIn" multiple hidden></label></div>
        <label style="display:flex;gap:8px;font-weight:600"><input type="checkbox" name="regles" required style="width:auto"> <span>J’accepte <a href="#/annonce-regles">les règles</a> : pas d’arnaque, pas d’objet interdit, pas de numéro de téléphone, annonce vérifiée avant publication.</span></label>
        <button class="btn btn-p" id="annEnvoi">Envoyer l’annonce</button></form>
      <section class="carte" id="annMes"><h2>Mes annonces</h2>${mes ? annListe(mes) : '<p class="muted petit">La liste n’est pas disponible pour le moment.</p>'}</section></div>`);
    annRecue = false;
  });

  APP.pages['annonce-regles'] = ouverte(async () => {
    vue(`<div class="wrap tk"><h1>Règles des annonces</h1><section class="carte"><ul class="garanties">
      <li><span>Aucune arnaque : pas de paiement d’avance, de mandat cash, de Western Union, de PCS ni de Transcash.</span></li>
      <li><span>Aucun objet interdit : armes, drogues, contrefaçons et tout ce que la loi interdit de vendre.</span></li>
      <li><span>Aucun numéro de téléphone ni lien extérieur dans l’annonce : le contact passe par Tropik.</span></li>
      <li><span>Des photos de l’objet réellement proposé, un prix juste et une commune exacte.</span></li>
      <li><span>Chaque annonce est vérifiée avant publication ; elle peut être refusée avec un motif. Au plus 5 dépôts par 24 heures.</span></li></ul></section>
      <p><a class="btn btn-p" href="#/annonce">Déposer une annonce</a></p></div>`);
  });

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act="ann-ote"]'); if (!b) return;
    e.preventDefault(); annPhotos.splice(Number(b.dataset.k), 1); $('#annPhotosF').innerHTML = annPhotosHtml();
  });
  document.addEventListener('change', async e => {
    const t = e.target; if (t.id !== 'annIn') return;
    for (const f of [...t.files]) {
      if (annPhotos.length >= 6) { toast('6 photos au plus.', true); break; }
      try { annPhotos.push(await envoyerPhoto(f)); } catch (x) { toast(erreur(x), true); }
    }
    $('#annPhotosF').innerHTML = annPhotosHtml(); t.value = '';
  });
  document.addEventListener('submit', async e => {
    const f = e.target; if (f.id !== 'fAnn') return;
    const b = $('#annEnvoi'); if (b) b.disabled = true;
    try {
      const d = Object.fromEntries(new FormData(f));
      await rpc('rs_annonce_deposer', { p: { titre: d.titre, prix: d.prix, commune: d.commune, categorie: d.categorie, etat: d.etat, description: d.description || '', photos: annPhotos } });
      annRecue = true; toast('Annonce reçue, elle sera vérifiée avant publication.'); rendre();
    } catch (x) { toast(erreur(x), true); }
    if (b && b.isConnected) b.disabled = false;
  });
})();
