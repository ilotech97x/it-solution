// Heure de chaque île, couleur du jour ou de la nuit là-bas ; ?ile=MQ remonte l'île du lien (bio, légende) en tête.
(() => {
  const liens = [...document.querySelectorAll('#iles a')];
  const regler = () => liens.forEach(a => {
    const t = a.querySelector('time');
    const h = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: a.dataset.zone }).format(new Date());
    t.textContent = h.replace(':', ' h ');
    const n = parseInt(h, 10);
    a.className = n < 5 || n >= 19 ? 'nuit' : n < 7 || n >= 17 ? 'aube' : '';
  });
  regler(); setInterval(regler, 20000);
  const code = (new URLSearchParams(location.search).get('ile') || '').toUpperCase();
  const mienne = liens.find(a => a.dataset.ile === code);
  if (mienne) { const li = mienne.parentElement; li.classList.add('mienne'); li.parentElement.prepend(li); }
})();
