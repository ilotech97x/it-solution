/* L'espace du commerçant : ouvert par son lien privé (la clé est après le #, elle ne part jamais dans une adresse de page). */
(() => {
  'use strict';
  const $ = id => document.getElementById(id), M = window.AssistantMoteur, CFG = window.KAZ_CONFIG || {}, code = (new URLSearchParams(location.search).get('c') || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40), cle = location.hash.slice(1);
  let d = null;
  const rpc = async (nom, corps) => {
    const r = await fetch(CFG.url + '/rest/v1/rpc/' + nom, { method: 'POST', headers: { apikey: CFG.cle, Authorization: 'Bearer ' + CFG.cle, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_code: code, p_cle: cle, ...corps }), signal: AbortSignal.timeout(12000) });
    const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch { /* réponse vide */ } if (!r.ok) throw new Error((j && j.message) || 'La base ne répond pas'); return j;
  };
  const el = (b, a, ...e) => { const x = document.createElement(b); Object.entries(a || {}).forEach(([k, v]) => { if (v === undefined || v === null || v === false) return; if (k === 'onclick') x.onclick = v; else if (k === 'texte') x.textContent = String(v).replace(/ ([?!:;€»])/g, '\u00a0$1').replace(/(\d) h\b/g, '$1\u00a0h'); else x.setAttribute(k === 'cl' ? 'class' : k, v); }); x.append(...e.filter(Boolean)); return x; };
  const jour = iso => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(iso + 'T12:00:00Z'));
  const quand = t => new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: d.fiche.fuseau || 'America/Martinique' }).format(new Date(t)).replace(':', ' h ');
  const TYPE = { table: 'Table', rdv: 'Rendez-vous', sejour: 'Séjour', devis: 'Devis', garder: 'À mettre de côté', message: 'Message' };
  const adresse = location.origin + location.pathname.replace(/espace\.html$/, '') + '?c=' + code;
  const dire = (t, mal) => { const p = $('esDit'); if (p) { p.textContent = t; p.classList.toggle('non', !!mal); } };
  const agir = async (b, f, ok) => { b.disabled = true; try { await f(); await charger(); dire(ok); } catch (e) { dire(e.message, true); b.disabled = false; } };

  function demande(x) {
    const tel = /@/.test(x.contact) ? null : x.contact.replace(/[^\d+]/g, ''), wa = tel && (tel.startsWith('+') ? tel.slice(1) : /^0[67]/.test(tel) ? ({ gp: '590', gf: '594', re: '262' }[d.fiche.ile] || '596') + tel.slice(1) : null);
    const bt = el('button', { type: 'button', cl: 'es-bt', texte: x.statut === 'traitee' ? 'Remettre à traiter' : 'Marquer comme traitée', onclick: () => agir(bt, () => rpc('aco_traiter', { p_id: x.id, p_traitee: x.statut !== 'traitee' }), x.statut === 'traitee' ? 'Demande remise à traiter.' : 'Demande traitée.') });
    return el('article', { cl: 'es-dem' + (x.statut === 'traitee' ? ' faite' : '') }, el('h3', { texte: (TYPE[x.type] || 'Demande') + ' pour ' + x.nom }), el('time', { datetime: x.cree_le, texte: 'Reçue ' + quand(x.cree_le) + (x.langue === 'en' ? ', en anglais' : '') }),
      el('dl', {}, ...x.lignes.flatMap(l => [el('dt', { texte: l[0] }), el('dd', { texte: l[1] })])),
      el('div', { cl: 'es-rang' }, tel ? el('a', { cl: 'es-bt fort', href: 'tel:' + tel, texte: 'Appeler' }) : el('a', { cl: 'es-bt fort', href: 'mailto:' + x.contact, texte: 'Répondre par e-mail' }), wa && el('a', { cl: 'es-bt', href: 'https://wa.me/' + wa, target: '_blank', rel: 'noopener noreferrer', texte: 'WhatsApp' }), bt));
  }
  function accord() {
    const f = d.fiche, l = (t, v) => v ? [el('dt', { texte: t }), el('dd', { texte: v })] : [];
    const bt = el('button', { type: 'button', cl: 'es-bt fort', texte: 'Tout est juste, vous pouvez l’ouvrir', onclick: () => agir(bt, () => rpc('aco_accord', {}), 'Merci. IloTech ouvre votre assistant et vous prévient.') });
    return el('section', {}, el('h2', { texte: 'Relisez ce que dira votre assistant' }), el('div', { cl: 'es-accord' }, el('dl', {}, ...l('Horaires', Object.values(f.horaires || {}).some(x => x.length) ? M.semaine(f, 'fr') : 'Non renseignés'), ...l('Adresse', f.adresse), ...l('Prix', (f.services || []).map(s => s.nom + ' : ' + (s.prix || 'sur demande')).join('\n')),
      ...l('Paiement', (f.paiement || []).join(', ')), ...l('Livraison', f.livraison), ...l('Accès', f.acces), ...l('Vos réponses', (f.questions || []).map(q => q.mots + ' : ' + q.reponse).join('\n'))),
      el('div', { cl: 'es-rang' }, el('a', { cl: 'es-bt', href: adresse + '#' + cle, target: '_blank', rel: 'noopener', texte: 'L’essayer' }), d.accord_le ? el('strong', { texte: 'Accord donné le ' + jour(d.accord_le) + '. Ouverture en cours.' }) : bt)), el('p', { texte: 'Une erreur ? Dites-le-nous, nous corrigeons avant l’ouverture.' }));
  }
  function fermetures() {
    const l = (d.fiche.fermetures || []).filter(x => (x.au || x.du) >= new Date().toISOString().slice(0, 10)), du = el('input', { type: 'date', required: '' }), au = el('input', { type: 'date' }), mo = el('input', { type: 'text', maxlength: '60', placeholder: 'congés' }), ok = el('button', { cl: 'es-bt fort', texte: 'Ajouter' });
    const f = el('form', {}, el('label', { texte: 'Du' }, du), el('label', { texte: 'Au (facultatif)' }, au), el('label', { texte: 'Raison' }, mo), ok);
    f.onsubmit = e => { e.preventDefault(); agir(ok, () => rpc('aco_fermetures', { p_liste: l.concat({ du: du.value, au: au.value || du.value, motif: mo.value || null }) }), 'C’est noté : l’assistant le dit dès maintenant.'); };
    return el('section', {}, el('h2', { texte: 'Jours de fermeture' }), el('p', { cl: 'es-aide', texte: 'L’assistant prévient vos clients et refuse les réservations ces jours-là.' }),
      l.length && el('ul', { cl: 'es-ferm' }, ...l.map(x => { const b = el('button', { type: 'button', cl: 'es-bt', texte: 'Retirer', onclick: () => agir(b, () => rpc('aco_fermetures', { p_liste: l.filter(y => y !== x) }), 'Fermeture retirée.') }); return el('li', {}, el('span', { texte: (x.au && x.au !== x.du ? 'Du ' + jour(x.du) + ' au ' + jour(x.au) : majuscule(jour(x.du))) + (x.motif ? ', ' + x.motif : '') }), b); })), f);
  }
  const majuscule = s => s.charAt(0).toUpperCase() + s.slice(1);
  function partager() {
    const q = window.qrcode(0, 'M'); q.addData(adresse); q.make(); const z = el('div', { cl: 'es-qr' }); z.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
    const b = el('button', { type: 'button', cl: 'es-bt fort', texte: 'Copier le lien', onclick: async () => { try { await navigator.clipboard.writeText(adresse); dire('Lien copié.'); } catch { dire(adresse); } } });
    return el('section', {}, el('h2', { texte: 'À donner à vos clients' }), el('p', { cl: 'es-aide', texte: 'Mettez ce lien sur votre fiche Google, votre bio Instagram et votre réponse automatique WhatsApp. Imprimez le code pour la vitrine.' }), z, el('p', {}, el('a', { href: adresse, target: '_blank', rel: 'noopener', texte: adresse.replace(/^https?:\/\//, '') })), b);
  }
  async function charger() {
    d = await rpc('aco_espace', {}); const a = d.demandes.filter(x => x.statut === 'nouvelle'), t = d.demandes.filter(x => x.statut !== 'nouvelle');
    if (/^#[0-9a-f]{6}$/i.test(d.fiche.couleur || '')) document.documentElement.style.setProperty('--teinte', d.fiche.couleur);
    document.title = d.fiche.nom + ', mon assistant'; $('esNom').textContent = d.fiche.nom; $('esEtat').classList.toggle('ouvert', d.ouvert);
    $('esEtat').textContent = d.ouvert ? 'Assistant en service' + (d.fin_le ? ', essai jusqu’au ' + jour(d.fin_le) : '') + '. 30 derniers jours : ' + d.visites + (d.visites > 1 ? ' visites' : ' visite') + '.' : 'Assistant pas encore ouvert';
    $('esVue').replaceChildren(el('p', { id: 'esDit', cl: 'es-dit', role: 'status' }), ...[!d.ouvert && accord(), d.ouvert && el('section', {}, el('h2', { texte: a.length ? (a.length > 1 ? a.length + ' demandes à traiter' : 'Une demande à traiter') : 'Aucune demande en attente' }), !a.length && el('p', { cl: 'es-aide', texte: 'Les prochaines arrivent ici et par e-mail.' }), ...a.map(demande)), fermetures(), d.ouvert && partager(), t.length && el('section', {}, el('h2', { texte: 'Déjà traitées' }), ...t.slice(0, 30).map(demande))].filter(Boolean));
  }
  charger().catch(e => { $('esEtat').textContent = /valable/.test(e.message) ? 'Ce lien n’est pas valable. Reprenez celui de notre dernier e-mail.' : 'Connexion impossible. Vérifiez votre réseau, puis rechargez la page.'; });
})();
