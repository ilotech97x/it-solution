/* Assistant d'un commerce : le moteur.
   Il répond SEULEMENT avec ce que le commerçant a validé dans sa fiche, et transmet le reste. Pas d'IA, pas de réseau, pas d'écran ici :
   la même page sert au navigateur, aux tests, et pourra servir à WhatsApp.
   repondre(fiche, etat, texte, maintenant) -> { messages: [...], choix: [...], etat, demande? }   (etat = objet simple, à garder entre deux messages) */
(function (racine, fabrique) {
  if (typeof module === 'object' && module.exports) module.exports = fabrique(); else racine.AssistantMoteur = fabrique();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ------------------------------------------------------------------ lire du texte
  const net = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[’'`]/g, ' ').replace(/([a-z])-(?=[a-z])/g, '$1 ').replace(/\s+/g, ' ').trim();
  const COURT = { slt: 'salut', bjr: 'bonjour', bsr: 'bonsoir', vs: 'vous', pr: 'pour', jvoudrais: 'je voudrais', jveux: 'je veux', koi: 'quoi', qd: 'quand', ds: 'dans', dem1: 'demain', rdv: 'rendez vous', tel: 'telephone', num: 'numero', resa: 'reservation', svp: '', stp: '' };
  const clair = s => net(s).replace(/[a-z]+1?/g, m => COURT[m] === undefined ? m : COURT[m]).replace(/\s+/g, ' ').trim();
  const propre = (s, n) => String(s || '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n || 300);
  const JOURS = { fr: ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'], en: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] };
  const MOIS = { fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] };
  const NOMBRES = { un: 1, une: 1, one: 1, deux: 2, two: 2, trois: 3, three: 3, quatre: 4, four: 4, cinq: 5, five: 5, six: 6, sept: 7, seven: 7, huit: 8, eight: 8, neuf: 9, nine: 9, dix: 10, ten: 10, onze: 11, douze: 12, twelve: 12 };

  // ------------------------------------------------------------------ dates (en heure du commerce, jamais celle du téléphone)
  function local(quand, fuseau) {
    const p = {}; new Intl.DateTimeFormat('en-GB', { timeZone: fuseau || 'America/Martinique', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(quand).forEach(x => { p[x.type] = x.value; });
    return { iso: p.year + '-' + p.month + '-' + p.day, min: +p.hour * 60 + +p.minute };
  }
  const utc = iso => new Date(iso + 'T12:00:00Z');
  const plus = (iso, n) => new Date(utc(iso).getTime() + n * 86400000).toISOString().slice(0, 10);
  const jourDe = iso => (utc(iso).getUTCDay() + 6) % 7 + 1;                                     // 1 = lundi … 7 = dimanche
  const existe = (a, m, j) => { const d = new Date(Date.UTC(a, m - 1, j, 12)); return d.getUTCMonth() === m - 1 && d.getUTCDate() === j ? d.toISOString().slice(0, 10) : null; };
  function paques(a) {
    const g = a % 19, c = Math.floor(a / 100), h = (c - Math.floor(c / 4) - Math.floor((8 * c + 13) / 25) + 19 * g + 15) % 30, i = h - Math.floor(h / 28) * (1 - Math.floor(29 / (h + 1)) * Math.floor((21 - g) / 11));
    const l = i - (a + Math.floor(a / 4) + i + 2 - c + Math.floor(c / 4)) % 7, m = 3 + Math.floor((l + 40) / 44); return existe(a, m, l + 28 - 31 * Math.floor(m / 4));
  }
  // jours où beaucoup de commerces d'ici changent leurs horaires : fériés, carnaval, Vendredi saint, abolition
  function ferie(iso, ile) {
    const a = +iso.slice(0, 4), md = iso.slice(5), p = paques(a);
    const fixes = { '01-01': 'jour de l’An', '05-01': '1er mai', '05-08': '8 mai', '07-14': '14 juillet', '08-15': '15 août', '11-01': 'Toussaint', '11-11': '11 novembre', '12-25': 'Noël' };
    const abolition = { mq: '05-22', gp: '05-27', gf: '06-10', re: '12-20' }[ile || 'mq'];
    if (fixes[md]) return fixes[md]; if (md === abolition) return 'commémoration de l’abolition de l’esclavage';
    return { [plus(p, -48)]: 'Lundi gras', [plus(p, -47)]: 'Mardi gras', [plus(p, -46)]: 'mercredi des Cendres', [plus(p, -2)]: 'Vendredi saint', [plus(p, 1)]: 'lundi de Pâques', [plus(p, 39)]: 'Ascension', [plus(p, 50)]: 'lundi de Pentecôte' }[iso] || null;
  }
  const minutes = h => { const m = /^(\d{1,2}):(\d{2})$/.exec(h || ''); return m ? +m[1] * 60 + +m[2] : null; };
  const hhmm = m => { m = m % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };

  /* journée d'ouverture : { plages: [[début, fin]], motif } ; une fin après minuit dépasse 1440 ; « a_confirmer » = jour spécial, le commerçant tranche */
  function journee(f, iso) {
    const conge = (f.fermetures || []).find(x => x.du <= iso && (x.au || x.du) >= iso);
    if (conge) return { plages: [], motif: conge.motif || 'congés', jusqu: conge.au || conge.du };
    const plages = ((f.horaires || {})[jourDe(iso)] || []).map(([a, b]) => { const d = minutes(a), x = minutes(b); return [d, x <= d ? x + 1440 : x]; }).filter(x => x[0] !== null && !isNaN(x[1])).sort((x, y) => x[0] - y[0]);
    const veille = { '12-24': 'veille de Noël', '12-31': 'Saint-Sylvestre' }[iso.slice(5)];
    if (veille && plages.length && f.feries !== 'ouvert') return { plages, a_confirmer: veille };
    const special = ferie(iso, f.ile);
    if (special && plages.length) { if (f.feries === 'ferme') return { plages: [], motif: special }; if (f.feries !== 'ouvert') return { plages, a_confirmer: special }; }
    return { plages };
  }
  const aHoraires = f => Object.values(f.horaires || {}).some(x => x && x.length);
  function prochaine(f, iso, min) {
    for (let i = 0; i < 60; i++) { const j = plus(iso, i), p = journee(f, j).plages.find(x => i > 0 || x[0] > min); if (p) return { iso: j, min: p[0] }; }
    return null;
  }
  function ouvertA(f, iso, min) {
    const ici = journee(f, iso).plages.find(p => min >= p[0] && min < p[1]); if (ici) return ici;
    const hier = journee(f, plus(iso, -1)).plages.find(p => min + 1440 >= p[0] && min + 1440 < p[1]); return hier ? [hier[0] - 1440, hier[1] - 1440] : null;
  }

  // ------------------------------------------------------------------ comprendre une date, une heure, un nombre, un contact
  function lireDate(t, auj) {
    if (/\bapres demain\b|day after tomorrow/.test(t)) return plus(auj, 2);
    if (/\b(demain|tomorrow|denmen)\b/.test(t)) return plus(auj, 1);
    let m = /\b(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?\b/.exec(t);
    const futur = (mo, j, a) => { if (a) return existe(a < 100 ? 2000 + a : a, mo, j); const an = +auj.slice(0, 4), d = existe(an, mo, j); return d && d >= auj ? d : existe(an + 1, mo, j); };
    if (m && +m[2] >= 1 && +m[2] <= 12 && +m[1] >= 1 && +m[1] <= 31) return futur(+m[2], +m[1], m[3] ? +m[3] : 0);
    const noms = MOIS.fr.map(net).concat(MOIS.en.map(net));
    m = new RegExp('\\b(\\d{1,2})(?:er|st|nd|rd|th)?(?: of)? (' + noms.join('|') + ')(?: (20\\d\\d))?\\b').exec(t);
    if (m) return futur(noms.indexOf(m[2]) % 12 + 1, +m[1], m[3] ? +m[3] : 0);
    m = new RegExp('\\b(' + noms.join('|') + ') (\\d{1,2})(?:st|nd|rd|th)?\\b').exec(t);
    if (m) return futur(noms.indexOf(m[1]) % 12 + 1, +m[2], 0);
    const js = JOURS.fr.concat(JOURS.en.map(net)); m = new RegExp('\\b(' + js.join('|') + ')s?\\b').exec(t);
    if (m) { let n = (js.indexOf(m[1]) % 7 + 1 - jourDe(auj) + 7) % 7; if (n === 0 && /prochain|next/.test(t)) n = 7; return plus(auj, n); }
    if (/\b(aujourd ?hui|ce soir|ce midi|ce matin|cet apres midi|tout a l heure|maintenant|today|tonight|now|jodi)\b/.test(t)) return auj;
    m = /\ble (\d{1,2})(?:er)?\b(?! ?(?:h|:|heure|euro|€))/.exec(t);
    if (m && +m[1] >= 1 && +m[1] <= 31) for (let i = 0; i < 62; i++) { const d = plus(auj, i); if (+d.slice(8) === +m[1]) return d; }
    return null;
  }
  function lireHeure(t) {
    let m = /\b(\d{1,2})(?::(\d{2}))? ?(am|pm)\b/.exec(t);
    if (m && +m[1] >= 1 && +m[1] <= 12) return (+m[1] % 12 + (m[3] === 'pm' ? 12 : 0)) * 60 + +(m[2] || 0);
    const soir = /\b(soir|tonight|evening|apres midi|afternoon)\b/.test(t);
    m = /\b(\d{1,2}) ?(?:h|:|heures?|hrs?)(?: ?(\d{2}))?\b( et demie?| et quart| moins le quart)?/.exec(t);
    if (m && !/\bdans $/.test(t.slice(0, m.index)) && +m[1] < 24 && +(m[2] || 0) < 60) {
      let v = +m[1] * 60 + +(m[2] || 0); if (m[3]) v += / demi/.test(m[3]) ? 30 : /moins/.test(m[3]) ? -15 : 15; if (soir && v < 720 && v > 0) v += 720; return v;
    }
    if (/\bmidi\b|\bnoon\b/.test(t) && !/apres midi/.test(t)) return /midi (et demie?|30)/.test(t) ? 750 : 720;
    return null;
  }
  const nb = s => NOMBRES[s] || (/^\d{1,3}$/.test(s) ? +s : null);
  function lireNombre(t, nu) {
    const mots = '(\\d{1,3}|' + Object.keys(NOMBRES).join('|') + ')';
    let total = 0, m, r = new RegExp('\\b' + mots + ' (?:personnes?|pers|adultes?|enfants?|bebes?|couverts?|voyageurs?|people|persons?|guests?|adults?|child(?:ren)?|kids?)\\b', 'g');
    while ((m = r.exec(t))) total += nb(m[1]); if (total) return total;
    m = new RegExp('\\b(?:pour|for|sommes|serons|on est|on sera|party of) ' + mots + '\\b(?! ?(?:h\\b|h\\d|:|heure|/|jour|nuit|day|night|euro|€))').exec(t); if (m) return nb(m[1]);
    if (nu) { m = new RegExp('^(?:on est |nous sommes |a )?' + mots + '$').exec(t); if (m) return nb(m[1]); if (/^(seule?|moi seule?|just me|moi)$/.test(t)) return 1; }
    return null;
  }
  function lireContact(brut) {
    const mail = /[^\s@<>()"',;:]{1,64}@[^\s@<>()"',;:]{1,120}\.[a-z]{2,24}/i.exec(brut); if (mail) return mail[0].toLowerCase();
    const m = /(?:\+|00)?\d(?:[ .()-]?\d){8,14}/.exec(brut); if (!m) return null;
    let n = m[0].replace(/[^\d+]/g, '').replace(/^00/, '+'); if (/^0[1-9]\d{8}$/.test(n)) return n.replace(/(\d{2})(?=\d)/g, '$1 ');
    return /^\+[1-9]\d{8,14}$/.test(n) ? n : null;
  }
  function carteBancaire(brut) {          // un numéro de carte ne doit jamais partir dans une demande
    return (brut.match(/\d(?:[ -]?\d){12,18}/g) || []).some(x => { const c = x.replace(/\D/g, ''); let s = 0; for (let i = 0; i < c.length; i++) { let v = +c[c.length - 1 - i]; if (i % 2) { v *= 2; if (v > 9) v -= 9; } s += v; } return s % 10 === 0 && /^[3-6]/.test(c); });
  }

  // ------------------------------------------------------------------ les phrases
  const T = {
    fr: {
      salut: n => n + ', bonjour. Je suis l’assistant automatique. Que puis-je faire pour vous ?', fermeSoir: o => 'C’est fermé pour le moment, réouverture ' + o + '. Je peux déjà vous aider.',
      ouvert: h => 'Oui, c’est ouvert jusqu’à ' + h + '.', ferme: o => 'C’est fermé pour le moment.' + (o ? ' Réouverture ' + o + '.' : ''),
      jourOuvert: (d, p) => d + ', c’est ouvert ' + p + '.', jourFerme: (d, m, o) => d + ', c’est fermé' + (m ? ' (' + m + ')' : '') + '.' + (o ? ' Réouverture ' + o + '.' : ''),
      jourSpecial: (d, m) => d + ' est un jour particulier (' + m + ') : l’équipe doit confirmer les horaires.', semaine: 'Voici les horaires :',
      sansHoraires: 'Les horaires ne me sont pas encore donnés.', adresse: a => 'Nous sommes ici : ' + a + '.', sansAdresse: c => c ? 'Nous sommes à ' + c + '.' : 'Je n’ai pas l’adresse exacte.',
      prix: (s, p, d) => s + ' : ' + p + '.' + (d ? ' ' + d : ''), surDemande: 'prix sur demande', liste: 'Voici ce que nous proposons :', suite: n => 'Et ' + n + ' autres : dites-moi ce que vous cherchez.', sansPrix: 'Je n’ai pas ce prix.',
      paiement: l => 'Moyens de paiement : ' + l + '.', tel: t => 'Vous pouvez appeler le ' + t + '.', merci: 'Avec plaisir. Bonne journée !', pasCompris: 'Je n’ai pas la réponse, et je préfère ne pas inventer.', transmettre: n => 'Je peux transmettre votre question à ' + n + '.', note: n => 'Je prépare votre message pour ' + n + '.', stock: 'La disponibilité du jour, c’est l’équipe qui la confirme. Je lui demande ?',
      carte: 'N’écrivez jamais un numéro de carte ici. Je ne l’ai pas gardé.', urgence: 'Si quelqu’un est en danger, appelez tout de suite le 15, le 18 ou le 112.',
      annule: 'C’est annulé, rien n’a été envoyé.', recap: 'Je récapitule :', envoyer: n => 'J’envoie cette demande à ' + n + ' ?', envoye: n => 'C’est envoyé. ' + n + ' vous répond directement : ce sera confirmé à ce moment-là.',
      echec: t => 'L’envoi n’a pas marché.' + (t ? ' Vous pouvez appeler le ' + t + '.' : ' Réessayez dans un instant.'), trop: 'Beaucoup de demandes viennent d’arriver. Réessayez dans une heure.',
      vie: 'Il sert seulement à vous répondre.',
      q: { date: { table: 'Pour quel jour ?', rdv: 'Quel jour vous arrange ?', sejour: 'Quel jour arrivez-vous ?' }, depart: 'Et quel jour repartez-vous ?', heure: p => 'À quelle heure ?' + (p ? ' Ce jour-là, c’est ouvert ' + p + '.' : ''),
        personnes: 'Pour combien de personnes ?', objet: { rdv: 'C’est pour quoi ?', devis: 'Quel travail faut-il faire ?', garder: 'Quel article voulez-vous ?', message: 'Quelle est votre question ?' }, commune: 'Dans quelle commune ?', nom: 'À quel nom ?', contact: 'Quel numéro (ou e-mail) pour vous répondre ?' },
      refus: { passe: 'Ce moment est déjà passé.', tot: h => 'C’est un peu juste : il faut prévenir au moins ' + h + ' avant.', hors: p => 'À cette heure-là, c’est fermé. Ce jour-là, c’est ouvert ' + p + '.', contact: 'Je n’ai pas reconnu le numéro. Exemple : 0696 00 00 00, ou un e-mail.', depart: 'Le départ doit être après l’arrivée.', max: n => 'Au-delà de ' + n + ' personnes, l’équipe vous répond elle-même : je le note dans la demande.', date: 'Je n’ai pas compris le jour. Exemple : samedi, ou 12/02.', heure: 'Je n’ai pas compris l’heure. Exemple : 19 h 30.', personnes: 'Combien de personnes ? Un nombre suffit.', nom: 'Juste votre nom, s’il vous plaît.' },
      champ: { date: 'Jour', depart: 'Départ', heure: 'Heure', personnes: 'Personnes', objet: 'Demande', commune: 'Commune', nom: 'Nom', contact: 'Contact' }, arrivee: 'Arrivée', confirmer: 'à confirmer (jour particulier)',
      bt: { table: 'Réserver une table', rdv: 'Prendre rendez-vous', sejour: 'Demander des dates', devis: 'Demander un devis', garder: 'Faire mettre de côté', message: 'Laisser un message', horaires: 'Horaires', adresse: 'Adresse', prix: 'Prix', oui: 'Oui, envoyer', non: 'Annuler', corriger: 'Corriger' },
      corriger: 'Que faut-il changer ?', de: (a, b) => 'de ' + a + ' à ' + b, et: ' et ', ferm: 'fermé', du: (a, b) => a + ' à ' + b
    },
    en: {
      salut: n => n + ', hello. I am the automatic assistant. How can I help?', fermeSoir: o => 'We are closed right now and reopen ' + o + '. I can already help you.',
      ouvert: h => 'Yes, we are open until ' + h + '.', ferme: o => 'We are closed right now.' + (o ? ' We reopen ' + o + '.' : ''),
      jourOuvert: (d, p) => d + ', we are open ' + p + '.', jourFerme: (d, m, o) => d + ', we are closed.' + (o ? ' We reopen ' + o + '.' : ''),
      jourSpecial: d => d + ' is a special day: the team has to confirm the opening hours.', semaine: 'Opening hours:', sansHoraires: 'I do not have the opening hours yet.',
      adresse: a => 'We are here: ' + a + '.', sansAdresse: c => c ? 'We are in ' + c + '.' : 'I do not have the exact address.',
      prix: (s, p, d) => s + ': ' + p + '.' + (d ? ' ' + d : ''), surDemande: 'price on request', liste: 'Here is what we offer:', suite: n => 'And ' + n + ' more: tell me what you are looking for.', sansPrix: 'I do not have that price.',
      paiement: l => 'Payment: ' + l + '.', tel: t => 'You can call ' + t + '.', merci: 'You are welcome. Have a nice day!', pasCompris: 'I do not have the answer, and I would rather not guess.', transmettre: n => 'I can pass your question on to ' + n + '.', note: n => 'I am preparing your message for ' + n + '.', stock: 'The team confirms what is available today. Shall I ask them?',
      carte: 'Never type a card number here. I did not keep it.', urgence: 'If someone is in danger, call 15, 18 or 112 right now.',
      annule: 'Cancelled, nothing was sent.', recap: 'To sum up:', envoyer: n => 'Shall I send this request to ' + n + '?', envoye: n => 'Sent. ' + n + ' will reply to you directly: it is confirmed once they do.',
      echec: t => 'It could not be sent.' + (t ? ' You can call ' + t + '.' : ' Please try again in a moment.'), trop: 'Many requests just came in. Please try again in an hour.',
      vie: 'It is only used to reply to you.',
      q: { date: { table: 'For which day?', rdv: 'Which day suits you?', sejour: 'Which day do you arrive?' }, depart: 'And which day do you leave?', heure: p => 'At what time?' + (p ? ' That day we are open ' + p + '.' : ''),
        personnes: 'For how many people?', objet: { rdv: 'What is it for?', devis: 'What work do you need?', garder: 'Which item would you like?', message: 'What is your question?' }, commune: 'In which town?', nom: 'Under what name?', contact: 'Which number (or email) should we reply to?' },
      refus: { passe: 'That time has already passed.', tot: h => 'That is a bit short: please allow at least ' + h + '.', hors: p => 'We are closed at that time. That day we are open ' + p + '.', contact: 'I did not recognise the number. Example: +44 7700 900000, or an email.', depart: 'The departure must be after the arrival.', max: n => 'Above ' + n + ' people, the team replies personally: I note it in the request.', date: 'I did not get the day. Example: Saturday, or 12 February.', heure: 'I did not get the time. Example: 7:30 pm.', personnes: 'How many people? Just a number.', nom: 'Just your name, please.' },
      champ: { date: 'Day', depart: 'Departure', heure: 'Time', personnes: 'People', objet: 'Request', commune: 'Town', nom: 'Name', contact: 'Contact' }, arrivee: 'Arrival', confirmer: 'to be confirmed (special day)',
      bt: { table: 'Book a table', rdv: 'Book an appointment', sejour: 'Ask for dates', devis: 'Ask for a quote', garder: 'Put an item aside', message: 'Leave a message', horaires: 'Opening hours', adresse: 'Address', prix: 'Prices', oui: 'Yes, send', non: 'Cancel', corriger: 'Change something' },
      corriger: 'What should I change?', de: (a, b) => 'from ' + a + ' to ' + b, et: ' and ', ferm: 'closed', du: (a, b) => a + ' to ' + b
    }
  };
  const FLUX = { table: ['date', 'heure', 'personnes', 'nom', 'contact'], rdv: ['objet', 'date', 'heure', 'nom', 'contact'], sejour: ['date', 'depart', 'personnes', 'nom', 'contact'], devis: ['objet', 'commune', 'nom', 'contact'], garder: ['objet', 'nom', 'contact'], message: ['objet', 'nom', 'contact'] };
  const PAR_ACTIVITE = { resto: 'table', beaute: 'rdv', garage: 'rdv', boutique: 'garder', gite: 'sejour', artisan: 'devis', service: 'rdv' };
  const fluxDe = f => FLUX[f.demande] ? f.demande : PAR_ACTIVITE[f.activite] || 'message';

  const majuscule = s => s.charAt(0).toUpperCase() + s.slice(1);
  const dHeure = (m, l) => l === 'en' ? hhmm(m) : Math.floor(m % 1440 / 60) + ' h' + (m % 60 ? ' ' + String(m % 60).padStart(2, '0') : '');
  const dPlages = (p, l) => p.map(x => T[l].de(dHeure(x[0], l), dHeure(x[1], l))).join(T[l].et);
  function dDate(iso, l, auj) {
    const j = JOURS[l][jourDe(iso) - 1], n = +iso.slice(8), m = MOIS[l][+iso.slice(5, 7) - 1], an = auj && iso.slice(0, 4) !== auj.slice(0, 4) ? ' ' + iso.slice(0, 4) : '';
    return j + ' ' + (l === 'fr' && n === 1 ? '1er' : n) + ' ' + m + an;
  }
  const dQuand = (o, l, auj) => (o.iso === auj ? (l === 'en' ? 'today' : 'aujourd’hui') : o.iso === plus(auj, 1) ? (l === 'en' ? 'tomorrow' : 'demain') : dDate(o.iso, l, auj)) + (l === 'en' ? ' at ' : ' à ') + dHeure(o.min, l);
  function semaine(f, l) {
    const s = [1, 2, 3, 4, 5, 6, 7].map(j => ((f.horaires || {})[j] || []).map(([a, b]) => T[l].de(dHeure(minutes(a), l), dHeure(minutes(b), l))).join(T[l].et) || T[l].ferm), r = [];
    for (let i = 0; i < 7;) { let k = i; while (k < 6 && s[k + 1] === s[i]) k++; const n = JOURS[l]; r.push(majuscule(k === i ? n[i] : k === i + 1 ? n[i] + T[l].et + n[k] : T[l].du(n[i], n[k])) + ' : ' + s[i]); i = k + 1; }
    return r.join('\n');
  }

  // ------------------------------------------------------------------ ce que la personne veut
  const ANGLAIS = /\b(hello|hi|hey|good (?:morning|evening|afternoon)|do you|are you|can i|could i|i would|i d like|how much|what time|where are|open(?:ed|ing)?|closed|book|booking|table for|please|thanks|thank you|speak english|available|the)\b/g;
  const FRANCAIS = /\b(bonjour|bonsoir|vous|je|est|une?|les?|des|pour|quel(?:le)?s?|combien|merci|etes|ouvert|avez|voudrais|faut|c est)\b/g;
  const INTENTIONS = [
    ['urgence', /\b(urgence vitale|suicid\w*|malaise|inconscient|ne respire|incendie|au feu|odeur de gaz|fuite de gaz|noyade|heart attack|emergency)\b/],
    ['changer', /\b(annul\w*|decaler|deplacer|reporter|modifier|changer|cancel|move)\b.*\b(reserv\w*|rendez vous|table|commande|booking|appointment)\b/],
    ['panne', /\b(marche plus|marche pas|en panne|casse\w*|fuite|fuit|fume|bruit|fissure|refroidit|demarre (?:pas|plus)|bouche|broken|leak\w*)\b/],
    ['commander', /\b(commander|passer commande|a emporter|take ?away|to order)\b/],
    ['humain', /\b(numero|telephone|parler a|un humain|une vraie personne|un conseiller|rappele[rz]?[- ]?moi|me rappeler|vous joindre|vous appeler|votre numero|numero de telephone|laisser un message|speak to|call me|phone number|leave a message)\b/],
    ['reserver', /\b(reserv\w*|rendez[- ]?vous|rdv|une table|table pour|table for|creneau|book\w*|appointment|devis|quote|mettre de cote|garder|garde[zr]? (?:le|la|moi)|dispo\w*|libre|available|availability|place|places|demander des dates|put an item|ask for dates)\b/],
    ['paiement', /\b(pay\w*|carte bancaire|carte bleue|\bcb\b|especes|cheques?|tickets? resto\w*|credit card|cash|en plusieurs fois)\b/],
    ['livraison', /\b(livr\w*|deliver\w*|emporter|a emporter|take ?away|domicile|deplace\w*)\b/],
    ['acces', /\b(parking|se garer|me garer|stationn\w*|fauteuil|handicap\w*|wheelchair|acces|park)\b/],
    ['prix', /\b(prix|tarifs?|combien|coute\w*|cher|konmen|how much|price|prices|cost|menu|la carte|services?|prestations?)\b/],
    ['adresse', /\b(adresse|ou etes|vous etes ou|ou vous|ou se trouve|situes?|itineraire|comment venir|ki kote|address|where|directions|plan)\b/],
    ['horaires', /\b(je peux (?:passer|venir)|on peut (?:passer|venir)|horaires?|ouvert\w*|ouvre\w*|ouvrez|ferme\w*|fermez|quelle heure|jusqu a quand|ki le|opening|open|closed?|what time)\b/],
    ['merci', /^(merci\w*.*|ok merci.*|super|parfait|thanks?.*|thank you.*|au revoir|bonne journee|bye.*|mesi.*)$/],
    ['bonjour', /^(bonjour|bonsoir|salut|coucou|bonjou|bonswa|hello|hi|hey|good (?:morning|evening|afternoon))\b.{0,24}$/]
  ];
  const mot = s => net(s).split(/[^a-z0-9]+/).filter(x => x.length > 2 && !/^(les|des|une|pour|avec|sans|aux|sur|menu|prix|tarif|combien|coute|est|vous|avez|the|and|how|much)$/.test(x)).map(x => x.replace(/(?:s|x)$/, ''));
  function services(f, t) {
    const q = mot(t); return (f.services || []).map(s => { const m = mot(s.nom), n = m.filter(x => q.some(y => y === x || (y.length > 3 && x.startsWith(y)))).length; return { s, n, part: m.length ? n / m.length : 0 }; }).filter(x => x.n).sort((a, b) => b.n - a.n || b.part - a.part).filter((x, i, l) => x.n === l[0].n).map(x => x.s);
  }
  function question(f, t) {
    return (f.questions || []).find(q => String(q.mots || '').split(',').map(net).filter(x => x.length > 2).some(k => new RegExp('(^|[^a-z0-9])' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?:e?s|x)?($|[^a-z0-9])').test(t)));
  }
  const intention = t => { const x = INTENTIONS.find(i => i[1].test(t)); return x ? x[0] : null; };

  // ------------------------------------------------------------------ répondre
  const menu = (f, l) => { const b = T[l].bt, r = [b[fluxDe(f)]]; if (aHoraires(f)) r.push(b.horaires); if ((f.services || []).length) r.push(b.prix); if (f.adresse) r.push(b.adresse); if (fluxDe(f) !== 'message') r.push(b.message); return r; };

  function accueil(f, maintenant, langue) {
    const l = langue === 'en' ? 'en' : 'fr', n = local(maintenant || new Date(), f.fuseau), m = [f.accueil && l === 'fr' ? propre(f.accueil, 240) : T[l].salut(f.nom)];
    if (aHoraires(f) && !ouvertA(f, n.iso, n.min)) { const o = prochaine(f, n.iso, n.min); if (o) m.push(T[l].fermeSoir(dQuand(o, l, n.iso))); }
    return { messages: m, choix: menu(f, l), etat: { langue: l } };
  }

  function informer(f, l, quoi, t, n) {
    const x = T[l], jour = lireDate(t, n.iso);
    if (quoi === 'horaires') {
      if (!aHoraires(f)) return null;
      if (jour && (jour !== n.iso || !/maintenant|now/.test(t))) {
        const j = journee(f, jour), d = majuscule(jour === n.iso ? (l === 'en' ? 'today' : 'aujourd’hui') : dDate(jour, l, n.iso));
        if (j.a_confirmer) return [x.jourSpecial(d, j.a_confirmer)];
        const h = lireHeure(t); if (j.plages.length && h !== null && !j.plages.some(p => h >= p[0] && h < p[1])) return [x.refus.hors(dPlages(j.plages, l))];
        return [j.plages.length ? x.jourOuvert(d, dPlages(j.plages, l)) : x.jourFerme(d, l === 'fr' ? j.motif : '', (o => o && dQuand(o, l, n.iso))(prochaine(f, plus(jour, 1), -1)))];
      }
      const p = ouvertA(f, n.iso, n.min), special = journee(f, n.iso).a_confirmer, o = prochaine(f, n.iso, n.min);
      return [special ? x.jourSpecial(majuscule(l === 'en' ? 'today' : 'aujourd’hui'), special) : p ? x.ouvert(dHeure(p[1], l)) : x.ferme(o && dQuand(o, l, n.iso)), x.semaine + '\n' + semaine(f, l)];
    }
    if (quoi === 'adresse') return [f.adresse ? x.adresse(f.adresse + (f.commune && !net(f.adresse).includes(net(f.commune)) ? ', ' + f.commune : '')) : x.sansAdresse(f.commune)].concat(f.acces && l === 'fr' ? [propre(f.acces)] : []);
    if (quoi === 'prix') {
      const s = f.services || []; if (!s.length) return null; const ligne = a => x.prix(a.nom, a.prix || x.surDemande, a.detail && l === 'fr' ? propre(a.detail, 200) : '');
      const v = services(f, t); if (v.length && v.length <= 4) return [v.map(ligne).join('\n')];
      return [x.liste + '\n' + s.slice(0, 8).map(a => a.nom + ' : ' + (a.prix || x.surDemande)).join('\n')].concat(s.length > 8 ? [x.suite(s.length - 8)] : []);
    }
    if (quoi === 'paiement') return (f.paiement || []).length ? [x.paiement(f.paiement.join(', '))] : null;
    if (quoi === 'livraison') return f.livraison ? [propre(f.livraison)] : null;
    if (quoi === 'acces') return f.acces ? [propre(f.acces)] : null;
    return null;
  }

  /* range dans la demande ce que la phrase contient ; rend une remarque si quelque chose ne va pas */
  function absorber(f, l, flux, brut, n) {
    const t = clair(brut), d = flux.d, a = flux.attend, x = T[l], veut = FLUX[flux.type], dit = [];
    if (veut.includes('date')) {
      let j = lireDate(t, n.iso); const sejour = flux.type === 'sejour';
      if (sejour && !d.depart) {                                          // « du 8 au 21 février », « 3 nuits »
        const m = /\b(?:du|from) (.+?) (?:au|to) (.+)$/.exec(t);
        if (m) { const fin = lireDate(/^\d{1,2}(?:er)?$/.test(m[2].trim()) ? 'le ' + m[2] : m[2], n.iso); const mois = fin && /^\d{1,2}(?:er)?$/.test(m[1].trim()) ? existe(+fin.slice(0, 4), +fin.slice(5, 7), parseInt(m[1], 10)) : lireDate(m[1], n.iso); if (fin && mois) { d.date = mois; d.depart = fin; j = null; } }
        const nuits = new RegExp('\\b(\\d{1,2}|' + Object.keys(NOMBRES).join('|') + ') (?:nuits?|nights?)\\b').exec(t);
        if (!d.depart && nuits) { if (j && a !== 'depart') d.date = j; if (d.date) { d.depart = plus(d.date, nb(nuits[1])); j = null; } }
      }
      if (j && a === 'depart') { d.depart = j; j = null; }
      if (j && (!d.date || a === 'date' || a === 'confirmer')) {
        const jo = journee(f, j);
        if (j < n.iso) dit.push(x.refus.passe);
        else if (!sejour && aHoraires(f) && !jo.plages.length) { const o = prochaine(f, plus(j, 1), -1); dit.push(x.jourFerme(majuscule(dDate(j, l, n.iso)), l === 'fr' ? jo.motif : '', o && dQuand(o, l, n.iso))); delete d.date; }
        else { if (d.date !== j) delete d.heure; d.date = j; d.special = jo.a_confirmer || undefined; }
      } else if (a === 'date' && !d.date) dit.push(x.refus.date);
      if (d.depart && d.date && d.depart <= d.date) { delete d.depart; dit.push(x.refus.depart); } else if (a === 'depart' && !d.depart && !dit.length) dit.push(x.refus.date);
      if (d.date && d.date < n.iso) { delete d.date; delete d.depart; dit.push(x.refus.passe); }
    }
    if (veut.includes('heure')) {
      let h = lireHeure(t); if (h === null && a === 'heure' && /^(?:vers |a )?\d{1,2}$/.test(t)) h = +t.replace(/\D/g, '') * 60;
      if (h !== null && h < 1440) {
        const p = d.date ? journee(f, d.date).plages : [];
        if (h < 720 && p.length && !p.some(y => h >= y[0] && h < y[1]) && p.some(y => h + 720 >= y[0] && h + 720 < y[1])) h += 720;       // « à 8 h » pour un dîner
        d.heure = h;
      } else if (a === 'heure' && d.heure === undefined) dit.push(x.refus.heure);
      if (d.heure !== undefined && d.date) {
        const p = journee(f, d.date).plages, marge = flux.type === 'table' ? 30 : 0, delai = Math.max(0, +(f.delai_h === undefined ? 1 : f.delai_h)) * 60, reste = (utc(d.date) - utc(n.iso)) / 60000 + d.heure - n.min;
        const refus = p.length && !p.some(y => d.heure >= y[0] && d.heure <= y[1] - marge) ? x.refus.hors(dPlages(p, l)) : reste < 0 ? x.refus.passe : reste < delai ? x.refus.tot(dHeure(delai, l)) : null;
        if (refus) { delete d.heure; dit.push(refus); }
      }
    }
    if (veut.includes('personnes')) {
      const p = lireNombre(t, a === 'personnes');
      if (p && p < 500) { d.personnes = p; if (f.max_personnes && p > f.max_personnes) dit.push(x.refus.max(f.max_personnes)); } else if (a === 'personnes' && !d.personnes) dit.push(x.refus.personnes);
    }
    const pour = flux.type === 'devis' && !d.objet && a !== 'objet' && /(?:devis|quote)\s+(?:pour|for)\s+(.{4,200})/i.exec(brut); if (pour) d.objet = propre(pour[1], 300);
    if (veut.includes('objet') && !d.objet) { const s = services(f, t); if (a === 'objet') d.objet = propre(brut, 300); else if (s.length === 1 && flux.type !== 'message') d.objet = s[0].nom; }
    if (a === 'commune' && !d.commune) d.commune = propre(brut, 60);
    const c = lireContact(brut); if (c) d.contact = c; else if (a === 'contact' && !d.contact) dit.push(x.refus.contact);
    const nm = /(?:au nom de|je m['’]appelle|my name is|under the name)\s+([\p{L}][\p{L} .'’-]{1,48})/iu.exec(brut);
    if (nm) d.nom = propre(nm[1], 50);
    else if (a === 'nom' && !d.nom) {
      const v = propre(brut.replace(/^\s*(?:c['’]est|moi c['’]est|nom\s*:?|au nom de|m\.|mme|monsieur|madame|it['’]s)\s+/i, '').replace(/[,;]?\s*(?:\+|00)?\d[\d .()-]{7,}.*$/, ''), 50);
      if (/\p{L}{2}/u.test(v) && v.split(' ').length <= 5 && !/\?/.test(v)) d.nom = v; else dit.push(x.refus.nom);
    }
    return dit;
  }
  const manque = flux => FLUX[flux.type].find(c => flux.d[c] === undefined);
  function valeur(c, v, d, l, auj) { return c === 'date' || c === 'depart' ? dDate(v, l, auj) + (c === 'date' && d.special ? ', ' + T[l].confirmer : '') : c === 'heure' ? dHeure(v, l) : String(v); }
  const resume = (flux, l, auj) => FLUX[flux.type].filter(c => flux.d[c] !== undefined).map(c => [c === 'date' && flux.type === 'sejour' ? T[l].arrivee : T[l].champ[c], valeur(c, flux.d[c], flux.d, l, auj)]);

  function suivre(f, l, etat, dit, n) {
    const x = T[l], fl = etat.flux, c = manque(fl);
    if (!c) { fl.attend = 'confirmer'; return { messages: dit.concat(x.recap + '\n' + resume(fl, l, n.iso).map(r => r[0] + ' : ' + r[1]).join('\n'), x.envoyer(f.nom)), choix: [x.bt.oui, x.bt.corriger, x.bt.non], etat }; }
    fl.attend = c; let q = x.q[c], choix = [];
    if (c === 'date') { q = q[fl.type] || q.rdv; if (fl.type !== 'sejour') for (let i = 0; i < 14 && choix.length < 3; i++) { const j = plus(n.iso, i), p = journee(f, j); if (p.plages.length && !p.a_confirmer && (i > 0 || p.plages[p.plages.length - 1][1] > n.min + 120)) choix.push(i === 0 ? (l === 'en' ? 'Today' : 'Aujourd’hui') : i === 1 ? (l === 'en' ? 'Tomorrow' : 'Demain') : majuscule(dDate(j, l, n.iso))); } }
    if (c === 'heure') { const p = fl.d.date ? journee(f, fl.d.date).plages : []; q = q(p.length && !dit.some(z => z.includes(dPlages(p, l))) ? dPlages(p, l) : ''); }
    if (c === 'objet') { q = q[fl.type] || q.message; if (fl.type === 'rdv' || fl.type === 'garder') choix = (f.services || []).slice(0, 5).map(s => s.nom); }
    if (c === 'personnes') choix = ['2', '4', '6'];
    if (c === 'contact' && !etat.vie) { etat.vie = 1; q += '\n' + x.vie; }
    if (dit.length && x.refus[c] === dit[dit.length - 1]) return { messages: dit, choix, etat };   // la remarque pose déjà la question
    return { messages: dit.concat(q), choix, etat };
  }

  function repondre(f, etatRecu, texte, maintenant) {
    const brut = propre(texte, 500), t = clair(brut), n = local(maintenant || new Date(), f.fuseau), etat = JSON.parse(JSON.stringify(etatRecu || {}));
    const en = (t.match(ANGLAIS) || []).length, fr = (t.match(FRANCAIS) || []).length; if (en > fr) etat.langue = 'en'; else if (fr > en) etat.langue = 'fr';
    const l = etat.langue === 'en' ? 'en' : 'fr', x = T[l], b = x.bt, rend = (messages, choix, plusieurs) => Object.assign({ messages, choix: choix || [], etat }, plusieurs || {});
    if (!t) return etat.flux ? suivre(f, l, etat, [], n) : rend([x.salut(f.nom)], menu(f, l));
    if (carteBancaire(brut)) return etat.flux ? suivre(f, l, etat, [x.carte], n) : rend([x.carte], menu(f, l));
    const quoi = intention(t), lancer = (type, dit, objet) => { etat.flux = { type, d: objet ? { objet } : {} }; etat.rates = 0; return suivre(f, l, etat, (dit || []).concat(type === 'message' && objet ? [] : absorber(f, l, etat.flux, brut, n)), n); };
    if (quoi === 'urgence') return rend([x.urgence].concat(f.tel ? [x.tel(f.tel)] : []), [b.message]);

    // 1. une demande est en cours
    if (etat.flux) {
      const fl = etat.flux;
      if (/^(annuler?|annule tout|stop|laisse[rz]? tomber|non merci|cancel|recommencer|quitter)\b/.test(t) || (fl.attend === 'confirmer' && /^(non|no)$/.test(t))) { delete etat.flux; return rend([x.annule], menu(f, l)); }
      if (fl.attend === 'confirmer') {
        if (/^(oui|ok|d accord|envoye[rz]?|c est bon|parfait|yes|send|go|valide[rz]?|wi)\b/.test(t)) {
          const demande = { type: fl.type, langue: l, nom: fl.d.nom, contact: fl.d.contact, lignes: resume(fl, 'fr', n.iso), details: fl.d }; delete etat.flux; return rend([], menu(f, l), { demande });
        }
        const champ = FLUX[fl.type].find(c => t === net(x.champ[c]) || (c === 'date' && t === net(x.arrivee)));
        if (champ) { delete fl.d[champ]; if (champ === 'date') { delete fl.d.special; } return suivre(f, l, etat, [], n); }
        if (/^(corriger|modifier|changer|change)/.test(t)) return rend([x.corriger], resume(fl, l, n.iso).map(r => r[0]).concat(b.non));
        return suivre(f, l, etat, absorber(f, l, fl, brut, n), n);
      }
      const info = fl.attend !== 'objet' && /\?|^(quel|ou |vous |combien|c est |how|what|where|do |are )/.test(t) && !['reserver', 'humain', 'merci', 'bonjour'].includes(quoi) ? ((question(f, t) || {}).reponse ? [propre(question(f, t).reponse, 500)] : informer(f, l, quoi, t, n)) : null;
      if (info) return suivre(f, l, etat, info, n);                                   // une question au milieu : on répond, puis on reprend
      return suivre(f, l, etat, absorber(f, l, fl, brut, n), n);
    }

    // 2. les boutons, puis les réponses écrites par le commerçant, puis les sujets connus
    const bouton = Object.keys(FLUX).find(k => t === net(b[k])); if (bouton) return lancer(bouton, [], null);
    if (etat.question && /^(oui|ok|d accord|yes|wi)\b/.test(t)) { const q = etat.question; delete etat.question; return lancer('message', [], q); }
    delete etat.question;
    const perso = question(f, t); if (perso && perso.reponse) return rend([propre(perso.reponse, 500)], menu(f, l));
    if (quoi === 'merci') return rend([x.merci]);
    if (quoi === 'bonjour') return rend([x.salut(f.nom)], menu(f, l));
    if (quoi === 'humain') return f.tel && !/message/.test(t) ? rend([x.tel(f.tel), x.transmettre(f.nom)], [b.message]) : lancer('message', [], null);
    if (quoi === 'reserver') return lancer(/devis|quote/.test(t) && fluxDe(f) !== 'sejour' ? 'devis' : fluxDe(f) === 'message' ? 'rdv' : fluxDe(f));
    if (quoi === 'changer' || (quoi === 'commander' && !f.livraison)) return lancer('message', [x.note(f.nom)], brut);
    if (quoi === 'panne') return lancer(['rdv', 'devis'].includes(fluxDe(f)) ? fluxDe(f) : 'message', [], brut);
    const trouves = services(f, t), info = quoi && quoi !== 'commander' ? informer(f, l, quoi, t, n) : quoi === 'commander' ? informer(f, l, 'livraison', t, n) : trouves.length && trouves.length < 5 ? informer(f, l, 'prix', t, n) : null;
    if (info && !quoi) { etat.question = brut; return rend(info.concat(x.stock), [b.message, b[fluxDe(f)]].filter((z, i, a) => a.indexOf(z) === i)); }   // « vous avez la robe en 38 ? » : le prix oui, le stock on demande
    if (info) return rend(info, menu(f, l));
    if (fluxDe(f) === 'table' && (lireNombre(t) || lireHeure(t) !== null)) return lancer('table');      // « samedi 20 h pour 4 »

    // 3. rien de sûr : on ne devine pas, on transmet
    etat.question = brut; return rend([x.pasCompris, x.transmettre(f.nom) + (f.tel && ouvertA(f, n.iso, n.min) ? ' ' + x.tel(f.tel) : '')], [b.message].concat(menu(f, l).filter(z => z !== b.message).slice(0, 3)));
  }

  /* ce qui manque dans une fiche avant de l'ouvrir au public */
  function verifier(f) {
    const m = []; if (!propre(f.nom, 80)) m.push('le nom'); if (!propre(f.commune, 60)) m.push('la commune'); if (!aHoraires(f)) m.push('les horaires'); if (!(f.services || []).length) m.push('au moins un service');
    Object.values(f.horaires || {}).forEach(j => (j || []).forEach(p => { if (minutes(p[0]) === null || minutes(p[1]) === null || minutes(p[0]) >= 1440 || minutes(p[1]) > 1440) m.push('une heure mal écrite (' + p.join(' - ') + ')'); }));
    return m;
  }
  /* la ligne d'état en haut de page : ouvert ou fermé, maintenant */
  function moment(f, maintenant, langue) {
    if (!aHoraires(f)) return null; const l = langue === 'en' ? 'en' : 'fr', n = local(maintenant, f.fuseau), p = ouvertA(f, n.iso, n.min), sp = journee(f, n.iso).a_confirmer, o = prochaine(f, n.iso, n.min);
    if (sp) return { ouvert: false, texte: l === 'en' ? 'Special day, hours to be confirmed' : majuscule(sp) + ' : horaires à confirmer' };
    return p ? { ouvert: true, texte: (l === 'en' ? 'Open until ' : 'Ouvert jusqu’à ') + dHeure(p[1], l) } : { ouvert: false, texte: l === 'en' ? 'Closed' + (o ? ', reopens ' + dQuand(o, l, n.iso) : '') : 'Fermé' + (o ? ', réouvre ' + dQuand(o, l, n.iso) : '') };
  }
  const suiteEnvoi = (f, etat, resultat) => { const x = T[(etat || {}).langue === 'en' ? 'en' : 'fr']; return resultat === 'ok' ? x.envoye(f.nom) : resultat === 'trop' ? x.trop + (f.tel ? ' ' + x.tel(f.tel) : '') : x.echec(f.tel); };

  return { accueil, repondre, verifier, suiteEnvoi, moment, ferie, journee, semaine, lireDate, lireHeure, lireNombre, lireContact, FLUX, PAR_ACTIVITE, net };
});
