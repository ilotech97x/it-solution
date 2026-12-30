// Actu Outre-mer : heures locales, filtre par territoire, météo en direct (Open-Meteo, gratuit).
// ?ile=MQ (anciennes bios/légendes) ouvre directement la chaîne WhatsApp de l'île, comme avant.
(() => {
  const ILES = {
    MQ: { ville: "Fort-de-France", lat: 14.60, lon: -61.07, zone: "America/Martinique" },
    GP: { ville: "Pointe-à-Pitre", lat: 16.24, lon: -61.53, zone: "America/Guadeloupe" },
    GF: { ville: "Cayenne", lat: 4.92, lon: -52.31, zone: "America/Cayenne" },
    MF: { ville: "Marigot", lat: 18.07, lon: -63.08, zone: "America/Marigot" },
    RE: { ville: "Saint-Denis", lat: -20.88, lon: 55.45, zone: "Indian/Reunion" },
    YT: { ville: "Mamoudzou", lat: -12.78, lon: 45.23, zone: "Indian/Mayotte" },
    NC: { ville: "Nouméa", lat: -22.27, lon: 166.45, zone: "Pacific/Noumea" },
    PF: { ville: "Papeete", lat: -17.68, lon: -149.41, zone: "Pacific/Tahiti" },
    WF: { ville: "Mata-Utu", lat: -13.28, lon: -176.17, zone: "Pacific/Wallis" },
    PM: { ville: "Saint-Pierre", lat: 46.78, lon: -56.18, zone: "America/Miquelon" }
  };
  const CIEL = c => c === 0 ? "ciel dégagé" : c <= 2 ? "peu nuageux" : c === 3 ? "couvert" : c <= 48 ? "brume" : c <= 57 ? "bruine" : c <= 67 ? "pluie" : c <= 77 ? "neige" : c <= 82 ? "averses" : c <= 86 ? "averses de neige" : "orages";

  const liens = [...document.querySelectorAll(".terr .wa:not(.wa-ann)")];
  const regler = () => document.querySelectorAll(".terr-heure time").forEach(t => {
    const h = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: t.dataset.zone }).format(new Date());
    t.textContent = h.replace(":", " h ");
  });
  regler(); setInterval(regler, 30000);

  const code = (new URLSearchParams(location.search).get("ile") || "").toUpperCase();
  const mienne = document.querySelector(`.terr[data-ile="${code}"] .wa:not(.wa-ann)`);
  const direct = mienne || (/^(HT|JM|DO|EU|OM)$/.test(code) && document.querySelector('a[href*="0029Vb9gVVGBvvseCb3E5N1n"]'));
  if (direct) { setTimeout(() => location.assign(direct.href), 60); return; }

  document.getElementById("date-jour").textContent =
    new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "America/Martinique" }).format(new Date()) + " · Martinique";

  const meteo = async c => {
    const i = ILES[c] || ILES.MQ;
    document.getElementById("meteo-titre").textContent = "Météo — " + i.ville;
    try {
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${i.lat}&longitude=${i.lon}&current=temperature_2m,weather_code,wind_speed_10m&timezone=${encodeURIComponent(i.zone)}`);
      const d = await r.json();
      if (!d.current) throw 0;
      document.getElementById("meteo-temp").textContent = Math.round(d.current.temperature_2m) + "°";
      document.getElementById("meteo-texte").textContent =
        `${CIEL(d.current.weather_code)}, vent ${Math.round(d.current.wind_speed_10m)} km/h. Heure locale : ` +
        new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: i.zone }).format(new Date()) + ".";
    } catch {
      document.getElementById("meteo-temp").textContent = "—°";
      document.getElementById("meteo-texte").textContent = "Météo en direct momentanément indisponible : voir la vigilance Météo-France ci-dessous.";
    }
  };

  const cartes = [...document.querySelectorAll("#actus .carte")];
  const filtrer = c => {
    document.querySelectorAll("#chips button").forEach(b => b.classList.toggle("actif", b.dataset.filtre === c));
    let n = 0;
    cartes.forEach(k => { const v = c === "TOUT" || k.dataset.ile.split(" ").includes(c); k.hidden = !v; if (v) n++; });
    document.getElementById("vide").hidden = n > 0;
    meteo(c === "TOUT" ? "MQ" : c);
  };
  document.querySelectorAll("#chips button").forEach(b => b.addEventListener("click", () => filtrer(b.dataset.filtre)));
  document.querySelectorAll("[data-ile-choix]").forEach(b => b.addEventListener("click", () => { filtrer(b.dataset.ileChoix); document.getElementById("actus-titre").scrollIntoView({ behavior: "smooth" }); }));
  document.querySelectorAll("[data-rubrique-choix]").forEach(b => b.addEventListener("click", () => {
    let n = 0;
    cartes.forEach(k => { const v = k.dataset.rubrique === b.dataset.rubriqueChoix; k.hidden = !v; if (v) n++; });
    document.getElementById("vide").hidden = n > 0;
    document.getElementById("actus-titre").scrollIntoView({ behavior: "smooth" });
  }));
  filtrer("TOUT");

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
