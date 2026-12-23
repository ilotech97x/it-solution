/* An Nou Paris : pronostics fictifs et gratuits (démonstrateur). Les événements, équipes et résultats sont INVENTÉS ;
   les points sont VIRTUELS, gratuits, jamais convertibles en argent, jamais retirables. Aucun dépôt, aucun retrait,
   aucun paiement, aucune mise. Base commune : commun/base.js (compte unique IloTech). Les règles (lecture publique,
   pronostics, classement, administration) sont dans la base (annouparis.sql : fonctions anp_*) ; ce fichier les affiche.
   Tout est dans une fonction : aucun nom global en plus de APP. */
'use strict';

const APP = {
  nom: 'An Nou Paris', titre: 'An Nou Paris — pronostics fictifs et gratuits', accueilConnecte: '#/', apresInscription: '#/',
  pourTel: 'pour sécuriser votre compte',
  texteConnexion: 'Un seul compte pour An Nou Paris, Woolib, EventPass, Sousou et Kaz An Nou.',
  sansInscription: false,
  menu: () => [], pages: {}, racines: ['#/', '#/classement', '#/mon-espace', '#/admin'],
  enteteRail: () => '<a class="rail-logo" href="#/" aria-label="An Nou Paris, accueil">An Nou Paris</a>',
  menuBas: () => {
    const admin = profil?.role === 'admin';
    return [
      ['#/', APP.icones().accueil, 'Pronostics'], ['#/classement', APP.icones().classement, 'Classement'],
      ['#/mon-espace', APP.icones().pronos, 'Mes pronos'],
      ...(admin ? [['#/admin', APP.icones().admin, 'Admin']] : []),
      [moi ? '#/compte' : '#/connexion', APP.icones().compte, moi ? 'Profil' : 'Connexion']
    ];
  },
  ongletDe: h => {
    const p = h.split('?')[0];
    if (p === '#/classement') return '#/classement';
    if (p === '#/mon-espace') return '#/mon-espace';
    if (p === '#/admin') return '#/admin';
    if (/^#\/(compte|connexion|inscription)/.test(p)) return moi ? '#/compte' : '#/connexion';
    return '#/';
  },
  parent: () => '#/'
};

(() => {
  const svg = d => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const IC = {
    accueil: svg('M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2z'),
    classement: svg('M8 21h8M12 17v4M6 4h12v6a6 6 0 0 1-12 0zM6 6H4a2 2 0 0 0 0 4h2M18 6h2a2 2 0 0 1 0 4h-2'),
    pronos: svg('M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4zM13 6v12'),
    admin: svg('M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM9 12l2 2 4-4'),
    compte: svg('M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0'),
    cloche: svg('M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 21h4'),
    retour: svg('M15 6l-6 6 6 6'),
    croix: svg('M6 6l12 12M18 6L6 18'),
    coche: svg('M5 12l4 4 10-10'),
    trophee: svg('M8 21h8M12 17v4M6 4h12v6a6 6 0 0 1-12 0zM6 6H4a2 2 0 0 0 0 4h2M18 6h2a2 2 0 0 1 0 4h-2')
  };
  APP.icones = () => IC;

  // ---------------------------------------------------------------- registre des sports locaux (événements fictifs)
  // Le champ DB `category` stocke le nom du sport. Côté front : chaque sport porte son emoji et sa couleur ;
  // toute catégorie absente du registre est affichée « Autre » avec un emoji générique.
  const SPORTS = [
    { id: 'yoles', nom: 'Tour des Yoles', emoji: '🛶', couleur: '#1D4ED8' },      // bleu
    { id: 'rallye', nom: 'Rallye', emoji: '🏎️', couleur: '#B91C1C' },             // rouge
    { id: 'football', nom: 'Football', emoji: '⚽', couleur: '#15803D' },          // vert
    { id: 'dominos', nom: 'Dominos', emoji: '🎲', couleur: '#B45309' },           // ambre
    { id: 'boeufs', nom: 'Bœufs tirants', emoji: '🐂', couleur: '#78350F' },      // marron
    { id: 'cyclisme', nom: 'Cyclisme', emoji: '🚴', couleur: '#C2410C' },         // orange
    { id: 'trail', nom: 'Trail / Grand Raid', emoji: '🏔️', couleur: '#6D28D9' },  // violet
    { id: 'athletisme', nom: 'Athlétisme', emoji: '🏃', couleur: '#BE185D' }      // rose
  ];
  const AUTRE = { id: 'autre', nom: 'Autre', emoji: '🎯', couleur: '#475569' };
  const sportDe = cat => SPORTS.find(s => s.nom === String(cat || '').trim()) || AUTRE;
  // cote décorative, stable pour chaque événement (aspect « bookmaker », purement fictive)
  const cote = (id, opt) => { let h = 0; for (const c of String(id + opt)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return (1.1 + (h % 190) / 100).toFixed(2); };

  const mesure = d => { try { return fmt(d + 'T12:00:00', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (x) { return ''; } };
  const pts = n => (Number(n) || 0).toLocaleString('fr-FR') + ' pts';
  const initiale = s => (String(s || '?').trim()[0] || '?').toUpperCase();

  APP.quitter = h => {
    const a = document.getElementById('app'); if (a) a.oninput = a.onsubmit = a.onclick = a.onchange = null;   // réactions propres à une page
    document.body.dataset.page = h.split('?')[0].split('/')[1] || 'accueil';   // pied de page seulement sur l'accueil
  };

  // interrupteur : tant que la base n'a pas annouparis.sql, « ouverture prochaine »
  const ouvert = uneFois(() => q(sb.rpc('annouparis_version')).then(() => true), false);   // redemandé si le réseau a coupé
  const prochainement = () => vue(`<div class="wrap anp"><div class="vide-etat"><span class="ico">${IC.trophee}</span><h3>Ouverture prochaine</h3><p class="muted">An Nou Paris, les pronostics fictifs et gratuits, ouvre très bientôt.</p></div></div>`);

  const avertissement = () => `<div class="avert" role="note"><span class="avert-ico" aria-hidden="true">${svg('M12 9v4M12 17h.01M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z')}</span><div class="avert-txt"><b>Simulation gratuite.</b> Les événements, équipes et résultats sont fictifs. Les points sont virtuels : jamais achetables, jamais convertibles en argent, jamais retirables. Aucun dépôt, aucun paiement, aucune mise.</div></div>`;

  // ---------------------------------------------------------------- cartes
  const boutonCote = (e, opt) => `<button type="button" class="cote" data-prono="${esc(e.id)}" data-choix="${esc(opt)}" aria-label="Pronostiquer : ${esc(opt)}"><span class="cote-nom">${esc(opt)}</span><span class="cote-val" aria-hidden="true">${cote(e.id, opt)}</span></button>`;

  // la date est passée mais le résultat n'est pas encore saisi : plus de pronostic possible à l'écran
  const AUJ = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Martinique' });
  const passe = e => e.status === 'Ouvert' && String(e.event_date || '').slice(0, 10) < AUJ();

  function carteEvenement(e) {
    const s = sportDe(e.category);
    const fini = e.status === 'Terminé', deja = e.mon_choix;
    let statut, corps;
    if (fini) {
      statut = `<span class="statut statut-fini">Terminé</span>`;
      corps = `<div class="resultat">${IC.trophee} Résultat fictif : <b>${esc(e.option_a)} ${e.score_a} — ${e.score_b} ${esc(e.option_b)}</b></div>`;
    } else if (deja) {
      statut = `<span class="statut statut-choix">Pronostic fait</span>`;
      corps = `<div class="mon-choix">${IC.coche} Ton choix : <b>${esc(deja)}</b> · gratuit</div>`;
    } else if (passe(e)) {
      statut = `<span class="statut statut-fini">Clos</span>`;
      corps = `<p class="muted petit" style="margin:0">Pronostics fermés : le résultat fictif arrive bientôt.</p>`;
    } else {
      statut = `<span class="statut statut-ouvert">Ouvert</span>`;
      corps = `<div class="cotes">${boutonCote(e, e.option_a)}<span class="vs" aria-hidden="true">VS</span>${boutonCote(e, e.option_b)}</div>${moi ? '' : '<a class="lien petit" href="#/connexion">Connectez-vous pour pronostiquer →</a>'}`;
    }
    return `<article class="evt evt-match" style="--sport:${s.couleur}">
      <div class="evt-bandeau"><span class="evt-emoji" aria-hidden="true">${s.emoji}</span><span class="evt-sport">${esc(s.nom)}</span>${statut}</div>
      <h3 class="evt-titre">${esc(e.title)}</h3>
      ${e.description ? `<p class="muted petit evt-desc">${esc(e.description)}</p>` : ''}
      <p class="evt-meta"><span>📍 ${esc(e.location || 'Lieu à confirmer')}</span><span>📅 ${esc(mesure(e.event_date))}</span></p>
      ${corps}</article>`;
  }

  function carteProno(p) {
    const gagne = p.gagne;
    return `<article class="evt"><div class="evt-top"><span class="tag ${p.status === 'Terminé' ? (gagne ? 'ok' : 'gris') : 'info'}">${p.status === 'Terminé' ? (gagne ? 'Gagné' : 'Terminé') : 'Ouvert'}</span><span class="muted petit">${esc(mesure(p.event_date))}</span></div>
      <h3>${esc(p.title)}</h3><p class="muted petit" style="margin:0">Ton choix : <b>${esc(p.choice)}</b></p>
      ${p.status === 'Terminé' ? `<p class="muted petit" style="margin:0">Score fictif : ${esc(p.option_a)} ${p.score_a} — ${p.score_b} ${esc(p.option_b)}${gagne ? ' · +100 points virtuels' : ''}</p>` : ''}</article>`;
  }

  async function pronostiquer(eid, choix) {
    if (!exigeCompte()) return;
    if (!confirm(`Pronostiquer « ${choix} » ? C'est gratuit et fictif : aucun argent n'est engagé.`)) return;
    try { await q(sb.rpc('anp_pronostiquer', { eid, choix })); toast('Pronostic enregistré gratuitement !'); rendre(); }
    catch (e) { toast(erreur(e), true); }
  }

  // ---------------------------------------------------------------- accueil
  let evenementsMemo = [];
  let filtreSport = '';
  function chipsSports() {
    const bouton = (s, nom, emoji, couleur, sel) => `<button type="button" class="chip-sport ${sel ? 'on' : ''}" data-sport="${esc(s)}" aria-pressed="${sel}"${couleur ? ` style="--sport:${couleur}"` : ''}><span class="chip-emoji" aria-hidden="true">${emoji}</span>${esc(nom)}</button>`;
    return `<div class="chips-sport" role="group" aria-label="Filtrer les événements par sport">
      ${bouton('', 'Tous', '🏆', '', filtreSport === '')}
      ${SPORTS.map(s => bouton(s.nom, s.nom, s.emoji, s.couleur, filtreSport === s.nom)).join('')}
    </div>`;
  }
  function afficherEvenements() {
    const res = $('#res'); if (!res) return;
    const evts = filtreSport ? evenementsMemo.filter(e => String(e.category || '').trim() === filtreSport) : evenementsMemo;
    const ouverts = evts.filter(e => e.status === 'Ouvert' && !passe(e)), attente = evts.filter(passe);
    const finis = evts.filter(e => e.status === 'Terminé');
    res.innerHTML = ouverts.length ? ouverts.map(carteEvenement).join('') : `<div class="vide-etat"><h3>Aucun événement ouvert</h3><p class="muted">Revenez bientôt : de nouveaux événements fictifs seront proposés.</p></div>`;
    if (attente.length) res.insertAdjacentHTML('beforeend', `<h2 class="sous-titre">En attente du résultat</h2>` + attente.map(carteEvenement).join(''));
    if (finis.length) res.insertAdjacentHTML('beforeend', `<h2 class="sous-titre">Résultats</h2>` + finis.map(carteEvenement).join(''));
    res.setAttribute('aria-busy', 'false');
    document.querySelectorAll('.chip-sport').forEach(b => { const on = b.dataset.sport === filtreSport; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  }

  async function accueil() {
    if (!await ouvert()) return prochainement();
    evenementsMemo = [];
    vue(`<div class="wrap anp">${avertissement()}
      <section class="hero-anp"><p class="eyebrow">LA COMPÉTITION NOUS RASSEMBLE</p><h1>La passion du jeu.<br><em>L’esprit local.</em></h1><p>Pronostiquez gratuitement des événements de démonstration, gagnez des points virtuels et grimpez dans le classement.</p></section>
      ${chipsSports()}
      <div class="titre-s"><h2>À l’affiche</h2><span class="tag gris">ÉVÉNEMENTS FICTIFS</span></div><div class="liste-anp" id="res" aria-busy="true"></div></div>`);
    try { evenementsMemo = await q(sb.rpc('anp_evenements')); }
    catch (e) { $('#res').innerHTML = `<div class="vide-etat"><h3>Oups</h3><p>${esc(erreur(e))}</p></div>`; return; }
    afficherEvenements();
    $('#app').onclick = e => {
      const chip = e.target.closest('.chip-sport');
      if (chip) { filtreSport = chip.dataset.sport || ''; afficherEvenements(); return; }
      const c = e.target.closest('[data-prono]'); if (c) pronostiquer(c.dataset.prono, c.dataset.choix);
    };
  }

  // ---------------------------------------------------------------- classement
  async function classement() {
    if (!await ouvert()) return prochainement();
    let l = [];
    vue(`<div class="wrap anp"><p class="eyebrow">COMMUNAUTÉ</p><h1>Classement des joueurs</h1><p class="muted">Les points sont fictifs et ne peuvent pas être échangés.</p><div class="classement" id="res" aria-busy="true"></div></div>`);
    try { l = await q(sb.rpc('anp_classement')); }
    catch (e) { $('#res').innerHTML = `<div class="vide-etat"><h3>Oups</h3><p>${esc(erreur(e))}</p></div>`; return; }
    if (!l.length) { $('#res').innerHTML = `<div class="vide-etat"><h3>Pas encore de joueurs</h3><p class="muted">Faites votre premier pronostic pour apparaître ici.</p><a class="btn btn-p" href="#/">Voir les événements</a></div>`; return; }
    const medailles = ['🥇', '🥈', '🥉'];
    const nom = j => esc((j.prenom || '') + (j.nom ? ' ' + j.nom + '.' : ''));
    // podium visuel : 2e à gauche, 1er au centre, 3e à droite
    const podium = [1, 0, 2].map((idx, col) => {
      const j = l[idx];
      if (!j) return `<div class="podium-el vide" style="grid-column:${col + 1}"></div>`;
      const rang = idx + 1;
      return `<div class="podium-el p${rang} ${j.moi ? 'moi' : ''}" style="grid-column:${col + 1}"><span class="podium-emoji" aria-hidden="true">${medailles[rang - 1]}</span><b>${nom(j)}</b><strong>${pts(j.points)}</strong></div>`;
    }).join('');
    const reste = l.slice(3).map((j, i) => `<div class="ligne-c ${j.moi ? 'moi' : ''}"><span class="rang">${i + 4}</span><b>${nom(j)}</b><strong>${pts(j.points)}</strong></div>`).join('');
    $('#res').innerHTML = `<div class="podium">${podium}</div>${reste}`;
    $('#res').setAttribute('aria-busy', 'false');
  }

  // ---------------------------------------------------------------- mon espace
  async function monEspace() {
    if (!exigeCompte()) return;
    if (!await ouvert()) return prochainement();
    attente();
    let pronos = [], solde = 1000;
    try { [pronos, solde] = await Promise.all([q(sb.rpc('anp_mes_pronostics')), q(sb.rpc('anp_mon_solde'))]); }
    catch (e) { return vue(`<div class="wrap anp"><div class="vide-etat"><h3>Oups</h3><p>${esc(erreur(e))}</p><a href="#/">Accueil</a></div></div>`); }
    vue(`<div class="wrap anp"><h1>Salut ${esc(profil?.prenom || '')}</h1>
      <div class="solde"><span>Ton solde de points virtuels</span><strong>${pts(solde)}</strong><small>Sans valeur monétaire</small></div>
      <h2>Mes pronostics</h2>${pronos.length ? `<div class="liste-anp">${pronos.map(carteProno).join('')}</div>` : `<div class="vide-etat"><h3>Aucun pronostic</h3><p class="muted">Pronostiquez un événement ouvert pour le retrouver ici.</p><a class="btn btn-p" href="#/">Voir les événements</a></div>`}</div>`);
  }

  // ---------------------------------------------------------------- administration
  async function admin() {
    if (!exigeCompte()) return;
    if (!await ouvert()) return prochainement();
    if (profil?.role !== 'admin') return vue(`<div class="wrap anp"><div class="vide-etat"><h3>Réservé aux administrateurs</h3><p class="muted">Cette page sert à ajouter des événements fictifs et à enregistrer les résultats de démonstration.</p><a class="btn btn-p" href="#/">Accueil</a></div></div>`);
    let evenements = [];
    const optionsSport = SPORTS.map(s => `<option value="${esc(s.nom)}">${s.emoji} ${esc(s.nom)}</option>`).join('');
    vue(`<div class="wrap anp"><h1>Gérer les événements fictifs</h1>
      <section class="carte"><h2>Ajouter un événement de démonstration</h2><form class="f" id="fCreer">
        <label>Titre<input name="titre" required maxlength="140"></label>
        <label>Catégorie<select name="categorie" required>
          <option value="" disabled selected>Choisir un sport…</option>
          ${optionsSport}<option value="Autre">🎯 Autre</option>
        </select></label>
        <div class="ligne2"><label>Lieu<input name="lieu" required maxlength="80"></label><label>Date<input type="date" name="date_e" required></label></div>
        <div class="ligne2"><label>Option A<input name="option_a" required maxlength="80"></label><label>Option B<input name="option_b" required maxlength="80"></label></div>
        <label>Description<textarea name="description" rows="3"></textarea></label>
        <button class="btn btn-p">Créer l’événement fictif</button></form></section>
      <h2 style="margin-top:20px">Enregistrer un résultat fictif</h2><div class="liste-anp" id="res"></div></div>`);
    try { evenements = await q(sb.rpc('anp_evenements')); }
    catch (e) { $('#res').innerHTML = `<p>${esc(erreur(e))}</p>`; }
    const ouverts = evenements.filter(e => e.status === 'Ouvert');
    $('#res').innerHTML = ouverts.length ? ouverts.map(e => `<article class="evt"><h3>${esc(e.title)}</h3>
      <form class="f resultat-f" data-event="${esc(e.id)}"><div class="ligne2"><label>Score ${esc(e.option_a)}<input type="number" name="score_a" min="0" required inputmode="numeric"></label><label>Score ${esc(e.option_b)}<input type="number" name="score_b" min="0" required inputmode="numeric"></label></div>
      <button class="btn btn-sec">Enregistrer</button></form></article>`).join('') : `<div class="vide-etat"><h3>Aucun événement ouvert</h3></div>`;
    $('#app').onsubmit = async e => {
      e.preventDefault();
      if (e.target.closest('#fCreer')) {
        const d = Object.fromEntries(new FormData(e.target)), b = e.target.querySelector('button'); b.disabled = true;
        try { await q(sb.rpc('anp_creer_evenement', { titre: d.titre, categorie: d.categorie, lieu: d.lieu, date_e: d.date_e, description: d.description, option_a: d.option_a, option_b: d.option_b })); toast('Événement fictif ajouté.'); rendre(); }
        catch (x) { toast(erreur(x), true); b.disabled = false; }
        return;
      }
      const f = e.target.closest('.resultat-f'); if (!f) return;
      if (!confirm('Enregistrer ce résultat fictif ? Les bons pronostics gagneront +100 points virtuels.')) return;
      const d = new FormData(f);
      try { await q(sb.rpc('anp_enregistrer_resultat', { eid: f.dataset.event, p_score_a: Number(d.get('score_a')), p_score_b: Number(d.get('score_b')) })); toast('Résultat enregistré. +100 points virtuels aux bons pronostics.'); rendre(); }
      catch (x) { toast(erreur(x), true); }
    };
  }

  // ---------------------------------------------------------------- profil
  async function compte() {
    if (!moi) return aller('#/connexion');
    if (!await ouvert()) return prochainement();
    let solde = 1000;
    try { solde = await q(sb.rpc('anp_mon_solde')); } catch (e) { /* optionnel */ }
    vue(`<div class="wrap anp"><h1>Profil</h1>
      <section class="carte profil-l"><div style="display:flex;gap:12px;align-items:center"><span class="pastille" aria-hidden="true">${esc(initiale(profil?.prenom))}</span><div><b>${esc(((profil?.prenom || '') + ' ' + (profil?.nom || '')).trim() || 'Mon compte')}</b><br><span class="muted petit">${esc(moi.email || '')}</span></div></div>
      <p class="petit muted" style="margin:0">Votre compte est le même pour An Nou Paris, Woolib, EventPass, Sousou et Kaz An Nou.</p></section>
      <div class="solde"><span>Ton solde de points virtuels</span><strong>${pts(solde)}</strong><small>Sans valeur monétaire, jamais retirable</small></div>
      <section class="carte"><ul class="menu-liens"><li><a href="cgu.html">Conditions d’utilisation <span aria-hidden="true">›</span></a></li><li><a href="confidentialite.html">Confidentialité <span aria-hidden="true">›</span></a></li></ul></section>
      <a class="btn btn-sec btn-plein" href="#/deconnexion">Se déconnecter</a></div>`);
  }

  Object.assign(APP.pages, { '': accueil, classement, 'mon-espace': monEspace, admin, compte });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  demarrer();
})();
