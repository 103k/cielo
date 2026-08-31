/* =========================================================
   Cielo — lógica de la app
   API: Open-Meteo (sin clave)
   ========================================================= */

const GEOCODE_URL  = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";

const els = {
  form: document.getElementById("search-form"),
  input: document.getElementById("search-input"),
  results: document.getElementById("results"),
  locateBtn: document.getElementById("locate-btn"),
  stateMsg: document.getElementById("state-msg"),

  hero: document.getElementById("hero"),
  placeName: document.getElementById("place-name"),
  metaLine: document.getElementById("meta-line"),
  tempNum: document.getElementById("temp-num"),
  conditionGlyph: document.getElementById("condition-glyph"),
  conditionText: document.getElementById("condition-text"),
  feelsLike: document.getElementById("feels-like"),

  mWind: document.getElementById("m-wind"),
  mHum: document.getElementById("m-hum"),
  mPres: document.getElementById("m-pres"),
  mUv: document.getElementById("m-uv"),
  mVis: document.getElementById("m-vis"),

  hourlyWrap: document.getElementById("hourly-wrap"),
  hourly: document.getElementById("hourly"),

  dailyWrap: document.getElementById("daily-wrap"),
  daily: document.getElementById("daily"),

  updatedAt: document.getElementById("updated-at"),
  skyGradient: document.getElementById("sky-gradient"),
  isobarPath: document.getElementById("isobar-path"),
};

/* ---------------------------------------------------------
   Iconos de línea propios (sustituyen al emoji: trazo uniforme,
   mismo lenguaje visual que los iconos de búsqueda/isobara)
   --------------------------------------------------------- */
const ICONS = {
  sun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.4M12 19.1v2.4M4.6 4.6l1.7 1.7M17.7 17.7l1.7 1.7M2.5 12h2.4M19.1 12h2.4M4.6 19.4l1.7-1.7M17.7 6.3l1.7-1.7"/></svg>`,
  sunCloud: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 6.2a4 4 0 0 1 4 3.9"/><circle cx="8.3" cy="6.3" r="3" stroke-dasharray="1 0"/><path d="M6.2 19h10.4a3.6 3.6 0 0 0 .5-7.16A5 5 0 0 0 8 10.2a3.6 3.6 0 0 0-1.8 8.8z"/></svg>`,
  cloudSun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.2" cy="7.2" r="2.6"/><path d="M7.2 2.6v1.4M7.2 10.4v1.2M2.6 7.2h1.4M11.6 7.6l-1 1M3.6 11.2l1-1"/><path d="M9 19h9.4a3.4 3.4 0 0 0 .4-6.78A4.7 4.7 0 0 0 10.3 11a3.4 3.4 0 0 0-1.3 8z"/></svg>`,
  cloud: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 18.5h11a3.75 3.75 0 0 0 .5-7.47A5.2 5.2 0 0 0 8 9.7a3.9 3.9 0 0 0-1.5 8.8z"/></svg>`,
  fog: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M5 9.5h11.5a3.2 3.2 0 1 0-.6-6.34A4.6 4.6 0 0 0 7.3 6.2"/><path d="M3.5 13.5h17M3.5 17.5h17M6 21.5h12"/></svg>`,
  rain: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 14.5h11a3.75 3.75 0 0 0 .5-7.47A5.2 5.2 0 0 0 8 5.7a3.9 3.9 0 0 0-1.5 8.8z"/><path d="M8.5 17.5l-1.2 3M12.5 17.5l-1.2 3M16.5 17.5l-1.2 3"/></svg>`,
  snow: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 13.5h11a3.75 3.75 0 0 0 .5-7.47A5.2 5.2 0 0 0 8 4.7a3.9 3.9 0 0 0-1.5 8.8z"/><path d="M12 16.5v6M9.3 18l5.4 3M14.7 18l-5.4 3"/></svg>`,
  storm: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 12.5h10.6a3.65 3.65 0 0 0 .4-7.28A5.1 5.1 0 0 0 8 5.6a3.8 3.8 0 0 0-1.5 6.9z"/><path d="M13 13.5l-3 5h3.4l-2.6 5"/></svg>`,
};

/* ---------------------------------------------------------
   Tabla WMO weather code -> { icono, texto, familia }
   La "familia" decide paleta de cielo y partículas.
   --------------------------------------------------------- */
const WMO = {
  0:  { icon:"sun",      text:"Cielo despejado", family:"clear" },
  1:  { icon:"sunCloud", text:"Mayormente despejado", family:"clear" },
  2:  { icon:"cloudSun", text:"Parcialmente nublado", family:"cloud" },
  3:  { icon:"cloud",    text:"Cubierto", family:"cloud" },
  45: { icon:"fog",      text:"Niebla", family:"fog" },
  48: { icon:"fog",      text:"Niebla escarchada", family:"fog" },
  51: { icon:"rain",     text:"Llovizna ligera", family:"rain" },
  53: { icon:"rain",     text:"Llovizna", family:"rain" },
  55: { icon:"rain",     text:"Llovizna densa", family:"rain" },
  56: { icon:"rain",     text:"Llovizna helada", family:"rain" },
  57: { icon:"rain",     text:"Llovizna helada densa", family:"rain" },
  61: { icon:"rain",     text:"Lluvia ligera", family:"rain" },
  63: { icon:"rain",     text:"Lluvia", family:"rain" },
  65: { icon:"rain",     text:"Lluvia intensa", family:"rain" },
  66: { icon:"rain",     text:"Lluvia helada", family:"rain" },
  67: { icon:"rain",     text:"Lluvia helada intensa", family:"rain" },
  71: { icon:"snow",     text:"Nevada ligera", family:"snow" },
  73: { icon:"snow",     text:"Nevada", family:"snow" },
  75: { icon:"snow",     text:"Nevada intensa", family:"snow" },
  77: { icon:"snow",     text:"Granos de nieve", family:"snow" },
  80: { icon:"rain",     text:"Chubascos ligeros", family:"rain" },
  81: { icon:"rain",     text:"Chubascos", family:"rain" },
  82: { icon:"rain",     text:"Chubascos violentos", family:"rain" },
  85: { icon:"snow",     text:"Chubascos de nieve", family:"snow" },
  86: { icon:"snow",     text:"Chubascos de nieve intensos", family:"snow" },
  95: { icon:"storm",    text:"Tormenta", family:"storm" },
  96: { icon:"storm",    text:"Tormenta con granizo", family:"storm" },
  99: { icon:"storm",    text:"Tormenta con granizo intenso", family:"storm" },
};

function wmoInfo(code){
  return WMO[code] || { icon:"cloud", text:"Desconocido", family:"cloud" };
}

function iconSvg(name){
  return ICONS[name] || ICONS.cloud;
}

/* paletas de cielo por familia + franja horaria (día/atardecer/noche)
   tonos cálidos, en sintonía con la madera/crema del logo */
const SKY_PALETTES = {
  clear:  { day:["#7A4A1F","#E7AE5C","#140D08"], dusk:["#5C2A1C","#C06B3B","#140D08"], night:["#140D08","#2A1B10","#140D08"] },
  cloud:  { day:["#4A3B2C","#B3A187","#140D08"], dusk:["#3E2A28","#8B6A52","#140D08"], night:["#140D08","#241811","#140D08"] },
  fog:    { day:["#443B30","#A79A85","#140D08"], dusk:["#3A2E2A","#7A6858","#140D08"], night:["#140D08","#1F1712","#140D08"] },
  rain:   { day:["#22343A","#5AA39A","#140D08"], dusk:["#2A2430","#4A7A82","#140D08"], night:["#140D08","#161F1D","#140D08"] },
  snow:   { day:["#453E39","#CDC0AC","#140D08"], dusk:["#382E30","#9C8B82","#140D08"], night:["#140D08","#221C1D","#140D08"] },
  storm:  { day:["#2A2130","#8874A0","#140D08"], dusk:["#201823","#5C4A63","#140D08"], night:["#0E0A10","#1D1620","#140D08"] },
};

function timeOfDay(hour){
  if(hour >= 6 && hour < 18) return "day";
  if((hour >= 18 && hour < 20) || (hour >= 5 && hour < 6)) return "dusk";
  return "night";
}

function applySky(family, hour){
  const tod = timeOfDay(hour);
  const [a,b,c] = SKY_PALETTES[family][tod];
  els.skyGradient.style.setProperty("--sky-a", a);
  els.skyGradient.style.setProperty("--sky-b", b);
  els.skyGradient.style.setProperty("--sky-c", c);
  return { family, tod };
}

/* ---------------------------------------------------------
   Canvas de partículas ambientales (lluvia / nieve / sol / niebla)
   --------------------------------------------------------- */
const canvas = document.getElementById("sky-canvas");
const ctx = canvas.getContext("2d");
let particles = [];
let currentFamily = "clear";
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function resizeCanvas(){
  canvas.width = window.innerWidth * devicePixelRatio;
  canvas.height = window.innerHeight * devicePixelRatio;
  canvas.style.width = window.innerWidth + "px";
  canvas.style.height = window.innerHeight + "px";
  ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

function seedParticles(family){
  particles = [];
  const w = window.innerWidth, h = window.innerHeight;
  let count = 0, kind = family;

  if(family === "rain") count = 90;
  else if(family === "snow") count = 70;
  else if(family === "storm") count = 110;
  else if(family === "clear") count = 26;   // motas de luz ambientales
  else if(family === "fog") count = 18;     // bandas de niebla
  else count = 20;                          // nublado: motas suaves

  for(let i=0;i<count;i++){
    if(kind === "rain" || kind === "storm"){
      particles.push({
        x: Math.random()*w, y: Math.random()*h,
        len: 10 + Math.random()*16,
        speed: 6 + Math.random()*6,
        drift: 1.2,
        opacity: 0.15 + Math.random()*0.25,
      });
    } else if(kind === "snow"){
      particles.push({
        x: Math.random()*w, y: Math.random()*h,
        r: 1 + Math.random()*2.2,
        speed: 0.6 + Math.random()*1.2,
        drift: Math.random()*1 - 0.5,
        phase: Math.random()*Math.PI*2,
        opacity: 0.3 + Math.random()*0.4,
      });
    } else if(kind === "fog"){
      particles.push({
        x: Math.random()*w, y: h*0.3 + Math.random()*h*0.6,
        r: 80 + Math.random()*140,
        speed: 0.08 + Math.random()*0.1,
        opacity: 0.03 + Math.random()*0.04,
      });
    } else {
      particles.push({
        x: Math.random()*w, y: Math.random()*h,
        r: 0.6 + Math.random()*1.6,
        speed: 0.06 + Math.random()*0.12,
        opacity: 0.15 + Math.random()*0.35,
        phase: Math.random()*Math.PI*2,
      });
    }
  }
  currentFamily = family;
}

function drawParticles(){
  const w = window.innerWidth, h = window.innerHeight;
  ctx.clearRect(0,0,w,h);

  if(currentFamily === "rain" || currentFamily === "storm"){
    ctx.strokeStyle = "rgba(205,214,214,1)";
    ctx.lineWidth = 1;
    for(const p of particles){
      ctx.globalAlpha = p.opacity;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.drift*3, p.y + p.len);
      ctx.stroke();
      p.y += p.speed; p.x -= p.drift;
      if(p.y > h){ p.y = -20; p.x = Math.random()*w; }
    }
  } else if(currentFamily === "snow"){
    ctx.fillStyle = "#F4EBDB";
    for(const p of particles){
      ctx.globalAlpha = p.opacity;
      ctx.beginPath();
      ctx.arc(p.x + Math.sin(p.phase)*8, p.y, p.r, 0, Math.PI*2);
      ctx.fill();
      p.y += p.speed; p.phase += 0.01;
      if(p.y > h){ p.y = -10; p.x = Math.random()*w; }
    }
  } else if(currentFamily === "fog"){
    ctx.fillStyle = "#B3A187";
    for(const p of particles){
      ctx.globalAlpha = p.opacity;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.r, p.r*0.4, 0, 0, Math.PI*2);
      ctx.fill();
      p.x += p.speed;
      if(p.x - p.r > w){ p.x = -p.r; }
    }
  } else {
    // clear / cloud: motas de luz ambientales muy sutiles
    ctx.fillStyle = "#E7AE5C";
    for(const p of particles){
      const flick = 0.5 + 0.5*Math.sin(p.phase);
      ctx.globalAlpha = p.opacity * flick;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI*2);
      ctx.fill();
      p.y -= p.speed; p.phase += 0.02;
      if(p.y < -10){ p.y = h+10; p.x = Math.random()*w; }
    }
  }
  ctx.globalAlpha = 1;
}

function animate(){
  drawParticles();
  if(!reducedMotion) requestAnimationFrame(animate);
}
if(!reducedMotion){
  requestAnimationFrame(animate);
} else {
  setInterval(drawParticles, 2000); // frame estático ocasional
}

/* ---------------------------------------------------------
   Isobara: la curva de fondo reacciona levemente al viento
   --------------------------------------------------------- */
function updateIsobar(windSpeed){
  const amp = Math.min(28, 8 + windSpeed*0.6);
  const d = `M0,30 C150,${30-amp} 300,${30+amp} 450,30 C600,${30-amp} 750,${30+amp} 900,30 C1050,${30-amp} 1150,30 1200,25`;
  els.isobarPath.setAttribute("d", d);
}

/* ---------------------------------------------------------
   Utilidades de formato
   --------------------------------------------------------- */
const dayFmt = new Intl.DateTimeFormat("es-ES", { weekday:"short" });
const hourFmt = new Intl.DateTimeFormat("es-ES", { hour:"2-digit" });
const dateFmt = new Intl.DateTimeFormat("es-ES", { weekday:"long", day:"numeric", month:"long" });

function compassDir(deg){
  const dirs = ["N","NE","E","SE","S","SO","O","NO"];
  return dirs[Math.round(deg/45) % 8];
}

function setState(msg){
  els.stateMsg.hidden = !msg;
  els.stateMsg.textContent = msg || "";
}

/* ---------------------------------------------------------
   Búsqueda de ciudades (geocoding)
   --------------------------------------------------------- */
let searchTimeout = null;

els.input.addEventListener("input", () => {
  clearTimeout(searchTimeout);
  const q = els.input.value.trim();
  if(q.length < 2){ els.results.innerHTML = ""; return; }
  searchTimeout = setTimeout(() => runGeocode(q), 320);
});

els.form.addEventListener("submit", (e) => {
  e.preventDefault();
  const q = els.input.value.trim();
  if(q.length >= 2) runGeocode(q);
});

document.addEventListener("click", (e) => {
  if(!els.form.contains(e.target)) els.results.innerHTML = "";
});

async function runGeocode(query){
  try{
    const url = `${GEOCODE_URL}?name=${encodeURIComponent(query)}&count=6&language=es&format=json`;
    const res = await fetch(url);
    const data = await res.json();
    renderResults(data.results || []);
  }catch(err){
    els.results.innerHTML = "";
  }
}

function renderResults(list){
  if(!list.length){ els.results.innerHTML = ""; return; }
  els.results.innerHTML = "";
  for(const place of list){
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "result-item";
    const region = [place.admin1, place.country].filter(Boolean).join(", ");
    btn.innerHTML = `<span>${place.name}</span><span class="r-region">${region}</span>`;
    btn.addEventListener("click", () => {
      els.results.innerHTML = "";
      els.input.value = place.name;
      loadWeather(place.latitude, place.longitude, `${place.name}${place.admin1 ? ", "+place.admin1 : ""}`);
    });
    els.results.appendChild(btn);
  }
}

/* ---------------------------------------------------------
   Geolocalización
   --------------------------------------------------------- */
els.locateBtn.addEventListener("click", () => {
  if(!navigator.geolocation){
    setState("Tu navegador no permite geolocalización.");
    return;
  }
  setState("Localizando…");
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      const { latitude, longitude } = pos.coords;
      const label = await reverseLabel(latitude, longitude);
      loadWeather(latitude, longitude, label);
    },
    () => setState("No se pudo acceder a tu ubicación."),
    { timeout: 8000 }
  );
});

async function reverseLabel(lat, lon){
  try{
    const url = `${GEOCODE_URL}?name=&count=1&language=es&format=json&latitude=${lat}&longitude=${lon}`;
    // Open-Meteo geocoding no soporta reverse directo; usamos nombre genérico si falla
    return "Tu ubicación";
  }catch{
    return "Tu ubicación";
  }
}

/* ---------------------------------------------------------
   Carga y render del tiempo
   --------------------------------------------------------- */
async function loadWeather(lat, lon, label){
  setState("Cargando el cielo…");
  els.hero.hidden = true;
  els.hourlyWrap.hidden = true;
  els.dailyWrap.hidden = true;

  try{
    const params = new URLSearchParams({
      latitude: lat,
      longitude: lon,
      current: "temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,wind_direction_10m,surface_pressure,is_day",
      hourly: "temperature_2m,weather_code,precipitation_probability",
      daily: "weather_code,temperature_2m_max,temperature_2m_min,uv_index_max",
      timezone: "auto",
      forecast_days: "7",
    });
    const res = await fetch(`${FORECAST_URL}?${params.toString()}`);
    if(!res.ok) throw new Error("forecast failed");
    const data = await res.json();
    renderWeather(data, label, lat, lon);
    setState(null);
  }catch(err){
    setState("No se pudo cargar el tiempo. Inténtalo de nuevo.");
  }
}

function renderWeather(data, label, lat, lon){
  const cur = data.current;
  const info = wmoInfo(cur.weather_code);
  const localHour = new Date(data.current.time).getHours();

  applySky(info.family, cur.is_day ? localHour : localHour);
  seedParticles(info.family);
  updateIsobar(cur.wind_speed_10m);

  els.placeName.textContent = label || `${lat.toFixed(2)}, ${lon.toFixed(2)}`;
  els.metaLine.textContent = capitalize(dateFmt.format(new Date(data.current.time)));

  els.tempNum.textContent = Math.round(cur.temperature_2m);
  els.conditionGlyph.innerHTML = iconSvg(info.icon);
  els.conditionText.textContent = info.text;
  els.feelsLike.textContent = `Sensación ${Math.round(cur.apparent_temperature)}°`;

  els.mWind.textContent = `${Math.round(cur.wind_speed_10m)} km/h ${compassDir(cur.wind_direction_10m)}`;
  els.mHum.textContent = `${cur.relative_humidity_2m}%`;
  els.mPres.textContent = `${Math.round(cur.surface_pressure)} hPa`;
  els.mUv.textContent = data.daily?.uv_index_max?.[0] != null ? data.daily.uv_index_max[0].toFixed(1) : "—";
  els.mVis.textContent = info.family === "fog" ? "Baja" : info.family === "clear" ? "Alta" : "Media";

  renderHourly(data.hourly, data.current.time);
  renderDaily(data.daily);

  els.updatedAt.textContent = `Actualizado ${new Intl.DateTimeFormat("es-ES",{hour:"2-digit",minute:"2-digit"}).format(new Date())}`;

  els.hero.hidden = false;
  els.hourlyWrap.hidden = false;
  els.dailyWrap.hidden = false;
}

function renderHourly(hourly, nowISO){
  els.hourly.innerHTML = "";
  const nowIdx = hourly.time.findIndex(t => t === nowISO) ;
  const start = nowIdx >= 0 ? nowIdx : 0;
  const slice = hourly.time.slice(start, start + 24);

  slice.forEach((t, i) => {
    const idx = start + i;
    const info = wmoInfo(hourly.weather_code[idx]);
    const card = document.createElement("div");
    card.className = "hour-card" + (i === 0 ? " now" : "");
    card.innerHTML = `
      <span class="hour-time">${i === 0 ? "Ahora" : hourFmt.format(new Date(t))}</span>
      <span class="hour-glyph">${iconSvg(info.icon)}</span>
      <span class="hour-temp">${Math.round(hourly.temperature_2m[idx])}°</span>
    `;
    els.hourly.appendChild(card);
  });
}

function renderDaily(daily){
  els.daily.innerHTML = "";
  const allMax = Math.max(...daily.temperature_2m_max);
  const allMin = Math.min(...daily.temperature_2m_min);
  const range = Math.max(1, allMax - allMin);

  daily.time.forEach((t, i) => {
    const info = wmoInfo(daily.weather_code[i]);
    const max = daily.temperature_2m_max[i];
    const min = daily.temperature_2m_min[i];
    const leftPct = ((min - allMin) / range) * 100;
    const widthPct = ((max - min) / range) * 100;

    const row = document.createElement("div");
    row.className = "day-row";
    row.innerHTML = `
      <span class="day-name">${i === 0 ? "Hoy" : capitalize(dayFmt.format(new Date(t)))}</span>
      <span class="day-glyph">${iconSvg(info.icon)}</span>
      <span class="day-bar-track">
        <span class="day-bar-fill" style="left:${leftPct}%; width:${widthPct}%;"></span>
      </span>
      <span class="day-temps"><span class="hi">${Math.round(max)}°</span><span class="lo">${Math.round(min)}°</span></span>
    `;
    els.daily.appendChild(row);
  });
}

function capitalize(s){
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/* ---------------------------------------------------------
   Arranque: intenta geolocalizar; si no, ciudad por defecto
   --------------------------------------------------------- */
function init(){
  if(navigator.geolocation){
    setState("Localizando…");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        loadWeather(latitude, longitude, "Tu ubicación");
      },
      () => loadWeather(39.4699, -0.3763, "Valencia, España"),
      { timeout: 6000 }
    );
  } else {
    loadWeather(39.4699, -0.3763, "Valencia, España");
  }
}

init();
