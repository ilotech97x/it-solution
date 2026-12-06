/* La Kay Nou : services à domicile et accompagnement non médical en Martinique (IloTech).
   Même compte que Woolib, EventPass, Sousou et Kaz An Nou. Les 9 services sont fixes (dans ce fichier) ;
   les demandes vivent dans la base (lakaynou/lakaynou.sql : fonctions lakaynou_*) ; ce fichier les affiche.
   Base commune : commun/base.js. Tout est dans une fonction : aucun nom global en plus de APP. */
'use strict';

const APP = {
  nom: 'La Kay Nou', titre: 'La Kay Nou — services à domicile et accompagnement non médical en Martinique',
  accueilConnecte: '#/', apresInscription: '#/', pourTel: 'que les prestataires puissent vous joindre',
  texteConnexion: 'Un seul compte pour La Kay Nou, Woolib, EventPass, Sousou et Kaz An Nou.',
  sansInscription: false,
  menu: () => [], pages: {}, racines: ['#/', '#/maison', '#/personnes', '#/espace'],
  enteteRail: () => '<a class="rail-logo" href="#/maison" aria-label="La Kay Nou, accueil">La Kay Nou</a>',
  menuBas: () => [['#/maison', APP.icones().maison, 'Maison'], ['#/personnes', APP.icones().coeur, 'Personnes'],
    ['#/espace', APP.icones().espace, 'Espace'],
    [moi ? '#/compte' : '#/connexion', APP.icones().compte, moi ? 'Profil' : 'Connexion']],
  ongletDe: h => {
    const p = h.split('?')[0];
    if (p === '#/maison') return '#/maison';
    if (p === '#/personnes') return '#/personnes';
    if (p === '#/espace') return '#/espace';
    if (/^#\/(compte|connexion|inscription)/.test(p)) return moi ? '#/compte' : '#/connexion';
    return '#/maison';
  },
  parent: () => '#/maison'
};

(() => {
  const svg = d => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const IC = {
    maison: svg('M3 10.5L12 3l9 7.5V21H3zM9.5 21v-6h5v6'),
    espace: svg('M9 4h6v3H9zM7 5H5v16h14V5h-2M9 12h6M9 16h4'),
    compte: svg('M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0'),
    cloche: svg('M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 21h4'),
    retour: svg('M15 6l-6 6 6 6'),
    coeur: svg('M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z'),
    croix: svg('M6 6l12 12M18 6L6 18'), coche: svg('M5 12l4 4 10-10')
  };
  APP.icones = () => IC;

  APP.quitter = h => {
    const a = document.getElementById('app'); if (a) a.oninput = a.onsubmit = a.onclick = a.onchange = null;
    document.body.dataset.page = h.split('?')[0].split('/')[1] || 'accueil';   // pied de page et écosystème seulement sur l'accueil
  };

  // les 9 services fixes (mêmes noms, catégories et prix que l'appli d'origine)
  const SERVICES = [
    ['Ménage régulier', 'POU KAZ LA', 'Entretien courant du logement', 25],
    ['Grand nettoyage', 'POU KAZ LA', 'Nettoyage approfondi', 35],
    ['Repassage', 'POU KAZ LA', 'Collecte ou intervention à domicile', 22],
    ['Jardinage', 'POU KAZ LA', 'Entretien courant des espaces verts', 30],
    ['Petit bricolage', 'POU KAZ LA', 'Petites réparations non réglementées', 32],
    ['Lavage auto', 'POU KAZ LA', 'Nettoyage intérieur et extérieur', 28],
    ['Nettoyage de vitres', 'POU KAZ LA', 'Fenêtres, baies et miroirs', 28],
    ['Débarras et tri', 'POU KAZ LA', 'Tri, rangement, mise aux encombrants', 30],
    ['Visite de compagnie', 'POU MOUN AN', 'Présence, discussion et lien social', 20],
    ['Accompagnement rendez-vous', 'POU MOUN AN', 'Accompagnement non médical', 24],
    ['Aide aux courses', 'POU MOUN AN', 'Courses et livraison de proximité', 18],
    ['Préparation de repas', 'POU MOUN AN', 'Repas simples préparés à domicile', 22],
    ['Aide aux démarches simples', 'POU MOUN AN', 'Papiers, courrier, prise de rendez-vous', 20],
    ['Promenade / sortie', 'POU MOUN AN', 'Marche accompagnée, sortie de proximité', 18]
  ];
  const STATUTS = ['Nouvelle demande', 'À confirmer', 'Acceptée', 'En cours', 'Terminée', 'Annulée'];
  const COULEUR_STATUT = { 'Nouvelle demande': 'att', 'À confirmer': 'att', 'Acceptée': 'info', 'En cours': 'info', 'Terminée': 'ok', 'Annulée': 'ko' };
  const statutTag = s => tag([COULEUR_STATUT[s] || 'gris', s]);
  const optsStatut = cur => STATUTS.map(s => `<option ${s === cur ? 'selected' : ''}>${esc(s)}</option>`).join('');
  const jour = d => { try { return fmt(d + 'T12:00:00', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (x) { return d; } };
  const prix = n => `À partir de ${n} €`;

  // interrupteur : tant que la base n'a pas lakaynou.sql, « ouverture prochaine »
  let dispo = null;
  const ouvert = () => dispo || (dispo = Promise.resolve(sb.rpc('lakaynou_version')).then(r => !r.error, () => false));
  const prochainement = () => vue(`<div class="wrap lkn"><div class="vide-etat"><span class="ico">${IC.maison}</span><h3>Ouverture prochaine</h3><p class="muted">La Kay Nou, les services à domicile et l’accompagnement non médical, ouvre très bientôt.</p></div></div>`);

  // ---------------------------------------------------------------- accueil : services par catégorie + formulaire de demande
  const NOTICE = `<div class="notice" role="note"><b>Important :</b> La Kay Nou est une plateforme de mise en relation et de coordination. Les services ne comprennent pas les soins médicaux, les actes infirmiers ni les actes réglementés. Les tarifs affichés sont indicatifs et ne constituent pas un devis.</div>`;
  // une icône par service (les 9 noms sont ceux de SERVICES ; aucun service ajouté)
  const ICONES_SERVICE = { 'Ménage régulier': '🧹', 'Grand nettoyage': '🧽', 'Repassage': '👕', 'Jardinage': '🌿', 'Petit bricolage': '🔧', 'Lavage auto': '🚗',
    'Nettoyage de vitres': '🪟', 'Débarras et tri': '📦',
    'Visite de compagnie': '☕', 'Accompagnement rendez-vous': '🤝', 'Aide aux courses': '🛒', 'Préparation de repas': '🍲', 'Aide aux démarches simples': '📄', 'Promenade / sortie': '🚶' };
  const carteService = s => {
    const vert = s[1] === 'POU MOUN AN';
    return `<article class="svc ${vert ? 'svc-moun' : 'svc-kaz'}">
      <div class="svc-haut"><span class="svc-ico" aria-hidden="true">${ICONES_SERVICE[s[0]] || '✨'}</span><span class="pill ${vert ? 'vert' : ''}">${esc(s[1])}</span></div>
      <h3>${esc(s[0])}</h3><p class="muted">${esc(s[2])}</p><div class="prix">${prix(s[3])} <small>/ heure indicative</small></div>
      ${moi ? `<button class="btn btn-p btn-s" data-demander="${esc(s[0])}">Demander ce service</button>`
        : `<a class="btn btn-sec btn-s" href="#/connexion?retour=${encodeURIComponent(location.hash || '#/maison')}">Se connecter pour réserver</a>`}</article>`;
  };

  function demander(service) {
    if (!exigeCompte()) return;
    const s = SERVICES.find(x => x[0] === service) || ['', '', '', ''];
    const d = document.createElement('dialog');
    d.className = 'feuille'; d.setAttribute('aria-label', 'Demander ' + service);
    d.innerHTML = `<button type="button" class="btn-icone ui-fermer" data-fermer aria-label="Fermer">✕</button>
      <h2>Demander « ${esc(service)} »</h2><p class="muted petit" style="margin-top:-6px">${esc(s[2])} · ${prix(s[3])}</p>
      <form class="f" id="fDem" style="margin-top:14px">
        <label>Adresse d’intervention<input name="address" required maxlength="200" placeholder="Ex. 12 rue des Fleurs, Fort-de-France" autocomplete="street-address"></label>
        <label>Date souhaitée<input type="date" name="preferred_date" required min="${new Date().toISOString().slice(0, 10)}"></label>
        <label>Précisions <span class="aide">(facultatif : horaires, accès, étage…)</span><textarea name="details" maxlength="2000" placeholder="Horaires souhaités, particularités du logement…"></textarea></label>
        <p class="mention">Plateforme de mise en relation : ce service ne comprend ni soin médical ni acte réglementé.</p>
        <button class="btn btn-p btn-g">Envoyer ma demande</button>
      </form>`;
    document.body.appendChild(d);
    d.addEventListener('close', () => d.remove());
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-fermer]')) d.close(); });
    d.showModal();
    d.querySelector('form').addEventListener('submit', async e => {
      e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)), b = e.target.querySelector('button'); b.disabled = true;
      try {
        await q(sb.rpc('lakaynou_creer_demande', { service_s: service, address_s: f.address.trim(), date_s: f.preferred_date, details_s: f.details.trim() || null }));
        d.close(); toast('Demande envoyée. Elle apparaît dans votre espace.'); aller('#/espace');
      } catch (err) { toast(erreur(err), true); b.disabled = false; }
    });
  }

  // la racine (« #/ ») mène à l'univers maison ; les deux univers sont désormais deux pages séparées
  function accueil() { rediriger('#/maison'); }

  async function pageUnivers(cat) {
    if (!await ouvert()) return prochainement();
    const moun = cat === 'POU MOUN AN';
    const liste = SERVICES.filter(s => s[1] === cat);
    const t = moun
      ? { titre: 'Pour les personnes', phrase: 'Visite de compagnie, aide aux courses, préparation de repas, aide aux démarches et promenade : une présence de proximité pour un proche.', ico: '❤️', cls: 'hero-moun' }
      : { titre: 'Pour la maison', phrase: 'Ménage, repassage, jardinage, petit bricolage, vitres, débarras et lavage auto : votre logement entre de bonnes mains.', ico: '🏠', cls: 'hero-maison' };
    vue(`<div class="wrap lkn">
      <section class="hero-lkn hero-univ ${t.cls}">
        <p class="eyebrow">${esc(cat)}</p>
        <h1><span class="hero-ico" aria-hidden="true">${t.ico}</span> ${esc(t.titre)}</h1>
        <p class="chapo">${esc(t.phrase)}</p>
      </section>
      <section class="svc-section"><div class="svc-tete"><h2>Nos services ${moun ? 'aux personnes' : 'à domicile'}</h2><p class="muted">${liste.length} service${liste.length > 1 ? 's' : ''} · tarifs indicatifs à l’heure.</p></div><div class="svc-grille">${liste.map(carteService).join('')}</div></section>
      ${NOTICE}
      <section class="panneau presta-appel"><h2>Vous proposez des services à domicile ?</h2><p class="muted" style="margin:0 0 10px">La Kay Nou réunit les demandes des particuliers et les prestataires de proximité. Pour devenir prestataire, écrivez-nous :</p>
        <a class="btn btn-wa" href="${wa(WA, 'Bonjour IloTech, je propose des services à domicile et je voudrais devenir prestataire La Kay Nou.')}" target="_blank" rel="noopener">Contacter IloTech sur WhatsApp</a></section>
      </div>`);
    $('#app').onclick = ev => {
      const b = ev.target.closest('[data-demander]'); if (b) return demander(b.dataset.demander);
    };
  }

  // ---------------------------------------------------------------- cartes de demandes et gestion (espace)
  const carteDemande = d => `<article class="demande">
    <div class="demande-tete"><b>${esc(d.service)}</b> ${statutTag(d.status)}</div>
    <div class="muted petit">${esc(d.categorie)} · souhaité le ${esc(jour(d.preferred_date))}</div>
    <div>📍 ${esc(d.address)}</div>${d.details ? `<p class="muted" style="margin:4px 0 0">${esc(d.details)}</p>` : ''}
    ${d.provider ? `<div class="muted petit" style="margin-top:4px">Prestataire : ${esc(d.provider)}</div>` : ''}</article>`;
  const carteOuverte = d => `<article class="demande">
    <div class="demande-tete"><b>${esc(d.service)}</b> ${statutTag(d.status)}</div>
    <div class="muted petit">${esc(d.categorie)} · souhaité le ${esc(jour(d.preferred_date))}</div>
    <div>📍 ${esc(d.address)}</div>${d.details ? `<p class="muted" style="margin:4px 0 0">${esc(d.details)}</p>` : ''}
    <div class="muted petit" style="margin-top:4px">Client : ${esc(d.client || '—')}</div>
    <button class="btn btn-p btn-s" data-prendre="${esc(d.id)}">Prendre cette demande</button></article>`;
  const carteGeree = d => `<article class="demande">
    <div class="demande-tete"><b>${esc(d.service)}</b> ${statutTag(d.status)}</div>
    <div class="muted petit">${esc(d.categorie)} · souhaité le ${esc(jour(d.preferred_date))}${d.client ? ' · client : ' + esc(d.client) : ''}${d.provider ? ' · prestataire : ' + esc(d.provider) : ''}</div>
    <div>📍 ${esc(d.address)}</div>${d.details ? `<p class="muted" style="margin:4px 0 0">${esc(d.details)}</p>` : ''}
    <form class="statut-f" data-stat="${esc(d.id)}"><label class="sr" for="st-${esc(d.id)}">Statut</label><select name="status" id="st-${esc(d.id)}" aria-label="Statut">${optsStatut(d.status)}</select><button class="btn btn-s btn-p">OK</button></form></article>`;

  const brancherGestion = () => {
    $('#app').onclick = async ev => {
      const p = ev.target.closest('[data-prendre]'); if (!p) return;
      if (!confirm('Prendre cette demande en charge ? Le client sera prévenu.')) return;
      try { await q(sb.rpc('lakaynou_prendre_demande', { did: p.dataset.prendre })); toast('Demande prise en charge.'); rendre(); }
      catch (x) { toast(erreur(x), true); }
    };
    $('#app').onsubmit = async e => {
      const f = e.target.closest('[data-stat]'); if (!f) return;
      e.preventDefault(); const b = f.querySelector('button'); b.disabled = true;
      try { await q(sb.rpc('lakaynou_changer_statut', { did: f.dataset.stat, statut_s: f.status.value })); toast('Statut mis à jour.'); rendre(); }
      catch (x) { toast(erreur(x), true); b.disabled = false; }
    };
  };

  async function espaceClient() {
    attente(); const l = await q(sb.rpc('lakaynou_mes_demandes'));
    vue(`<div class="wrap lkn"><h1>Mes demandes</h1>
      ${l.length ? `<div class="liste-d">${l.map(carteDemande).join('')}</div>`
      : `<div class="vide-etat"><span class="ico">${IC.maison}</span><h3>Aucune demande</h3><p class="muted">Quand vous demandez un service, vous le suivez ici : nouvelle demande, à confirmer, acceptée, en cours, terminée.</p><a class="btn btn-p" href="#/maison">Voir les services</a></div>`}
      <a class="btn btn-sec btn-plein" href="#/maison">Demander un service</a></div>`);
  }

  async function espacePrestataire() {
    attente(); const r = await q(sb.rpc('lakaynou_demandes_prestataire'));
    vue(`<div class="wrap lkn"><h1>Espace prestataire</h1>
      <h2>Demandes ouvertes</h2>
      ${r.ouvertes.length ? `<div class="liste-d">${r.ouvertes.map(carteOuverte).join('')}</div>` : '<div class="vide-mini"><b>Aucune demande ouverte</b><span>Les nouvelles demandes apparaîtront ici.</span></div>'}
      <h2 style="margin-top:10px">Mes interventions</h2>
      ${r.miennes.length ? `<div class="liste-d">${r.miennes.map(carteGeree).join('')}</div>` : '<div class="vide-mini"><b>Aucune intervention en cours</b><span>Prenez une demande ouverte pour commencer.</span></div>'}
      </div>`);
    brancherGestion();
  }

  async function espaceAdmin() {
    attente(); const l = await q(sb.rpc('lakaynou_toutes_demandes'));
    vue(`<div class="wrap lkn"><h1>Toutes les demandes</h1>
      ${l.length ? `<div class="liste-d">${l.map(carteGeree).join('')}</div>` : '<div class="vide-etat"><h3>Aucune demande</h3></div>'}
      </div>`);
    brancherGestion();
  }

  async function espace() {
    if (!exigeCompte()) return;
    if (!await ouvert()) return prochainement();
    const role = profil?.role;
    if (role === 'admin') return espaceAdmin();
    if (role === 'prestataire') return espacePrestataire();
    return espaceClient();
  }

  // ---------------------------------------------------------------- profil
  const ROLE_LIB = { client: 'Client', prestataire: 'Prestataire', proprietaire: 'Propriétaire', admin: 'Administrateur' };
  async function compte() {
    if (!moi) return aller('#/connexion');
    const nom = ((profil?.prenom || '') + ' ' + (profil?.nom || '')).trim();
    vue(`<div class="wrap lkn"><h1>Profil</h1>
      <section class="panneau"><div class="profil-l"><span class="pastille" aria-hidden="true">${esc((nom[0] || '?').toUpperCase())}</span>
        <div><b>${esc(nom || 'Mon compte')}</b><br><span class="muted petit">${esc(moi.email || '')}</span><br>
        <span class="tag gris" style="margin-top:6px">${esc(ROLE_LIB[profil?.role] || 'Client')}</span></div></div>
        <p class="petit muted" style="margin:12px 0 0">Votre compte est le même pour La Kay Nou, Woolib, EventPass, Sousou et Kaz An Nou : nom, téléphone et mot de passe se changent dans le compte commun.</p>
        <a class="btn btn-sec btn-plein" href="https://ilo-tech.com/pass/#/compte">Gérer mon compte commun</a></section>
      <section class="panneau"><h2>Mes données (RGPD)</h2><p class="muted petit" style="margin:0 0 10px">Téléchargez tout ce que La Kay Nou garde sur vous (vos demandes).</p>
        <button class="btn btn-sec" id="export">Télécharger mes données</button></section>
      <section class="panneau"><ul class="menu-liens"><li><a href="cgu.html">Conditions d’utilisation <span aria-hidden="true">›</span></a></li><li><a href="confidentialite.html">Confidentialité <span aria-hidden="true">›</span></a></li></ul></section>
      <a class="btn btn-sec btn-plein" href="#/deconnexion">Se déconnecter</a></div>`);
    $('#app').onclick = async ev => {
      if (!ev.target.closest('#export')) return;
      try { const d = await q(sb.rpc('lakaynou_mes_donnees')), u = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' })), a = document.createElement('a');
        a.href = u; a.download = 'lakaynou-mes-donnees.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); toast('Fichier téléchargé.'); }
      catch (x) { toast(erreur(x), true); }
    };
  }

  Object.assign(APP.pages, { '': accueil, maison: () => pageUnivers('POU KAZ LA'), personnes: () => pageUnivers('POU MOUN AN'), espace, compte });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  demarrer();
})();
