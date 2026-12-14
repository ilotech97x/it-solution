/* Tropik — l'appli s'installe et se met à jour sans surprise (13/12/2026).
   Le service worker est déjà posé par commun/pwa.js ; ici, ce qui manque au client :
   proposer l'installation quand le navigateur l'autorise, et prévenir quand une nouvelle version est prête. */
(function () {
  'use strict';

  const $ = s => document.querySelector(s);

  // ---------------------------------------------------------------- installation
  let invite = null;   // événement beforeinstallprompt, gardé pour le bouton du pied de page
  const bouton = () => $('#installeTropik');

  addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    invite = e;
    const b = bouton(); if (b) b.hidden = false;
  });
  addEventListener('appinstalled', () => {
    const b = bouton(); if (b) b.hidden = true;
    invite = null;
  });

  // iPhone et iPad : pas de beforeinstallprompt, donc on montre la marche à suivre
  const iOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const installe = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (iOS && !installe()) {
    const b = bouton();
    if (b) { b.hidden = false; b.dataset.astuce = 'iPhone'; }
  }

  document.addEventListener('click', async e => {
    const b = e.target.closest('#installeTropik');
    if (!b) return;
    if (b.dataset.astuce) {
      b.insertAdjacentHTML('afterend', '<p class="astuce-installe">Touchez <b>Partager</b> en bas de Safari, puis <b>Sur l’écran d’accueil</b>.</p>');
      b.dataset.astuce = '';
      return;
    }
    if (!invite) return;
    invite.prompt();
    const choix = await invite.userChoice.catch(() => null);
    if (choix && choix.outcome === 'accepted') b.hidden = true;
    invite = null;
  });

  // ---------------------------------------------------------------- mise à jour
  if ('serviceWorker' in navigator) {
    const avaitUnSW = !!navigator.serviceWorker.controller;
    let dejaReload = false;

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!avaitUnSW || dejaReload) return;   // première installation : rien à annoncer
      previens();
    });

    function previens() {
      if ($('#majTropik')) { $('#majTropik').hidden = false; return; }
      const d = document.createElement('div');
      d.id = 'majTropik';
      d.setAttribute('role', 'status');
      d.innerHTML = '<span>Nouvelle version de Tropik.</span><button type="button" id="majRecharger">Recharger</button>';
      document.body.appendChild(d);
      $('#majRecharger').addEventListener('click', () => {
        dejaReload = true;
        location.reload();
      });
    }
  }
})();
