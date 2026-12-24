// ============================================================================
// ULTRON by ProjectX — Universal Self-Coding & Self-Learning Module Engine
// ----------------------------------------------------------------------------
// Gives ULTRON the general capacity to LEARN, CODE, EDIT, VERSION, SANDBOX,
// and REMEMBER *any* floating widget Manova asks for:
//   - Cricket score, F1 score/standings, crypto/trading chart, weather, FX
//     converter, timer/pomodoro, calculator, world clock, habit counter,
//     notes, custom trackers, OR literally anything else!
//
// HARD SAFETY:
//   1. Every new/edited module goes through PENDING APPROVAL before installing.
//   2. Widgets execute inside `<iframe sandbox="allow-scripts">` (NO access to
//      parent DOM, cookies, localStorage, .env secrets, or navigation).
//   3. Previous versions stay in `history[]` for 1-click Rollback.
//   4. Static safety scanner flags forbidden tokens before installation.
//
// INTEGRATION: When VITE_MODE=live, `generateModuleWithAI()` in api.js sends
// the prompt (+ existing code when editing) to FastAPI POST /api/chat
// (Groq primary / Gemini fallback) so the real LLM writes brand-new widget
// code from scratch for *any* request!
// ============================================================================

export const MODULES_STORAGE_KEY = 'ultron_projectx_modules_v3';

const BASE_CSS = `
  :root {
    --accent: #ff6b1a;
    --accent-soft: rgba(255, 107, 26, 0.16);
    --green: #22c55e;
    --blue: #38bdf8;
    --bg: transparent;
    --card: rgba(255, 255, 255, 0.045);
    --line: rgba(255, 255, 255, 0.1);
    --text: #f7f7f8;
    --muted: rgba(247, 247, 248, 0.56);
  }
  * { box-sizing: border-box; margin: 0; padding: 0; scrollbar-width: thin; scrollbar-color: rgba(255,255,255,0.2) transparent; }
  *::-webkit-scrollbar { width: 4px; height: 4px; }
  *::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.2); border-radius: 999px; }
  html, body {
    width: 100%; height: 100%; background: var(--bg); color: var(--text);
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif;
    -webkit-font-smoothing: antialiased;
    overflow-x: hidden;
  }
  body { padding: 10px 11px; display: flex; flex-direction: column; gap: 8px; }
  .row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .pill {
    font-family: ui-monospace, Menlo, monospace; font-size: 10px;
    padding: 2px 7px; border-radius: 999px;
    background: var(--accent-soft); color: var(--accent);
    border: 1px solid rgba(255,107,26,0.3); white-space: nowrap;
  }
  .pill.green { background: rgba(34,197,94,0.14); color: var(--green); border-color: rgba(34,197,94,0.3); }
  .pill.blue { background: rgba(56,189,248,0.14); color: var(--blue); border-color: rgba(56,189,248,0.3); }
  .card {
    background: var(--card); border: 1px solid var(--line);
    border-radius: 12px; padding: 9px 10px;
  }
  .big { font-family: ui-monospace, Menlo, monospace; font-size: 22px; font-weight: 700; letter-spacing: -0.02em; }
  .label { font-family: ui-monospace, Menlo, monospace; font-size: 9.5px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--muted); }
  .sub { font-size: 11px; color: var(--muted); }
  button {
    font: inherit; color: var(--text); cursor: pointer;
    background: rgba(255,255,255,0.07); border: 1px solid var(--line);
    border-radius: 8px; padding: 5px 9px; font-size: 11px; font-weight: 500;
    transition: all 0.15s ease;
  }
  button:hover { background: rgba(255,255,255,0.14); }
  button.primary { background: var(--accent); border-color: var(--accent); color: #050507; font-weight: 600; }
  button.primary:hover { filter: brightness(1.08); }
  input {
    font: inherit; font-size: 12px; color: var(--text);
    background: rgba(255,255,255,0.05); border: 1px solid var(--line);
    border-radius: 8px; padding: 6px 9px; outline: none; min-width: 0;
  }
  input:focus { border-color: var(--accent); }
`;

function wrapHtml(bodyHtml, scriptJs = '', extraCss = '') {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<style>${BASE_CSS}\n${extraCss}</style>
</head>
<body>
${bodyHtml}
<script>
try {
${scriptJs}
} catch (err) {
  document.body.innerHTML += '<div class="card" style="color:#f87171;font-size:11px;">Widget runtime error: ' + String(err) + '</div>';
}
</script>
</body>
</html>`;
}

// Static safety scanner for any self-coded or user-edited module
export function scanModuleSafety(code) {
  const issues = [];
  const forbidden = [
    { re: /parent\.(document|window|localStorage)/i, msg: 'Blocked parent DOM/storage access' },
    { re: /window\.top/i, msg: 'Blocked top-level navigation access' },
    { re: /document\.cookie/i, msg: 'Blocked cookie access' },
    { re: /\.env\b|SUPABASE_SERVICE_ROLE|API_KEY\s*=\s*["'][^"']+["']/i, msg: 'Blocked secret/env reference' },
  ];
  for (const rule of forbidden) {
    if (rule.re.test(code)) issues.push(rule.msg);
  }
  return { safe: issues.length === 0, issues };
}

function slugify(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28) || 'custom-widget';
}

function cleanModuleTopic(raw) {
  return raw
    .replace(/\b(open|show|display|create|make|build|add|spawn|new|me|a|an|the|one|in|on|at|to|card|widget|module|live|please|pannu|kaatu)\b/gi, ' ')
    .replace(/\b(top\s+left|left\s+top|top\s+right|right\s+top|bottom\s+left|left\s+bottom|bottom\s+right|right\s+bottom|left\s+tob|left|right|top|bottom|center|middle|down\s+under|under|nderr|below|above|next\s+to|right\s+of|left\s+of)\b.*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// ----------------------------------------------------------------------------
// Self-Coding Generators (Each returns clean sandboxed HTML/CSS/JS!)
// ----------------------------------------------------------------------------

function buildCricketModule() {
  return {
    slug: 'cricket-score',
    name: 'Cricket Scoreboard',
    description: 'Live scoreboard with match switcher, over tracker, run rate & ball-by-ball simulation (wire CricAPI/ESPN key via backend for live feed).',
    keywords: ['cricket', 'ipl', 't20', 'odi', 'match', 'csk', 'rcb', 'mi', 'ind', 'score', 'scoreboard'],
    externalHosts: [],
    code: wrapHtml(
      `
      <div class="row">
        <div>
          <div class="label" id="series">T20 • DEMO LIVE FEED</div>
          <div style="font-size:13px;font-weight:600;margin-top:2px;" id="fixture">IND vs AUS</div>
        </div>
        <span class="pill green" id="statusPill">● LIVE</span>
      </div>
      <div class="row" style="gap:6px;">
        <button id="m0" class="primary" style="flex:1;">IND vs AUS</button>
        <button id="m1" style="flex:1;">CSK vs MI</button>
      </div>
      <div class="card">
        <div class="row">
          <div>
            <div class="label" id="batTeam">INDIA</div>
            <div class="big" id="score">164/4</div>
          </div>
          <div style="text-align:right;">
            <div class="label">OVERS</div>
            <div style="font-family:ui-monospace,monospace;font-size:16px;font-weight:600;" id="overs">16.3</div>
            <div class="sub" id="crr">CRR 9.94</div>
          </div>
        </div>
        <div id="lastBalls" style="display:flex;gap:5px;margin-top:9px;flex-wrap:wrap;"></div>
      </div>
      <div class="card" style="display:flex;justify-content:space-between;font-size:11.5px;">
        <div><span class="sub">BAT:</span> <strong id="bat1">Kohli 62*(38)</strong></div>
        <div><span class="sub">BOWL:</span> <strong id="bowl">Starc 2/31</strong></div>
      </div>
      <div class="row">
        <button id="simBtn" class="primary" style="flex:1;">Next Ball</button>
        <button id="resetBtn">Reset</button>
      </div>
      <div class="sub" style="font-size:9.5px;text-align:center;">Demo engine • INTEGRATION: connect CricAPI / ESPN proxy</div>
      `,
      `
      const matches = [
        { series:'T20 • DEMO LIVE FEED', fixture:'IND vs AUS', team:'INDIA', runs:164, wkts:4, balls:99, bat:'Kohli 62*(38)', bowl:'Starc 2/31', recent:['1','4','0','6','2','1'] },
        { series:'IPL • DEMO LIVE FEED', fixture:'CSK vs MI', team:'CSK', runs:142, wkts:3, balls:86, bat:'Ruturaj 58*(35)', bowl:'Bumrah 1/22', recent:['4','0','1','1','6','W'] }
      ];
      let idx = 0;
      let state = JSON.parse(JSON.stringify(matches[0]));
      const outcomes = ['0','1','1','2','4','6','1','0','W','2'];
      function render() {
        document.getElementById('series').textContent = state.series;
        document.getElementById('fixture').textContent = state.fixture;
        document.getElementById('batTeam').textContent = state.team;
        document.getElementById('score').textContent = state.runs + '/' + state.wkts;
        const ov = Math.floor(state.balls / 6) + '.' + (state.balls % 6);
        document.getElementById('overs').textContent = ov;
        const crr = state.balls > 0 ? ((state.runs / state.balls) * 6).toFixed(2) : '0.00';
        document.getElementById('crr').textContent = 'CRR ' + crr;
        document.getElementById('bat1').textContent = state.bat;
        document.getElementById('bowl').textContent = state.bowl;
        const wrap = document.getElementById('lastBalls');
        wrap.innerHTML = '';
        state.recent.slice(-6).forEach(b => {
          const el = document.createElement('span');
          el.className = 'pill ' + (b === '6' || b === '4' ? 'green' : b === 'W' ? '' : 'blue');
          el.textContent = b;
          wrap.appendChild(el);
        });
        document.getElementById('m0').className = idx === 0 ? 'primary' : '';
        document.getElementById('m1').className = idx === 1 ? 'primary' : '';
      }
      document.getElementById('m0').onclick = () => { idx = 0; state = JSON.parse(JSON.stringify(matches[0])); render(); };
      document.getElementById('m1').onclick = () => { idx = 1; state = JSON.parse(JSON.stringify(matches[1])); render(); };
      document.getElementById('simBtn').onclick = () => {
        if (state.wkts >= 10 || state.balls >= 120) return;
        const o = outcomes[Math.floor(Math.random() * outcomes.length)];
        state.balls += 1;
        if (o === 'W') state.wkts += 1; else state.runs += Number(o);
        state.recent.push(o);
        render();
      };
      document.getElementById('resetBtn').onclick = () => { state = JSON.parse(JSON.stringify(matches[idx])); render(); };
      render();
      `
    ),
  };
}

function buildF1Module() {
  return {
    slug: 'f1-score',
    name: 'F1 Live Standings',
    description: 'Formula 1 leaderboard pulling live public OpenF1 API when reachable, with automatic clean fallback standings.',
    keywords: ['f1', 'fi', 'formula', 'formula 1', 'race', 'verstappen', 'hamilton', 'norris', 'leclerc', 'gp'],
    externalHosts: ['api.openf1.org'],
    code: wrapHtml(
      `
      <div class="row">
        <div>
          <div class="label" id="sessionLabel">FORMULA 1 • OPENF1 PUBLIC API</div>
          <div style="font-size:13.5px;font-weight:600;margin-top:2px;">Live Race / Driver Board</div>
        </div>
        <span class="pill" id="feedTag">CONNECTING</span>
      </div>
      <div id="list" style="display:flex;flex-direction:column;gap:5px;flex:1;overflow-y:auto;"></div>
      <div class="row">
        <button id="refreshBtn" class="primary" style="flex:1;">Refresh Live</button>
        <span class="sub" style="font-size:9.5px;" id="updated">--</span>
      </div>
      `,
      `
      const fallback = [
        { pos:1, code:'VER', name:'Max Verstappen', team:'Red Bull', gap:'LEADER' },
        { pos:2, code:'NOR', name:'Lando Norris', team:'McLaren', gap:'+1.842s' },
        { pos:3, code:'LEC', name:'Charles Leclerc', team:'Ferrari', gap:'+4.210s' },
        { pos:4, code:'PIA', name:'Oscar Piastri', team:'McLaren', gap:'+7.003s' },
        { pos:5, code:'HAM', name:'Lewis Hamilton', team:'Ferrari', gap:'+9.415s' },
      ];
      function paint(rows, live) {
        const list = document.getElementById('list');
        list.innerHTML = '';
        rows.slice(0, 6).forEach((r, i) => {
          const el = document.createElement('div');
          el.className = 'card row';
          el.style.padding = '7px 9px';
          el.innerHTML = '<div style="display:flex;align-items:center;gap:8px;">'
            + '<span style="font-family:ui-monospace,monospace;font-size:11px;font-weight:700;color:' + (i === 0 ? '#ff6b1a' : 'rgba(255,255,255,0.55)') + ';width:18px;">P' + r.pos + '</span>'
            + '<div><div style="font-size:12px;font-weight:600;">' + r.name + '</div><div class="sub" style="font-size:10px;">' + r.team + '</div></div></div>'
            + '<span class="pill ' + (i === 0 ? 'green' : '') + '">' + r.gap + '</span>';
          list.appendChild(el);
        });
        const tag = document.getElementById('feedTag');
        tag.textContent = live ? '● OPENF1 LIVE' : 'FALLBACK DEMO';
        tag.className = 'pill ' + (live ? 'green' : '');
        document.getElementById('updated').textContent = new Date().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'});
      }
      async function load() {
        try {
          const res = await fetch('https://api.openf1.org/v1/drivers?session_key=latest');
          if (!res.ok) throw new Error('status');
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            const seen = new Set();
            const rows = [];
            for (const d of data) {
              if (!d.name_acronym || seen.has(d.name_acronym)) continue;
              seen.add(d.name_acronym);
              rows.push({ pos: rows.length + 1, code: d.name_acronym, name: d.full_name || d.name_acronym, team: d.team_name || 'F1 Team', gap: d.name_acronym });
              if (rows.length >= 6) break;
            }
            if (rows.length) { paint(rows, true); return; }
          }
          paint(fallback, false);
        } catch {
          paint(fallback, false);
        }
      }
      document.getElementById('refreshBtn').onclick = load;
      paint(fallback, false);
      load();
      `
    ),
  };
}

function buildTradingModule() {
  return {
    slug: 'trading-chart',
    name: 'Live Trading Chart',
    description: 'Real-time BTC / ETH / SOL candlestick chart pulling public Binance klines API with automatic live fallback simulation.',
    keywords: ['trading', 'trade', 'chart', 'crypto', 'bitcoin', 'btc', 'eth', 'sol', 'stock', 'nifty', 'gold', 'candlestick'],
    externalHosts: ['api.binance.com'],
    code: wrapHtml(
      `
      <div class="row">
        <div style="display:flex;gap:4px;">
          <button id="sBTC" class="primary">BTC</button>
          <button id="sETH">ETH</button>
          <button id="sSOL">SOL</button>
        </div>
        <span class="pill green" id="modePill">LIVE</span>
      </div>
      <div class="row">
        <div>
          <div class="label" id="pairLbl">BTCUSDT • 1m</div>
          <div class="big" id="price">$--</div>
        </div>
        <span class="pill green" id="chg">+0.00%</span>
      </div>
      <div class="card" style="flex:1;padding:4px;min-height:115px;position:relative;">
        <canvas id="c" style="width:100%;height:100%;display:block;"></canvas>
      </div>
      `,
      `
      let sym = 'BTCUSDT';
      let candles = [];
      const seeds = { BTCUSDT: 94200, ETHUSDT: 3460, SOLUSDT: 214 };
      function seedData(base) {
        const out = []; let p = base;
        for (let i = 0; i < 26; i++) {
          const d = (Math.random() - 0.48) * base * 0.003;
          const o = p, c = p + d;
          out.push({ o, h: Math.max(o,c) + Math.abs(d)*0.6, l: Math.min(o,c) - Math.abs(d)*0.6, c });
          p = c;
        }
        return out;
      }
      function draw() {
        const cv = document.getElementById('c');
        const r = cv.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        cv.width = Math.max(10, Math.floor(r.width * dpr));
        cv.height = Math.max(10, Math.floor(r.height * dpr));
        const ctx = cv.getContext('2d');
        ctx.clearRect(0, 0, cv.width, cv.height);
        if (!candles.length) return;
        let min = Infinity, max = -Infinity;
        for (const k of candles) { if (k.l < min) min = k.l; if (k.h > max) max = k.h; }
        const rng = Math.max(0.0001, max - min);
        const step = cv.width / candles.length;
        const bw = Math.max(3 * dpr, step * 0.56);
        const yOf = v => 8*dpr + (1 - (v - min)/rng) * (cv.height - 16*dpr);
        candles.forEach((k, i) => {
          const x = i * step + step/2;
          const bull = k.c >= k.o;
          const col = bull ? '#22c55e' : '#ff6b1a';
          ctx.strokeStyle = col; ctx.lineWidth = Math.max(1, dpr);
          ctx.beginPath(); ctx.moveTo(x, yOf(k.h)); ctx.lineTo(x, yOf(k.l)); ctx.stroke();
          ctx.fillStyle = col;
          const yo = yOf(k.o), yc = yOf(k.c);
          ctx.fillRect(x - bw/2, Math.min(yo,yc), bw, Math.max(2*dpr, Math.abs(yc-yo)));
        });
        const first = candles[0].o, last = candles[candles.length-1].c;
        const pct = ((last - first)/first)*100;
        document.getElementById('price').textContent = '$' + last.toLocaleString(undefined, {maximumFractionDigits: last > 1000 ? 0 : 2});
        const ch = document.getElementById('chg');
        ch.textContent = (pct >= 0 ? '+' : '') + pct.toFixed(2) + '%';
        ch.className = 'pill ' + (pct >= 0 ? 'green' : '');
      }
      async function load(s) {
        sym = s;
        document.getElementById('pairLbl').textContent = s + ' • 1m';
        ['BTC','ETH','SOL'].forEach(k => document.getElementById('s'+k).className = s.startsWith(k) ? 'primary' : '');
        try {
          const res = await fetch('https://api.binance.com/api/v3/klines?symbol=' + s + '&interval=1m&limit=26');
          if (!res.ok) throw new Error('err');
          const raw = await res.json();
          candles = raw.map(k => ({ o:+k[1], h:+k[2], l:+k[3], c:+k[4] }));
          document.getElementById('modePill').textContent = '● BINANCE';
          document.getElementById('modePill').className = 'pill green';
        } catch {
          candles = seedData(seeds[s] || 100);
          document.getElementById('modePill').textContent = 'DEMO FEED';
          document.getElementById('modePill').className = 'pill';
        }
        draw();
      }
      document.getElementById('sBTC').onclick = () => load('BTCUSDT');
      document.getElementById('sETH').onclick = () => load('ETHUSDT');
      document.getElementById('sSOL').onclick = () => load('SOLUSDT');
      window.addEventListener('resize', draw);
      load('BTCUSDT');
      setInterval(() => {
        if (!candles.length) return;
        const last = { ...candles[candles.length-1] };
        last.c += (Math.random() - 0.49) * last.c * 0.0008;
        last.h = Math.max(last.h, last.c); last.l = Math.min(last.l, last.c);
        candles[candles.length-1] = last;
        draw();
      }, 1500);
      `
    ),
  };
}

function buildWeatherModule(cityHint = 'Chennai') {
  return {
    slug: 'weather-live',
    name: `Weather — ${cityHint}`,
    description: 'Live weather widget using keyless Open-Meteo public API (Chennai default, switchable city).',
    keywords: ['weather', 'temp', 'temperature', 'rain', 'forecast', 'climate', 'chennai'],
    externalHosts: ['api.open-meteo.com', 'geocoding-api.open-meteo.com'],
    code: wrapHtml(
      `
      <div class="row">
        <input id="cityIn" value="${cityHint}" placeholder="City..." style="flex:1;" />
        <button id="goBtn" class="primary">Go</button>
      </div>
      <div class="card" style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:6px;">
        <div class="label" id="placeLbl">LOADING LIVE WEATHER...</div>
        <div class="big" id="temp">--°C</div>
        <div class="row">
          <span class="pill blue" id="wind">Wind -- km/h</span>
          <span class="pill green" id="hum">Humidity --%</span>
        </div>
      </div>
      <div class="sub" style="font-size:9.5px;text-align:center;">Keyless Open-Meteo public API</div>
      `,
      `
      async function fetchWeather(city) {
        document.getElementById('placeLbl').textContent = 'FETCHING ' + city.toUpperCase() + '...';
        try {
          const gRes = await fetch('https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(city) + '&count=1');
          const g = await gRes.json();
          if (!g.results || !g.results.length) throw new Error('City not found');
          const { latitude, longitude, name, country } = g.results[0];
          const wRes = await fetch('https://api.open-meteo.com/v1/forecast?latitude=' + latitude + '&longitude=' + longitude + '&current=temperature_2m,relative_humidity_2m,wind_speed_10m');
          const w = await wRes.json();
          document.getElementById('placeLbl').textContent = name.toUpperCase() + ', ' + (country || '');
          document.getElementById('temp').textContent = w.current.temperature_2m + '°C';
          document.getElementById('wind').textContent = 'Wind ' + w.current.wind_speed_10m + ' km/h';
          document.getElementById('hum').textContent = 'Humidity ' + w.current.relative_humidity_2m + '%';
        } catch {
          document.getElementById('placeLbl').textContent = city.toUpperCase() + ' (OFFLINE DEMO)';
          document.getElementById('temp').textContent = '31°C';
          document.getElementById('wind').textContent = 'Wind 14 km/h';
          document.getElementById('hum').textContent = 'Humidity 68%';
        }
      }
      document.getElementById('goBtn').onclick = () => fetchWeather(document.getElementById('cityIn').value || 'Chennai');
      document.getElementById('cityIn').onkeydown = e => { if (e.key === 'Enter') fetchWeather(e.target.value); };
      fetchWeather('${cityHint}');
      `
    ),
  };
}

function buildCurrencyModule() {
  return {
    slug: 'currency-converter',
    name: 'Currency Converter',
    description: 'Live USD/INR/EUR/GBP converter powered by keyless Frankfurter FX API.',
    keywords: ['currency', 'usd', 'inr', 'eur', 'gbp', 'dollar', 'rupee', 'fx', 'exchange', 'convert'],
    externalHosts: ['api.frankfurter.app'],
    code: wrapHtml(
      `
      <div class="label">LIVE FX CONVERTER</div>
      <div class="row">
        <input id="amt" type="number" value="100" style="flex:1;" />
        <select id="from" style="background:#111;color:#fff;border:1px solid rgba(255,255,255,0.15);border-radius:8px;padding:6px;">
          <option>USD</option><option>EUR</option><option>GBP</option><option>INR</option>
        </select>
        <span>→</span>
        <select id="to" style="background:#111;color:#fff;border:1px solid rgba(255,255,255,0.15);border-radius:8px;padding:6px;">
          <option>INR</option><option>USD</option><option>EUR</option><option>GBP</option>
        </select>
      </div>
      <div class="card">
        <div class="label" id="rateLbl">ESTIMATED RATE</div>
        <div class="big" id="out">₹8,420.00</div>
      </div>
      <button id="convBtn" class="primary">Convert Live</button>
      `,
      `
      const fallbackRates = { USD:1, INR:84.2, EUR:0.92, GBP:0.79 };
      async function convert() {
        const amt = parseFloat(document.getElementById('amt').value) || 0;
        const f = document.getElementById('from').value;
        const t = document.getElementById('to').value;
        if (f === t) { document.getElementById('out').textContent = amt.toFixed(2) + ' ' + t; return; }
        try {
          const r = await fetch('https://api.frankfurter.app/latest?amount=' + amt + '&from=' + f + '&to=' + t);
          const d = await r.json();
          const val = d.rates[t];
          document.getElementById('rateLbl').textContent = 'FRANKFURTER LIVE (' + d.date + ')';
          document.getElementById('out').textContent = val.toLocaleString(undefined,{maximumFractionDigits:2}) + ' ' + t;
        } catch {
          const val = (amt / fallbackRates[f]) * fallbackRates[t];
          document.getElementById('rateLbl').textContent = 'FALLBACK RATE';
          document.getElementById('out').textContent = val.toLocaleString(undefined,{maximumFractionDigits:2}) + ' ' + t;
        }
      }
      document.getElementById('convBtn').onclick = convert;
      document.getElementById('amt').oninput = convert;
      document.getElementById('from').onchange = convert;
      document.getElementById('to').onchange = convert;
      convert();
      `
    ),
  };
}

function buildTimerModule(minutes = 25) {
  return {
    slug: 'focus-timer',
    name: 'Focus Timer',
    description: 'Interactive countdown / Pomodoro timer with start, pause, reset & quick duration presets.',
    keywords: ['timer', 'pomodoro', 'countdown', 'stopwatch', 'focus', 'alarm'],
    externalHosts: [],
    code: wrapHtml(
      `
      <div class="card" style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;">
        <div class="label" id="lbl">FOCUS TIMER</div>
        <div class="big" style="font-size:34px;" id="disp">${String(minutes).padStart(2, '0')}:00</div>
        <div style="display:flex;gap:6px;">
          <button id="p5">5m</button>
          <button id="p15">15m</button>
          <button id="p25" class="primary">25m</button>
        </div>
      </div>
      <div class="row">
        <button id="toggle" class="primary" style="flex:1;">Start</button>
        <button id="reset">Reset</button>
      </div>
      `,
      `
      let total = ${minutes} * 60, left = total, iv = null;
      function show() {
        const m = String(Math.floor(left/60)).padStart(2,'0');
        const s = String(left%60).padStart(2,'0');
        document.getElementById('disp').textContent = m + ':' + s;
      }
      function setPreset(mins) { clearInterval(iv); iv = null; total = mins*60; left = total; document.getElementById('toggle').textContent = 'Start'; show(); }
      document.getElementById('p5').onclick = () => setPreset(5);
      document.getElementById('p15').onclick = () => setPreset(15);
      document.getElementById('p25').onclick = () => setPreset(25);
      document.getElementById('reset').onclick = () => { clearInterval(iv); iv = null; left = total; document.getElementById('toggle').textContent = 'Start'; show(); };
      document.getElementById('toggle').onclick = () => {
        if (iv) { clearInterval(iv); iv = null; document.getElementById('toggle').textContent = 'Start'; return; }
        document.getElementById('toggle').textContent = 'Pause';
        iv = setInterval(() => { if (left > 0) { left--; show(); } else { clearInterval(iv); iv = null; document.getElementById('lbl').textContent = 'DONE!'; } }, 1000);
      };
      show();
      `
    ),
  };
}

function buildCalculatorModule() {
  return {
    slug: 'calculator',
    name: 'Calculator',
    description: 'Clean Apple-neat dark calculator coded by ULTRON inside sandbox.',
    keywords: ['calc', 'calculator', 'math', 'compute'],
    externalHosts: [],
    code: wrapHtml(
      `
      <div class="card" style="text-align:right;font-family:ui-monospace,monospace;font-size:24px;font-weight:600;padding:10px 12px;" id="scr">0</div>
      <div id="grid" style="display:grid;grid-template-columns:repeat(4,1fr);gap:5px;flex:1;"></div>
      `,
      `
      let expr = '';
      const scr = document.getElementById('scr');
      const keys = ['7','8','9','/','4','5','6','*','1','2','3','-','0','.','=','+','C'];
      const g = document.getElementById('grid');
      keys.forEach(k => {
        const b = document.createElement('button');
        b.textContent = k;
        if (k === '=') b.className = 'primary';
        if (k === 'C') b.style.gridColumn = 'span 4';
        b.onclick = () => {
          if (k === 'C') { expr = ''; scr.textContent = '0'; return; }
          if (k === '=') {
            try { expr = String(Function('"use strict";return (' + expr.replace(/[^0-9+\\-*/().]/g,'') + ')')()); }
            catch { expr = 'Err'; }
            scr.textContent = expr; return;
          }
          expr = (expr === 'Err' ? '' : expr) + k;
          scr.textContent = expr;
        };
        g.appendChild(b);
      });
      `
    ),
  };
}

function buildWorldClockModule() {
  return {
    slug: 'world-clock',
    name: 'World Clock',
    description: 'Live multi-timezone clock (Chennai IST, Dubai, London, New York).',
    keywords: ['clock', 'time', 'world clock', 'timezone', 'ist'],
    externalHosts: [],
    code: wrapHtml(
      `<div id="clocks" style="display:flex;flex-direction:column;gap:6px;flex:1;justify-content:center;"></div>`,
      `
      const zones = [
        { label:'Chennai (IST)', tz:'Asia/Kolkata' },
        { label:'Dubai (GST)', tz:'Asia/Dubai' },
        { label:'London (GMT/BST)', tz:'Europe/London' },
        { label:'New York (ET)', tz:'America/New_York' }
      ];
      function tick() {
        const now = new Date();
        const wrap = document.getElementById('clocks');
        wrap.innerHTML = '';
        zones.forEach((z, i) => {
          const t = new Intl.DateTimeFormat('en-IN',{timeZone:z.tz,hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:true}).format(now);
          const d = document.createElement('div');
          d.className = 'card row';
          d.style.padding = '7px 10px';
          d.innerHTML = '<span style="font-size:12px;">' + z.label + '</span>'
            + '<span style="font-family:ui-monospace,monospace;font-size:13px;font-weight:600;color:' + (i===0?'#ff8c42':'#fff') + ';">' + t + '</span>';
          wrap.appendChild(d);
        });
      }
      tick(); setInterval(tick, 1000);
      `
    ),
  };
}

function buildUniversalCustomModule(topic) {
  const title = topic
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
  const safeTitle = title.replace(/[<>&"]/g, '');

  return {
    slug: slugify(safeTitle),
    name: safeTitle || 'Custom Widget',
    description: `Self-coded interactive "${safeTitle}" widget created by ULTRON. Ready to customize by voice/text or live AI code-gen.`,
    keywords: safeTitle.toLowerCase().split(/\s+/).filter((w) => w.length > 2),
    externalHosts: [],
    code: wrapHtml(
      `
      <div class="row">
        <div>
          <div class="label">ULTRON SELF-CODED MODULE</div>
          <div style="font-size:14px;font-weight:600;margin-top:2px;">${safeTitle}</div>
        </div>
        <span class="pill green">ACTIVE</span>
      </div>
      <div class="card row">
        <div>
          <div class="label">TRACKED COUNT</div>
          <div class="big" id="cnt">0</div>
        </div>
        <div style="display:flex;gap:5px;">
          <button id="minus">-</button>
          <button id="plus" class="primary">+1</button>
        </div>
      </div>
      <div id="items" style="display:flex;flex-direction:column;gap:4px;flex:1;overflow-y:auto;"></div>
      <div class="row">
        <input id="inp" placeholder="Add ${safeTitle} item..." style="flex:1;" />
        <button id="add" class="primary">Add</button>
      </div>
      `,
      `
      let count = 0;
      const list = ['Live entry ready — edit my code anytime!'];
      function paint() {
        document.getElementById('cnt').textContent = count;
        const wrap = document.getElementById('items');
        wrap.innerHTML = '';
        list.forEach((txt, i) => {
          const r = document.createElement('div');
          r.className = 'card row';
          r.style.padding = '6px 9px';
          r.innerHTML = '<span style="font-size:11.5px;">' + txt + '</span>';
          const del = document.createElement('button');
          del.textContent = '×';
          del.style.padding = '1px 6px';
          del.onclick = () => { list.splice(i,1); paint(); };
          r.appendChild(del);
          wrap.appendChild(r);
        });
      }
      document.getElementById('plus').onclick = () => { count++; paint(); };
      document.getElementById('minus').onclick = () => { count = Math.max(0, count-1); paint(); };
      document.getElementById('add').onclick = () => {
        const v = document.getElementById('inp').value.trim();
        if (!v) return;
        list.unshift(v); document.getElementById('inp').value = ''; paint();
      };
      document.getElementById('inp').onkeydown = e => { if (e.key === 'Enter') document.getElementById('add').click(); };
      paint();
      `
    ),
  };
}

/**
 * Find an already-learned module matching the user's phrase.
 */
export function findLearnedModule(text, modules = []) {
  const lower = text.toLowerCase();
  for (const mod of modules) {
    if (lower.includes(mod.name.toLowerCase())) return mod;
    if (mod.keywords?.some((k) => new RegExp(`\\b${k}\\b`, 'i').test(lower))) {
      return mod;
    }
  }
  return null;
}

const STOCK_MAP = [
  { match: /vodafone|\bidea\b/i, name: 'Vodafone Idea', ticker: 'NSE:IDEA', base: 11.4, currency: '₹', keywords: ['vodafone', 'idea', 'share', 'stock', 'chart'] },
  { match: /\btcs\b/i, name: 'TCS', ticker: 'NSE:TCS', base: 4180, currency: '₹', keywords: ['tcs', 'share', 'stock', 'chart'] },
  { match: /\breliance\b/i, name: 'Reliance', ticker: 'NSE:RELIANCE', base: 1285, currency: '₹', keywords: ['reliance', 'share', 'stock', 'chart'] },
  { match: /\binfosys\b|\binfy\b/i, name: 'Infosys', ticker: 'NSE:INFY', base: 1890, currency: '₹', keywords: ['infosys', 'infy', 'share', 'stock', 'chart'] },
  { match: /\btata\s*motors?\b/i, name: 'Tata Motors', ticker: 'NSE:TATAMOTORS', base: 795, currency: '₹', keywords: ['tata', 'motors', 'share', 'stock', 'chart'] },
  { match: /\bhdfc\b/i, name: 'HDFC Bank', ticker: 'NSE:HDFCBANK', base: 1765, currency: '₹', keywords: ['hdfc', 'share', 'stock', 'chart'] },
  { match: /\bzomato\b/i, name: 'Zomato', ticker: 'NSE:ZOMATO', base: 274, currency: '₹', keywords: ['zomato', 'share', 'stock', 'chart'] },
  { match: /\bnifty\b/i, name: 'NIFTY 50', ticker: 'NSE:NIFTY', base: 24318, currency: '₹', keywords: ['nifty', 'index', 'chart'] },
  { match: /\bsensex\b/i, name: 'SENSEX', ticker: 'BSE:SENSEX', base: 80120, currency: '₹', keywords: ['sensex', 'index', 'chart'] },
  { match: /\btesla\b|\btsla\b/i, name: 'Tesla', ticker: 'NASDAQ:TSLA', base: 412, currency: '$', keywords: ['tesla', 'tsla', 'stock', 'chart'] },
  { match: /\bapple\b|\baapl\b/i, name: 'Apple', ticker: 'NASDAQ:AAPL', base: 248, currency: '$', keywords: ['apple', 'aapl', 'stock', 'chart'] },
  { match: /\bnvidia\b|\bnvda\b/i, name: 'NVIDIA', ticker: 'NASDAQ:NVDA', base: 138, currency: '$', keywords: ['nvidia', 'nvda', 'stock', 'chart'] },
];

function buildStockModule(stock) {
  const tvUrl = `https://www.tradingview.com/chart/?symbol=${encodeURIComponent(stock.ticker)}`;
  return {
    slug: `stock-${slugify(stock.name)}`,
    name: `${stock.name} (${stock.ticker.split(':')[1]})`,
    description: `Dedicated intraday chart for ${stock.name} (${stock.ticker}). Free NSE feeds block browser CORS, so live ticks are simulated with a 1-tap TradingView Live link.`,
    keywords: stock.keywords,
    externalHosts: [],
    code: wrapHtml(
      `
      <div class="row">
        <div>
          <div class="label">${stock.ticker} • SIMULATED FEED</div>
          <div style="font-size:13.5px;font-weight:600;margin-top:2px;">${stock.name} Share Chart</div>
        </div>
        <span class="pill">DEMO</span>
      </div>
      <div class="row">
        <div class="big" id="price">${stock.currency}${stock.base}</div>
        <span class="pill green" id="chg">+0.00%</span>
      </div>
      <div class="card" style="flex:1;padding:4px;min-height:110px;position:relative;">
        <canvas id="c" style="width:100%;height:100%;display:block;"></canvas>
      </div>
      <div class="row">
        <a href="${tvUrl}" target="_blank" rel="noopener noreferrer" style="flex:1;text-align:center;text-decoration:none;background:#ff6b1a;color:#050507;font-size:11px;font-weight:700;padding:6px 10px;border-radius:8px;">Open Real Live on TradingView ↗</a>
      </div>
      <div class="sub" style="font-size:9px;text-align:center;">NSE CORS blocks free browser fetch • Live price via backend/TradingView</div>
      `,
      `
      const base = ${stock.base};
      const cur = '${stock.currency}';
      let candles = [];
      let p = base * 0.992;
      for (let i = 0; i < 24; i++) {
        const d = (Math.random() - 0.48) * base * 0.012;
        const o = p, c = Math.max(base * 0.85, p + d);
        candles.push({ o, h: Math.max(o,c) + Math.abs(d)*0.5, l: Math.min(o,c) - Math.abs(d)*0.5, c });
        p = c;
      }
      function draw() {
        const cv = document.getElementById('c');
        const r = cv.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        cv.width = Math.max(10, Math.floor(r.width * dpr));
        cv.height = Math.max(10, Math.floor(r.height * dpr));
        const ctx = cv.getContext('2d');
        ctx.clearRect(0, 0, cv.width, cv.height);
        let min = Infinity, max = -Infinity;
        for (const k of candles) { if (k.l < min) min = k.l; if (k.h > max) max = k.h; }
        const rng = Math.max(0.0001, max - min);
        const step = cv.width / candles.length;
        const bw = Math.max(3*dpr, step*0.56);
        const yOf = v => 8*dpr + (1 - (v-min)/rng) * (cv.height - 16*dpr);
        candles.forEach((k,i) => {
          const x = i*step + step/2;
          const bull = k.c >= k.o;
          const col = bull ? '#22c55e' : '#ff6b1a';
          ctx.strokeStyle = col; ctx.lineWidth = Math.max(1, dpr);
          ctx.beginPath(); ctx.moveTo(x, yOf(k.h)); ctx.lineTo(x, yOf(k.l)); ctx.stroke();
          ctx.fillStyle = col;
          const yo = yOf(k.o), yc = yOf(k.c);
          ctx.fillRect(x - bw/2, Math.min(yo,yc), bw, Math.max(2*dpr, Math.abs(yc-yo)));
        });
        const first = candles[0].o, last = candles[candles.length-1].c;
        const pct = ((last - first)/first)*100;
        document.getElementById('price').textContent = cur + last.toFixed(last > 100 ? 1 : 2);
        const ch = document.getElementById('chg');
        ch.textContent = (pct >= 0 ? '+' : '') + pct.toFixed(2) + '%';
        ch.className = 'pill ' + (pct >= 0 ? 'green' : '');
      }
      window.addEventListener('resize', draw);
      draw();
      setInterval(() => {
        const last = { ...candles[candles.length-1] };
        last.c = Math.max(base * 0.85, last.c + (Math.random()-0.49)*base*0.004);
        last.h = Math.max(last.h, last.c); last.l = Math.min(last.l, last.c);
        candles[candles.length-1] = last;
        draw();
      }, 1500);
      `
    ),
  };
}

/**
 * Synthesize a brand-new sandboxed module for ANY request ULTRON doesn't have yet!
 */
export function synthesizeModule(rawRequest) {
  const lower = rawRequest.toLowerCase();
  let spec;

  const matchedStock = STOCK_MAP.find((s) => s.match.test(lower));
  if (matchedStock) {
    spec = buildStockModule(matchedStock);
  } else if (/\b(cricket|ipl|t20|odi|csk|rcb|mi|scoreboard|match\s+score)\b/i.test(lower)) {
    spec = buildCricketModule();
  } else if (/\b(f1|fi\s+scorr?e|formula\s*1|grand\s+prix|verstappen|hamilton|norris|leclerc)\b/i.test(lower)) {
    spec = buildF1Module();
  } else if (/\b(tr+ad+ing|ch+a+rt|btc|bitcoin|eth|ethereum|sol|crypto|candlestick|gold)\b/i.test(lower)) {
    spec = buildTradingModule();
  } else if (/\b(weather|rain|temp|temperature|forecast|climate)\b/i.test(lower)) {
    const cityMatch = rawRequest.match(/\b(?:in|for|at)\s+([a-zA-Z]{3,18})/i);
    spec = buildWeatherModule(cityMatch ? cityMatch[1] : 'Chennai');
  } else if (/\b(currency|usd|inr|eur|gbp|dollar|rupee|exchange|convert)\b/i.test(lower)) {
    spec = buildCurrencyModule();
  } else if (/\b(timer|pomodoro|countdown|stopwatch|alarm)\b/i.test(lower)) {
    const minMatch = rawRequest.match(/(\d+)\s*(?:m|min|minute)/i);
    spec = buildTimerModule(minMatch ? Math.min(180, Math.max(1, Number(minMatch[1]))) : 25);
  } else if (/\b(calc|calculator|math)\b/i.test(lower)) {
    spec = buildCalculatorModule();
  } else if (/\b(world\s+clock|timezone|time\s+in)\b/i.test(lower)) {
    spec = buildWorldClockModule();
  } else {
    const topic = cleanModuleTopic(rawRequest) || 'Custom Widget';
    spec = buildUniversalCustomModule(topic);
  }

  return {
    id: `mod-${spec.slug}`,
    ...spec,
    source: 'self-coded',
    version: 1,
    history: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Self-Editing Engine: modifies an existing learned module's actual code!
 */
export function applyNaturalEditToModule(mod, instruction) {
  let code = mod.code;
  const changes = [];
  const lower = instruction.toLowerCase();

  // Accent color edits
  const colors = {
    green: '#22c55e',
    blue: '#38bdf8',
    red: '#ef4444',
    gold: '#f59e0b',
    yellow: '#eab308',
    white: '#f7f7f8',
    orange: '#ff6b1a',
    purple: '#a78bfa',
  };
  for (const [name, hex] of Object.entries(colors)) {
    if (new RegExp(`\\b${name}\\b`, 'i').test(lower)) {
      code = code.replace(/--accent:\s*#[0-9a-fA-F]{3,8};/, `--accent: ${hex};`);
      changes.push(`accent → ${name}`);
      break;
    }
  }

  // Rename header text if asked ("rename to ...")
  const renameMatch = instruction.match(/rename\s+(?:it\s+|card\s+)?to\s+(.+)/i);
  if (renameMatch) {
    const nextName = renameMatch[1].trim();
    changes.push(`renamed → "${nextName}"`);
  }

  // Add note banner inside body if asked ("add note ...", "add banner ...")
  const noteMatch = instruction.match(/add\s+(?:note|banner|text|label)\s+(.+)/i);
  if (noteMatch) {
    const safeNote = noteMatch[1].trim().replace(/[<>&"]/g, '');
    code = code.replace(
      '</body>',
      `<div class="card" style="font-size:11px;border-color:var(--accent);color:var(--accent);">★ ${safeNote}</div></body>`
    );
    changes.push(`added note "${safeNote}"`);
  }

  // Bigger font / compact edits
  if (/(big|larger)\s+text|bigger\s+font/i.test(lower)) {
    code = code.replace('font-size: 22px;', 'font-size: 28px;');
    changes.push('bigger numbers');
  }
  if (/compact|small\s+text/i.test(lower)) {
    code = code.replace('padding: 10px 11px;', 'padding: 6px 8px;');
    changes.push('compact spacing');
  }

  // Generic timestamp comment so edit always creates a real trackable revision
  if (changes.length === 0) {
    const safeInstr = instruction.replace(/[<>&"*/]/g, '').slice(0, 60);
    code = code.replace(
      '</body>',
      `<div class="sub" style="font-size:9.5px;border-top:1px solid rgba(255,255,255,0.08);padding-top:4px;">ULTRON edit: ${safeInstr}</div></body>`
    );
    changes.push(`applied note "${safeInstr}"`);
  }

  return {
    updatedModule: {
      ...mod,
      name: renameMatch ? renameMatch[1].trim() : mod.name,
      code,
      version: (mod.version || 1) + 1,
      source: 'self-edited',
      history: [{ version: mod.version || 1, code: mod.code, savedAt: new Date().toISOString() }, ...(mod.history || []).slice(0, 5)],
      updatedAt: new Date().toISOString(),
    },
    summary: changes.join(', '),
  };
}
