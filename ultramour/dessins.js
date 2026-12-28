// Ombres chinoises des objets, dessinées ici (aucune image extérieure, aucun corps) : ce que l'on voit derrière une fenêtre allumée.
// Cadre 100 × 130 ; les objets posés touchent le bas (y = 122). « sep » = trait clair qui détache deux formes superposées.
(function () {
  'use strict';
  const D = {
    nuisette: '<path d="M50 13V9c0-2 5-2 5-6 0-3-3-4-5-4s-5 1-5 4" class="fil"/><path d="M24 27 50 12l26 15z" class="fil"/><path d="M33 27l3 17M67 27l-3 17" class="fil"/>'
      + '<path d="M35 43c6-4 12 1 15 9 3-8 9-13 15-9 1 11-2 18-1 25 3 18 12 33 16 48-3 6-8 6-10 1-2 5-8 5-10 0-2 5-8 5-10 0-2 5-8 5-10 0-2 5-8 5-10 0-2 5-7 5-10-1 4-15 13-30 16-48 1-7-2-14-1-25z"/>'
      + '<path d="M37 68c8 4 18 4 26 0" class="clair"/><path d="M24 106c17 6 35 6 52 0" class="clair"/>',
    ruban: '<path d="M43 58C30 34 8 34 8 54c0 19 23 25 35 13zM57 58c13-24 35-24 35-4 0 19-23 25-35 13z"/><path d="M36 60c-7-9-18-11-18-5 0 5 10 8 18 5zM64 60c7-9 18-11 18-5 0 5-10 8-18 5z" class="trou"/>'
      + '<path d="M45 68 25 118l13-5 7 9 8-50zM55 68l20 50-13-5-7 9-8-50z"/><rect x="41" y="53" width="18" height="19" rx="6" class="sep"/>',
    bas: '<path d="M52 12h21v68c0 10 8 16 14 22 7 7 4 17-7 17-14 0-25-8-28-20-3-14 0-30 0-46z"/><path d="M24 12h21c2 26-1 46-3 64-1 11 5 17 13 23 8 7 5 19-7 19-15 0-27-7-29-20-2-14 3-32 5-48z" class="sep"/>'
      + '<path d="M24 25c7 3 14 3 21 0M25 19c7 3 13 3 20 0" class="clair"/>',
    boxer: '<path d="M17 34h66v13H17z"/><path d="M17 50h66l7 52c-10 5-20 6-30 4l-10-28-10 28c-10 2-20 1-30-4z"/><path d="M50 50v26M14 95c9 4 19 5 28 3M86 95c-9 4-19 5-28 3" class="clair"/>',
    flacon: '<circle cx="50" cy="22" r="10"/><path d="M43 34h14v11H43z"/><path d="M42 48c-15 5-24 18-24 36 0 18 6 38 13 38h38c7 0 13-20 13-38 0-18-9-31-24-36z"/><path d="M50 66c9 11 13 18 13 24a13 13 0 0 1-26 0c0-6 4-13 13-24z" class="trou"/>',
    bougie: '<path d="M50 20c10 13 14 20 14 27a14 14 0 0 1-28 0c0-7 4-14 14-27z"/><path d="M50 38c4 6 6 9 6 12a6 6 0 0 1-12 0c0-3 2-6 6-12z" class="trou"/><path d="M50 61v9" class="fil"/>'
      + '<path d="M21 70h58v44a8 8 0 0 1-8 8H29a8 8 0 0 1-8-8z"/><path d="M21 80h58M33 94h34M38 103h24" class="clair"/>',
    coffret: '<path d="M50 53C43 33 21 28 19 41c-1 9 16 13 31 12zM50 53c7-20 29-25 31-12 1 9-16 13-31 12z"/><path d="M42 47c-4-8-14-11-15-6 0 4 8 7 15 6zM58 47c4-8 14-11 15-6 0 4-8 7-15 6z" class="trou"/>'
      + '<path d="M12 55h76v16H12z"/><path d="M17 74h66v48H17z"/><path d="M46 55v67M54 55v67" class="clair"/>',
    etui: '<path d="M30 46h40l10 16H20z"/><path d="M20 65h60v53a4 4 0 0 1-4 4H24a4 4 0 0 1-4-4z"/><circle cx="50" cy="93" r="15" class="trou"/><circle cx="50" cy="93" r="9"/>',
    tube: '<path d="M27 16h46v9H27z"/><path d="M28 28h44l-7 72H35z"/><path d="M37 103h26v16a3 3 0 0 1-3 3H40a3 3 0 0 1-3-3z"/><path d="M40 48h20M42 57h16" class="clair"/>',
    cartes: '<rect x="16" y="36" width="46" height="70" rx="5" transform="rotate(-14 39 71)"/><rect x="38" y="42" width="48" height="74" rx="5" transform="rotate(11 62 79)" class="sep"/>'
      + '<path d="M62 94c-9-8-14-13-14-19 0-5 4-8 8-8 3 0 5 2 6 4 1-2 3-4 6-4 4 0 8 3 8 8 0 6-5 11-14 19z" transform="rotate(11 62 79)" class="trou"/>',
    spray: '<path d="M33 26h28l10 7v9H48v11H38V42h-5z"/><path d="M32 45c-6 4-9 10-9 17h5c0-6 3-10 8-12z"/><path d="M38 56h14c9 4 16 11 16 22v40a4 4 0 0 1-4 4H30a4 4 0 0 1-4-4V78c0-11 4-18 12-22z"/><path d="M34 88h26M34 97h18" class="clair"/>',
    pochette: '<path d="M27 50c-3-9-6-13-10-18 8 3 13 2 17-2 5 6 11 6 16 0 5 6 11 6 16 0 4 4 9 5 17 2-4 5-7 9-10 18z"/><path d="M27 54h46c13 20 18 38 14 54-2 10-11 14-37 14s-35-4-37-14c-4-16 1-34 14-54z"/><path d="M62 54c8 6 12 12 11 21M66 54c7 4 14 9 16 17" class="clair"/>',
    boite: '<path d="M14 46h72v15H14z"/><path d="M19 64h62v54a4 4 0 0 1-4 4H23a4 4 0 0 1-4-4z"/><path d="M40 78h20" class="clair"/>'
  };
  window.dessin = code => `<svg class="ombre" viewBox="0 0 100 130" aria-hidden="true" focusable="false">${D[code] || D.boite}</svg>`;
  window.dessin.codes = Object.keys(D);
})();
