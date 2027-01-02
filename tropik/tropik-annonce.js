/* Karibazar — « Déposer une annonce » (20/12/2026) : petite annonce entre particuliers, vérifiée avant publication.
   Écrit dans la file de validation du réseau (commun/reseau2.sql : rs_annonce_deposer, rs_mes_annonces). Toutes les règles (titre, prix, commune,
   arnaques, liens, numéros, quota) sont contrôlées par la base ; ici on ne fait que les afficher. Aucun prix calculé dans le navigateur.
   Tarifs (commun/reseau3.sql) : après le dépôt, écran « Faites-la voir plus » ; page « Faire de la pub » (#/pub). On enregistre une demande ; les prix viennent
   de rs_offres_publiques, tels quels. Paiement par carte (commun/business.sql, fonction reseau-paiement) : bouton visible seulement si la base dit « payable ».
   Photos : compressées par envoyerPhoto (base.js) puis rangées dans le bucket « photos », dossier <uid>/. Noms globaux : tous préfixés « ann ». */
'use strict';
(() => {
  const TK = APP.tk;
  if (!TK) return;
  const { rpc, ouverte, fond } = TK;
  const annCats = [['vehicule', 'Véhicule'], ['immobilier', 'Immobilier'], ['electronique', 'Électronique'], ['maison', 'Maison et jardin'], ['mode', 'Mode'], ['emploi', 'Emploi'], ['services', 'Services'], ['animaux', 'Animaux'], ['loisirs', 'Loisirs'], ['autre', 'Autre']];
  const annEtats = [['neuf', 'Neuf'], ['comme_neuf', 'Comme neuf'], ['bon_etat', 'Bon état'], ['usage', 'Usagé'], ['a_reparer', 'À réparer']];
  const annStatuts = { a_valider: ['att', 'À valider'], validee: ['ok', 'Validée'], epinglee: ['ok', 'Validée'], refusee: ['ko', 'Refusée'], expiree: ['gris', 'Expirée'], vendue: ['info', 'Vendue'] };
  let annPhotos = [], annRecue = false, annApres = null;   // annApres = { id, titre } : annonce à mettre en avant (écran des offres)
  const annOpt = l => l.map(([k, t]) => `<option value="${k}">${esc(t)}</option>`).join('');
  const annPhotosHtml = () => annPhotos.map((x, k) => `<span class="ph"${fond(x)}><button type="button" data-act="ann-ote" data-k="${k}" aria-label="Retirer la photo ${k + 1}">✕</button></span>`).join('');
  const annPrix = a => a.prix == null ? '' : Number(a.prix).toLocaleString('fr-FR') + ' ' + (a.devise === 'EUR' || !a.devise ? '€' : esc(a.devise));
  const annListe = l => l.length ? l.map(a => `<div class="lig-p"><span class="im" style="width:48px;height:48px;border-radius:10px;background:var(--doux-fond) center/cover no-repeat"${fond((a.photos || [])[0])}></span>
      <span style="min-width:0"><b style="overflow-wrap:anywhere">${esc(a.titre)}</b><br>${tag(annStatuts[a.statut] || ['gris', a.statut])} <span class="petit muted">${annPrix(a)} · ${esc(a.commune)} · ${new Date(a.cree_le).toLocaleDateString('fr-FR')}</span>
      ${a.statut === 'refusee' && a.motif_refus ? `<br><span class="petit">Motif : ${esc(a.motif_refus)}</span>` : ''}
      ${a.statut === 'validee' || a.statut === 'epinglee' ? `<br><button type="button" class="btn btn-sec btn-s" data-act="ann-booster" data-id="${esc(a.id)}">Booster</button>` : ''}</span></div>`).join('')
    : '<p class="muted petit">Vous n’avez encore déposé aucune annonce.</p>';
  const annDemStatuts = { recue: ['att', 'Demande reçue'], a_payer: ['info', 'À payer'], payee: ['ok', 'Payée'], annulee: ['gris', 'Annulée'] };
  const annOffrePrix = o => Number(o.prix) === 0 ? 'Gratuit' : annPrix(o) + (o.unite === '/mois' ? ' /mois' : '');
  // compte rendu honnête : nombre de passages réels dans les chaînes (rs_diffusions), jamais une estimation de vues
  const annPassages = c => { if (c.statut !== 'payee' || !c.prevus) return ''; const n = Math.min(Number(c.passages) || 0, c.prevus);
    return `<span class="annPassages" style="display:block;margin-top:6px"><span class="petit">${n ? `Passée <b>${n} fois sur ${c.prevus}</b> dans nos chaînes` : `Premier passage à venir, <b>${c.prevus}</b> prévu${c.prevus > 1 ? 's' : ''}`}${c.dernier ? ', la dernière le ' + new Date(c.dernier).toLocaleDateString('fr-FR') : ''}</span>
      <span aria-hidden="true" style="display:block;height:8px;border-radius:4px;background:var(--doux-fond);overflow:hidden;margin-top:4px;max-width:260px"><span style="display:block;height:100%;width:${Math.round(n / c.prevus * 100)}%;background:var(--p, #0a7d5a)"></span></span></span>`; };
  const annDemandes = l => l.length ? l.map(c => `<div class="lig-p" style="grid-template-columns:minmax(0,1fr)"><span style="min-width:0"><b>${esc(c.nom)}</b> · ${annPrix({ prix: c.montant, devise: c.devise })}${c.unite === '/mois' ? ' /mois' : ''}<br>
      ${tag(annDemStatuts[c.statut] || ['gris', c.statut])} <span class="petit muted">${new Date(c.cree_le).toLocaleDateString('fr-FR')}${c.annonce_titre ? ' · ' + esc(c.annonce_titre) : ''}</span>${annPassages(c)}
      ${c.payable ? `<br><button type="button" class="btn btn-p btn-s" data-act="ann-payer" data-id="${esc(c.id)}" style="margin-top:8px">Payer par carte</button>` : ''}</span></div>`).join('')
    : '<p class="muted petit">Aucune demande pour le moment.</p>';
  const annMessageDemande = 'Demande reçue : IloTech vous contacte pour le paiement. Rien n’est prélevé automatiquement.';

  // écran « Faites-la voir plus » : offres vendeur, « Rester en gratuit » mis en avant
  const annEcranOffres = async () => {
    const [offres, dem] = await Promise.all([rpc('rs_offres_publiques', { p_cible: 'vendeur' }).catch(() => []), rpc('rs_mes_commandes').catch(() => [])]);
    const gratuite = offres.find(o => o.code === 'gratuite'), payantes = offres.filter(o => o.code !== 'gratuite');
    vue(`<div class="wrap tk"><h1>Faites-la voir plus</h1>
      ${annRecue ? '<div class="bandeau-b" id="annRecue" role="status"><b>Annonce reçue, elle sera vérifiée avant publication.</b></div>' : ''}
      <p class="muted">Votre annonce « <b>${esc(annApres.titre)}</b> » est prête. Vous pouvez la mettre en avant, ou la laisser en gratuit.</p>
      <section class="carte" id="annGratuit" style="border:2px solid var(--p, #0a7d5a)"><h2>Rester en gratuit</h2>
        <p>${esc(gratuite ? gratuite.description : 'Annonce simple, vérifiée avant publication.')}</p>
        <button type="button" class="btn btn-p" data-act="ann-gratuit">Rester en gratuit</button></section>
      <div id="annOffres" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin-top:12px">${payantes.map(o => `<section class="carte" data-offre="${esc(o.code)}" style="margin:0"><h3 style="margin-top:0">${esc(o.nom)}</h3>
        <p><b class="annPrixOffre">${annOffrePrix(o)}</b></p><p class="petit muted">${esc(o.description)}</p>
        <button type="button" class="btn btn-sec" data-act="ann-choisir" data-offre="${esc(o.code)}">Choisir</button></section>`).join('') || '<p class="muted petit">Aucune offre pour le moment.</p>'}</div>
      <p class="petit muted">Choisir n’engage à rien : vous payez ensuite, et rien n’est prélevé automatiquement.</p>
      <section class="carte" id="annDem"><h2>Mes demandes</h2>${annDemandes(dem || [])}</section></div>`);
  };

  // 22/12 : territoire de l'annonce (code du registre rs_territoires) ; par défaut celui choisi dans la recherche, sinon la Martinique.
  // Dépôt : seulement les territoires dont on a la liste des communes (la base refuse une commune hors liste).
  const ANN_TERR_DEPOT = { Martinique: 'MQ', Guadeloupe: 'GP', Guyane: 'GF', 'Saint-Martin': 'MF', 'Saint-Barthélemy': 'BL', 'La Réunion': 'RE', Mayotte: 'YT' };
  const ANN_TERR_PUB = { ...ANN_TERR_DEPOT, 'Hexagone et Corse': 'FR' };
  const annTerrDefaut = (l = ANN_TERR_DEPOT) => { const t = TK.terr(); return l[t] ? t : 'Martinique'; };
  const annCommunes = t => (typeof COMMUNES === 'object' && COMMUNES[t]) || [];
  const annOptCommunes = l => `<option value="">Choisir…</option>${l.map(c => `<option>${esc(c)}</option>`).join('')}`;
  document.addEventListener('change', e => { if (e.target.id === 'annTerr') { const c = $('#annCommune'); if (c) c.innerHTML = annOptCommunes(annCommunes(e.target.value)); } });

  APP.pages.annonce = ouverte(async () => {
    if (annApres && moi) return annEcranOffres();
    if (!moi) return vue(`<div class="wrap tk"><div class="vide-etat"><span class="ico" aria-hidden="true">📣</span><h3>Déposer une annonce</h3><p>Connectez-vous avec votre compte pour déposer une annonce. C’est gratuit, et le même compte sert pour acheter et vendre.</p><a class="btn btn-p" data-ann="connexion" href="#/connexion?retour=${encodeURIComponent('#/annonce')}">Se connecter</a><a class="btn btn-sec" href="#/inscription">Créer un compte</a></div></div>`);
    const mes = await rpc('rs_mes_annonces').catch(() => null);
    const terrA = annTerrDefaut(), communes = annCommunes(terrA);
    annPhotos = [];
    vue(`<div class="wrap tk"><h1>Déposer une annonce</h1>
      ${annRecue ? '<div class="bandeau-b" id="annRecue" role="status"><b>Annonce reçue, elle sera vérifiée avant publication.</b> Vous voyez son état dans « Mes annonces » ci-dessous.</div>' : ''}
      <p class="muted">Gratuit. Chaque annonce est lue par la modération avant d’être publiée. Pas de numéro de téléphone dans le texte : les acheteurs vous contactent par Karibazar.</p>
      <form class="f carte" id="fAnn">
        <label>Titre<input name="titre" required minlength="5" maxlength="120" autocomplete="off"></label>
        <label>Prix (€)<input name="prix" type="number" inputmode="decimal" min="0.01" max="999999" step="0.01" required></label>
        <div class="ligne2"><label>Territoire<select name="territoire" id="annTerr" required>${Object.keys(ANN_TERR_DEPOT).map(t => `<option ${t === terrA ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
          <label>Commune<select name="commune" id="annCommune" required>${annOptCommunes(communes)}</select></label></div>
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
      <li><span>Aucun numéro de téléphone ni lien extérieur dans l’annonce : le contact passe par Karibazar.</span></li>
      <li><span>Des photos de l’objet réellement proposé, un prix juste et une commune exacte.</span></li>
      <li><span>Chaque annonce est vérifiée avant publication ; elle peut être refusée avec un motif. Au plus 5 dépôts par 24 heures.</span></li></ul></section>
      <p><a class="btn btn-p" href="#/annonce">Déposer une annonce</a></p></div>`);
  });

  // « Nos chaînes WhatsApp » (#/chaines, 21/12) : liens d'abonnement lus dans la base (rs_chaines_publiques, sans compte) ; seuls les liens
  // https://whatsapp.com/channel/… sont affichés (contrôle en base ET ici).
  const annLienOk = u => /^https:\/\/(www\.)?whatsapp\.com\/channel\/[A-Za-z0-9]+$/.test(String(u || ''));
  APP.pages.chaines = ouverte(async () => {
    vue(`<div class="wrap tk"><h1>Nos chaînes WhatsApp</h1><p class="petit">Chargement…</p></div>`);
    const l = await rpc('rs_chaines_publiques').catch(() => null);
    const lignes = (Array.isArray(l) ? l : []).map(t => {
      const b = [annLienOk(t.actu) ? `<a class="btn btn-p" href="${esc(t.actu)}" target="_blank" rel="noopener">Actu ${esc(t.nom)}</a>` : '',
                 annLienOk(t.annonces) ? `<a class="btn btn-sec" href="${esc(t.annonces)}" target="_blank" rel="noopener">Annonces ${esc(t.nom)}</a>` : ''].filter(Boolean).join(' ');
      return b ? `<section class="carte"><h2>${esc(t.nom)}</h2><p>${b}</p></section>` : '';
    }).join('');
    vue(`<div class="wrap tk"><h1>Nos chaînes WhatsApp</h1>
      <p>Gratuites, sans inscription : appuyez sur une chaîne puis sur « S’abonner » dans WhatsApp. Votre numéro reste invisible des autres abonnés.</p>
      <p class="petit">Actu : météo du matin, routes, coupures, alertes, l’essentiel du jour à 18 h, avec la source de chaque info. Annonces : les petites annonces vérifiées de Karibazar.</p>
      ${lignes || '<section class="carte"><p>Les chaînes arrivent bientôt.</p></section>'}
      <p><a class="btn btn-sec" href="#/annonce">Déposer une annonce</a></p></div>`);
  });

  // « Faire de la pub » (#/pub) : offres annonceur, formulaire, aperçu étiqueté « Publicité », puis « Mes demandes »
  // numéro fixe d'IloTech (robot jour et nuit), jamais un mobile personnel
  const PUB_WA = 'https://wa.me/596596783881?text=' + encodeURIComponent('Bonjour, je voudrais faire de la publicité dans le journal Actu. Mon activité : ');
  const annAujourdhui = () => new Date().toLocaleDateString('sv-SE');
  APP.pages.pub = ouverte(async () => {
    const [offres, dem] = await Promise.all([rpc('rs_offres_publiques', { p_cible: 'annonceur' }).catch(() => []), moi ? rpc('rs_mes_commandes').catch(() => null) : null]);
    const cartes = offres.map((o, k) => `<label class="carte" style="margin:0;cursor:pointer;display:block"><input type="radio" name="offre" value="${esc(o.code)}" required${k === 0 ? ' checked' : ''} style="width:auto">
      <b>${esc(o.nom)}</b><br><b class="annPrixOffre">${annOffrePrix(o)}</b><br><span class="petit muted">${esc(o.description)}</span></label>`).join('');
    const retour = param().paiement;   // « Mes demandes » passe en premier dès qu'il y en a une : c'est là qu'on paie et qu'on suit
    const mesDem = moi ? `<section class="carte" id="pubDem"><h2>Mes demandes</h2>${dem ? annDemandes(dem) : '<p class="muted petit">La liste n’est pas disponible pour le moment.</p>'}</section>` : '';
    vue(`<div class="wrap tk"><h1>Faire de la pub</h1>
      ${retour === 'ok' ? '<div class="bandeau-b" id="pubRetour" role="status"><b>Merci, votre paiement est parti.</b> Votre demande passe à « Payée » dès que la banque confirme, en général en moins d’une minute.</div>' : retour === 'annule' ? '<div class="bandeau-b" id="pubRetour" role="status"><b>Paiement non terminé, rien n’a été prélevé.</b> Vous pouvez reprendre depuis « Mes demandes ».</div>' : ''}
      ${dem && dem.length ? mesDem + '<h2>Nouvelle publicité</h2>' : ''}
      <p class="muted">Faites connaître votre entreprise sur Karibazar, dans nos chaînes Actu et Karibazar et dans le journal vidéo Actu. Chaque publicité est étiquetée « Publicité » en première ligne et lue avant diffusion. Vous payez seulement après notre accord.</p>
      <p class="petit muted" id="pubAudience">Nos chaînes sont récentes : demandez-nous combien de personnes les suivent aujourd’hui avant de payer. Après la diffusion, vous voyez ici combien de fois votre publicité est passée.</p>
      ${!offres.length ? '<p class="muted">Les offres ne sont pas disponibles pour le moment.</p>' : !moi ? `<div class="carte"><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px">${offres.map(o => `<div class="carte" style="margin:0"><b>${esc(o.nom)}</b><br><b class="annPrixOffre">${annOffrePrix(o)}</b><br><span class="petit muted">${esc(o.description)}</span></div>`).join('')}</div>
        <p>Le plus simple : dites-nous votre activité et votre commune sur WhatsApp.</p><p><a class="btn btn-p" id="pubWa" href="${PUB_WA}" target="_blank" rel="noopener">Écrire sur WhatsApp</a></p>
        <p class="petit muted">Ou faites votre demande en ligne, avec un compte gratuit :</p><a class="btn btn-sec" href="#/connexion?retour=${encodeURIComponent('#/pub')}">Se connecter</a> <a class="btn btn-sec" href="#/inscription">Créer un compte</a></div>`
      : `<form class="f carte" id="fPub"><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px">${cartes}</div>
        <label>Nom de l’entreprise<input name="entreprise" required minlength="2" maxlength="100" autocomplete="organization"></label>
        <label>Texte de la publicité <span class="aide">(600 caractères au plus, sans téléphone ni lien hors ilo-tech.com)</span><textarea name="texte" id="pubTexte" required minlength="10" maxlength="600"></textarea></label>
        <div class="carte" style="margin:0" aria-live="polite"><span class="petit muted">Aperçu</span><div id="pubApercu"><b>Publicité</b><br><span id="pubApercuTexte" style="overflow-wrap:anywhere;white-space:pre-wrap"></span></div></div>
        <div class="ligne2"><label>Territoire<select name="territoire" required>${Object.entries(ANN_TERR_PUB).map(([t, c]) => `<option value="${c}" ${t === annTerrDefaut(ANN_TERR_PUB) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
          <label>Date de début souhaitée<input name="debut" type="date" required min="${annAujourdhui()}" value="${annAujourdhui()}"></label></div>
        <button class="btn btn-p" id="pubEnvoi">Envoyer la demande</button></form>`}
      ${dem && dem.length ? '' : mesDem}</div>`);
  });

  document.addEventListener('input', e => { if (e.target.id === 'pubTexte') { const a = $('#pubApercuTexte'); if (a) a.textContent = e.target.value; } });
  document.addEventListener('click', async e => {
    const pay = e.target.closest('[data-act="ann-payer"]');
    if (pay) {   // la page de paiement est celle de Stripe ; le montant vient de la base, pas d'ici
      e.preventDefault(); pay.disabled = true; pay.textContent = 'Ouverture du paiement…';
      try {
        const { data, error } = await sb.functions.invoke('reseau-paiement/payer', { body: { commande: pay.dataset.id } });
        const d = error ? await error.context?.json?.().catch(() => null) : data;
        if (!/^https:\/\/([a-z0-9-]+\.)*stripe\.com\//.test(String(d?.url || ''))) throw new Error(d?.erreur || 'Le paiement ne répond pas, réessayez dans un instant');
        location.assign(d.url); return;
      } catch (x) { toast(x.message, true); }
      if (pay.isConnected) { pay.disabled = false; pay.textContent = 'Payer par carte'; } return;
    }
    const g = e.target.closest('[data-act="ann-gratuit"],[data-act="ann-booster"],[data-act="ann-choisir"]');
    if (g) {
      e.preventDefault();
      if (g.dataset.act === 'ann-gratuit') { annApres = null; annRecue = true; return rendre(); }
      if (g.dataset.act === 'ann-booster') {
        const c = g.closest('.lig-p'), t = c && c.querySelector('b'); annApres = { id: g.dataset.id, titre: t ? t.textContent : '' }; annRecue = false; return rendre();
      }
      if (!annApres) return;
      g.disabled = true;
      try { await rpc('rs_commande_demander', { p: { offre: g.dataset.offre, annonce_id: annApres.id } }); toast(annMessageDemande); annApres = { ...annApres, fait: true }; $('#annOffres').insertAdjacentHTML('beforebegin', `<div class="bandeau-b" id="annDemandeRecue" role="status"><b>${esc(annMessageDemande)}</b></div>`); const dem = await rpc('rs_mes_commandes').catch(() => null); if (dem && dem.some(c => c.payable && c.annonce_id === annApres.id)) $('#annDemandeRecue').innerHTML = '<b>Demande reçue : vous pouvez payer par carte ci-dessous.</b> Rien n’est prélevé automatiquement.'; if (dem) $('#annDem').innerHTML = '<h2>Mes demandes</h2>' + annDemandes(dem); }
      catch (x) { toast(erreur(x), true); }
      if (g.isConnected) g.disabled = false; return;
    }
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
    const f = e.target;
    if (f.id === 'fPub') {
      e.preventDefault(); const b = $('#pubEnvoi'); if (b) b.disabled = true;
      try {
        const d = Object.fromEntries(new FormData(f));
        await rpc('rs_commande_demander', { p: { offre: d.offre, entreprise: d.entreprise, texte: d.texte, territoire: d.territoire, debut: d.debut } });
        toast(annMessageDemande); rendre();
      } catch (x) { toast(erreur(x), true); }
      if (b && b.isConnected) b.disabled = false; return;
    }
    if (f.id !== 'fAnn') return;
    const b = $('#annEnvoi'); if (b) b.disabled = true;
    try {
      const d = Object.fromEntries(new FormData(f));
      const id = await rpc('rs_annonce_deposer', { p: { titre: d.titre, prix: d.prix, commune: d.commune, territoire: ANN_TERR_DEPOT[d.territoire] || 'MQ', categorie: d.categorie, etat: d.etat, description: d.description || '', photos: annPhotos } });
      annRecue = true; annApres = id ? { id, titre: d.titre } : null; toast('Annonce reçue, elle sera vérifiée avant publication.'); rendre();
    } catch (x) { toast(erreur(x), true); }
    if (b && b.isConnected) b.disabled = false;
  });
})();
