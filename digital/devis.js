/* =====================================================================
   IloTech Digital & Marketing — configurateur en un seul écran : choisir
   ses services (total en direct) → devis ou rendez-vous → coordonnées.
   Même logique que le configurateur des Services d'ilo-tech.com, version
   agence digitale (services mensuels).
   ===================================================================== */
(() => {
  'use strict';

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

  /* ---------- les services de l'agence (mensuels) ---------- */
  const SERVICES = [
    { id: 'reseaux', nom: 'Réseaux sociaux', prix: 149, desc: 'Instagram, Facebook, TikTok, YouTube Shorts, LinkedIn et fiche Google : un calendrier, plusieurs comptes, un bilan chaque mois.' },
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

  const DEFAUT = { kind: 'devis', sel: [], pack: null, date: '', creneau: '', name: '', phone: '', email: '', pref: 'whatsapp', msg: '', consent: false };
  let state = structuredClone(DEFAUT);
  let sending = false;
  let apercu = false;   // aperçu du devis sans coordonnées

  const $ = id => document.getElementById(id);

  /* squelette (deux colonnes) : services à gauche, choix + coordonnées à droite */
  const SKELETON = `<div class="cfg-g">
      <h3 class="cfg-titre">1 · Vos services</h3>
      <div class="cfg-cartes" id="cfgCartes"></div>
    </div>
    <div class="cfg-d">
      <div class="cfg-resume" id="cfgResume"></div>
      <div id="cfgApercu"></div>
      <h3 class="cfg-titre">2 · Devis ou rendez-vous</h3>
      <div class="cfg-kind" id="cfgKind"></div>
      <div id="cfgRdv"></div>
      <h3 class="cfg-titre">3 · Vos coordonnées</h3>
      <div id="cfgForm"></div>
      <div class="cfg-err" id="cfgErr" role="alert" hidden></div>
      <div id="cfgNav"></div>
    </div>`;

  function mount() { $('cfgApp').innerHTML = SKELETON; suivreNav(); }

  /* ---------- calcul ---------- */
  function calc() {
    const pack = state.pack ? FORMULES.find(f => f.id === state.pack) : null;
    const lines = [];
    let total = 0;
    if (pack) {
      lines.push({ label: 'Formule « ' + pack.nom + ' »', prix: pack.prix, des: !!pack.des, inclus: false });
      total += pack.prix;
    }
    SERVICES.forEach(s => {
      if (!state.sel.includes(s.id)) return;
      if (pack && pack.services.includes(s.id)) return;
      lines.push({ label: s.nom, prix: s.prix, des: !!s.des, inclus: !!s.inclus });
      if (!s.inclus) total += s.prix;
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

  /* ---------- rendu des zones (indépendant : la saisie n'est jamais perdue) ---------- */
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
      <span class="cfg-coche cfg-coche-txt">${on ? '✓ Choisi' : 'Choisir'}</span>
    </button>`;
  }

  function renderCartes() {
    $('cfgCartes').innerHTML = SERVICES.map(carteService).join('') + '<h3 class="cfg-ou">Ou une formule</h3><div class="cfg-formules">' + FORMULES.map(carteFormule).join('') + '</div>';
  }

  const ligneVal = l => l.inclus ? 'Inclus' : (l.des ? 'dès ' : '') + eur(l.prix) + '/mois';
  function renderResume() {
    const r = calc();
    $('cfgResume').innerHTML = `<div class="cfg-resume-h"><span class="cfg-resume-n">${r.n ? 'Votre sélection' : 'Rien de choisi pour l’instant'}</span><b>${esc(priceText(r))}</b></div>
      ${r.n ? `<ul class="cfg-resume-ls">${r.lines.map(l => `<li><span>${esc(l.label)}</span><span>${esc(ligneVal(l))}</span></li>`).join('')}</ul>
        <button type="button" class="cfg-lien" data-nav="apercu">${apercu ? 'Masquer l’aperçu' : 'Voir mon devis tout de suite'}</button>`
      : '<span class="cfg-resume-l">Cochez un service ou une formule : il s’affiche ici avec son prix.</span>'}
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
    barre.innerHTML = `<span class="cfg-barre-t"><small>${r.n ? 'Ma sélection (' + r.n + ')' : 'Rien de choisi'}</small><b>${esc(r.n ? priceText(r) : 'Cochez un service')}</b></span>
      <button type="button" class="cfg-btn cfg-btn-p" data-barre="1" ${r.n ? '' : 'disabled'}>Continuer</button>`;
    barre.hidden = !(dansCfg && !navVisible && $('cfgKind'));
  }
  barre.addEventListener('click', e => {
    if (!e.target.closest('[data-barre]')) return;
    $('cfgResume').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(es => { es.forEach(x => { dansCfg = x.isIntersecting; }); majBarre(); }).observe($('cfgApp'));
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

  function error(msg) { const e = $('cfgErr'); e.textContent = msg; e.hidden = false; }

  /* ---------- devis document ---------- */
  function devisDoc(r, ref, client) {
    const rows = r.lines.map(l => `<tr><td>${esc(l.label)}${l.inclus ? '<small>Compris dans une offre mensuelle</small>' : ''}</td><td>${ligneVal(l)}</td></tr>`).join('');
    const total = (r.des ? 'dès ' : '') + eur(r.total) + '/mois';
    return `<article class="cfg-devis" id="cfgDevisDoc">
      <header class="cfg-devis-head">
        <div><b>IloTech Digital &amp; Marketing</b><small>Agence marketing et IA · Martinique · ${esc(CFG.tel)}</small><small>Erwan Labiche, Entrepreneur individuel (EI) · SIRET 104 702 436 00015</small></div>
        <div class="cfg-devis-meta"><b>${ref === 'APERÇU' ? 'APERÇU DU DEVIS' : 'DEVIS ESTIMATIF'}</b>${ref === 'APERÇU' ? '' : `<span>N° ${esc(ref)}</span>`}<span>Émis le ${new Date().toLocaleDateString('fr-FR')}</span><span>Valable ${CFG.validiteDevis} jours</span></div>
      </header>
      <div class="cfg-devis-client"><span>CLIENT</span>${client.nom ? `<b>${esc(client.nom)}</b><span>${esc(client.contact)}</span>` : '<span class="muted">À compléter</span>'}</div>
      <table class="cfg-devis-table"><thead><tr><th>Service</th><th>Tarif mensuel</th></tr></thead><tbody>${rows}</tbody>
        <tfoot><tr><td>Total estimé par mois</td><td>${total}</td></tr></tfoot></table>
      <ul class="cfg-devis-cond">
        <li>${esc(CFG.mentionPrix)}. Offres mensuelles sans engagement, résiliables à tout moment.</li>
        <li>Devis gratuit et sans engagement. L’« automatisation » et l’« assistant IA » sont chiffrés précisément après étude de vos outils.</li>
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
      $('cfgApp').innerHTML = `<div class="cfg-succes">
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
    navVisible = false; barre.hidden = true;
    $('cfgApp').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function reset() {
    state = structuredClone(DEFAUT);
    apercu = false;
    mount();
    render();
  }

  /* ---------- événements (délégation, aucun onclick en ligne) ---------- */
  $('cfgApp').addEventListener('click', e => {
    const t = e.target.closest('[data-sel],[data-pack],[data-kind],[data-creneau],[data-pref]');
    if (!t) return;
    if (t.dataset.sel) {
      const id = t.dataset.sel;
      state.sel = state.sel.includes(id) ? state.sel.filter(x => x !== id) : state.sel.concat(id);
      renderCartes(); renderResume(); renderNav();
    } else if (t.dataset.pack) {
      state.pack = state.pack === t.dataset.pack ? null : t.dataset.pack;
      renderCartes(); renderResume(); renderNav();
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

  $('cfgApp').addEventListener('change', e => { if (e.target.id === 'cfgConsent') state.consent = e.target.checked; });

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
    if (a === 'send') send();
    else if (a === 'rdv') { state.kind = 'rdv'; mount(); render(); $('cfgApp').scrollIntoView({ behavior: 'smooth' }); }
    else if (a === 'apercu') { apercu = !apercu; renderResume(); }
    else if (a === 'print') window.print();
    else if (a === 'reset') reset();
  }
  // cfgApp contient aussi cfgNav (la barre du bas) et les écrans de résultat : une seule délégation suffit
  $('cfgApp').addEventListener('click', e => { const t = e.target.closest('[data-nav]'); if (t) onNav(t.dataset.nav); });

  // pré-sélection depuis les vitrines / formules de la page (data-cfg-sel / data-cfg-pack)
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-cfg-sel],[data-cfg-pack]');
    if (!a) return;
    if (a.dataset.cfgSel) { const id = a.dataset.cfgSel; if (!state.sel.includes(id)) state.sel.push(id); state.pack = null; }
    else if (a.dataset.cfgPack) { state.pack = a.dataset.cfgPack; }
    renderCartes(); renderResume(); renderNav();
  });

  const offre = new URLSearchParams(location.search).get('offre');
  if (offre && SERVICES.some(x => x.id === offre)) state.sel.push(offre);
  else if (offre && FORMULES.some(x => x.id === offre)) state.pack = offre;

  mount();
  render();
  if (offre && (state.sel.length || state.pack)) $('cfgApp').scrollIntoView({ block: 'start' });
})();
