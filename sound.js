/* sound.js: theme music plays only on the title page and character select. Everywhere else has quiet sounds that fit the place.
   Levels are in decibels at the default volume. Voices sit near -18, so these stay about 20 or more below them,
   and drop further while anyone is speaking or a video clip is playing. Calm mode halves them again. */
(() => {
  'use strict';
  if (typeof ambPlay !== 'function' || typeof music !== 'function') return;
  const LOUD = { murmur: -26.5, woods_birds: -24.1, woods_wind: -16.9 };         // measured loudness of each file; the amb_ files are all -24.4
  const PLACES = {
    station: { murmur: -41, amb_wind: -45 },            train: { amb_train: -39 },
    greathall: { amb_room: -42, murmur: -44 },          cloister: { woods_birds: -42, amb_wind: -45, amb_water: -40 },
    ratify: { amb_study: -42, murmur: -47 },            quad: { woods_birds: -43, amb_wind: -45, murmur: -48 },
    table: { amb_room: -42, murmur: -46 },              assembly: { amb_room: -43, murmur: -42 },
    tower: { amb_study: -42, murmur: -47 },             court: { amb_room: -42, murmur: -47 },
    conservatory: { woods_birds: -45, amb_water: -42 }, pressroom: { amb_study: -43, murmur: -43 },
    woods: { woods_birds: -41, amb_wind: -42, amb_fire: -36 },
    capitol: { amb_room: -43, murmur: -43 },            mall: { murmur: -41, amb_wind: -44 },
    ear: { amb_night: -42 },                            film: { amb_night: -44 },
    town_diner: { amb_room: -44, murmur: -41 },         town: { amb_study: -43, murmur: -48 } };
  /* sounds that come from one spot: 0 = too far to hear, 1 = right beside it */
  const close = (x, z, r) => Math.max(0, 1 - Math.hypot(E.pos.x - x, E.pos.z - z) / r);
  const SPOT = {
    'woods amb_fire': () => Math.max(...[[0, -9, 0], [-9, 0, Math.PI / 2], [0, 9, Math.PI]].map(([x, z, a]) => close(x + Math.sin(a - 0.9) * 2.6, z + Math.cos(a - 0.9) * 2.6, 7))),
    'cloister amb_water': () => E.sc.fountain && E.sc.fountain.running ? close(0, 0, 22) : 0 };
  const CAMPUS = { woods_birds: 0.6, woods_wind: 0.35, murmur: 0.85 };           // the campus mixes its own districts; keep them low

  /* ---- music: the title theme only ---- */
  const music0 = window.music;
  window.music = cue => {
    if (cue === 'knock') radio();
    return music0(cue === 'title' ? 'title' : null);
  };
  window.sting = () => {};                                                       // the Charter Page keeps its chime
  function radio() {                                                             // story sound: the radio hiss and the soft knocking, heard once
    if (!SET.sound) return;
    try { const a = new Audio('knock_radio.mp3'); a.volume = Math.min(1, 0.55 * base()); a.play().catch(() => {}); } catch (e) {}
  }

  /* ---- places ---- */
  const base = window.ambLevel, play0 = window.ambPlay; let duck = 1, mine = false, now = null, live = [];
  window.ambLevel = () => base() * duck;
  window.ambPlay = function (file, vol) {
    if (mine) return play0(file, vol);
    if (E.sc && E.sc.name === 'campus') return play0(file, (vol === undefined ? 1 : vol) * (CAMPUS[file.replace('.mp3', '')] || 1));
    return null;                                                                 // every other place is set in the table above
  };
  const film = () => { const v = document.querySelector('.cine-bot'); return !!(v && v.isConnected); };
  const clip = () => typeof clipOpen === 'function' && clipOpen();
  const talking = () => { try { return !!(typeof VO !== 'undefined' && VO && !VO.paused) || !!(typeof VOL !== 'undefined' && VOL && !VOL.paused) || speechSynthesis.speaking; } catch (e) { return false; } };
  function start(name) {
    ambStopAll(); live = []; const mix = PLACES[name] || (/^town_/.test(name) ? PLACES.town : null); if (!mix) return;
    mine = true;
    try { for (const [f, db] of Object.entries(mix)) { const h = ambPlay(f + '.mp3', Math.pow(10, (db - (LOUD[f] || -24.4)) / 20) / 0.8); if (!h) continue; const at = SPOT[name + ' ' + f]; if (at) h.near = 0.0001; live.push({ h, at, f }); } } finally { mine = false; }
  }
  setInterval(() => {
    if (typeof E === 'undefined' || !E.sc) return;
    const title = BGM.cue === 'title', place = film() ? 'film' : E.sc.name;
    const key = title || !SET.sound ? '' : place;
    if (!now || now.key !== key || now.sc !== E.sc) { now = { key, sc: E.sc }; if (key !== 'campus') { if (key) start(key); else { ambStopAll(); live = []; } } }
    const want = clip() ? 0.25 : talking() ? 0.45 : 1; let changed = Math.abs(want - duck) > 0.01; duck = want;
    for (const l of live) if (l.at) { const k = Math.max(0.0001, l.at() ** 1.5); if (Math.abs(k - l.h.near) > 0.02) { l.h.near = k; changed = true; } }
    if (changed) ambRefresh();
  }, 250);
  window.CZ_SOUND = { PLACES, get now() { return now && now.key; }, get live() { return live.map(l => l.f + ' ' + (l.h.g.gain.value).toFixed(4)); }, get duck() { return duck; } };
})();
