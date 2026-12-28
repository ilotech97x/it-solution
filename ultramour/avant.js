// Lu avant le premier affichage : la porte ne clignote pas quand on recharge la page, et le mode discret est déjà en place.
(function () {
  'use strict';
  try { if (window.top !== window.self) { window.top.location = window.location.href; } } catch (e) { document.documentElement.style.display = 'none'; }   // jamais dans le cadre d'un autre site
  try {
    if (sessionStorage.getItem('n.majeur') === '1') document.documentElement.dataset.majeur = '1';
    if (localStorage.getItem('n.discret')) document.documentElement.dataset.discret = '1';
  } catch (e) { /* stockage refusé : la porte s'affiche, c'est tout */ }
})();
