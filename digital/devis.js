/* =====================================================================
   IloTech Digital & Marketing — configurateur en un seul écran : catégories →
   services (avec options) → total en direct (une fois / par mois) → devis ou
   rendez-vous → coordonnées.
   Les services, les prix et les options viennent de /data.js (source unique,
   la même que le site principal) : SERVICES, DIGITAL_FAMILLES, POLE_DIGITAL, ico.
   ===================================================================== */
(() => {
  'use strict';

  const cible = document.getElementById('cfgApp');
  if (typeof SERVICES === 'undefined' || typeof DIGITAL_FAMILLES === 'undefined') {
    cible.innerHTML = '<p class="cfg-err">Le catalogue n’a pas pu se charger. Écrivez-nous sur <a href="https://wa.me/596696482678">WhatsApp</a> : nous répondons vite.</p>';
    return;
  }

  /* ---------- configuration (mêmes canaux que le site principal) ---------- */
  const CFG = {
    email: 'ilotech.contact@gmail.com',
    emailReception: 'ilotech.contact@gmail.com',
    emailCopie: 'nolan.bourt@gmail.com',
    endpoint: '',
    tel: '0696 48 26 78',
    telIntl: '596696482678',
    mentionPrix: 'TVA non applicable, art. 293 B du CGI',
    validiteDevis: 30
  };

  /* ---------- helpers ---------- */
  const eur = n => n.toLocaleString('fr-FR') + ' €';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const digits = s => String(s || '').replace(/\D/g, '');
  const waUrl = txt => 'https://wa.me/' + CFG.telIntl + '?text=' + encodeURIComponent(txt);
  const telUrl = () => 'tel:' + CFG.tel.replace(/\s/g, '');
  const todayISO = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const addDays = (iso, n) => { const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const frDate = iso => new Date(iso + 'T00:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const iso = d => d.toISOString().slice(0, 10);

  /* ---------- le catalogue Digital (lu dans /data.js) ---------- */
  const svc = id => SERVICES.find(s => s.id === id);
  const FAMS = DIGITAL_FAMILLES.map(f => ({ ...f, sous: f.sous.map(([nom, ids]) => [nom, ids.filter(svc)]).filter(([, ids]) => ids.length) }));
  const ORDRE = FAMS.flatMap(f => f.sous.flatMap(([, ids]) => ids));   // ordre d'affichage = ordre des lignes du devis
  const famDe = id => FAMS.find(f => f.sous.some(([, ids]) => ids.includes(id)));
  // les 3 formules : des raccourcis vers des services du catalogue
  const FORMULES = [
    { id: 'f-reseaux', nom: 'Réseaux sociaux', ids: ['reseaux'], note: 'Être présent partout' },
    { id: 'f-contenus', nom: 'Contenus IA + publication', ids: ['contenuia'], vedette: true, note: 'Le plus complet' },
    { id: 'f-auto', nom: 'Automatisation & IA', ids: ['iapro'], note: 'Gagner du temps' }
  ].filter(f => f.ids.every(svc));
  // anciens identifiants (liens de la page, ?offre= déjà partagés) → services du catalogue
  const ALIAS = { reseaux: ['reseaux'], contenus: ['contenuia'], publication: ['reseaux'], automatisation: ['iapro'], assistant: ['iapro'], 'f-reseaux': ['reseaux'], 'f-contenus': ['contenuia'], 'f-auto': ['iapro'] };
  // offres dont le prix affiché comprend une option : elle est cochée d'office (l'assistant et l'automatisation s'ajoutent au bilan IA)
  const OPTION_OFFRE = { assistant: ['iapro', 'assistant'], automatisation: ['iapro', 'auto'] };
  const cocherOption = id => { const o = OPTION_OFFRE[id]; if (o && state.sel.includes(o[0])) { const l = state.opts[o[0]] || []; if (!l.includes(o[1])) state.opts[o[0]] = l.concat(o[1]); } };
  const resoudre = id => ALIAS[id] ? ALIAS[id].filter(svc) : (svc(id) && ORDRE.includes(id) ? [id] : []);

  const CRENEAUX = { matin: { label: 'Matin', heures: '8 h – 12 h' }, aprem: { label: 'Après-midi', heures: '13 h – 17 h' } };
  const CONTACT_PREF = { whatsapp: 'WhatsApp', email: 'Email', appel: 'Un appel' };

  const DEFAUT = { kind: 'devis', sel: [], opts: {}, open: [], cat: FAMS[0].id, sous: '', date: '', creneau: '', name: '', phone: '', email: '', pref: 'whatsapp', msg: '', consent: false };
  let state = structuredClone(DEFAUT);
  let sending = false;
  let apercu = false;   // aperçu du devis sans coordonnées

  const $ = id => document.getElementById(id);

  /* squelette : services à gauche, récapitulatif collant à droite, puis devis/rendez-vous et coordonnées */
  const SKELETON = `<div class="cfg-g">
      <h3 class="cfg-titre">1 · Vos services</h3>
      <div class="cfg-formules" id="cfgFormules"></div>
      <div class="cfg-cats" id="cfgCats"></div>
      <div class="cfg-puces" id="cfgPuces"></div>
      <div class="cfg-cartes" id="cfgCartes"></div>
      <div id="cfgApercu"></div>
    </div>
    <aside class="cfg-r"><div class="cfg-resume" id="cfgResume"></div></aside>
    <div class="cfg-s">
      <h3 class="cfg-titre">2 · Devis ou rendez-vous</h3>
      <div class="cfg-kind" id="cfgKind"></div>
      <div id="cfgRdv"></div>
      <h3 class="cfg-titre">3 · Vos coordonnées</h3>
      <div id="cfgForm"></div>
      <div class="cfg-err" id="cfgErr" role="alert" hidden></div>
      <div id="cfgNav"></div>
    </div>`;

  function mount() { cible.innerHTML = SKELETON; suivreNav(); }

  /* ---------- calcul : « une fois » et « par mois » ne s'additionnent jamais ---------- */
  function calc() {
    const lines = [];
    let once = 0, mois = 0;
    ORDRE.forEach(id => {
      if (!state.sel.includes(id)) return;
      const s = svc(id), m = !!s.mensuel;
      const choisies = state.opts[id] || [];
      const opts = (s.options || []).filter(o => o[2] > 0 && choisies.includes(o[0])).map(o => ({ id: o[0], label: o[1], prix: o[2] }));
      const somme = (s.base || 0) + opts.reduce((t, o) => t + o.prix, 0);
      lines.push({ id, label: s.nom, prix: s.base || 0, mensuel: m, opts });
      if (m) mois += somme; else once += somme;
    });
    const des = lines.some(l => !l.mensuel);   // un prix « dès » : la base est un prix de départ
    return { lines, once, mois, des, n: lines.length };
  }
  const prixOnce = r => (r.des ? 'dès ' : '') + eur(r.once);
  const priceText = r => {
    if (!r.n) return '—';
    const p = [];
    if (r.lines.some(l => !l.mensuel)) p.push(prixOnce(r) + ' une fois');
    if (r.lines.some(l => l.mensuel)) p.push(eur(r.mois) + '/mois');
    return p.join(' · ');
  };
  const ligneVal = l => l.mensuel ? eur(l.prix) + '/mois' : (l.prix ? 'dès ' + eur(l.prix) : 'Sur devis');
  const optVal = (o, l) => '+ ' + eur(o.prix) + (l.mensuel ? '/mois' : '');
  const prixCarte = s => s.mensuel ? eur(s.base) + '/mois' : (s.base ? 'dès ' + eur(s.base) : 'Sur devis');

  /* ---------- rendu des zones (indépendant : la saisie n'est jamais perdue) ---------- */
  const nbSel = f => f.sous.reduce((t, [, ids]) => t + ids.filter(id => state.sel.includes(id)).length, 0);

  function renderFormules() {
    $('cfgFormules').innerHTML = '<span class="cfg-ou">Un raccourci : une formule</span><div class="cfg-formules-l">' + FORMULES.map(f => {
      const on = f.ids.every(id => state.sel.includes(id));
      const prix = f.ids.map(id => prixCarte(svc(id))).join(' + ');
      return `<button type="button" class="cfg-formule${on ? ' on' : ''}${f.vedette ? ' vedette' : ''}" data-pack="${f.id}" aria-pressed="${on}">
        <span class="cfg-formule-note">${esc(f.note)}</span><b>${esc(f.nom)}</b><em>${esc(prix)}</em>
        <span class="cfg-coche-txt">${on ? '✓ Choisi' : 'Choisir'}</span></button>`;
    }).join('') + '</div>';
  }

  function renderCats() {
    $('cfgCats').innerHTML = FAMS.map(f => {
      const n = nbSel(f), on = state.cat === f.id;
      return `<button type="button" class="cfg-cat${on ? ' on' : ''}" data-cat="${f.id}" style="--c:${esc(f.couleur)}" aria-pressed="${on}">
        <span class="cfg-cat-i">${ico(f.icon)}</span>
        <span class="cfg-cat-t"><b>${esc(f.court || f.nom)}</b><small>${esc(f.desc)}</small></span>
        ${n ? `<span class="cfg-cat-n" title="${n} choisi(s)">${n}</span>` : ''}</button>`;
    }).join('');
    const f = FAMS.find(x => x.id === state.cat);
    $('cfgPuces').innerHTML = f.sous.length > 1
      ? `<button type="button" class="cfg-puce${state.sous ? '' : ' on'}" data-sous="">Tout</button>` + f.sous.map(([nom]) => `<button type="button" class="cfg-puce${state.sous === nom ? ' on' : ''}" data-sous="${esc(nom)}">${esc(nom)}</button>`).join('')
      : '';
    $('cfgPuces').hidden = f.sous.length <= 1;
  }

  function carteService(s, couleur) {
    const on = state.sel.includes(s.id), ouvert = state.open.includes(s.id);
    const choisies = state.opts[s.id] || [];
    const opts = (s.options || []).map(o => o[2] > 0
      ? `<label class="cfg-opt"><input type="checkbox" data-opt="${esc(s.id + '|' + o[0])}" ${choisies.includes(o[0]) ? 'checked' : ''}><span>${esc(o[1])}</span><b>+ ${eur(o[2])}${s.mensuel ? '/mois' : ''}</b></label>`
      : `<div class="cfg-opt cfg-opt-inc"><span>✓ ${esc(o[1])}</span><b>${esc(o[3] || 'Inclus')}</b></div>`).join('');
    const liste = (t, a, cl) => a && a.length ? `<div class="cfg-liste cfg-l-${cl}"><b>${t}</b><ul>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '';
    return `<article class="cfg-svc${on ? ' on' : ''}" data-id="${s.id}" style="--c:${esc(couleur)}">
      <div class="cfg-svc-top">
        <span class="cfg-svc-i">${ico(s.icon)}</span>
        <span class="cfg-svc-t"><b>${esc(s.nom)}</b><em>${esc(prixCarte(s))}</em></span>
        <button type="button" class="cfg-add${on ? ' on' : ''}" data-sel="${s.id}" aria-pressed="${on}">${on ? '✓ Retirer' : '+ Ajouter'}</button>
      </div>
      <p class="cfg-svc-d">${esc(s.desc)}</p>
      <button type="button" class="cfg-det" data-det="${s.id}" aria-expanded="${ouvert}">Détails et options <span aria-hidden="true">${ouvert ? '▴' : '▾'}</span></button>
      ${ouvert ? `<div class="cfg-more">
        ${s.note ? `<p class="cfg-note">${esc(s.note)}</p>` : ''}
        ${liste('Ce qui est compris', s.compris, 'oui')}${liste('Ce qui n’est pas compris', s.pasCompris, 'pas')}
        ${opts ? `<div class="cfg-opts"><b>Options${s.mensuel ? ' (par mois)' : ''}</b>${opts}</div>` : ''}
      </div>` : ''}
    </article>`;
  }

  function renderCartes() {
    renderFormules(); renderCats();
    const f = FAMS.find(x => x.id === state.cat);
    const ids = f.sous.filter(([nom]) => !state.sous || nom === state.sous).flatMap(([, l]) => l);
    $('cfgCartes').innerHTML = ids.map(id => carteService(svc(id), f.couleur)).join('');
  }

  function renderResume() {
    const r = calc();
    const lignes = r.lines.map(l => `<li><span>${esc(l.label)}${l.mensuel ? ' <small>par mois</small>' : ''}</span><span>${esc(ligneVal(l))}</span></li>`
      + l.opts.map(o => `<li class="opt"><span>${esc(o.label)}</span><span>${esc(optVal(o, l))}</span></li>`).join('')).join('');
    const unePart = r.lines.some(l => !l.mensuel), moisPart = r.lines.some(l => l.mensuel);
    $('cfgResume').innerHTML = `<div class="cfg-resume-h"><span class="cfg-resume-n">${r.n ? 'Votre sélection' : 'Rien de choisi pour l’instant'}</span></div>
      ${r.n ? `<ul class="cfg-resume-ls">${lignes}</ul>
        <div class="cfg-tots">
          ${unePart ? `<div class="cfg-tot" id="cfgTotOnce"><span>À payer une fois</span><b>${esc(prixOnce(r))}</b></div>` : ''}
          ${moisPart ? `<div class="cfg-tot" id="cfgTotMois"><span>Par mois</span><b>${esc(eur(r.mois))}</b></div>` : ''}
        </div>
        ${r.des ? '<span class="cfg-resume-l">« dès » : prix de départ, confirmé dans votre devis.</span>' : ''}
        <button type="button" class="cfg-lien" data-nav="apercu">${apercu ? 'Masquer l’aperçu' : 'Voir mon devis tout de suite'}</button>`
      : '<span class="cfg-resume-l">Cliquez sur « Ajouter » : le service s’affiche ici avec son prix. Choisissez ses options dans « Détails et options ».</span>'}
      <ul class="cfg-garanties"><li>Devis gratuit et sans engagement</li><li>Offres mensuelles résiliables à tout moment</li><li>Réponse rapide, par WhatsApp ou par email</li></ul>`;
    $('cfgApercu').innerHTML = apercu && r.n ? devisDoc(r, 'APERÇU', {}) : '';
    majBarre(r);
  }

  /* ---------- barre collante (téléphone) : le total reste visible pendant qu'on coche, « Continuer » mène à la suite ---------- */
  const barre = document.createElement('div');
  barre.className = 'cfg-barre'; barre.id = 'cfgBarre'; barre.hidden = true;
  document.body.appendChild(barre);
  let dansCfg = false, navVisible = false, suivreNav = () => {};
  function majBarre(r) {
    r = r || calc();
    barre.innerHTML = `<span class="cfg-barre-t"><small>${r.n ? 'Ma sélection (' + r.n + ')' : 'Rien de choisi'}</small><b>${esc(r.n ? priceText(r) : 'Ajoutez un service')}</b></span>
      <button type="button" class="cfg-btn cfg-btn-p" data-barre="1" ${r.n ? '' : 'disabled'}>Continuer</button>`;
    barre.hidden = !(dansCfg && !navVisible && $('cfgKind'));
  }
  barre.addEventListener('click', e => {
    if (!e.target.closest('[data-barre]')) return;
    $('cfgKind').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(es => { es.forEach(x => { dansCfg = x.isIntersecting; }); majBarre(); }).observe(cible);
    const obsNav = new IntersectionObserver(es => { es.forEach(x => { navVisible = x.isIntersecting; }); majBarre(); });
    suivreNav = () => { const n = $('cfgNav'); if (n) obsNav.observe(n); };
  }

  function renderKind() {
    const k = state.kind;
    $('cfgKind').innerHTML = `<button type="button" class="cfg-kind-a${k === 'devis' ? ' on' : ''}" data-kind="devis" aria-pressed="${k === 'devis'}">
        <b>Connaître le prix</b><span>Devis estimatif affiché tout de suite, sans engagement</span></button>
      <button type="button" class="cfg-kind-a${k === 'rdv' ? ' on' : ''}" data-kind="rdv" aria-pressed="${k === 'rdv'}">
        <b>Prendre rendez-vous</b><span>Un échange par téléphone ou visio pour parler de votre projet</span></button>`;
  }

  function renderRdv() {
    $('cfgRdv').innerHTML = state.kind === 'rdv' ? `<div class="cfg-rdv">
        <label class="cfg-champ"><span>Quand souhaitez-vous l’échange ?</span>
          <input id="cfgDate" type="date" min="${addDays(todayISO(), 1)}" value="${esc(state.date)}"></label>
        <label class="cfg-champ"><span>Plage horaire</span>
          <span class="cfg-creneaux">${Object.entries(CRENEAUX).map(([k, c]) => `<button type="button" class="cfg-cren${state.creneau === k ? ' on' : ''}" data-creneau="${k}">${c.label}<small>${c.heures}</small></button>`).join('')}</span></label>
      </div>` : '';
  }

  function renderForm() {
    $('cfgForm').innerHTML = `<div class="cfg-form">
        <label class="cfg-champ"><span>Votre nom <em class="req">*</em></span><input id="cfgName" type="text" autocomplete="name" value="${esc(state.name)}"></label>
        <label class="cfg-champ"><span>Téléphone <em class="req">*</em></span><input id="cfgPhone" type="tel" inputmode="tel" autocomplete="tel" placeholder="0696 00 00 00" value="${esc(state.phone)}"></label>
        <label class="cfg-champ"><span>Email <em class="muted">(pour recevoir votre devis)</em></span><input id="cfgEmail" type="email" autocomplete="email" value="${esc(state.email)}"></label>
        <label class="cfg-champ"><span>Votre projet en quelques mots <em class="muted">(facultatif)</em></span><textarea id="cfgMsg" rows="2" placeholder="Votre activité, vos objectifs, vos réseaux…">${esc(state.msg)}</textarea></label>
        <label class="cfg-champ"><span>Vous recontacter par</span>
          <span class="cfg-creneaux">${Object.entries(CONTACT_PREF).map(([k, l]) => `<button type="button" class="cfg-cren${state.pref === k ? ' on' : ''}" data-pref="${k}">${esc(l)}</button>`).join('')}</span></label>
        <label class="cfg-consent"><input id="cfgConsent" type="checkbox" ${state.consent ? 'checked' : ''}><span>J’accepte d’être recontacté au sujet de ma demande. <em class="muted">Données utilisées uniquement pour y répondre.</em></span></label>
      </div>`;
  }

  function renderNav() {
    const r = calc();
    $('cfgNav').innerHTML = `<div class="cfg-nav"><button type="button" class="cfg-btn cfg-btn-p" data-nav="send" ${sending || !r.n ? 'disabled' : ''}>${sending ? 'Envoi en cours…' : state.kind === 'devis' ? 'Voir mon devis' : 'Réserver mon rendez-vous'}</button></div>`;
  }

  function render() { renderCartes(); renderResume(); renderKind(); renderRdv(); renderForm(); renderNav(); }
  function majChoix() { renderCartes(); renderResume(); renderNav(); }

  function error(msg) { const e = $('cfgErr'); e.textContent = msg; e.hidden = false; }

  /* ---------- devis document ---------- */
  function devisDoc(r, ref, client) {
    const rows = r.lines.map(l => `<tr><td>${esc(l.label)}</td><td>${esc(ligneVal(l))}</td></tr>`
      + l.opts.map(o => `<tr class="opt"><td>+ ${esc(o.label)}</td><td>${esc(optVal(o, l))}</td></tr>`).join('')).join('');
    const unePart = r.lines.some(l => !l.mensuel), moisPart = r.lines.some(l => l.mensuel);
    return `<article class="cfg-devis" id="cfgDevisDoc">
      <header class="cfg-devis-head">
        <div><b>IloTech Digital &amp; Marketing</b><small>Agence marketing et IA · Martinique · ${esc(CFG.tel)}</small><small>${esc(ENTREPRISE.exploitant)} · SIRET ${esc(ENTREPRISE.siret)}</small></div>
        <div class="cfg-devis-meta"><b>${ref === 'APERÇU' ? 'APERÇU DU DEVIS' : 'DEVIS ESTIMATIF'}</b>${ref === 'APERÇU' ? '' : `<span>N° ${esc(ref)}</span>`}<span>Émis le ${new Date().toLocaleDateString('fr-FR')}</span><span>Valable ${CFG.validiteDevis} jours</span></div>
      </header>
      <div class="cfg-devis-client"><span>CLIENT</span>${client.nom ? `<b>${esc(client.nom)}</b><span>${esc(client.contact)}</span>` : '<span class="muted">À compléter</span>'}</div>
      <table class="cfg-devis-table"><thead><tr><th>Service</th><th>Tarif</th></tr></thead><tbody>${rows}</tbody>
        <tfoot>${unePart ? `<tr class="tot-once"><td>Total à payer une fois</td><td>${esc(prixOnce(r))}</td></tr>` : ''}${moisPart ? `<tr class="tot-mois"><td>Total par mois</td><td>${esc(eur(r.mois))}</td></tr>` : ''}</tfoot></table>
      <ul class="cfg-devis-cond">
        <li>${esc(CFG.mentionPrix)}.${moisPart ? ' Offres mensuelles sans engagement, résiliables à tout moment.' : ''}</li>
        <li>Les montants « à payer une fois » et « par mois » sont distincts : ils ne s’additionnent pas.${r.des ? ' « dès » : prix de départ, confirmé précisément selon votre projet.' : ''}</li>
        <li>Devis gratuit et sans engagement.</li>
      </ul>
      <div class="cfg-devis-accord"><div><span>BON POUR ACCORD</span><small>Date et signature du client</small></div><div><span>IloTech Digital &amp; Marketing</span><small>Martinique</small></div></div>
    </article>`;
  }

  /* ---------- envoi ---------- */
  function recapText(lead, r) {
    const lines = [
      `${lead.kind === 'devis' ? 'Demande de devis' : 'Demande de rendez-vous'} ${lead.ref} — IloTech Digital & Marketing`,
      `Client : ${lead.name} — ${lead.phone} — ${lead.email}`,
      lead.kind === 'rdv' ? `Échange souhaité : ${lead.dateLabel}, ${lead.creneauLabel}` : '',
      '',
      ...r.lines.flatMap(l => [`- ${l.label} : ${ligneVal(l)}`].concat(l.opts.map(o => `    ${o.label} : ${optVal(o, l)}`))),
      '',
      r.lines.some(l => !l.mensuel) ? `À payer une fois : ${prixOnce(r)}` : '',
      r.lines.some(l => l.mensuel) ? `Par mois : ${eur(r.mois)}` : '',
      `Recontacter par : ${CONTACT_PREF[lead.pref]}`,
      lead.msg ? `\nProjet : ${lead.msg}` : ''
    ];
    return lines.filter(l => l !== '').join('\n');
  }

  function buildLead() {
    const r = calc();
    const now = new Date();
    const ref = (state.kind === 'devis' ? 'DEV-' : 'RDV-') + iso(now).slice(2).replace(/-/g, '') + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
    const cr = CRENEAUX[state.creneau];
    const lead = {
      ref, kind: state.kind, name: state.name, phone: state.phone, email: state.email, pref: state.pref, msg: state.msg,
      servicesLabel: r.lines.map(l => l.label + (l.opts.length ? ' (' + l.opts.map(o => o.label).join(', ') + ')' : '')).join(', '),
      dateLabel: state.kind === 'rdv' ? frDate(state.date) : '',
      creneauLabel: state.kind === 'rdv' && cr ? `${cr.label} (${cr.heures})` : ''
    };
    lead.recap = recapText(lead, r);
    return { lead, r, ref };
  }

  async function sendByEmail(lead, r) {
    const body = {
      _subject: `${lead.kind === 'devis' ? 'Demande de devis' : 'Nouveau rendez-vous'} ${lead.ref} — Digital & Marketing${lead.dateLabel ? ' — ' + lead.dateLabel : ''}`,
      _template: 'table', _captcha: 'false', _replyto: lead.email,
      _autoresponse: `Bonjour ${lead.name},\n\nNous avons bien reçu votre demande ${lead.ref}. L'agence Digital & Marketing vous recontacte rapidement.\n\n${lead.recap}\n\nIloTech Digital & Marketing — ${CFG.tel}`,
      email: lead.email,
      'Référence': lead.ref,
      'Demande': lead.kind === 'devis' ? 'Devis' : 'Rendez-vous',
      'Client': lead.name,
      'Téléphone': lead.phone,
      'Recontacter par': CONTACT_PREF[lead.pref],
      'Rendez-vous': lead.kind === 'rdv' ? `${lead.dateLabel}, ${lead.creneauLabel}` : '—',
      'Services': lead.servicesLabel,
      'Estimation': priceText(r),
      'Description': lead.msg || '—',
      'Récapitulatif': lead.recap
    };
    if (CFG.emailCopie) body._cc = CFG.emailCopie;
    if (!lead.email) { delete body._replyto; delete body._autoresponse; body.email = 'Pas d’email (rappeler au ' + lead.phone + ')'; }
    try {
      const res = await fetch('https://formsubmit.co/ajax/' + encodeURIComponent(CFG.emailReception), {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body)
      });
      const j = await res.json();
      return j.success === true || j.success === 'true';
    } catch (e) { return false; }
  }

  async function send() {
    if (sending) return;
    const r = calc();
    state.name = $('cfgName').value.trim();
    state.phone = $('cfgPhone').value.trim();
    state.email = $('cfgEmail').value.trim();
    state.msg = $('cfgMsg').value.trim();
    state.consent = $('cfgConsent').checked;
    if (state.kind === 'rdv') state.date = $('cfgDate') ? $('cfgDate').value : '';

    if (!state.name || !state.phone) return error('Merci d’indiquer votre nom et votre téléphone.');
    if (state.email && !/^\S+@\S+\.\S+$/.test(state.email)) return error('L’adresse email n’est pas valide (vous pouvez aussi la laisser vide).');
    if (state.pref === 'email' && !state.email) return error('Indiquez votre email, ou choisissez WhatsApp ou un appel.');
    if (digits(state.phone).length < 10) return error('Le numéro de téléphone n’est pas valide.');
    if (state.kind === 'rdv') {
      if (!state.date) return error('Choisissez une date pour l’échange.');
      if (state.date < addDays(todayISO(), 1)) return error('Les rendez-vous se prennent à partir de demain. Pour aujourd’hui, appelez-nous.');
      if (!state.creneau) return error('Choisissez une plage horaire (matin ou après-midi).');
    }
    if (!state.consent) return error('Merci de cocher la case d’accord pour être recontacté.');

    const { lead, ref } = buildLead();
    sending = true; renderNav();
    const mailed = CFG.emailReception ? await sendByEmail(lead, r) : false;
    sending = false;
    const received = mailed;

    if (state.kind === 'devis') {
      cible.innerHTML = `<div class="cfg-succes">
        <div class="cfg-status ${received ? 'ok' : ''}">${received ? `✓ Votre demande de devis est transmise. Une copie vous est envoyée par email, et nous vous recontactons par ${CONTACT_PREF[state.pref].toLowerCase()}.` : 'Voici votre devis estimatif. Envoyez-le-nous sur WhatsApp pour le confirmer.'}</div>
        <div class="cfg-actions">
          <button type="button" class="cfg-btn cfg-btn-p" data-nav="rdv">J’accepte : prendre rendez-vous</button>
          <a class="cfg-btn cfg-btn-wa" href="${waUrl(lead.recap)}" target="_blank" rel="noopener">${received ? 'Discuter' : 'Envoyer'} sur WhatsApp</a>
          <button type="button" class="cfg-btn" data-nav="print">Imprimer / PDF</button>
        </div>
        ${devisDoc(r, ref, { nom: lead.name, contact: [lead.phone, lead.email].filter(Boolean).join(' · ') })}
        <p class="cfg-centre"><button type="button" class="cfg-lien" data-nav="reset">Faire une nouvelle demande</button></p>
      </div>`;
    } else {
      cible.innerHTML = `<div class="cfg-succes">
        <div class="cfg-okmark ${received ? '' : 'warn'}">${received ? '✓' : '!'}</div>
        <h3>${received ? `Merci ${esc(lead.name)}, votre demande est bien reçue` : 'Dernière étape : envoyez-nous votre demande'}</h3>
        <span class="cfg-ref">${esc(ref)}</span>
        <p>${received ? `Nous vous recontactons par <b>${CONTACT_PREF[state.pref].toLowerCase()}</b> pour confirmer votre échange du <b>${esc(lead.dateLabel)}</b>, ${esc(lead.creneauLabel.toLowerCase())}.${lead.email ? ' Un email récapitulatif vient de vous être envoyé.' : ''}` : 'Votre demande est prête. Envoyez-la-nous sur WhatsApp pour réserver votre créneau.'}</p>
        <div class="cfg-actions">
          <a class="cfg-btn ${received ? '' : 'cfg-btn-wa'}" href="${waUrl(lead.recap)}" target="_blank" rel="noopener">${received ? 'Écrire' : 'Envoyer'} sur WhatsApp</a>
          <a class="cfg-btn" href="${telUrl()}">${esc(CFG.tel)}</a>
        </div>
        <pre class="cfg-recap">${esc(lead.recap)}</pre>
        <p class="cfg-centre"><button type="button" class="cfg-lien" data-nav="reset">Faire une nouvelle demande</button></p>
      </div>`;
    }
    navVisible = false; barre.hidden = true;
    cible.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function reset() {
    state = structuredClone(DEFAUT);
    apercu = false;
    mount();
    render();
  }

  /* ---------- sélection ---------- */
  function ajouter(id) {
    if (!state.sel.includes(id)) state.sel.push(id);
    const f = famDe(id); if (f) { state.cat = f.id; state.sous = ''; }
  }
  function retirer(id) { state.sel = state.sel.filter(x => x !== id); delete state.opts[id]; }

  /* ---------- événements (délégation, aucun onclick en ligne) ---------- */
  cible.addEventListener('click', e => {
    const t = e.target.closest('[data-sel],[data-pack],[data-cat],[data-sous],[data-det],[data-kind],[data-creneau],[data-pref]');
    if (!t) return;
    if (t.dataset.sel) {
      const id = t.dataset.sel;
      if (state.sel.includes(id)) retirer(id); else state.sel.push(id);
      majChoix();
    } else if (t.dataset.pack) {
      const f = FORMULES.find(x => x.id === t.dataset.pack);
      if (f.ids.every(id => state.sel.includes(id))) f.ids.forEach(retirer); else f.ids.forEach(ajouter);
      majChoix();
    } else if (t.dataset.cat) {
      state.cat = t.dataset.cat; state.sous = '';
      renderCartes();
    } else if (t.hasAttribute('data-sous')) {
      state.sous = t.dataset.sous;
      renderCartes();
    } else if (t.dataset.det) {
      state.open = state.open.includes(t.dataset.det) ? state.open.filter(x => x !== t.dataset.det) : state.open.concat(t.dataset.det);
      renderCartes();
    } else if (t.dataset.kind) {
      state.kind = t.dataset.kind;
      renderKind(); renderRdv(); renderNav();
    } else if (t.dataset.creneau) {
      state.creneau = t.dataset.creneau;
      renderRdv();
    } else if (t.dataset.pref) {
      state.pref = t.dataset.pref;
      renderForm();
    }
  });

  cible.addEventListener('change', e => {
    if (e.target.id === 'cfgConsent') { state.consent = e.target.checked; return; }
    const o = e.target.dataset && e.target.dataset.opt;
    if (!o) return;
    const [sid, oid] = o.split('|');
    const l = state.opts[sid] || [];
    state.opts[sid] = e.target.checked ? l.concat(oid) : l.filter(x => x !== oid);
    if (e.target.checked && !state.sel.includes(sid)) state.sel.push(sid);   // cocher une option choisit aussi le service
    majChoix();
    const c = document.querySelector('[data-opt="' + o + '"]'); if (c) c.focus({ preventScroll: true });
  });

  // persiste les champs texte à la frappe (le re-rendu ne perd pas la saisie)
  cible.addEventListener('input', e => {
    const id = e.target.id;
    if (id === 'cfgDate') state.date = e.target.value;
    else if (id === 'cfgMsg') state.msg = e.target.value;
    else if (id === 'cfgName') state.name = e.target.value;
    else if (id === 'cfgPhone') state.phone = e.target.value;
    else if (id === 'cfgEmail') state.email = e.target.value;
  });

  function onNav(a) {
    if (a === 'send') send();
    else if (a === 'rdv') { state.kind = 'rdv'; mount(); render(); cible.scrollIntoView({ behavior: 'smooth' }); }
    else if (a === 'apercu') { apercu = !apercu; renderResume(); if (apercu) $('cfgApercu').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    else if (a === 'print') window.print();
    else if (a === 'reset') reset();
  }
  // cible contient aussi cfgNav (la barre du bas) et les écrans de résultat : une seule délégation suffit
  cible.addEventListener('click', e => { const t = e.target.closest('[data-nav]'); if (t) onNav(t.dataset.nav); });

  // pré-sélection depuis les vitrines / formules de la page (data-cfg-sel / data-cfg-pack, anciens identifiants compris)
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-cfg-sel],[data-cfg-pack]');
    if (!a) return;
    resoudre(a.dataset.cfgSel || a.dataset.cfgPack).forEach(ajouter); cocherOption(a.dataset.cfgSel);
    majChoix();
  });

  const offre = new URLSearchParams(location.search).get('offre');
  if (offre) { resoudre(offre).forEach(ajouter); cocherOption(offre); }

  mount();
  render();
  if (offre && state.sel.length) cible.scrollIntoView({ block: 'start' });
})();
