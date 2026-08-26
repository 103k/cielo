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
   Tabla WMO weather code -> { glifo, texto, familia }
   La "familia" decide paleta de cielo y partículas.
   --------------------------------------------------------- */
const WMO = {
  0:  { glyph:"☀", text:"Cielo despejado", family:"clear" },
  1:  { glyph:"🌤", text:"Mayormente despejado", family:"clear" },
  2:  { glyph:"⛅", text:"Parcialmente nublado", family:"cloud" },
  3:  { glyph:"☁", text:"Cubierto", family:"cloud" },
  45: { glyph:"🌫", text:"Niebla", family:"fog" },
  48: { glyph:"🌫", text:"Niebla escarchada", family:"fog" },
  51: { glyph:"🌦", text:"Llovizna ligera", family:"rain" },
  53: { glyph:"🌦", text:"Llovizna", family:"rain" },
  55: { glyph:"🌧", text:"Llovizna densa", family:"rain" },
  56: { glyph:"🌧", text:"Llovizna helada", family:"rain" },
  57: { glyph:"🌧", text:"Llovizna helada densa", family:"rain" },
  61: { glyph:"🌧", text:"Lluvia ligera", family:"rain" },
  63: { glyph:"🌧", text:"Lluvia", family:"rain" },
  65: { glyph:"🌧", text:"Lluvia intensa", family:"rain" },
  66: { glyph:"🌧", text:"Lluvia helada", family:"rain" },
  67: { glyph:"🌧", text:"Lluvia helada intensa", family:"rain" },
  71: { glyph:"🌨", text:"Nevada ligera", family:"snow" },
  73: { glyph:"🌨", text:"Nevada", family:"snow" },
  75: { glyph:"❄", text:"Nevada intensa", family:"snow" },
  77: { glyph:"❄", text:"Granos de nieve", family:"snow" },
  80: { glyph:"🌦", text:"Chubascos ligeros", family:"rain" },
  81: { glyph:"🌧", text:"Chubascos", family:"rain" },
  82: { glyph:"🌧", text:"Chubascos violentos", family:"rain" },
  85: { glyph:"🌨", text:"Chubascos de nieve", family:"snow" },
  86: { glyph:"❄", text:"Chubascos de nieve intensos", family:"snow" },
  95: { glyph:"⛈", text:"Tormenta", family:"storm" },
  96: { glyph:"⛈", text:"Tormenta con granizo", family:"storm" },
  99: { glyph:"⛈", text:"Tormenta con granizo intenso", family:"storm" },
};

function wmoInfo(code){
  return WMO[code] || { glyph:"—", text:"Desconocido", family:"cloud" };
}

/* paletas de cielo por familia + franja horaria (día/atardecer/noche) */
const SKY_PALETTES = {
  clear:  { day:["#2E6BB8","#7FB8E0","#0B1220"], dusk:["#4A2E6B","#D97757","#0B1220"], night:["#0B1220","#182238","#0B1220"] },
  cloud:  { day:["#3D5470","#8A99AB","#0B1220"], dusk:["#3A3450","#8C7AE6","#0B1220"], night:["#0B1220","#1A2233","#0B1220"] },
  fog:    { day:["#4A5560","#9AA5AC","#0B1220"], dusk:["#413C4A","#7A7488","#0B1220"], night:["#0B1220","#181D24","#0B1220"] },
  rain:   { day:["#1F3B57","#4FB3BF","#0B1220"], dusk:["#26283F","#3A7CA5","#0B1220"], night:["#0B1220","#131F30","#0B1220"] },
  snow:   { day:["#3E4E63","#C9D6E3","#0B1220"], dusk:["#38344C","#9AAFC9","#0B1220"], night:["#0B1220","#1B2436","#0B1220"] },
  storm:  { day:["#232A3D","#6B5CA5","#0B1220"], dusk:["#1E1B2E","#4A3F63","#0B1220"], night:["#0B0B14","#161226","#0B1220"] },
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
    ctx.strokeStyle = "rgba(220,235,255,1)";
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
    ctx.fillStyle = "#F5F7FA";
    for(const p of particles){
      ctx.globalAlpha = p.opacity;
      ctx.beginPath();
      ctx.arc(p.x + Math.sin(p.phase)*8, p.y, p.r, 0, Math.PI*2);
      ctx.fill();
      p.y += p.speed; p.phase += 0.01;
      if(p.y > h){ p.y = -10; p.x = Math.random()*w; }
    }
  } else if(currentFamily === "fog"){
    ctx.fillStyle = "#A7B0C0";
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
    ctx.fillStyle = "#FFE8C2";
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
  els.conditionGlyph.textContent = info.glyph;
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
      <span class="hour-glyph">${info.glyph}</span>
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
      <span class="day-glyph">${info.glyph}</span>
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
