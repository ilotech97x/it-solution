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
  // ce qui est compris et la durée minimale de chaque service (tarifs indicatifs ci-dessus, confirmés avant l'intervention)
  const DETAILS = {
    'Ménage régulier': ['Sols, cuisine, salle de bain, poussière', 2], 'Grand nettoyage': ['Fond de placards, plinthes, électroménager, vitres intérieures', 3],
    'Repassage': ['Linge repassé, plié ou sur cintre', 2], 'Jardinage': ['Tonte, taille, désherbage, ramassage des déchets verts', 2],
    'Petit bricolage': ['Montage de meuble, étagère, petite fixation', 1], 'Lavage auto': ['Intérieur aspiré, extérieur lavé, vitres', 1],
    'Nettoyage de vitres': ['Fenêtres, baies vitrées, miroirs, encadrements', 2], 'Débarras et tri': ['Tri, rangement, sacs prêts pour les encombrants', 2],
    'Visite de compagnie': ['Discussion, jeux, lecture, petite promenade', 1], 'Accompagnement rendez-vous': ['Trajet et présence au rendez-vous (sans soin)', 2],
    'Aide aux courses': ['Liste faite ensemble, courses rangées à la maison', 1], 'Préparation de repas': ['Repas simples, vaisselle faite après', 2],
    'Aide aux démarches simples': ['Courrier, formulaires, prise de rendez-vous', 1], 'Promenade / sortie': ['Marche accompagnée près de chez soi', 1]
  };
  const ENDPOINT = 'https://script.google.com/macros/s/AKfycbx6NsIGVdNgkN7TdYYP6R_Y6Ds2gr9fXp8PZOz-lIF632DDhaFFuZICs7cDB9VawkrJ/exec';   // moteur Google d'IloTech (même que data.js)
  const VILLES = (typeof TERRITOIRES !== 'undefined' && TERRITOIRES.Martinique && TERRITOIRES.Martinique.villes) || [];
  const maCommune = () => { try { return localStorage.getItem('lknCommune') || ''; } catch (x) { return ''; } };
  // vignettes : illustrations Open Peeps (CC0), une par service ; toute la carte ouvre la réservation (bouton étiré sur le titre)
  const VIGNETTES = { 'Ménage régulier': 'menage', 'Grand nettoyage': 'grand-nettoyage', 'Repassage': 'repassage', 'Jardinage': 'jardinage', 'Petit bricolage': 'bricolage',
    'Lavage auto': 'lavage-auto', 'Nettoyage de vitres': 'vitres', 'Débarras et tri': 'debarras', 'Visite de compagnie': 'compagnie', 'Accompagnement rendez-vous': 'accompagnement',
    'Aide aux courses': 'courses', 'Préparation de repas': 'repas', 'Aide aux démarches simples': 'demarches', 'Promenade / sortie': 'promenade' };
  const carteService = s => {
    const vert = s[1] === 'POU MOUN AN', d = DETAILS[s[0]] || ['', 1], v = VIGNETTES[s[0]];
    return `<article class="svc ${vert ? 'svc-moun' : 'svc-kaz'}">
      <span class="svc-vis">${v ? `<img src="img/svc-${v}-s.webp" srcset="img/svc-${v}-s.webp 240w, img/svc-${v}.webp 480w" sizes="(min-width:1024px) 230px, 45vw" alt="" width="480" height="300" loading="lazy">` : ''}<span class="svc-ico" aria-hidden="true">${ICONES_SERVICE[s[0]] || '✨'}</span></span>
      <div class="svc-corps"><h3><button type="button" class="svc-lien" data-demander="${esc(s[0])}" aria-label="Réserver : ${esc(s[0])}, ${d[1] > 1 ? `${d[1]} h minimum, soit dès ${d[1] * s[3]} €` : `dès 1 h, soit ${s[3]} €`}">${esc(s[0])}</button></h3>
      <p class="muted svc-desc">${esc(d[0] || s[2])}</p>
      <p class="prix">${s[3]} € <small>de l’heure</small></p>
      <p class="svc-ex">${d[1] > 1 ? `${d[1]} h min., dès ${d[1] * s[3]} €` : `Dès 1 h, soit ${s[3]} €`}</p></div></article>`;
  };

  // Réserver : jour, moment, durée, commune ; avec un compte → la demande va dans l'espace ;
  // sans compte → nom et téléphone, envoi au moteur Google d'IloTech (tableau + email), WhatsApp si l'envoi échoue.
  function demander(service) {
    const s = SERVICES.find(x => x[0] === service) || ['', '', '', 0], det = DETAILS[service] || ['', 1], minH = det[1];
    const demain = new Date(Date.now() + 86400000).toISOString().slice(0, 10), ouvertLe = Date.now();
    const d = document.createElement('dialog');
    d.className = 'feuille'; d.setAttribute('aria-label', 'Réserver ' + service);
    d.innerHTML = `<button type="button" class="btn-icone ui-fermer" data-fermer aria-label="Fermer">✕</button>
      <h2>Réserver « ${esc(service)} »</h2><p class="muted petit" style="margin-top:-6px">${esc(det[0] || s[2])}</p>
      <form class="f" id="fDem" style="margin-top:14px">
        <label>Commune<input name="commune" required list="lknVilles" value="${esc(maCommune())}" autocomplete="address-level2" placeholder="Ex. Le Lamentin"></label>
        <datalist id="lknVilles">${VILLES.map(v => `<option value="${esc(v)}">`).join('')}</datalist>
        <label>Adresse <span class="aide">(${moi ? 'obligatoire' : 'facultatif, on vous la demandera au téléphone'})</span><input name="address" ${moi ? 'required' : ''} maxlength="200" placeholder="Ex. 12 rue des Fleurs" autocomplete="street-address"></label>
        <div class="lkn-2"><label>Jour souhaité<input type="date" name="preferred_date" required min="${demain}" value="${demain}"></label>
          <label>Moment<select name="moment"><option>Matin</option><option>Après-midi</option><option>Peu importe</option></select></label></div>
        <label>Durée<select name="heures">${[0, 1, 2, 3].map(i => minH + i).map(h => `<option value="${h}">${h} h</option>`).join('')}</select></label>
        <p class="lkn-estim" id="lknEstim"></p>
        ${moi ? '' : `<div class="lkn-2"><label>Nom et prénom<input name="name" required maxlength="80" autocomplete="name"></label>
          <label>Téléphone<input name="phone" required type="tel" inputmode="tel" maxlength="20" autocomplete="tel"></label></div>
          <label class="check"><input type="checkbox" name="consent" required> <span>J’accepte qu’IloTech utilise ces informations pour traiter ma demande et me rappeler (<a href="confidentialite.html" target="_blank" rel="noopener">confidentialité</a>).</span></label>`}
        <label>Précisions <span class="aide">(facultatif : accès, étage, animaux…)</span><textarea name="details" maxlength="2000"></textarea></label>
        <div class="sr" aria-hidden="true"><input name="website" tabindex="-1" autocomplete="off"></div>
        <p class="mention">Prix indicatif confirmé avant l’intervention, rien à payer maintenant. Aucun soin médical ni acte réglementé.</p>
        <p class="lkn-err" role="alert"></p>
        <button class="btn btn-p btn-g">Envoyer ma demande</button>
        ${moi ? '' : `<p class="petit muted" style="text-align:center;margin:8px 0 0">Déjà un compte ? <a href="#/connexion?retour=${encodeURIComponent(location.hash || '#/maison')}">Connectez-vous</a> pour suivre vos demandes.</p>`}
      </form>`;
    document.body.appendChild(d);
    const f = d.querySelector('form'), estim = () => { const h = +f.heures.value; d.querySelector('#lknEstim').textContent = `Estimation : ${h} h × ${s[3]} € = ${h * s[3]} €`; };
    f.heures.addEventListener('change', estim); estim();
    d.addEventListener('close', () => d.remove());
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-fermer]')) d.close(); });
    d.showModal();
    f.addEventListener('submit', async e => {
      e.preventDefault(); const v = Object.fromEntries(new FormData(f)), b = f.querySelector('button.btn-g'), err = d.querySelector('.lkn-err');
      if (v.website) return;
      const h = +v.heures, total = h * s[3], commune = v.commune.trim();
      try { localStorage.setItem('lknCommune', commune); } catch (x) {}
      const resume = `${h} h le ${jour(v.preferred_date)} (${v.moment.toLowerCase()}) à ${commune}${v.address ? ', ' + v.address.trim() : ''}`;
      b.disabled = true; err.textContent = '';
      if (moi) {
        try {
          await q(sb.rpc('lakaynou_creer_demande', { service_s: service, address_s: [v.address.trim(), commune].filter(Boolean).join(', '), date_s: v.preferred_date,
            details_s: [`${h} h, ${v.moment.toLowerCase()} (estimation ${total} €)`, v.details.trim()].filter(Boolean).join(' · ') }));
          d.close(); toast('Demande envoyée. Elle apparaît dans votre espace.'); aller('#/espace');
        } catch (x) { err.textContent = erreur(x); b.disabled = false; }
        return;
      }
      const tel = String(v.phone).replace(/\D/g, '');
      if (tel.length < 10) { err.textContent = 'Le numéro de téléphone n’est pas valide.'; b.disabled = false; return; }
      const now = new Date(), ref = 'DEV-' + now.toISOString().slice(2, 10).replace(/-/g, '') + '-' + (Math.random().toString(36).slice(2) + 'XXXX').slice(0, 4).toUpperCase();
      const recap = `Demande La Kay Nou ${ref}\nClient : ${v.name} — ${v.phone}\nService : ${service} (${s[1] === 'POU MOUN AN' ? 'pour les personnes' : 'pour la maison'})\n${resume}\nEstimation : ${total} € (${s[3]} €/h indicatif)` + (v.details.trim() ? `\nPrécisions : ${v.details.trim()}` : '');
      const lead = { ref, kind: 'devis', name: v.name.trim(), phone: v.phone.trim(), email: '', consent: true, pref: 'appel', website: '', duree: Date.now() - ouvertLe,
        agence: 'ducos', agenceNom: 'Ducos', agenceDe: 'de Ducos', servicesLabel: 'La Kay Nou : ' + service, lieu: 'Chez le client — ' + commune + (v.address ? ', ' + v.address.trim() : ''),
        commune, address: v.address.trim(), mode: 'site', desc: [resume, v.details.trim()].filter(Boolean).join(' · '), appareil: '', typeLabel: 'Un particulier', delaiLabel: 'Standard',
        dateLabel: '', creneauLabel: '', estimate: { lines: [{ label: 'La Kay Nou : ' + service, detail: `${h} h × ${s[3]} €`, prix: total }], min: total, max: total }, recap, source: 'lakaynou' };
      let ok = false;
      try { const r = await fetch(ENDPOINT, { method: 'POST', body: JSON.stringify(lead) }); const j = await r.json(); ok = !!j.ok; if (!ok && j.reason === 'trop') { err.textContent = 'Trop de demandes envoyées : écrivez-nous sur WhatsApp.'; } } catch (x) {}
      if (ok) {
        d.innerHTML = `<h2>Demande envoyée</h2><p>Merci. IloTech vous rappelle au ${esc(v.phone)} pour confirmer le jour, l’heure et le prix.</p>
          <p class="muted petit">Numéro de suivi : <b>${esc(ref)}</b></p><a class="btn btn-wa btn-plein" target="_blank" rel="noopener" href="${wa(WA, 'Bonjour, je viens de demander « ' + service + ' » sur La Kay Nou (' + ref + ').')}">Écrire sur WhatsApp</a>
          <button type="button" class="btn btn-sec btn-plein" data-fermer style="margin-top:8px">Fermer</button>`;
        return;
      }
      if (!err.textContent) err.textContent = 'L’envoi n’a pas abouti (connexion ?). Envoyez la demande sur WhatsApp :';
      err.insertAdjacentHTML('beforeend', ` <a class="btn btn-wa btn-s" target="_blank" rel="noopener" href="${wa(WA, recap)}">Envoyer sur WhatsApp</a>`);
      b.disabled = false;
    });
  }

  // comment ça marche, confiance, questions fréquentes (faits vrais seulement)
  const ETAPES = `<section class="lkn-etapes" aria-labelledby="lknComment"><h2 id="lknComment">Comment ça marche</h2><ol>
    <li><i class="et-ico" aria-hidden="true">👆</i><b>Vous choisissez</b><span>Le service, le jour, le moment et la durée. Sans compte si vous voulez.</span></li>
    <li><i class="et-ico" aria-hidden="true">📞</i><b>On vous rappelle</b><span>IloTech confirme l’heure, la personne qui vient et le prix avant l’intervention.</span></li>
    <li><i class="et-ico" aria-hidden="true">🏠</i><b>On intervient</b><span>Chez vous, au moment convenu. Vous suivez vos demandes dans votre espace.</span></li></ol></section>`;
  const CONFIANCE = `<ul class="lkn-confiance"><li>✓ Prix annoncé avant l’intervention</li><li>✓ Rien à payer pour demander</li><li>✓ Un interlocuteur IloTech, agences de Ducos et du Robert</li></ul>`;
  const FAQ = [
    ['Faut-il créer un compte ?', 'Non. Vous pouvez demander avec votre nom et votre téléphone. Un compte sert seulement à suivre vos demandes en ligne.'],
    ['Le prix affiché est-il définitif ?', 'C’est un tarif indicatif à l’heure. Le prix exact vous est annoncé au téléphone avant l’intervention.'],
    ['Qu’est-ce qui n’est pas compris ?', 'Les soins médicaux, les actes infirmiers et les travaux réglementés (électricité, gaz…). La Kay Nou n’intervient pas à leur place.'],
    ['Dans quelles communes ?', 'Partout en Martinique, selon les prestataires disponibles près de chez vous : nous vous le confirmons quand nous vous rappelons.']
  ];
  const BLOC_FAQ = `<section class="lkn-faq" aria-labelledby="lknFaq"><h2 id="lknFaq">Questions fréquentes</h2>${FAQ.map(([q2, r]) => `<details><summary>${esc(q2)}</summary><p>${esc(r)}</p></details>`).join('')}</section>`;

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
        <div class="hero-visuel"><img src="img/hero-s.webp" srcset="img/hero-s.webp 480w, img/hero.webp 960w" sizes="(min-width:700px) 400px, 92vw" alt="Deux habitants devant une case créole fleurie, sous le soleil" width="960" height="600" fetchpriority="high"></div>
        <div class="hero-txt">
        <h1><span class="hero-ico" aria-hidden="true">${t.ico}</span> ${esc(t.titre)}</h1>
        <p class="chapo">${esc(t.phrase)}</p>
        <form class="lkn-commune" id="lknCommune"><label for="lknC">Votre commune</label><input id="lknC" list="lknVilles2" value="${esc(maCommune())}" placeholder="Ex. Le Lamentin" autocomplete="address-level2"><datalist id="lknVilles2">${VILLES.map(v => `<option value="${esc(v)}">`).join('')}</datalist></form>
        ${CONFIANCE}
        </div>
      </section>
      ${moun ? `<aside class="encart-ctm" role="note"><span aria-hidden="true">ℹ️</span><p>Pour une personne âgée, en situation de handicap ou malade, nous vous orientons vers un service d’aide à domicile autorisé par la CTM.</p></aside>` : ''}
      <section class="svc-section"><div class="svc-tete"><h2>Nos services ${moun ? 'aux personnes' : 'à domicile'}</h2><p class="muted">${liste.length} service${liste.length > 1 ? 's' : ''} · tarifs indicatifs à l’heure, confirmés avant l’intervention.</p></div><div class="svc-grille">${liste.map(carteService).join('')}</div></section>
      ${ETAPES}
      ${BLOC_FAQ}
      ${NOTICE}
      <section class="panneau presta-appel presta-mis"><h2>Vous proposez des services à domicile ?</h2><p class="muted" style="margin:0 0 10px">La Kay Nou réunit les demandes des particuliers et les prestataires de proximité. Pour devenir prestataire, écrivez-nous :</p>
        <a class="btn btn-wa" href="${wa(WA, 'Bonjour IloTech, je propose des services à domicile et je voudrais devenir prestataire La Kay Nou.')}" target="_blank" rel="noopener">Contacter IloTech sur WhatsApp</a></section>
      </div>`);
    const fc = $('#lknCommune'); if (fc) { fc.onsubmit = e => e.preventDefault(); fc.querySelector('input').onchange = e => { try { localStorage.setItem('lknCommune', e.target.value.trim()); } catch (x) {} toast('Commune enregistrée : elle sera proposée à chaque réservation.'); }; }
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
