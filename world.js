/* world.js: open-world layer for Clayzonia - Civics Lessons.
   Narrator-only voices, minimap + waypoints + quest log, districts, townspeople routines and overheard talk,
   progress you can see, a town square, bag / tools / skills, and more interiors.
   Everything is added on top of game.js. To switch the open-world layer off: localStorage.cz_world = '0'. */
(() => {
  'use strict';

  /* ================= voices: only the narrator speaks ================= */
  // Character dialogue stays on screen; the recorded character voices no longer play.
  // Read-aloud (an accessibility setting and the speaker button) still works with the device voice.
  {
    const say0 = window.say, line0 = window.playLine, settings0 = window.openSettings;
    let who = '';
    window.say = (speaker, text, color) => { who = speaker || ''; const r = say0(speaker, text, color); who = ''; return r; };
    const choose0 = window.choose;
    window.choose = (speaker, text, options, color) => { who = speaker || ''; const r = choose0(speaker, text, options, color); who = ''; return r; };
    window.playLine = (t, force) => {
      const speaker = who || (force && !document.getElementById('dlg').hidden ? document.querySelector('#dlg .who').textContent : '');
      if (speaker && speaker !== 'Narrator') { window.stopLine(); return false; }
      return line0(t, force);
    };
    window.openSettings = (...a) => {
      const r = settings0(...a), box = document.getElementById('s_voices');
      if (box && box.parentNode) box.parentNode.lastChild.textContent = ' Narrator (recorded story lines play automatically)';
      return r;
    };
  }

  if (localStorage.getItem('cz_world') === '0') return;

  const $$ = s => document.querySelector(s);
  const low = () => SET.gfx === 'low';
  const done = () => (STATE && STATE.done) || {};
  const W = () => { const w = STATE.world || (STATE.world = {}); w.found = w.found || {}; w.seen = w.seen || {}; if (w.trail === undefined) w.trail = true; return w; };
  const count = () => Object.keys(done()).length;

  /* ================= facts shown on plaques (checked, standard civics dates) ================= */
  const FACTS = {
    library: [['The signing table', 'Thirty-nine delegates signed the Constitution in Philadelphia on <b>September 17, 1787</b>.'],
      ['Georgia says yes', 'Georgia ratified the Constitution on <b>January 2, 1788</b>. It was the fourth state to do so.'],
      ['The Federalist', 'Hamilton, Madison and Jay wrote <b>85 essays</b> called The Federalist to argue for the new Constitution.']],
    polls: [['Voting at eighteen', 'The <b>26th Amendment</b> (1971) set the voting age at 18 across the country. Georgia had already lowered it to 18 in <b>1943</b>.'],
      ['Votes for women', 'The <b>19th Amendment</b> (1920) says the right to vote cannot be denied on account of sex.'],
      ['The Fifteenth', 'The <b>15th Amendment</b> (1870) says the right to vote cannot be denied because of race, color or previous condition of servitude.']],
    hall: [['Georgia’s legislature', 'The Georgia General Assembly has two chambers: a <b>House of 180</b> members and a <b>Senate of 56</b>.'],
      ['Counties', 'Georgia is divided into <b>159 counties</b>, each with its own local government.'],
      ['Reserved powers', 'The <b>10th Amendment</b> says powers not given to the national government, or denied to the states, are reserved to the states or the people.']],
    diner: [['Petition board', 'The <b>First Amendment</b> protects the right to petition the government to fix a problem.'],
      ['Jury notice', 'The <b>6th Amendment</b> promises a speedy and public trial by an impartial jury in criminal cases.'],
      ['Town meeting', 'The <b>First Amendment</b> also protects the right of the people to assemble peaceably.']],
    assembly: [['Two chambers', 'The House has <b>435</b> voting members. The Senate has <b>100</b>, two from each state.'],
      ['Money bills', 'Under Article I, bills for raising revenue must begin in the <b>House</b>.']],
    tower: [['Who may serve', 'A president must be at least <b>35</b>, a natural born citizen, and <b>14 years</b> a resident of the United States.'],
      ['Two terms', 'The <b>22nd Amendment</b> (1951) limits a president to two elected terms.']],
    court: [['Marbury v. Madison', 'In <b>1803</b> the Supreme Court used judicial review to strike down part of a federal law.'],
      ['Good behaviour', 'Article III says federal judges hold office during <b>good behaviour</b>.']],
    conservatory: [['Ten amendments', 'The Bill of Rights was ratified on <b>December 15, 1791</b>.'],
      ['Five freedoms', 'The First Amendment protects <b>religion, speech, press, assembly and petition</b>.']],
    pressroom: [['Printed debate', 'The Federalist essays first appeared in <b>New York newspapers</b> in 1787 and 1788.'],
      ['A free press', 'The First Amendment says Congress shall make no law abridging the freedom <b>of the press</b>.']],
    cloister: [['1215', '<b>Magna Carta</b> made clear that even a king must follow the law.'],
      ['1689', 'The <b>English Bill of Rights</b> limited the monarch and protected the right to petition.']]
  };
  const PLACE_NAMES = { library: 'Public Library', polls: 'Polling Place', hall: 'Town Hall', diner: 'Peach Street Diner', assembly: 'Assembly Wing', tower: 'Executive Tower', court: 'Court of Review', conservatory: 'Rights Conservatory', pressroom: 'Pressroom', cloister: 'Philosophers’ Cloister' };
  const TOTAL = Object.values(FACTS).reduce((n, a) => n + a.length, 0);

  function discover(set, i) {
    const [title, text] = FACTS[set][i], key = set + i, fresh = !W().found[key];
    if (fresh) { W().found[key] = 1; save(); sfx('chime'); toast(`<b>Discovery ${Object.keys(W().found).length} of ${TOTAL}</b> · ${title}`); }
    say('', `<b>${title}.</b> ${text}`).then(() => { dlgHide(); unlock(); });
  }

  /* ================= townspeople: routines and overheard talk (text only, no voices) ================= */
  const TALK = {
    any: ['Town meeting is Thursday. Anyone can speak.', 'My cousin got a jury summons. She says she’s going.', 'I read the whole Preamble at breakfast. It’s one sentence.',
      'If you want the road fixed, write it down and take it to the council.', 'Registering to vote took less time than this line at the diner.', 'The library has the Constitution in large print now.',
      'We disagreed all afternoon and still had lunch together.', 'Who does the county commission answer to? Us, at the ballot box.', 'Check who wrote it before you pass it on.',
      'The train was on time. I want that in the minutes.'],
    c1: ['A king who has to follow the law. Imagine hearing that in 1215.', 'Locke says government needs our consent. I keep thinking about that.'],
    c2: ['Under the Articles, Congress couldn’t even tax.', 'Thirteen states, thirteen ideas. No wonder Philadelphia took all summer.'],
    c3: ['Separate the powers, then let them check each other.', 'Federalism means some things get decided close to home.'],
    c4: ['Two chambers have to agree on the same bill. Slow on purpose.', 'I wrote my representative about the bridge.'],
    c5: ['The president can veto, but Congress can override with two thirds.'],
    c6: ['A judge has to follow the Constitution, popular or not.'],
    c7: ['Your rights don’t depend on being in the majority.'],
    c8: ['Three headlines, one event. I read all three.']
  };
  const lines = () => TALK.any.concat(...Object.keys(TALK).filter(k => k !== 'any' && Object.keys(done()).some(d => d.startsWith(k))).map(k => TALK[k]));

  // routes are lists of stops; people pause at each one, then walk on around buildings
  const ROUTES = [
    ['crowd', [[-6, 20], [-20, 34], [-6, 34], [6, 20]]], ['staff', [[20, -11], [-20, -11], [0, 2]]], ['reporter', [[8, 12], [36, 12], [20, -8]]],
    ['crowd', [[-8, 70], [8, 46], [-20, 40]]], ['crowd', [[68, 40], [80, 52], [72, 56], [66, 44]]], ['staff', [[82, 36], [70, 36], [76, 48]]],
    ['lobbyist', [[40, 42], [62, 42], [74, 44]]], ['crowd', [[84, 50], [78, 62], [68, 52]]], ['crowd', [[-30, 12], [-8, 12], [-20, -8]]], ['senator', [[64, 46], [86, 44], [76, 34]]]
  ];
  let bubble = null, bubbleT = 0, walkers = [];
  function townsfolk() {
    walkers = [];
    const root = E.root;
    peopleLoad().then(P => {
      if (!P || E.root !== root || E.sc.name !== 'campus') return;
      const rnd = packRng(1787), G = guideGrid(), n = low() ? 6 : ROUTES.length;
      const ph = new THREE.Box3().setFromObject(E.player).getSize(new THREE.Vector3()).y || 1.8;
      const list = [];
      for (let i = 0; i < n; i++) {
        const [role, stops] = ROUTES[(i + (low() ? 2 : 0)) % ROUTES.length];
        const c = personMake(P, role, rnd); if (!c) continue;
        const h = new THREE.Box3().setFromObject(c); c.scale.setScalar(ph * (0.93 + rnd() * 0.1) / ((h.max.y - h.min.y) || 1));
        const path = [];
        stops.forEach((s, k) => {
          const to = stops[(k + 1) % stops.length], leg = guidePath(G, V3(s[0], 0, s[1]), V3(to[0], 0, to[1])) || [V3(s[0], 0, s[1]), V3(to[0], 0, to[1])];
          leg.forEach((p, j) => { if (j) path.push({ x: p.x, z: p.z, wait: j === leg.length - 1 ? 3 + rnd() * 6 : 0 }); });
        });
        const start = path[path.length - 1]; c.position.set(start.x, 0, start.z); root.add(c);
        const mixer = new THREE.AnimationMixer(c), idle = mixer.clipAction(P.clips.Idle), walk = mixer.clipAction(P.clips.Walk);
        idle.time = rnd() * 3; idle.play(); walk.play(); walk.weight = 0;
        list.push({ c, mixer, idle, walk, path, i: 0, wait: rnd() * 4, speed: 0.9 + rnd() * 0.45 });
      }
      walkers = list;
      E.onTick.push(dt => {
        for (const u of walkers) {
          const p = u.c.position, dist = Math.hypot(p.x - E.pos.x, p.z - E.pos.z);
          u.c.visible = dist < (low() ? 40 : 60) || !!E.mapMode;
          if (!u.c.visible) continue;
          let moving = false;
          if (SET.calm || dist < 1.3) u.wait = Math.max(u.wait, 0.4);     // stop politely when the player is close
          if (u.wait > 0) u.wait -= dt;
          else {
            const t = u.path[u.i], dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz), step = u.speed * dt;
            if (d <= step) { p.x = t.x; p.z = t.z; u.wait = t.wait; u.i = (u.i + 1) % u.path.length; }
            else { p.x += dx / d * step; p.z += dz / d * step; u.c.rotation.y = Math.atan2(dx, dz); }
            moving = true;
          }
          u.walk.weight = moving ? 1 : 0; u.idle.weight = moving ? 0 : 1; u.walk.timeScale = u.speed / 1.1;
          u.mixer.update(dt);
        }
      });
    });
  }
  function overheard(dt) {
    if (!bubble) { bubble = document.createElement('div'); bubble.id = 'czsay'; bubble.hidden = true; document.body.appendChild(bubble); }
    bubbleT -= dt;
    const ok = E.sc && E.sc.name === 'campus' && !E.locked && !E.mapMode;
    if (!ok) { bubble.hidden = true; return; }
    if (bubbleT <= 0) {
      const near = walkers.filter(u => u.c.visible && Math.hypot(u.c.position.x - E.pos.x, u.c.position.z - E.pos.z) < 8);
      if (!bubble.hidden) { bubble.hidden = true; bubble.who = null; bubbleT = 5; }
      else if (near.length) { const L = lines(); bubble.who = near[Math.floor(Math.random() * near.length)]; bubble.textContent = '“' + L[Math.floor(Math.random() * L.length)] + '”'; bubble.hidden = false; bubbleT = 6; }
      else bubbleT = 1;
    }
    if (!bubble.hidden && bubble.who) {
      const p = V3(bubble.who.c.position.x, 2.35, bubble.who.c.position.z).project(E.cam);
      const off = p.z > 1 || Math.abs(p.x) > 0.95 || Math.abs(p.y) > 0.95;
      bubble.style.visibility = off ? 'hidden' : 'visible';
      bubble.style.left = ((p.x * 0.5 + 0.5) * innerWidth) + 'px'; bubble.style.top = ((-p.y * 0.5 + 0.5) * innerHeight) + 'px';
    }
  }

  /* ================= merged static scenery (few draw calls) ================= */
  function builder() {
    const bins = new Map();
    const push = (mat, geo, x, y, z, ry = 0, rx = 0) => {
      const g = geo.index ? geo.toNonIndexed() : geo;
      g.applyMatrix4(new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), V3(1, 1, 1)));
      if (!bins.has(mat)) bins.set(mat, []); bins.get(mat).push(g);
    };
    const box = (mat, w, h, d, x, y, z, ry, rx) => push(mat, new THREE.BoxGeometry(w, h, d), x, y, z, ry, rx);
    const flush = () => {
      for (const [mat, list] of bins) {
        const out = new THREE.BufferGeometry();
        for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) {
          const n = list.reduce((s, g) => s + g.attributes.position.count, 0), arr = new Float32Array(n * size);
          let o = 0; for (const g of list) { if (g.attributes[name]) arr.set(g.attributes[name].array, o); o += g.attributes.position.count * size; }
          out.setAttribute(name, new THREE.BufferAttribute(arr, size));
        }
        list.forEach(g => g.dispose());
        const m = new THREE.Mesh(out, mat); m.matrixAutoUpdate = false; E.root.add(m);
      }
      bins.clear();
    };
    return { box, push, flush };
  }
  const MATS = {};
  const lam = c => MATS[c] || (MATS[c] = new THREE.MeshLambertMaterial({ color: new THREE.Color(c).convertSRGBToLinear() }));
  const glow = c => MATS['g' + c] || (MATS['g' + c] = new THREE.MeshBasicMaterial({ color: c }));
  function canvasMat(key, w, h, draw, opts = {}) {
    if (MATS[key]) return MATS[key];
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    return MATS[key] = new THREE.MeshLambertMaterial({ map: t, ...opts });
  }
  function sign(text, w, h, x, y, z, ry, bg = '#efe9dc', fg = '#1f2933') {
    const mat = canvasMat('sign' + text + bg, 512, Math.round(512 * h / w), (g, cw, ch) => {
      g.fillStyle = bg; g.fillRect(0, 0, cw, ch); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(5, 5, cw - 10, ch - 10);
      let s = ch * 0.56; g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      do { g.font = `bold ${s}px Georgia`; s -= 2; } while (g.measureText(text).width > cw - 30);
      g.fillText(text, cw / 2, ch / 2 + 2);
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.y = ry; E.root.add(m); return m;
  }

  /* ================= the town square ================= */
  const TOWN = [
    { id: 'hall', x: 76, z: 27, ry: 0, w: 13, h: 6.4, d: 7, wall: '#d9d1bd', trim: '#8a3b2b' },
    { id: 'library', x: 90.5, z: 46, ry: -Math.PI / 2, w: 11, h: 5.4, d: 7, wall: '#9a4a35', trim: '#efe9dc' },
    { id: 'polls', x: 76, z: 67.5, ry: Math.PI, w: 11, h: 4.6, d: 7, wall: '#4f6d7a', trim: '#efe9dc' },
    { id: 'diner', x: 63, z: 57, ry: Math.PI / 2, w: 9, h: 4, d: 6, wall: '#c9764a', trim: '#2f5d50' }
  ];
  const doorOf = (b, out = 1.3) => [b.x + Math.sin(b.ry) * (b.d / 2 + out), b.z + Math.cos(b.ry) * (b.d / 2 + out)];
  const facade = (b) => canvasMat('wall' + b.id, 512, 256, (g, w, h) => {
    g.fillStyle = b.wall; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(0,0,0,.13)'; g.lineWidth = 2; for (let y = 16; y < h; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    const win = (x, y, ww, wh) => { g.fillStyle = b.trim; g.fillRect(x - 6, y - 6, ww + 12, wh + 14); const gr = g.createLinearGradient(0, y, 0, y + wh); gr.addColorStop(0, '#cfe3ee'); gr.addColorStop(1, '#3f5666'); g.fillStyle = gr; g.fillRect(x, y, ww, wh); g.fillStyle = b.trim; g.fillRect(x + ww / 2 - 2, y, 4, wh); g.fillRect(x, y + wh / 2 - 2, ww, 4); };
    for (const x of [34, 118, 344, 428]) { win(x, 46, 50, 62); win(x, 156, 50, 68); }
    g.fillStyle = b.trim; g.fillRect(214, 134, 84, 122); g.fillStyle = '#4a2f1d'; g.fillRect(222, 142, 68, 114); g.fillStyle = '#d9a92e'; g.fillRect(274, 200, 8, 8);
  });
  function clearTrees(x1, z1, x2, z2) {
    const m = new THREE.Matrix4(), v = new THREE.Vector3(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
    E.root.traverse(o => {
      if (!o.isInstancedMesh) return;
      let hit = false;
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); v.setFromMatrixPosition(m); if (v.x > x1 && v.x < x2 && v.z > z1 && v.z < z2) { o.setMatrixAt(i, zero); hit = true; } }
      if (hit) o.instanceMatrix.needsUpdate = true;
    });
    E.sc.colliders = E.sc.colliders.filter(c => !(c.x1 > x1 && c.x2 < x2 && c.z1 > z1 && c.z2 < z2 && c.x2 - c.x1 < 2.5));
  }
  function buildTown() {
    clearTrees(54, 18, 97, 76);
    const B = builder(), R = lam('#4b5059'), BRICK = lam('#b0624a'), PAVE = lam('#d6c8ab'), STONE = lam('#cdbf9f'), IRON = lam('#23262a'), WOOD = lam('#6b4a2e'), LEAF = lam('#3f6b3a');
    B.box(PAVE, 9, 0.05, 3.2, 58, 0.03, 42);                    // walk from the conservatory path into the square
    B.box(PAVE, 25, 0.04, 33, 76.5, 0.025, 47);
    B.box(BRICK, 17, 0.05, 23, 76.5, 0.035, 47);
    for (const b of TOWN) {
      const c = Math.cos(b.ry), s = Math.sin(b.ry), at = (lx, lz) => [b.x + lx * c + lz * s, b.z - lx * s + lz * c];
      B.box(lam(b.wall), b.w, b.h, b.d - 0.1, b.x, b.h / 2, b.z, b.ry);
      const [fx, fz] = at(0, b.d / 2); B.push(facade(b), new THREE.PlaneGeometry(b.w, b.h), fx, b.h / 2, fz, b.ry);
      const shape = new THREE.Shape(); shape.moveTo(-b.d / 2 - 0.4, 0); shape.lineTo(b.d / 2 + 0.4, 0); shape.lineTo(0, 2.3);
      const roof = new THREE.ExtrudeGeometry(shape, { depth: b.w + 0.6, bevelEnabled: false }); roof.translate(0, 0, -(b.w + 0.6) / 2); roof.rotateY(Math.PI / 2);
      B.push(R, roof, b.x, b.h, b.z, b.ry);
      const [sx, sz] = at(0, b.d / 2 + 0.06); sign(PLACE_NAMES[b.id].toUpperCase(), Math.min(b.w - 1, 7.5), 0.7, sx, b.h - 0.55 - (b.h > 5 ? 0.2 : 0), sz, b.ry);
      const [px, pz] = at(0, b.d / 2 + 0.5); B.box(STONE, 2.4, 0.16, 1, px, 0.08, pz, b.ry);
      if (b.id === 'hall') { for (const lx of [-4.2, -2.1, 2.1, 4.2]) { const [cx, cz] = at(lx, b.d / 2 + 0.9); B.push(STONE, new THREE.CylinderGeometry(0.24, 0.28, 4.6, 10), cx, 2.3, cz); col(cx - 0.3, cz - 0.3, cx + 0.3, cz + 0.3); }
        const [ax, az] = at(0, b.d / 2 + 0.7); B.box(STONE, b.w - 2, 0.35, 1.3, ax, 4.75, az, b.ry); B.box(STONE, 2.2, 2, 2.2, b.x, b.h + 2.2, b.z); B.push(lam('#5f9e88'), new THREE.ConeGeometry(1.7, 1.5, 4), b.x, b.h + 3.95, b.z, Math.PI / 4); }
      if (b.id === 'diner') { for (let k = -4; k <= 4; k++) { const [ax, az] = at(k * 0.9, b.d / 2 + 0.55); B.box(lam(k % 2 ? '#efe9dc' : '#b23a3a'), 0.9, 0.08, 1.2, ax, 2.55, az, b.ry, 0.32); } }
      const wide = Math.abs(c) > 0.5 ? b.w : b.d, deep = Math.abs(c) > 0.5 ? b.d : b.w;
      col(b.x - wide / 2, b.z - deep / 2, b.x + wide / 2, b.z + deep / 2);
      const [dx, dz] = doorOf(b);
      interact({ pos: V3(dx, 0, dz), r: 2, name: PLACE_NAMES[b.id], verb: 'Enter', labelY: 3, enabled: () => !BUSY && !RUN, act: () => enterRoom(b.id) });
    }
    // flagpole, fountain, benches, lamps, planters
    B.push(IRON, new THREE.CylinderGeometry(0.07, 0.1, 8, 8), 76, 4, 47); B.box(STONE, 1.6, 0.5, 1.6, 76, 0.25, 47); col(75.2, 46.2, 76.8, 47.8, 0.5);
    B.box(lam('#b23a3a'), 2.4, 1.4, 0.05, 77.3, 7.2, 47); B.box(lam('#1f3a6b'), 1, 0.7, 0.07, 76.6, 7.55, 47);
    for (const [x, z, ry] of [[71, 41, 0], [81, 41, 0], [71, 55, Math.PI], [81, 55, Math.PI]]) {
      B.box(WOOD, 2.2, 0.12, 0.6, x, 0.55, z); B.box(WOOD, 2.2, 0.55, 0.1, x, 0.95, z + (ry ? 0.3 : -0.3)); B.box(IRON, 0.1, 0.5, 0.5, x - 0.9, 0.25, z); B.box(IRON, 0.1, 0.5, 0.5, x + 0.9, 0.25, z); col(x - 1.1, z - 0.35, x + 1.1, z + 0.35, 0.55); }
    for (const [x, z] of [[68, 36], [85, 36], [68, 58], [85, 58], [59, 40], [59, 44]]) {
      B.push(IRON, new THREE.CylinderGeometry(0.06, 0.09, 3.2, 8), x, 1.6, z); B.push(glow('#ffe6a8'), new THREE.SphereGeometry(0.22, 10, 8), x, 3.35, z); col(x - 0.15, z - 0.15, x + 0.15, z + 0.15); }
    for (const [x, z] of [[68, 47], [85, 47]]) { B.box(STONE, 1.5, 0.6, 1.5, x, 0.3, z); B.push(LEAF, new THREE.IcosahedronGeometry(0.55, 1), x, 1.05, z); col(x - 0.75, z - 0.75, x + 0.75, z + 0.75); }
    sign('CLAYZONIA TOWN SQUARE', 5, 0.7, 60.5, 2.6, 39.4, -Math.PI / 2, '#1f3a46', '#f3efe6');
    B.box(IRON, 0.12, 2.8, 0.12, 60.55, 1.4, 37.2); B.box(IRON, 0.12, 2.8, 0.12, 60.55, 1.4, 41.6);
    // the civic milestones: one stone for each chapter the student has finished
    const stones = [['prologue', '1787'], ['c1', '1215'], ['c2', '1788'], ['c3', '1791'], ['c4', '1789'], ['c5', '1951'], ['c6', '1803'], ['c7', '1868'], ['c8', '1920']];
    let k = 0; for (const [pre, year] of stones) {
      if (!Object.keys(done()).some(d => d.startsWith(pre))) continue;
      const x = 70 + (k % 5) * 3, z = k < 5 ? 36.2 : 61; k++;
      B.box(STONE, 0.9, 1.1, 0.35, x, 0.55, z); sign(year, 0.8, 0.45, x, 0.75, z + (z < 47 ? 0.19 : -0.19), z < 47 ? 0 : Math.PI); col(x - 0.45, z - 0.18, x + 0.45, z + 0.18, 1.1);
    }
    B.flush();
  }

  /* ================= progress you can see ================= */
  function changes() {
    const B = builder(), IRON = lam('#23262a'), LEAF = lam('#3f6b3a'), POT = lam('#8f3d2a');
    const H = HOUSES[STATE.profile && STATE.profile.house], c1 = H ? H.c1 : '#2f8f7f';
    let changed = [];
    for (const P of CAMPUS) {
      const n = (P.lessons || []).length ? P.lessons.filter(id => done()[id]).length
        : Object.keys(done()).filter(id => ({ assembly: /^c4/, executive: /^c5/, court: /^c6/, conservatory: /^c7/, pressroom: /^c8/, woods: /^c9/, quad: /^c3/, oldhall: /^c2/ }[P.id] || /^$/).test(id)).length;
      if (!n) continue;
      const [dx, dz] = P.door;
      for (const sx of [-3.4, 3.4]) {
        const x = dx + sx, z = dz + 0.6;
        B.push(IRON, new THREE.CylinderGeometry(0.05, 0.07, 3.6, 8), x, 1.8, z);
        B.box(lam(c1), 0.9, 1.3, 0.05, x + 0.5, 2.85, z); B.box(lam(H ? H.c2 : '#d9a92e'), 0.9, 0.16, 0.07, x + 0.5, 2.15, z);
        B.box(POT, 0.9, 0.45, 0.9, x, 0.23, z);
        for (let i = 0; i < Math.min(n, 4) * 3; i++) {
          const a = i * 2.4, r = 0.08 + (i % 3) * 0.14;
          B.push(glow(['#ffd36b', '#ff8fa3', '#f6f3ec', '#b59cff'][i % 4]), new THREE.IcosahedronGeometry(0.09, 0), x + Math.cos(a) * r, 0.62 + (i % 2) * 0.06, z + Math.sin(a) * r);
        }
        B.push(LEAF, new THREE.IcosahedronGeometry(0.34, 0), x, 0.4, z);
        col(x - 0.45, z - 0.45, x + 0.45, z + 0.45, 0.5);
      }
      if (!W().seen[P.id]) { W().seen[P.id] = 1; changed.push(P.short || P.name); }
    }
    B.flush();
    if (changed.length) { save(); setTimeout(() => toast(`<b>The campus has changed.</b> Look for new banners and flowers at ${changed.slice(0, 2).join(' and ')}${changed.length > 2 ? ' and more' : ''}.`, 6000), 1500); }
    if (done().c2l3) {                                   // Old Hall is being repaired: boards come down, scaffolding goes up
      const root = E.root; let tries = 0;
      const fix = () => {
        let n = 0; root.children.forEach(o => { const p = o.geometry && o.geometry.parameters; if (p && p.width === 3 && p.height === 0.3 && Math.abs(o.position.x + 42) < 0.1) { o.visible = false; n++; } });
        if (n || ++tries > 600) { const i = E.onTick.indexOf(fix); if (i >= 0) E.onTick.splice(i, 1); }
      };
      E.onTick.push(fix);
      const S = builder(), WOOD = lam('#b08a5a');
      for (const x of [-37.5, -34.5, -31.5]) for (const z of [-22.6, -21.6]) S.box(WOOD, 0.12, 6.4, 0.12, x, 3.2, z);
      for (const y of [2.2, 4.4]) S.box(WOOD, 6.4, 0.12, 1.2, -34.5, y, -22.1);
      S.flush(); col(-37.8, -22.8, -31.2, -21.4);
      sign('RESTORATION IN PROGRESS', 3.4, 0.55, -34.5, 3.2, -21.35, 0, '#f2d03a');
    }
  }

  /* ================= districts: light and sound change as you walk ================= */
  const DISTRICTS = [
    // name, x, z, radius, fog, sky light, sun, sun strength, birds, wind, crowd
    ['Union Line Depot', 14, 96, 24, '#d8d0c4', '#f1e6d8', '#ffd9a8', 0.85, 0.05, 0.12, 0.16],
    ['The Quad', 0, 12, 30, '#cfe2ea', '#e4f0ff', '#fff1d8', 0.85, 0.12, 0.04, 0.09],
    ['Great Hall Steps', 0, -34, 24, '#d5dbe8', '#dfe6ff', '#ffe9c4', 0.9, 0.08, 0.14, 0.05],
    ['Old Hall Row', -44, -24, 22, '#b9c4bc', '#cfdccf', '#e8dcc0', 0.6, 0.06, 0.22, 0],
    ['Government Walk', -44, 12, 20, '#cdd9e6', '#dceaff', '#fff4e0', 0.95, 0.06, 0.08, 0.09],
    ['Chambers District', 45, 8, 20, '#d9dfe6', '#e8efff', '#fff0d0', 0.95, 0.05, 0.06, 0.18],
    ['The Cloister Meadow', 72, -48, 30, '#d9d3ea', '#eadfff', '#ffd9b0', 0.8, 0.26, 0.05, 0],
    ['Press Row', -34, 54, 22, '#d8cfc6', '#f0e4d6', '#ffd29a', 0.82, 0.05, 0.08, 0.16],
    ['Pond Gardens', 40, 58, 17, '#cbe6e2', '#dcfff4', '#fff1c8', 0.9, 0.3, 0.05, 0],
    ['Town Square', 76, 47, 24, '#e6d6c4', '#ffeed8', '#ffc983', 0.95, 0.08, 0.02, 0.26],
    ['Boundary Gate', -66, 12, 18, '#b5cbb8', '#d0e8d0', '#e8f0c8', 0.65, 0.3, 0.2, 0]
  ];
  let amb = null, here = null, banner = null, mixT = 0;
  function districts(dt) {
    if (!E.sc || E.sc.name !== 'campus') { here = null; return; }
    let d = DISTRICTS[1], best = 1e9;
    for (const x of DISTRICTS) { const k = Math.hypot(E.pos.x - x[1], E.pos.z - x[2]) / x[3]; if (k < best) { best = k; d = x; } }
    const a = Math.min(1, dt * 1.2), col3 = h => new THREE.Color(h);
    const late = Math.min(1, count() / 24);               // the school year moves from morning light toward evening
    if (E.scene.fog) E.scene.fog.color.lerp(col3(d[4]), a);
    if (E.scene.background && E.scene.background.isColor) E.scene.background.lerp(col3(d[4]), a * 0.6);
    E.hemi.color.lerp(col3(d[5]), a);
    E.sun.color.lerp(col3(d[6]).lerp(col3('#ffb066'), late * 0.35), a);
    E.sun.intensity += (d[7] - E.sun.intensity) * a;
    mixT -= dt;
    if (amb && mixT <= 0) { mixT = 0.6; amb.birds.near = d[8]; amb.wind.near = d[9]; amb.crowd.near = d[10]; ambRefresh(); }
    if (d !== here && !E.locked && !E.mapMode) {
      here = d;
      if (!banner) { banner = document.createElement('div'); banner.id = 'czdist'; $$('#hud').appendChild(banner); }
      banner.textContent = d[0]; banner.classList.remove('on'); void banner.offsetWidth; banner.classList.add('on');
    }
  }
  function ambience() {
    here = null;
    const mk = f => { const h = ambPlay(f, 1); if (h) h.near = 0.0001; return h; };
    const birds = mk('woods_birds.mp3'), wind = mk('woods_wind.mp3'), crowd = mk('murmur.mp3');
    amb = birds && wind && crowd ? { birds, wind, crowd } : null;
  }

  /* ================= more interiors ================= */
  const inside = id => () => FACTS[id];
  Object.assign(WALKIN, {
    cloister: { scene: 'cloister', at: [0, 40, Math.PI], after: ['c1l1'], obj: 'Look around the Cloister. Go back through the south gate to return to campus.' },
    assembly: { scene: 'assembly', at: [1, 2.6, Math.PI], after: ['c4l1'], obj: 'Look around the Assembly Wing and find the plaques.' },
    executive: { scene: 'tower', at: [0, 8.8, Math.PI], after: ['c5l1'], obj: 'Look around the Executive Tower and find the plaques.' },
    court: { scene: 'court', at: [0, 8.6, Math.PI], after: ['c6l1'], obj: 'Look around the Court of Review and find the plaques.' },
    conservatory: { scene: 'conservatory', at: [10, 0, -Math.PI / 2], after: ['c7l1'], obj: 'Walk the Rights Conservatory and find the plaques.' },
    pressroom: { scene: 'pressroom', at: [0, 5.6, Math.PI], after: ['c8l1'], obj: 'Look around the Pressroom and find the plaques.' }
  });
  for (const P of CAMPUS) if (WALKIN[P.id] && !HUB_SPAWN[P.id]) HUB_SPAWN[P.id] = [P.door[0], P.door[1] + 2.2, 0];
  for (const b of TOWN) { const [x, z] = doorOf(b, 2); HUB_SPAWN['town_' + b.id] = [x, z, b.ry]; }

  function plaque(set, i, x, z, ry) {
    const B = builder(), WOOD = lam('#6b4a2e');
    B.box(WOOD, 0.12, 1.1, 0.12, x, 0.55, z); B.box(lam('#c9a24a'), 0.86, 0.56, 0.05, x, 1.3, z, ry); B.flush();
    sign(FACTS[set][i][0], 0.8, 0.5, x + Math.sin(ry) * 0.035, 1.3, z + Math.cos(ry) * 0.035, ry);
    col(x - 0.2, z - 0.2, x + 0.2, z + 0.2, 1.6);
    interact({ pos: V3(x, 0, z), r: 1.7, name: FACTS[set][i][0], verb: 'Read', labelY: 1.95, enabled: () => !BUSY && !RUN, act: () => discover(set, i) });
  }
  // plaques on the lesson sets only appear while the student is visiting, never during a lesson
  let visiting = null;
  const walkIn0 = window.walkIn;
  window.walkIn = P => {
    walkIn0(P);
    const set = P.id === 'executive' ? 'tower' : P.id;
    if (!FACTS[set] || !WALKIN[P.id]) return;
    visiting = E.sc;
    const G = guideGrid(), [sx, sz, face] = WALKIN[P.id].at, f = [Math.sin(face), Math.cos(face)], r = [f[1], -f[0]];
    FACTS[set].forEach((_, i) => {
      const side = i % 2 ? 1 : -1, ahead = 2.2 + Math.floor(i / 2) * 3;
      let x = sx + f[0] * ahead + r[0] * side * 2.8, z = sz + f[1] * ahead + r[1] * side * 2.8;
      if (!gFree(G, x, z)) { const [gi, gj] = gNearest(G, x, z); x = gi + G.X0; z = gj + G.Z0; }
      plaque(set, i, x, z, Math.atan2(sx - x, sz - z));
    });
  };

  const ROOMS = {
    hall: { wall: '#c9bfa6', floor: '#7a5638', accent: '#7a2f2a' }, library: { wall: '#8b9a86', floor: '#6b4a2e', accent: '#2f5d50' },
    polls: { wall: '#c5d3da', floor: '#9a8f7c', accent: '#1f3a6b' }, diner: { wall: '#e8d3a8', floor: '#b23a3a', accent: '#2f8f7f' }
  };
  for (const [id, R] of Object.entries(ROOMS)) BUILD['town_' + id] = () => {
    const S = E.sc; S.spawn = [0, 2.4, Math.PI]; S.camDist = 4.6; S.camMin = 3; S.camMax = 7; S.camCollide = true; S.clampBox = [-7.6, -5.6, 7.6, 6.6, 4.6];
    E.scene.background = new THREE.Color('#1e1c1a'); E.scene.fog = new THREE.Fog('#1e1c1a', 30, 60);
    E.hemi.color.set('#fff3e0'); E.hemi.groundColor.set('#6b5a44'); E.hemi.intensity = 0.95; E.sun.color.set('#fff1d8'); E.sun.intensity = 0.5; E.sun.position.set(6, 14, 10);
    const B = builder(), WALL = lam(R.wall), FL = lam(R.floor), ACC = lam(R.accent), WOOD = lam('#6b4a2e'), DARK = lam('#33271c'), PALE = lam('#efe9dc');
    B.box(FL, 16, 0.2, 12, 0, -0.1, 0);
    for (let x = -7; x <= 7; x += 2) B.box(DARK, 0.03, 0.005, 12, x, 0.004, 0);
    B.box(WALL, 16, 5, 0.3, 0, 2.5, -6); B.box(WALL, 0.3, 5, 12, -8, 2.5, 0); B.box(WALL, 0.3, 5, 12, 8, 2.5, 0);
    for (const [w, x] of [[6.8, -4.6], [6.8, 4.6]]) B.box(WALL, w, 0.9, 0.3, x, 0.45, 6);
    B.box(ACC, 16, 0.5, 0.05, 0, 1.0, -5.82); B.box(ACC, 0.05, 0.5, 12, -7.82, 1.0, 0); B.box(ACC, 0.05, 0.5, 12, 7.82, 1.0, 0);
    for (const x of [-7.8, 7.8]) for (const z of [-3, 1.5]) { B.box(PALE, 0.08, 1.9, 1.5, x, 2.7, z); B.box(glow('#cfe6f5'), 0.1, 1.7, 1.3, x, 2.7, z); }
    for (const x of [-4, 4]) for (const z of [-2, 2]) { B.box(DARK, 0.04, 0.9, 0.04, x, 4.55, z); B.push(glow('#ffe6a8'), new THREE.SphereGeometry(0.2, 10, 8), x, 4.0, z); }
    const solidBox = (m, w, h, d, x, z, y = h / 2) => { B.box(m, w, h, d, x, y, z); col(x - w / 2, z - d / 2, x + w / 2, z + d / 2, y + h / 2); };
    if (id === 'library') {
      for (const x of [-6.2, -3.4, 3.4, 6.2]) { solidBox(WOOD, 2.2, 2.8, 0.6, x, -5.4);
        for (let row = 0; row < 4; row++) for (let k = 0; k < 9; k++) B.box(lam(['#8a2f2f', '#2c4a7a', '#2f5d50', '#c9a43a'][(k + row) % 4]), 0.18, 0.48 - (k % 3) * 0.05, 0.1, x - 0.9 + k * 0.22, 0.45 + row * 0.64, -5.08); }
      for (const x of [-3.2, 3.2]) { solidBox(WOOD, 2.6, 0.1, 1.2, x, -1.2, 0.8); B.box(DARK, 0.14, 0.75, 0.8, x, 0.38, -1.2); B.box(PALE, 0.6, 0.05, 0.42, x + 0.3, 0.88, -1.2, 0.2); }
    } else if (id === 'polls') {
      for (const x of [-5, -2.6, 2.6, 5]) { solidBox(ACC, 1.3, 0.1, 0.8, x, -4.6, 1.05); for (const sx of [-0.68, 0.68]) B.box(ACC, 0.06, 1.1, 0.85, x + sx, 1.6, -4.6); B.box(PALE, 0.4, 0.03, 0.55, x, 1.12, -4.55); for (const sx of [-0.55, 0.55]) B.box(DARK, 0.06, 1, 0.06, x + sx, 0.5, -4.6); }
      solidBox(WOOD, 3, 0.9, 0.9, 0, -2.4); solidBox(lam('#8d9299'), 0.8, 0.6, 0.6, 0, -2.4, 1.2); B.box(DARK, 0.45, 0.04, 0.08, 0, 1.52, -2.4);
    } else if (id === 'hall') {
      B.box(WOOD, 10, 0.4, 2.4, 0, 0.2, -4.5); solidBox(WOOD, 8, 1.1, 0.7, 0, -3.9, 0.95);
      for (const x of [-3, -1.5, 0, 1.5, 3]) { B.box(ACC, 0.7, 1.3, 0.14, x, 1.7, -4.95); B.box(PALE, 0.4, 0.04, 0.3, x, 1.53, -3.9); }
      for (const z of [-0.6, 1.2]) for (const x of [-4.6, 4.6]) { solidBox(WOOD, 2.6, 0.12, 0.6, x, z, 0.5); B.box(WOOD, 2.6, 0.55, 0.1, x, 0.95, z + 0.3); }
    } else {
      solidBox(PALE, 9, 1.05, 0.9, 0, -3.8); B.box(ACC, 9.2, 0.1, 1.1, 0, 1.1, -3.8);
      for (let x = -3.6; x <= 3.6; x += 1.2) { B.push(lam('#8d9299'), new THREE.CylinderGeometry(0.06, 0.06, 0.7, 8), x, 0.35, -2.9); B.push(lam('#b23a3a'), new THREE.CylinderGeometry(0.28, 0.28, 0.12, 14), x, 0.76, -2.9); }
      for (const x of [-5.6, 5.6]) { solidBox(PALE, 1.6, 0.08, 1.1, x, 0.6, 0.8); B.box(DARK, 0.12, 0.78, 0.12, x, 0.39, 0.6); for (const dz of [-0.9, 0.9]) solidBox(ACC, 1.7, 0.45, 0.45, x, 0.6 + dz, 0.32); }
    }
    B.flush();
    sign(PLACE_NAMES[id].toUpperCase(), 5.5, 0.75, 0, 3.8, -5.83, 0);
    [[-6.6, 0.8, 1.2], [-1.6, 0, 0], [6.6, 0.8, -1.2]].forEach(([x, z, ry], i) => plaque(id, i, x, id === 'diner' ? z + 1.6 : z, ry));
    interact({ pos: V3(0, 0, 5.4), r: 1.8, name: 'the town square', verb: 'Go out to', labelY: 2.6, enabled: () => !BUSY && !RUN, act: () => campusWalk('town_' + id) });
    for (const [x, z] of [[-8, 6], [8, 6]]) col(x - 0.3, z - 0.3, x + 0.3, z + 0.3);
    col(-8, 6, 8, 6.4);
  };
  function enterRoom(id) {
    for (const k of ['hmap', 'hguide']) { const e = document.getElementById(k); if (e) e.hidden = true; }
    loadScene('town_' + id); E.player.visible = true; E.camPitch = 0.3; unlock();
    ambPlay('murmur.mp3', id === 'diner' ? 0.28 : 0.07);
    setObj(`You’re in the <b>${PLACE_NAMES[id]}</b>. Read the three plaques, then go out the front to the town square.`);
  }

  /* ================= minimap, waypoints and the trail ================= */
  let mini, mctx, way = null, wayScene = null, trail = null, trailPath = null, trailT = 0, grid = null, gridFor = null, drawT = 0;
  const target = () => (way && wayScene === E.sc) ? way : (E.beacon && E.beacon.visible ? E.beacon.position : null);
  const radius = () => E.sc && E.sc.name === 'campus' ? 44 : 17;
  function makeMini() {
    mini = document.createElement('div'); mini.id = 'czmini';
    mini.innerHTML = '<canvas width="320" height="320" role="img" aria-label="Minimap. Click to set a waypoint."></canvas><p></p>';
    $$('#tr').appendChild(mini); mctx = mini.firstChild.getContext('2d');
    mini.firstChild.onclick = e => {
      const r = mini.firstChild.getBoundingClientRect(), k = radius() * 2 / r.width;
      const x = E.pos.x + (e.clientX - r.left - r.width / 2) * k, z = E.pos.z + (e.clientY - r.top - r.height / 2) * k;
      if (way && wayScene === E.sc && Math.hypot(way.x - x, way.z - z) < radius() * 0.12) { way = null; toast('Waypoint cleared.'); }
      else { way = V3(x, 0, z); wayScene = E.sc; toast('<b>Waypoint set.</b> Click it again to clear it.'); }
      trailT = 0;
    };
  }
  function drawMini() {
    const g = mctx, S = 320, R = radius(), k = S / (R * 2), px = x => (x - E.pos.x) * k + S / 2, pz = z => (z - E.pos.z) * k + S / 2;
    g.clearRect(0, 0, S, S); g.save(); g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 2, 0, 7); g.clip();
    g.fillStyle = E.sc.name === 'campus' ? '#4f6b45' : '#4a4540'; g.fillRect(0, 0, S, S);
    if (E.sc.name === 'campus') { g.fillStyle = '#c9b894'; g.fillRect(px(-4), pz(-13), 8 * k, 114 * k); g.fillRect(px(-40), pz(10), 80 * k, 4 * k); g.fillRect(px(36), pz(40.5), 28 * k, 3 * k); g.fillRect(px(64), pz(30.5), 25 * k, 33 * k); g.fillStyle = '#5b86a0'; g.beginPath(); g.arc(px(40), pz(56), 9 * k, 0, 7); g.fill(); }
    g.fillStyle = '#d9d3c4';
    for (const c of E.sc.colliders) { if (c.h <= 0.4 || c.x2 < E.pos.x - R || c.x1 > E.pos.x + R || c.z2 < E.pos.z - R || c.z1 > E.pos.z + R) continue; g.fillRect(px(c.x1), pz(c.z1), Math.max(2, (c.x2 - c.x1) * k), Math.max(2, (c.z2 - c.z1) * k)); }
    const dot = (x, z, color, r) => { g.fillStyle = color; g.strokeStyle = '#1c2129'; g.lineWidth = 3; g.beginPath(); g.arc(px(x), pz(z), r, 0, 7); g.fill(); g.stroke(); };
    for (const it of E.inter) if (it.name && it.enabled()) dot(it.pos.x, it.pos.z, it.verb === 'Read' ? '#7fd6c2' : '#ffffff', 6);
    if (trailPath && W().trail) { g.strokeStyle = '#ffd36b'; g.lineWidth = 5; g.setLineDash([9, 9]); g.beginPath(); trailPath.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](px(p.x), pz(p.z))); g.stroke(); g.setLineDash([]); }
    g.restore();
    const t = target();
    if (t) {
      let dx = (t.x - E.pos.x) * k, dz = (t.z - E.pos.z) * k; const d = Math.hypot(dx, dz), max = S / 2 - 16;
      if (d > max) { dx *= max / d; dz *= max / d; }
      g.save(); g.translate(S / 2 + dx, S / 2 + dz); g.rotate(Math.PI / 4); g.fillStyle = (way && wayScene === E.sc) ? '#62b8ff' : '#ffcf4a'; g.strokeStyle = '#1c2129'; g.lineWidth = 4; g.fillRect(-11, -11, 22, 22); g.strokeRect(-11, -11, 22, 22); g.restore();
    }
    g.save(); g.translate(S / 2, S / 2); g.rotate(Math.PI - E.face); g.fillStyle = '#e8413c'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -18); g.lineTo(12, 13); g.lineTo(0, 7); g.lineTo(-12, 13); g.closePath(); g.stroke(); g.fill(); g.restore();
    g.fillStyle = '#f3efe6'; g.font = 'bold 24px system-ui'; g.textAlign = 'center'; g.fillText('N', S / 2, 28);
    const dist = t ? Math.round(Math.hypot(t.x - E.pos.x, t.z - E.pos.z)) : null;
    mini.lastChild.textContent = dist === null ? 'No waypoint' : dist < 3 ? 'You’re here' : `${dist} m to ${way && wayScene === E.sc ? 'waypoint' : 'objective'}`;
  }
  function updateTrail(dt) {
    if (!trail) {
      const geo = new THREE.CircleGeometry(0.13, 10); geo.rotateX(-Math.PI / 2);
      trail = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: '#ffd36b', transparent: true, opacity: 0.85, depthWrite: false }), 40);
      trail.frustumCulled = false; E.scene.add(trail);
    }
    const t = target();
    trail.visible = !!(t && W().trail && !E.locked && !E.cine && !E.mapMode);
    if (!trail.visible) { trailPath = null; return; }
    trailT -= dt;
    if (trailT <= 0) {
      trailT = 0.8;
      if (gridFor !== E.sc || (E.sc.name === 'campus' && E.t - grid.at > 20)) { grid = guideGrid(); grid.at = E.t; gridFor = E.sc; }
      const from = V3(E.pos.x, 0, E.pos.z), to = V3(t.x, 0, t.z);
      trailPath = Math.hypot(to.x - from.x, to.z - from.z) > 3 ? (guidePath(grid, from, to) || [from, to]) : null;
      if (trailPath) trailPath[0] = from;
    }
    const m = new THREE.Matrix4(); let n = 0, carry = 1.6;
    if (trailPath) for (let i = 1; i < trailPath.length && n < 40; i++) {
      const a = trailPath[i - 1], b = trailPath[i], L = Math.hypot(b.x - a.x, b.z - a.z);
      for (let d = carry; d < L && n < 40; d += 1.1) { m.makeTranslation(a.x + (b.x - a.x) * d / L, E.pos.y + 0.09, a.z + (b.z - a.z) * d / L); trail.setMatrixAt(n++, m); carry = d + 1.1; }
      carry = Math.max(0, carry - L);
    }
    trail.count = n; trail.instanceMatrix.needsUpdate = true;
  }

  /* ================= quest log ================= */
  function modal(html, cls) {
    MODAL = true;
    const p = panel(html, cls || 'wide');
    p.querySelector('.x').onclick = closeModal; p.querySelector('.x').focus({ preventScroll: true });
    return p;
  }
  const head = (kick, title) => `<header class="ph"><div><p class="kicker">${kick}</p><h2>${title}</h2></div><button class="x" type="button" aria-label="Close">×</button></header>`;
  function questLog() {
    const next = LEVELS.find(l => !done()[l.id]), now = $$('#objtext').textContent;
    const rows = ROADMAP.filter(r => r[3]).map(([n, t, std, ids]) => {
      const got = ids.filter(id => done()[id]).length, open = got || (next && ids.includes(next.id));
      if (!open) return `<section class="chap soon"><p class="kicker">${n}</p><h3>Not reached yet</h3></section>`;
      return `<section class="chap"><p class="kicker">${n} · ${got} of ${ids.length} done</p><h3>${t}</h3>${ids.map(id => {
        const L = LEVELS.find(l => l.id === id), d = done()[id];
        if (d) return `<div class="lvl"><span>${esc(L.title)}</span><span class="ok">${d.skipped ? 'Skipped' : d.pct + '%'}</span></div>`;
        return next && next.id === id ? `<div class="lvl"><b>${esc(L.title)}</b><span>Next</span></div>` : '';
      }).join('')}</section>`;
    }).join('');
    const side = XBOSS.filter(b => done()[b.after]).map(b => `<div class="lvl"><span><b>${esc(b.label)}</b></span><span class="${xbWon(b) ? 'ok' : ''}">${xbWon(b) ? 'Won' : 'Open'}</span></div>`).join('');
    const found = Object.keys(W().found).length;
    modal(`${head('Your year so far', 'Quest log')}
      ${now ? `<p class="gtip"><b>Right now:</b> ${esc(now)}</p>` : ''}
      <div class="chapters">${rows}
        <section class="chap"><p class="kicker">Side quests</p><h3>Town discoveries</h3><div class="lvl"><span>Plaques read around town and campus</span><b>${found} of ${TOTAL}</b></div>${side}</section></div>`);
  }

  /* ================= bag: inventory, tools and skills ================= */
  const SKILLS = [
    ['First Day', 'Finish the Prologue', () => done().prologue],
    ['Roots of Government', 'Finish a Chapter 1 lesson', () => Object.keys(done()).some(k => /^c1/.test(k))],
    ['Constitution Builder', 'Finish a Chapter 2 lesson', () => Object.keys(done()).some(k => /^c2/.test(k))],
    ['Balance Keeper', 'Finish a Chapter 3 lesson', () => Object.keys(done()).some(k => /^c3/.test(k))],
    ['Bill Drafter', 'Finish a Chapter 4 lesson', () => Object.keys(done()).some(k => /^c4/.test(k))],
    ['Careful Executive', 'Finish a Chapter 5 lesson', () => Object.keys(done()).some(k => /^c5/.test(k))],
    ['Case Reader', 'Finish a Chapter 6 lesson', () => Object.keys(done()).some(k => /^c6/.test(k))],
    ['Rights Defender', 'Finish a Chapter 7 lesson', () => Object.keys(done()).some(k => /^c7/.test(k))],
    ['Informed Voter', 'Finish a Chapter 8 lesson', () => Object.keys(done()).some(k => /^c8/.test(k))],
    ['Good Neighbor', 'Read 6 plaques', () => Object.keys(W().found).length >= 6],
    ['Town Historian', 'Read 15 plaques', () => Object.keys(W().found).length >= 15]
  ];
  function bag() {
    const P = STATE.profile, H = HOUSES[P.house], pages = Object.keys(done()).filter(k => !done()[k].skipped).length, terms = Object.keys(STATE.journal || {}).length;
    const item = (name, text, btn) => `<article class="jterm"><h3>${name}</h3><p>${text}</p>${btn || ''}</article>`;
    const got = SKILLS.filter(s => s[2]()).length;
    const p = modal(`${head(esc(P.charName || P.name), 'Bag')}
      <h3>Tools</h3><div class="jlist">
        ${item('Trail compass', 'Draws a gold path to your objective or waypoint.', `<button class="ghost" type="button" id="cz_trail" aria-pressed="${W().trail}">${W().trail ? 'Trail is on' : 'Trail is off'}</button>`)}
        ${item('Pocket Constitution', 'Sections fill in as you restore them.', '<button class="ghost" type="button" id="cz_book">Open</button>')}
        ${item('Field Journal', `${terms} civics term${terms === 1 ? '' : 's'} recorded.`, '<button class="ghost" type="button" id="cz_journal">Open</button>')}</div>
      <h3>Items</h3><div class="jlist">
        ${item('Union Line ticket', 'Washington to Clayzonia, Georgia.')}
        ${pages ? item('Charter Pages', `${pages} earned. Turn them in the way your teacher asks.`) : ''}
        ${H ? item(`${esc(H.short)} scarf`, `${esc(H.name)} colors.`) : ''}</div>
      <h3>Civic skills · ${got} of ${SKILLS.length}</h3><div class="jlist">${SKILLS.map(([n, how, ok]) => ok() ? item(n, '<span class="ok">Earned</span>') : `<article class="jterm"><h3>Not earned yet</h3><p>${how}.</p></article>`).join('')}</div>`);
    p.querySelector('#cz_trail').onclick = e => { W().trail = !W().trail; save(); e.target.textContent = W().trail ? 'Trail is on' : 'Trail is off'; e.target.setAttribute('aria-pressed', W().trail); };
    p.querySelector('#cz_book').onclick = () => { closeModal(); openModal(openBook); };
    p.querySelector('#cz_journal').onclick = () => { closeModal(); openModal(openJournal); };
  }

  /* ================= wiring ================= */
  const style = document.createElement('style');
  style.textContent = `#czmini{display:flex;flex-direction:column;align-items:center;gap:2px}
    #czmini canvas{width:clamp(112px,21vh,164px);height:clamp(112px,21vh,164px);border-radius:50%;border:3px solid #1c2129;cursor:crosshair;box-shadow:0 6px 18px rgba(0,0,0,.35)}
    #czmini p{margin:0;background:rgba(28,33,41,.88);color:#f3efe6;border-radius:10px;padding:1px 9px;font:700 13px var(--body)}
    .panel .jlist+h3{margin:18px 0 8px}
    #czsay{position:fixed;transform:translate(-50%,-100%);max-width:250px;background:#fffdf7;color:#1c2129;border:2px solid #1c2129;border-radius:14px;padding:7px 12px;font:700 14px/1.3 var(--body);pointer-events:none;z-index:4}
    #czdist{position:fixed;left:50%;top:13vh;transform:translateX(-50%);font:700 clamp(20px,3vw,30px) var(--title);color:#fff;text-shadow:0 2px 10px rgba(0,0,0,.85);pointer-events:none;opacity:0;white-space:nowrap}
    #czdist.on{animation:czd 3.2s ease both}@keyframes czd{15%,75%{opacity:1}100%{opacity:0}}
    html.calm #czdist{display:none}
    #hud .hbtns{flex-wrap:wrap;justify-content:flex-end;max-width:max(230px,calc(100vw - 430px));margin-left:auto}
    @media(max-width:700px){#czmini canvas{width:96px;height:96px}}`;
  document.head.appendChild(style);
  const btns = $$('#hud .hbtns');
  const mkBtn = (label, key, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'hbtn'; b.innerHTML = `<span>${label}</span> <kbd>${key}</kbd>`; b.onclick = () => { b.blur(); if (STATE.profile) openModal(fn); }; btns.appendChild(b); };
  mkBtn('Quests', 'L', questLog); mkBtn('Bag', 'I', bag);
  makeMini();
  addEventListener('keydown', e => {
    if (e.repeat || !STATE.profile || $$('#hud').hidden || (e.target.matches && e.target.matches('input,textarea,select'))) return;
    if (e.code === 'KeyL') openModal(questLog); else if (e.code === 'KeyI') openModal(bag);
  });

  const campus0 = UPGRADE.campus;
  UPGRADE.campus = () => {
    campus0 && campus0();
    try { buildTown(); changes(); townsfolk(); ambience(); } catch (e) { console.warn('world', e); }
  };
  const load0 = window.loadScene;
  window.loadScene = (name, spawn) => { visiting = null; walkers = []; $$('#prompt').hidden = true; return load0(name, spawn); };

  const tick0 = E.onTickGlobal;
  E.onTickGlobal = dt => {
    if (tick0) tick0(dt);
    if (!E.sc || !STATE.profile) return;
    districts(dt); overheard(dt); updateTrail(dt);
    const show = !E.mapMode && !E.cine && !$$('#hud').hidden && !E.attract;
    mini.hidden = !show;
    drawT -= dt; if (show && drawT <= 0) { drawT = 0.12; drawMini(); }
  };
})();
