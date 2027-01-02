/* Démonstration pour les commerces : tout se passe dans le navigateur, rien n'est envoyé. Adresse : #n=Nom&a=activite&v=Commune */
(function () {
  'use strict';
  var A = {
    resto: ['Restaurant, snack', 'Chez Léa', [
      ['Vous êtes ouverts demain ?', 'Oui, demain nous servons de 12 h à 14 h 30 et de 19 h à 22 h. Je vous garde une table ?'],
      ['Une table pour 4 à 19 h 30', 'C’est noté : 4 personnes demain à 19 h 30. À quel nom ? Je confirme avec l’équipe dès l’ouverture.'],
      ['Vous avez un plat végétarien ?', 'Oui, il y en a un chaque jour. Je vous envoie la carte de demain ?']]],
    beaute: ['Coiffure, beauté, ongles', 'Salon Éclat', [
      ['Il reste une place samedi ?', 'Samedi, il reste 9 h et 14 h 30. Lequel vous arrange ?'],
      ['14 h 30, c’est parfait', 'Réservé samedi à 14 h 30. Je vous enverrai un rappel la veille. C’est pour quelle prestation ?'],
      ['C’est combien une pose ?', 'Cela dépend de la longueur. Envoyez-moi une photo du modèle voulu, et vous aurez le prix avant de venir.']]],
    garage: ['Garage, pneus, lavage', 'Garage du Bourg', [
      ['Ma clim ne refroidit plus', 'D’accord. Quelle voiture, et quelle année ? Je prépare la demande pour l’atelier.'],
      ['Une Clio de 2019', 'Merci. L’atelier peut la regarder mardi à 8 h ou jeudi à 14 h. Vous aurez un devis avant toute réparation.'],
      ['Ma voiture est prête ?', 'Je vérifie auprès de l’atelier. Donnez-moi la plaque, et vous aurez la réponse à l’ouverture.']]],
    boutique: ['Boutique, magasin', 'La Boutique d’Ici', [
      ['Vous avez du 38 ?', 'Je regarde. Quel modèle ? Vous pouvez m’envoyer une capture de notre page.'],
      ['Vous êtes où exactement ?', 'Dans le bourg, à deux pas de la mairie. Je vous envoie l’itinéraire ?'],
      ['Vous pouvez me le garder ?', 'Oui, mis de côté jusqu’à demain soir. À quel nom ?']]],
    gite: ['Gîte, location', 'Villa Alizé', [
      ['C’est libre en février ?', 'Oui, du 8 au 21 février. Vous seriez combien ?'],
      ['Deux adultes et un enfant', 'Parfait, il y a un lit enfant. Je vous prépare le prix exact pour ces dates, et le propriétaire confirme.'],
      ['Do you speak English?', 'Yes, of course. The villa is available from 8 to 21 February. How many guests?']]],
    artisan: ['Artisan, bâtiment', 'Antilles Rénov', [
      ['J’ai une fuite sous l’évier', 'Coupez d’abord l’arrivée d’eau si vous pouvez. Envoyez-moi une photo et votre commune, je préviens l’équipe.'],
      ['Il me faut un devis', 'Très bien. Quel travail, et quelle surface à peu près ? Le brouillon du devis sera prêt à l’ouverture.'],
      ['Vous passez quand ?', 'Je propose mercredi matin ou vendredi après-midi. L’équipe vous confirme demain.']]],
    service: ['Service, cabinet, école', 'Cabinet Horizon', [
      ['Je voudrais un rendez-vous', 'Bien sûr. Plutôt le matin ou l’après-midi ? Je vous propose deux créneaux cette semaine.'],
      ['Plutôt le matin', 'Mardi à 9 h ou jeudi à 10 h 30. Je vous envoie un rappel la veille.'],
      ['Quels papiers apporter ?', 'Une pièce d’identité et votre dernier courrier. Je vous envoie la liste complète ?']]]
  };
  var $ = function (id) { return document.getElementById(id); }, fil = $('coFil'), choix = $('coChoix'), faits = {};
  var doux = matchMedia('(prefers-reduced-motion: reduce)').matches;
  Object.keys(A).forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = A[k][0]; $('coAct').appendChild(o); });
  // 1. ce que dit l'adresse
  var q = new URLSearchParams(location.hash.slice(1));
  if (A[q.get('a')]) $('coAct').value = q.get('a');
  $('coNom').value = (q.get('n') || '').slice(0, 48); $('coVille').value = (q.get('v') || '').slice(0, 30);

  if (q.get('n')) document.querySelector('.co').classList.add('co-perso');   // lien préparé pour un commerce : sur téléphone, la conversation d'abord

  function nom() { return $('coNom').value.trim() || A[$('coAct').value][1]; }
  function bulle(txt, qui) { var b = document.createElement('div'); b.className = 'co-b ' + qui; b.textContent = txt; fil.appendChild(b); fil.scrollTop = fil.scrollHeight; return b; }
  function boutons() {
    choix.textContent = '';
    A[$('coAct').value][2].forEach(function (x, i) {
      if (faits[i]) return; var b = document.createElement('button'); b.type = 'button'; b.textContent = x[0]; b.onclick = function () { demander(i); }; choix.appendChild(b);
    });
    if (!choix.children.length) { var r = document.createElement('button'); r.type = 'button'; r.textContent = 'Recommencer'; r.onclick = depart; choix.appendChild(r); }
  }
  function demander(i) {
    var x = A[$('coAct').value][2][i]; faits[i] = 1; bulle(x[0], 'moi'); boutons();
    var e = bulle('écrit…', 'lui ecrit');
    setTimeout(function () { if (!e.isConnected) return; e.className = 'co-b lui'; e.textContent = x[1]; fil.scrollTop = fil.scrollHeight; }, doux ? 0 : 900);
  }
  function depart() { faits = {}; fil.textContent = ''; bulle('Bonsoir, ici l’assistant de ' + nom() + '. C’est fermé pour ce soir, mais je peux déjà vous aider.', 'lui'); boutons(); }
  function lien() { var p = new URLSearchParams(); if ($('coNom').value.trim()) p.set('n', $('coNom').value.trim()); p.set('a', $('coAct').value); if ($('coVille').value.trim()) p.set('v', $('coVille').value.trim()); return location.origin + location.pathname + '#' + p; }
  function habiller() {
    $('coTitre').textContent = nom(); $('coRond').textContent = nom().charAt(0).toUpperCase();
    var v = $('coVille').value.trim(), m = 'Bonjour IloTech, j’ai essayé la démonstration' + ($('coNom').value.trim() ? ' pour ' + nom() : '') + (v ? ' (' + v + ')' : '') + '. Je voudrais en parler.';
    $('coWa').href = $('coWa').href.split('?')[0] + '?text=' + encodeURIComponent(m);
    $('coVrai').href = '/assistant/?demo=' + $('coAct').value + ($('coNom').value.trim() ? '#n=' + encodeURIComponent($('coNom').value.trim()) : '');   // le vrai moteur, avec des prix d'exemple
    history.replaceState(null, '', lien());
  }
  var t; $('coForm').addEventListener('input', function (e) { habiller(); if (e.target.id === 'coVille') return; clearTimeout(t); t = setTimeout(depart, e.target.id === 'coAct' ? 0 : 500); });
  $('coForm').addEventListener('submit', function (e) { e.preventDefault(); });
  $('coPartage').addEventListener('click', function () {
    var u = lien(); if (navigator.share) { navigator.share({ title: nom(), url: u }).catch(function () {}); return; }
    navigator.clipboard.writeText(u).then(function () { $('coDit').textContent = 'Lien copié.'; }, function () { $('coDit').textContent = u; });
  });
  $('coNom').placeholder = A[$('coAct').value][1]; $('coAct').addEventListener('change', function () { $('coNom').placeholder = A[$('coAct').value][1]; });
  habiller(); depart();
})();
