/* Page d'accueil d'ilo-tech.com (refonte du 05/12/2026).
   1) Anciens liens de l'outil de devis (/?cat=…, /?svc=…, /#filtre=…, /#suivi) : envoyés vers devis.html, qui les comprend toujours.
   2) Menu sur téléphone. 3) « Ouvert maintenant » ou prochain horaire d'ouverture, heure de Martinique. */
(function () {
  'use strict';
  var q = location.search, h = location.hash;
  if (/[?&](cat|svc|pole|ref|offre|q)=/.test(q) || /^#(filtre=|suivi|devis|rdv)/.test(h)) { location.replace('/devis.html' + q + h); return; }

  document.addEventListener('DOMContentLoaded', function () {
    var ent = document.getElementById('ent'), bt = ent && ent.querySelector('.burger');
    if (bt) {
      bt.addEventListener('click', function () {
        var ouvert = ent.classList.toggle('ouvert');
        bt.setAttribute('aria-expanded', ouvert ? 'true' : 'false');
        bt.setAttribute('aria-label', ouvert ? 'Fermer le menu' : 'Ouvrir le menu');
      });
      ent.addEventListener('click', function (e) { if (e.target.closest('.menu a')) { ent.classList.remove('ouvert'); bt.setAttribute('aria-expanded', 'false'); } });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ent.classList.contains('ouvert')) { ent.classList.remove('ouvert'); bt.setAttribute('aria-expanded', 'false'); bt.focus(); } });
    }

    var d = document.getElementById('dispo');
    if (!d) return;
    var H; try { H = JSON.parse(d.getAttribute('data-horaires')); } catch (e) { return; }
    var JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
    var mq = new Date(Date.now() - 4 * 3600 * 1000);   // Martinique : UTC-4 toute l'année
    var j = mq.getUTCDay(), heure = mq.getUTCHours() + mq.getUTCMinutes() / 60, plage = H[j];
    var txt = d.querySelector('span');
    if (plage && heure >= plage[0] && heure < plage[1]) { txt.textContent = 'Ouvert maintenant, jusqu’à ' + plage[1] + ' h'; return; }
    d.classList.add('ferme');
    for (var k = 0; k < 8; k++) {
      var jj = (j + k) % 7, p = H[jj];
      if (!p || (k === 0 && heure >= p[0])) continue;
      txt.textContent = 'Fermé · ouvre ' + (k === 0 ? 'aujourd’hui' : k === 1 ? 'demain' : JOURS[jj]) + ' à ' + p[0] + ' h';
      return;
    }
  });
})();
