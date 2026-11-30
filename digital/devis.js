/* =====================================================================
   IloTech Digital & Marketing — configurateur (choisir ses services →
   devis ou rendez-vous → coordonnées). Autonome : données, état, rendu
   et envoi inclus. Même logique que le configurateur des Services
   d'ilo-tech.com, mais pour l'agence digitale (services mensuels).
   ===================================================================== */
(() => {
  'use strict';

  /* ---------- configuration (mêmes canaux que le site principal) ---------- */
  const CFG = {
    email: 'ilotech.contact@gmail.com',          // adresse affichée / réponse
    emailReception: 'ilotech.contact@gmail.com', // reçoit chaque demande (FormSubmit)
    emailCopie: 'nolan.bourt@gmail.com',
    endpoint: '',                                 // moteur Google optionnel (tableau + planning) — laissé vide : envoi par email + WhatsApp
    tel: '0696 48 26 78',
    telIntl: '596696482678',                      // numéro WhatsApp (sans +)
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

  /* ---------- les services de l'agence (mensuels) ---------- */
  const SERVICES = [
    { id: 'reseaux', nom: 'Réseaux sociaux', prix: 149, desc: 'Instagram, Facebook, TikTok, YouTube Shorts, LinkedIn et fiche Google : un calendrier, plusieurs comptes ou marques, un bilan chaque mois.' },
    { id: 'contenus', nom: 'Contenus créés avec l’IA', prix: 199, desc: 'Vidéos courtes avec voix, musique et sous-titres, carrousels et visuels. 8 vidéos + 8 visuels par mois.' },
    { id: 'publication', nom: 'Publication automatique', prix: 0, inclus: true, desc: 'Les contenus partent tout seuls sur tous vos comptes, chaque vidéo aussi en story. Inclus avec une offre mensuelle.' },
    { id: 'automatisation', nom: 'Automatisation CRM, devis, factures', prix: 149, des: true, desc: 'CRM rempli tout seul, brouillons de devis, relances de factures, rappels WhatsApp. Chiffré selon vos outils.' },
    { id: 'assistant', nom: 'Assistant IA pour vos clients', prix: 149, des: true, desc: 'Des réponses immédiates 7 j/7 sur votre site ou WhatsApp, avec vos informations, et la main à l’humain quand il faut.' }
  ];
  const FORMULES = [
    { id: 'f-reseaux', nom: 'Réseaux sociaux', prix: 149, services: ['reseaux', 'publication'], note: 'Être présent partout' },
    { id: 'f-contenus', nom: 'Contenus IA + publication', prix: 199, vedette: true, services: ['contenus', 'publication'], note: 'Le plus complet' },
    { id: 'f-auto', nom: 'Automatisation & IA', prix: 149, des: true, services: ['automatisation', 'assistant'], note: 'Gagner du temps' }
  ];
  const CRENEAUX = { matin: { label: 'Matin', heures: '8 h – 12 h' }, aprem: { label: 'Après-midi', heures: '13 h – 17 h' } };
  const CONTACT_PREF = { whatsapp: 'WhatsApp', email: 'Email', appel: 'Un appel' };
  const STEPS = ['Vos services', 'Devis ou rendez-vous', 'Vos coordonnées'];

  const DEFAUT = { step: 1, kind: '', sel: [], pack: null, date: '', creneau: '', name: '', phone: '', email: '', pref: 'whatsapp', msg: '', consent: false };
  let state = structuredClone(DEFAUT);
  let sending = false;

  const $ = id => document.getElementById(id);

  /* ---------- calcul ---------- */
  function calc() {
    const pack = state.pack ? FORMULES.find(f => f.id === state.pack) : null;
    const lines = [];
    let total = 0;
    if (pack) {
      lines.push({ label: 'Formule « ' + pack.nom + ' »', prix: pack.prix, des: !!pack.des, inclus: false });
      if (!pack.des) total += pack.prix;
    }
    SERVICES.forEach(s => {
      if (!state.sel.includes(s.id)) return;
      if (pack && pack.services.includes(s.id)) return; // déjà compris dans la formule
      lines.push({ label: s.nom, prix: s.prix, des: !!s.des, inclus: !!s.inclus });
      if (!s.inclus && !s.des) total += s.prix;
    });
    const des = lines.some(l => l.des);
    return { lines, total, des, n: lines.length };
  }
  const priceText = r => {
    if (!r.n) return '—';
    if (r.des) return 'dès ' + eur(r.total) + '/mois';
    if (r.total) return eur(r.total) + '/mois';
    return 'Inclus avec une offre mensuelle';
  };

  /* ---------- rendu ---------- */
  function renderSteps() {
    $('cfgSteps').innerHTML = STEPS.map((s, i) => {
      const n = i + 1, cur = state.step === n, done = state.step > n;
      return `<li class="${cur ? 'on' : ''}${done ? ' done' : ''}"><span class="n">${done ? '✓' : n}</span><span class="t">${esc(s)}</span></li>`;
    }).join('');
  }

  function summary() {
    const r = calc();
    const labels = r.lines.map(l => l.label).join(', ');
    return `<div class="cfg-resume">
      <div><span class="cfg-resume-n">${r.n ? r.n + ' sélection' + (r.n > 1 ? 's' : '') : 'Rien de choisi'}</span>
        ${r.n ? `<span class="cfg-resume-l">${esc(labels)}</span>` : ''}</div>
      <b>${esc(priceText(r))}</b>
    </div>`;
  }

  function carteService(s) {
    const on = state.sel.includes(s.id);
    const prix = s.inclus ? 'Inclus' : (s.des ? 'dès ' : '') + eur(s.prix) + '/mois';
    return `<button type="button" class="cfg-carte${on ? ' on' : ''}" data-sel="${s.id}" aria-pressed="${on}">
      <span class="cfg-carte-t"><b>${esc(s.nom)}</b><em>${esc(prix)}</em></span>
      <span class="cfg-carte-d">${esc(s.desc)}</span>
      <span class="cfg-coche">${on ? '✓' : '+'}</span>
    </button>`;
  }

  function carteFormule(f) {
    const on = state.pack === f.id;
    const prix = (f.des ? 'dès ' : '') + eur(f.prix) + '/mois';
    return `<button type="button" class="cfg-formule${on ? ' on' : ''}${f.vedette ? ' vedette' : ''}" data-pack="${f.id}" aria-pressed="${on}">
      <span class="cfg-formule-note">${esc(f.note)}</span>
      <b>${esc(f.nom)}</b>
      <em>${esc(prix)}</em>
      <span class="cfg-coche">${on ? '✓' : 'Choisir'}</span>
    </button>`;
  }

  function step1() {
    return `<div class="cfg-bloc">
      ${summary()}
      <h3>1 · Que voulez-vous nous confier ?</h3>
      <p class="cfg-sous">Cochez un ou plusieurs services. Tout est mensuel et sans engagement.</p>
      <div class="cfg-cartes">${SERVICES.map(carteService).join('')}</div>
      <h3 class="cfg-ou">Ou choisissez une formule</h3>
      <div class="cfg-formules">${FORMULES.map(carteFormule).join('')}</div>
    </div>`;
  }

  function kindTiles() {
    const k = state.kind;
    return `<div class="cfg-kind">
      <button type="button" class="cfg-kind-a${k === 'devis' ? ' on' : ''}" data-kind="devis" aria-pressed="${k === 'devis'}">
        <b>Connaître le prix</b><span>Devis estimatif affiché tout de suite, sans engagement</span></button>
      <button type="button" class="cfg-kind-a${k === 'rdv' ? ' on' : ''}" data-kind="rdv" aria-pressed="${k === 'rdv'}">
        <b>Prendre rendez-vous</b><span>Un échange par téléphone ou visio pour parler de votre projet</span></button>
    </div>`;
  }

  function step2() {
    const isRdv = state.kind === 'rdv';
    const min = addDays(todayISO(), 1);
    let extra = '';
    if (isRdv) {
      extra = `<div class="cfg-rdv">
        <label class="cfg-champ"><span>Quand souhaitez-vous l’échange ?</span>
          <input id="cfgDate" type="date" min="${min}" value="${esc(state.date)}"></label>
        <label class="cfg-champ"><span>Plage horaire</span>
          <span class="cfg-creneaux">${Object.entries(CRENEAUX).map(([k, c]) => `<button type="button" class="cfg-cren${state.creneau === k ? ' on' : ''}" data-creneau="${k}">${c.label}<small>${c.heures}</small></button>`).join('')}</span></label>
      </div>`;
    }
    return `<div class="cfg-bloc">
      ${summary()}
      <h3>2 · Devis ou rendez-vous ?</h3>
      <p class="cfg-sous">${state.kind === 'devis' ? 'Le devis s’affiche dès la fin, sans engagement.' : 'Nous vous rappelons à l’heure qui vous arrange.'}</p>
      ${kindTiles()}
      ${extra}
      <label class="cfg-champ"><span>Votre projet en quelques mots <em class="muted">(facultatif)</em></span>
        <textarea id="cfgMsg" rows="3" placeholder="Votre activité, vos objectifs, vos réseaux…">${esc(state.msg)}</textarea></label>
    </div>`;
  }

  function step3() {
    return `<div class="cfg-bloc">
      ${summary()}
      <h3>3 · Comment vous joindre ?</h3>
      <div class="cfg-form">
        <label class="cfg-champ"><span>Votre nom <em class="req">*</em></span><input id="cfgName" type="text" autocomplete="name" value="${esc(state.name)}"></label>
        <label class="cfg-champ"><span>Téléphone <em class="req">*</em></span><input id="cfgPhone" type="tel" inputmode="tel" autocomplete="tel" placeholder="0696 00 00 00" value="${esc(state.phone)}"></label>
        <label class="cfg-champ"><span>Email <em class="muted">(pour recevoir votre devis)</em></span><input id="cfgEmail" type="email" autocomplete="email" value="${esc(state.email)}"></label>
        <label class="cfg-champ"><span>Vous recontacter par</span>
          <span class="cfg-creneaux">${Object.entries(CONTACT_PREF).map(([k, l]) => `<button type="button" class="cfg-cren${state.pref === k ? ' on' : ''}" data-pref="${k}">${esc(l)}</button>`).join('')}</span></label>
        <label class="cfg-consent"><input id="cfgConsent" type="checkbox" ${state.consent ? 'checked' : ''}><span>J’accepte d’être recontacté au sujet de ma demande. <em class="muted">Données utilisées uniquement pour y répondre.</em></span></label>
      </div>
    </div>`;
  }

  function renderNav() {
    const r = calc();
    const back = state.step > 1 ? `<button type="button" class="cfg-btn" data-nav="back">← Retour</button>` : '';
    const fwd = state.step < 3
      ? `<button type="button" class="cfg-btn cfg-btn-p" data-nav="next" ${state.step === 1 && !r.n ? 'disabled' : ''}>${state.step === 1 ? 'Continuer : devis ou rendez-vous' : 'Continuer : vos coordonnées'}</button>`
      : `<button type="button" class="cfg-btn cfg-btn-p" data-nav="send" ${sending ? 'disabled' : ''}>${sending ? 'Envoi en cours…' : state.kind === 'devis' ? 'Voir mon devis' : 'Réserver mon rendez-vous'}</button>`;
    $('cfgNav').innerHTML = `<div class="cfg-nav">${back}${fwd}</div>`;
  }

  function render() {
    renderSteps();
    $('cfgErr').hidden = true;
    $('cfgApp').innerHTML = state.step === 1 ? step1() : state.step === 2 ? step2() : step3();
    renderNav();
  }

  function error(msg) { const e = $('cfgErr'); e.textContent = msg; e.hidden = false; }

  /* ---------- navigation ---------- */
  function next() {
    if (state.step === 1) {
      if (!calc().n) return error('Choisissez au moins un service ou une formule.');
      if (state.pack) state.sel = []; // une formule : on vide la sélection individuelle (elle est comprise)
      state.step = 2;
    } else if (state.step === 2) {
      if (!state.kind) return error('Choisissez : connaître le prix ou prendre rendez-vous.');
      if (state.kind === 'rdv') {
        state.date = $('cfgDate').value;
        if (!state.date) return error('Choisissez une date pour l’échange.');
        if (state.date < addDays(todayISO(), 1)) return error('Les rendez-vous se prennent à partir de demain. Pour aujourd’hui, appelez-nous.');
        if (!state.creneau) return error('Choisissez une plage horaire (matin ou après-midi).');
      }
      state.msg = $('cfgMsg').value;
      state.step = 3;
    }
    render();
  }

  function back() { if (state.step > 1) { state.step--; render(); } }

  /* ---------- devis document ---------- */
  function devisDoc(r, ref, client, apercu) {
    const val = l => (l.inclus ? 'Inclus' : (l.des ? 'dès ' : '') + eur(l.prix) + '/mois');
    const rows = r.lines.map(l => `<tr><td>${esc(l.label)}${l.inclus ? '<small>Compris dans une offre mensuelle</small>' : ''}</td><td>${val(l)}</td></tr>`).join('');
    const total = (r.des ? 'dès ' : '') + eur(r.total) + '/mois';
    return `<article class="cfg-devis" id="cfgDevisDoc">
      <header class="cfg-devis-head">
        <div><b>IloTech Digital &amp; Marketing</b><small>Agence marketing et IA · Martinique · ${esc(CFG.tel)}</small><small>Erwan Labiche, Entrepreneur individuel (EI) · SIRET 104 702 436 00015</small></div>
        <div class="cfg-devis-meta"><b>${apercu ? 'APERÇU DU DEVIS' : 'DEVIS ESTIMATIF'}</b><span>N° ${esc(ref)}</span><span>Émis le ${new Date().toLocaleDateString('fr-FR')}</span><span>Valable ${CFG.validiteDevis} jours</span></div>
      </header>
      <div class="cfg-devis-client"><span>CLIENT</span>${client.nom ? `<b>${esc(client.nom)}</b><span>${esc(client.contact)}</span>` : '<span class="muted">À compléter : vos coordonnées sont demandées pour recevoir le devis officiel.</span>'}</div>
      <table class="cfg-devis-table"><thead><tr><th>Service</th><th>Tarif mensuel</th></tr></thead><tbody>${rows}</tbody>
        <tfoot><tr><td>Total estimé par mois</td><td>${total}</td></tr></tfoot></table>
      <ul class="cfg-devis-cond">
        <li>${esc(CFG.mentionPrix)}. Offres mensuelles sans engagement, résiliables à tout moment.</li>
        <li>Devis gratuit et sans engagement. L’« automatisation » et l’« assistant IA » sont chiffrés précisément après étude de vos outils.</li>
      </ul>
      ${apercu ? '' : '<div class="cfg-devis-accord"><div><span>BON POUR ACCORD</span><small>Date et signature du client</small></div><div><span>IloTech Digital &amp; Marketing</span><small>Martinique</small></div></div>'}
    </article>`;
  }

  /* ---------- envoi ---------- */
  function recapText(lead, r) {
    const lines = [
      `${lead.kind === 'devis' ? 'Demande de devis' : 'Demande de rendez-vous'} ${lead.ref} — IloTech Digital & Marketing`,
      `Client : ${lead.name} — ${lead.phone} — ${lead.email}`,
      lead.kind === 'rdv' ? `Échange souhaité : ${lead.dateLabel}, ${lead.creneauLabel}` : '',
      '',
      ...r.lines.map(l => `- ${l.label} : ${l.inclus ? 'inclus' : (l.des ? 'dès ' : '') + eur(l.prix) + '/mois'}`),
      '',
      `Estimation : ${priceText(r)}`,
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
    const packNom = state.pack ? FORMULES.find(f => f.id === state.pack).nom : null;
    const lead = {
      ref, kind: state.kind, name: state.name, phone: state.phone, email: state.email, pref: state.pref, msg: state.msg,
      servicesLabel: (packNom ? ['Formule « ' + packNom + ' »'] : []).concat(state.sel.filter(id => !state.pack).map(id => SERVICES.find(s => s.id === id).nom)).join(', '),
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
    state.name = $('cfgName').value.trim();
    state.phone = $('cfgPhone').value.trim();
    state.email = $('cfgEmail').value.trim();
    state.consent = $('cfgConsent').checked;
    if (!state.name || !state.phone) return error('Merci d’indiquer votre nom et votre téléphone.');
    if (state.email && !/^\S+@\S+\.\S+$/.test(state.email)) return error('L’adresse email n’est pas valide (vous pouvez aussi la laisser vide).');
    if (state.pref === 'email' && !state.email) return error('Indiquez votre email, ou choisissez WhatsApp ou un appel.');
    if (digits(state.phone).length < 10) return error('Le numéro de téléphone n’est pas valide.');
    if (!state.consent) return error('Merci de cocher la case d’accord pour être recontacté.');

    const { lead, r, ref } = buildLead();
    sending = true; renderNav();
    const mailed = CFG.emailReception ? await sendByEmail(lead, r) : false;
    sending = false;
    const received = mailed;

    $('cfgSteps').innerHTML = STEPS.map((s, i) => `<li class="done"><span class="n">0${i + 1}</span><span class="t">${esc(s)}</span></li>`).join('');
    $('cfgNav').innerHTML = '';
    $('cfgApp').scrollIntoView({ behavior: 'smooth', block: 'start' });

    if (state.kind === 'devis') {
      $('cfgApp').innerHTML = `<div class="cfg-succes">
        <div class="cfg-status ${received ? 'ok' : ''}">${received ? `✓ Votre demande de devis est transmise. Une copie vous est envoyée par email, et nous vous recontactons par ${CONTACT_PREF[state.pref].toLowerCase()}.` : 'Voici votre devis estimatif. Envoyez-le-nous sur WhatsApp pour le confirmer.'}</div>
        <div class="cfg-actions">
          <button type="button" class="cfg-btn cfg-btn-p" data-nav="rdv">J’accepte : prendre rendez-vous</button>
          <a class="cfg-btn cfg-btn-wa" href="${waUrl(lead.recap)}" target="_blank" rel="noopener">${received ? 'Discuter' : 'Envoyer'} sur WhatsApp</a>
          <button type="button" class="cfg-btn" data-nav="print">Imprimer / PDF</button>
        </div>
        ${devisDoc(r, ref, { nom: lead.name, contact: [lead.phone, lead.email].filter(Boolean).join(' · ') }, false)}
        <p class="cfg-centre"><button type="button" class="cfg-lien" data-nav="reset">Faire une nouvelle demande</button></p>
      </div>`;
    } else {
      $('cfgApp').innerHTML = `<div class="cfg-succes">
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
  }

  function reset() { state = structuredClone(DEFAUT); render(); }

  /* ---------- événements (délégation, aucun onclick en ligne) ---------- */
  $('cfgApp').addEventListener('click', e => {
    const t = e.target.closest('[data-sel],[data-pack],[data-kind],[data-creneau],[data-pref]');
    if (!t) return;
    if (t.dataset.sel) {
      const id = t.dataset.sel;
      state.sel = state.sel.includes(id) ? state.sel.filter(x => x !== id) : state.sel.concat(id);
      render();
    } else if (t.dataset.pack) {
      state.pack = state.pack === t.dataset.pack ? null : t.dataset.pack;
      render();
    } else if (t.dataset.kind) {
      state.kind = t.dataset.kind;
      render();
    } else if (t.dataset.creneau) {
      state.creneau = t.dataset.creneau;
      render();
    } else if (t.dataset.pref) {
      state.pref = t.dataset.pref;
      render();
    }
  });

  $('cfgApp').addEventListener('change', e => {
    if (e.target.id === 'cfgConsent') state.consent = e.target.checked;
  });

  // persiste les champs texte à la frappe (le re-rendu ne perd pas la saisie)
  $('cfgApp').addEventListener('input', e => {
    const id = e.target.id;
    if (id === 'cfgDate') state.date = e.target.value;
    else if (id === 'cfgMsg') state.msg = e.target.value;
    else if (id === 'cfgName') state.name = e.target.value;
    else if (id === 'cfgPhone') state.phone = e.target.value;
    else if (id === 'cfgEmail') state.email = e.target.value;
  });

  function onNav(a) {
    if (a === 'next') next();
    else if (a === 'back') back();
    else if (a === 'send') send();
    else if (a === 'rdv') { state.kind = 'rdv'; state.step = 2; render(); }
    else if (a === 'print') window.print();
    else if (a === 'reset') reset();
  }
  // actions data-nav : dans la barre du bas ET dans les écrans de résultat (devis / confirmation)
  $('cfgNav').addEventListener('click', e => { const t = e.target.closest('[data-nav]'); if (t) onNav(t.dataset.nav); });
  $('cfgApp').addEventListener('click', e => { const t = e.target.closest('[data-nav]'); if (t) onNav(t.dataset.nav); });

  render();
})();
