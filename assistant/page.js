/* La page du client : affiche la conversation, envoie la demande. Toutes les réponses viennent de moteur.js et de la fiche du commerce. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id), M = window.AssistantMoteur, CFG = window.KAZ_CONFIG || {}, q = new URLSearchParams(location.search);
  const code = (q.get('c') || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40), demo = Object.hasOwn(window.ASSISTANT_DEMOS, q.get('demo') || '') ? window.ASSISTANT_DEMOS[q.get('demo')] : null, cle = /^#[0-9a-f]{64}$/.test(location.hash) ? location.hash.slice(1) : null;
  const COFFRE = 'assistant:' + (code || 'demo-' + q.get('demo')), doux = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nomDemo = demo && new URLSearchParams(location.hash.slice(1)).get('n');   // essai préparé pour un commerce : son nom reste dans son téléphone
  let fiche = null, etat = {}, fil = [], occupe = false;
  if (q.get('i')) document.body.classList.add('as-dans');

  const rpc = async (nom, corps) => {
    const r = await fetch(CFG.url + '/rest/v1/rpc/' + nom, { method: 'POST', headers: { apikey: CFG.cle, Authorization: 'Bearer ' + CFG.cle, 'Content-Type': 'application/json' }, body: JSON.stringify(corps), signal: AbortSignal.timeout(12000) });
    if (!r.ok) throw new Error('base ' + r.status); const t = await r.text(); return t ? JSON.parse(t) : null;
  };
  const garder = () => { try { sessionStorage.setItem(COFFRE, JSON.stringify({ etat, fil: fil.slice(-40), le: Date.now() })); } catch { /* navigation privée : la conversation ne survit pas au rechargement */ } };
  function bulle(texte, qui, lien) {
    const b = document.createElement('div'); b.className = 'as-b ' + qui; b.textContent = String(texte).replace(/ ([?!:;€»])/g, '\u00a0$1').replace(/(\d) h\b/g, '$1\u00a0h');
    if (lien) { const a = document.createElement('a'); a.href = lien.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = lien.nom; b.append(document.createElement('br'), a); }
    $('asFil').append(b); $('asFil').scrollTop = $('asFil').scrollHeight; return b;
  }
  const dire = (texte, qui, lien) => { fil.push([texte, qui, lien]); return bulle(texte, qui, lien); };
  function proposer(l) { $('asChoix').replaceChildren(...l.map(x => { const b = document.createElement('button'); b.type = 'button'; b.textContent = x; b.onclick = () => envoyer(x); return b; })); $('asFil').scrollTop = $('asFil').scrollHeight; garderChoix(l); }
  const garderChoix = l => { etat.choix = l; garder(); };

  function habiller() {
    document.title = fiche.nom + ', assistant'; $('asNom').textContent = fiche.nom;
    const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(fiche.couleur || '');
    if (m) { const l = m.slice(1).map(x => parseInt(x, 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4), y = .2126 * l[0] + .7152 * l[1] + .0722 * l[2]; document.documentElement.style.setProperty('--teinte', m[0]); document.documentElement.style.setProperty('--sur', 1.05 / (y + .05) >= 4.5 ? '#fff' : '#14202b'); }
    const e = M.moment(fiche, new Date(), etat.langue), p = $('asEtat'); p.hidden = !e && !demo; if (demo) p.textContent = 'Démonstration, prix et horaires d’exemple'; else if (e) { p.textContent = e.texte; p.classList.toggle('ouvert', e.ouvert); }
    $('asVie').textContent = 'Un programme répond avec les informations données par ' + fiche.nom + '. Ce que vous écrivez reste dans votre téléphone, sauf la demande que vous choisissez d’envoyer. Elle est transmise à ' + fiche.nom + ', et effacée de l’assistant après 90 jours. Pour la faire effacer avant, adressez-vous à ' + fiche.nom + '.';
  }

  async function transmettre(d) {
    const avant = bulle('…', 'lui'); let r;
    if (demo || (cle && !fiche.ouvert)) r = 'essai'; else try { r = await rpc('aco_demander', { p_code: code, p_demande: { type: d.type, nom: d.nom, contact: d.contact, lignes: d.lignes, langue: d.langue }, p_piege: $('asSite').value || null }); } catch { r = 'echec'; }
    avant.remove();
    if (r === 'essai') return dire(demo ? 'Démonstration : rien n’est parti. Dans un vrai commerce, l’équipe reçoit la demande et vous répond.' : 'Essai : rien n’est parti, l’assistant n’est pas encore ouvert.', 'lui');
    const wa = fiche.whatsapp && { nom: d.langue === 'en' ? 'Also tell them on WhatsApp' : 'Prévenir aussi sur WhatsApp', url: 'https://wa.me/' + fiche.whatsapp + '?text=' + encodeURIComponent('Bonjour, je viens de faire une demande :\n' + d.lignes.map(x => x[0] + ' : ' + x[1]).join('\n')) };
    dire(M.suiteEnvoi(fiche, { langue: d.langue }, r), 'lui', wa || null);
    if (r === 'echec' || r === 'trop') { etat.flux = { type: d.type, d: d.details, attend: 'confirmer' }; proposer([d.langue === 'en' ? 'Yes, send' : 'Oui, envoyer', d.langue === 'en' ? 'Cancel' : 'Annuler']); }   // rien n'est perdu : on peut réessayer
  }

  async function envoyer(texte) {
    texte = String(texte || '').trim(); if (!texte || !fiche || occupe) return; occupe = true;
    $('asTexte').value = ''; dire(texte, 'moi'); $('asChoix').replaceChildren();
    const r = M.repondre(fiche, etat, texte, new Date()); etat = r.etat; if (!doux) await new Promise(f => setTimeout(f, 350));
    r.messages.forEach(m => dire(m, 'lui')); proposer(r.choix); document.documentElement.lang = etat.langue === 'en' ? 'en' : 'fr';
    if (r.demande) await transmettre(r.demande); garder(); occupe = false;
  }

  async function partir() {
    try { fiche = demo ? { ...demo, nom: (nomDemo || '').replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 48) || demo.nom } : (code ? await rpc('aco_fiche', { p_code: code, p_cle: cle }) : null); } catch { $('asEtat').hidden = false; $('asEtat').textContent = 'Connexion impossible. Vérifiez votre réseau, puis rechargez la page.'; $('asForm').hidden = true; return; }
    if (!fiche) { $('asEtat').hidden = false; $('asEtat').textContent = 'Cet assistant n’est pas ouvert. Vérifiez l’adresse, ou contactez directement le commerce.'; $('asForm').hidden = true; $('asPage').querySelector('.as-pied').hidden = true; return; }
    let garde = null; try { garde = JSON.parse(sessionStorage.getItem(COFFRE)); } catch { /* rien de gardé */ }
    if (garde && Array.isArray(garde.fil) && garde.fil.length && Date.now() - garde.le < 2 * 3600000) { etat = garde.etat || {}; fil = garde.fil; habiller(); fil.forEach(x => bulle(x[0], x[1], x[2])); return proposer(etat.choix || []); }
    habiller(); const a = M.accueil(fiche, new Date(), (navigator.language || 'fr').startsWith('en') ? 'en' : 'fr'); etat = a.etat; dire(a.messages[0], 'lui'); proposer(a.choix);   // « fermé, réouvre… » est déjà écrit en haut de la page
  }
  $('asForm').addEventListener('submit', e => { e.preventDefault(); envoyer($('asTexte').value); });
  partir();
})();
