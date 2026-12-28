/* sound.js: theme music plays only on the title page and character select. Everywhere else is quiet, and every sound has a source:
     voices   only when people are close by, and louder when they are in view
     birds    one soft chirp now and then, from a bird the player can see
     fire, fountain   only near them;   breeze and room tone   very low, underneath
   Settings > Background sounds: Off, Low (the default) or Medium. Calm mode halves them. They drop while anyone speaks. */
(() => {
  'use strict';
  if (typeof ambPlay !== 'function' || typeof music !== 'function') return;
  /* levels in decibels at the Medium setting; Low is half of that. Spoken lines sit near -18. */
  const TALK = -41, PLACES = {
    station: { amb_wind: -47, murmur: TALK },     train: { amb_train: -42 },
    greathall: { amb_room: -46, murmur: TALK },   cloister: { amb_wind: -48, amb_water: -42, murmur: TALK },
    ratify: { amb_room: -46, murmur: TALK },      quad: { amb_wind: -48, murmur: TALK },
    campus: { amb_wind: -48, murmur: TALK },      table: { amb_room: -46, murmur: TALK },
    assembly: { amb_room: -46, murmur: TALK },    tower: { amb_room: -46, murmur: TALK },
    court: { amb_room: -46, murmur: TALK },       conservatory: { amb_room: -47, murmur: TALK },
    pressroom: { amb_study: -46, murmur: TALK },  woods: { amb_wind: -47, amb_fire: -40, murmur: TALK },
    capitol: { amb_room: -46, murmur: TALK },     mall: { murmur: -43, amb_wind: -47 },
    ear: { amb_wind: -47 },                       film: { amb_wind: -47 },
    town_library: { amb_study: -46, murmur: TALK - 4 }, town: { amb_room: -46, murmur: TALK } };
  const LOUD = { murmur: -26.5 }, clamp = v => Math.min(1, Math.max(0, v));       // the amb_ files are all -24.4

  /* ---- where each sound comes from: 0 = nothing there, 1 = right beside it ---- */
  const close = (x, z, r) => clamp(1 - Math.hypot(E.pos.x - x, E.pos.z - z) / r);
  let folk = [], folkT = 0; const v = new THREE.Vector3();
  function voices() {                                                             // at least three people nearby, or it stays silent
    if (--folkT <= 0) { folkT = 8; folk = []; E.root.traverse(o => { if (o !== E.player && o.userData && (o.userData.role || o.czChar)) folk.push(o); }); }
    let n = 0, sum = 0, saw = 0;
    for (const o of folk) { if (!o.parent) continue; o.getWorldPosition(v); const d = Math.hypot(v.x - E.pos.x, v.z - E.pos.z, (v.y - E.pos.y) * 1.2); if (d > 15) continue; n++;
      v.y += 1.2; v.project(E.cam); const inView = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.2; if (inView) saw++; sum += (1 - d / 16) * (inView ? 1 : 0.35); }
    return n < 3 || !saw ? 0 : clamp(sum / 3.2);
  }
  const SPOT = {
    amb_fire: () => Math.max(...[[0, -9, 0], [-9, 0, Math.PI / 2], [0, 9, Math.PI]].map(([x, z, a]) => close(x + Math.sin(a - 0.9) * 2.6, z + Math.cos(a - 0.9) * 2.6, 6.5))) ** 1.5,
    amb_water: () => E.sc.fountain && E.sc.fountain.running ? close(0, 0, 18) ** 1.5 : 0,
    murmur: () => E.sc.name === 'mall' ? 1 : voices() };

  /* ---- music: the title theme only ---- */
  const music0 = window.music;
  window.music = cue => { if (cue === 'knock') radio(); return music0(cue === 'title' ? 'title' : null); };
  window.sting = () => {};                                                       // the Charter Page keeps its chime
  function radio() {                                                             // story sound: radio hiss and a soft knocking, heard once
    if (!SET.sound) return;
    try { const a = new Audio('knock_radio.mp3'); a.volume = 0.3 * (SET.calm ? 0.6 : 1); a.play().catch(() => {}); } catch (e) {}
  }

  /* ---- playing a place ---- */
  const LEVEL = { off: 0, low: 0.5, medium: 1 }, play0 = window.ambPlay; let duck = 1, mine = false, now = null, live = [], nextBird = 6;
  const base = () => (LEVEL[SET.amb || 'low'] ?? 0.5) * (SET.calm ? 0.5 : 1);
  const knock0 = window.knock, amb0 = window.ambLevel; let knocking = false;
  window.ambLevel = () => knocking ? amb0() * duck : base() * duck;
  window.knock = function () { knocking = true; try { return knock0.apply(this, arguments); } finally { knocking = false; } };
  window.ambPlay = (file, vol) => mine ? play0(file, vol) : null;                 // every place is set in the table above
  const film = () => { const f = document.querySelector('.cine-bot'); return !!(f && f.isConnected); };
  const clip = () => typeof clipOpen === 'function' && clipOpen();
  const talking = () => { try { return !!(typeof VO !== 'undefined' && VO && !VO.paused) || !!(typeof VOL !== 'undefined' && VOL && !VOL.paused) || speechSynthesis.speaking; } catch (e) { return false; } };
  function start(name) {
    ambStopAll(); live = []; folkT = 0; const mix = PLACES[name] || (/^town_/.test(name) ? PLACES.town : null); if (!mix) return;
    const s0 = SET.sound; mine = true; SET.sound = true;                          // background sounds have their own switch
    try { for (const [f, db] of Object.entries(mix)) { const h = ambPlay(f + '.mp3', 10 ** ((db - (LOUD[f] || -24.4)) / 20)); if (!h) continue; if (SPOT[f]) h.near = 0.0001; live.push({ h, at: SPOT[f], f }); } } finally { mine = false; SET.sound = s0; }
  }
  /* one soft chirp, made fresh each time: two to four short falling notes, from the side the bird is on */
  function chirp(b) {
    try { const t = AC.currentTime + 0.02, out = AC.createGain(), pan = AC.createStereoPanner ? AC.createStereoPanner() : null; v.set(b.x, 0.3, b.z).project(E.cam); out.gain.value = 0.03 * base() * duck * clamp(1.25 - b.d / 14);
      if (pan) { pan.pan.value = Math.max(-0.7, Math.min(0.7, v.x)); out.connect(pan); pan.connect(window.CZ_OUT(AC)); } else out.connect(window.CZ_OUT(AC));
      const f = 2300 + (b.i % 4) * 240, n = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) { const o = AC.createOscillator(), g = AC.createGain(), s = t + i * 0.17, k = f * (1 + (Math.random() - 0.5) * 0.08); o.type = 'sine'; o.frequency.setValueAtTime(k * 1.12, s); o.frequency.exponentialRampToValueAtTime(k * 0.9, s + 0.09); g.gain.setValueAtTime(0.0001, s); g.gain.linearRampToValueAtTime(1, s + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.12); o.connect(g).connect(out); o.start(s); o.stop(s + 0.14); }
      window.CZ_SOUND.chirps++; } catch (e) {}
  }
  setInterval(() => {
    if (typeof E === 'undefined' || !E.sc) return;
    const quiet = BGM.cue === 'title' || !base(), key = quiet ? '' : film() ? 'film' : E.sc.name;
    if (!now || now.key !== key || now.sc !== E.sc) { now = { key, sc: E.sc }; if (key) start(key); else { ambStopAll(); live = []; } nextBird = 5 + Math.random() * 6; }
    const want = clip() ? 0.25 : talking() ? 0.4 : 1, level = base() * want; let changed = Math.abs(level - (now.level ?? -1)) > 0.01; duck = want; now.level = level;
    for (const l of live) if (l.at) { const k = l.h.near + (Math.max(0.0001, l.at()) - l.h.near) * 0.3; if (Math.abs(k - l.h.near) > 0.004) { l.h.near = Math.max(0.0001, k); changed = true; } }
    if (changed) ambRefresh();
    if (key && want === 1 && window.CZ_BIRD && typeof AC !== 'undefined' && AC && AC.state === 'running' && (nextBird -= 0.25) <= 0) { const b = window.CZ_BIRD(); if (b) { chirp(b); nextBird = 9 + Math.random() * 13; } else nextBird = 2; }
  }, 250);
  window.CZ_SOUND = { PLACES, chirps: 0, voices: () => +voices().toFixed(2), get now() { return now && now.key; }, get live() { return live.map(l => l.f + ' ' + l.h.g.gain.value.toFixed(4)); }, get duck() { return duck; } };
})();
