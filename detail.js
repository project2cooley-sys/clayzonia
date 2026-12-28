/* detail.js: near and far detail for the Boundary Woods and the Assembly Wing.
   Far away, things are simple and cheap. As the player gets closer they gain their full shape, then movement, then extras.
     people        one still figure far away; a moving person nearby; the closest ones turn and wave
     trees         a flat picture far away; the real tree nearby, swaying a little
     plants        grow in as you approach, sway, and lean away when you walk through them
     chairs, desks a plain shape far away; the full chair nearby, with papers and a pen on the closest desks
     extras        campfires, butterflies, drifting leaves, waving flags and light from the domes
   Calm mode turns the movement off. Low graphics uses shorter distances and no extras.
   To switch this file off: localStorage.setItem('cz_detail','0'), then reload. */
(() => {
  'use strict';
  try { if (localStorage.getItem('cz_detail') === '0') return; } catch (e) {}
  if (typeof THREE === 'undefined' || typeof E === 'undefined' || !window.packInst) return;
  const T3 = THREE, low = () => SET.gfx === 'low', calm = () => {
    try { return SET.calm || matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return !!SET.calm; } };
  const HERE = { woods: 1, assembly: 1 }, on = () => E.sc && HERE[E.sc.name] && !window.CZ_DETAIL.off, any = () => E.sc && !window.CZ_DETAIL.off;
  const V = (x = 0, y = 0, z = 0) => new T3.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = v => v * v * (3 - 2 * v), noRay = o => { o.raycast = () => {}; o.frustumCulled = false; return o; };
  window.CZ_DETAIL = { off: false };
  let S = null, age = 0, tickN = 0;
  const fresh = () => ({ sc: E.sc, sets: [], trees: [], people: [], extras: [], merged: null, desks: [] });
  const state = () => (S && S.sc === E.sc ? S : (S = fresh(), age = 0, S));

  /* what the camera can see, and where "close" is measured from */
  const fr = new T3.Frustum(), pm = new T3.Matrix4(), ball = new T3.Sphere(), eye = V();
  function look() {
    E.cam.updateMatrixWorld(); pm.multiplyMatrices(E.cam.projectionMatrix, E.cam.matrixWorldInverse); fr.setFromProjectionMatrix(pm);
    if (E.cine || E.mapMode) eye.copy(E.cam.position); else eye.copy(E.pos);
  }
  const seen = (x, y, z, r) => { ball.center.set(x, y, z); ball.radius = r; return fr.intersectsSphere(ball); };

  /* ================= copies of one model: plants, rocks, chairs ================= */
  const KIND = n => /Tree_\d/.test(n) ? 'tree' : /^chairDesk/.test(n) ? 'chair' : /^(Grass|Flowers|Plant|k_flower|k_mushroom)/.test(n) ? 'plant' : /^Bush/.test(n) ? 'bush' : 'solid';
  const RULE = {
    tree: { sway: 0.012, full: [13, 8] }, chair: { full: [7, 4] }, plant: { reach: [15, 9], sway: 0.09, lean: 1 },
    bush: { sway: 0.03, lean: 0.35 }, solid: {} };
  const inst0 = window.packInst;
  window.packInst = function (L, name, list, o = {}) {
    const g = inst0.apply(this, arguments);
    try { if (g && on()) register(L, name, list, o, g); } catch (e) { console.warn('detail', e); }
    return g;
  };
  function register(L, name, list, o, g) {
    const e = L[name], kind = KIND(name), n = list.length, s = o.s || 1, m = new T3.Matrix4();
    const set = { kind, rule: RULE[kind], n, e, name, y: o.y || 0, g, key: null, turn: new Float32Array(n),
      at: list.map(i => ({ x: i[0], z: i[1], ry: i[2] || 0, s: (i[3] || 1) * s, ph: (i[0] * 3.7 + i[1] * 5.3) % 6.28 })),
      ims: g.children.map(im => ({ im, base: Array.from({ length: n }, (_, i) => { im.getMatrixAt(i, m); return m.clone(); }) })) };
    g.children.forEach(im => { im.instanceMatrix.setUsage(T3.DynamicDrawUsage); });
    if (kind === 'chair') { const geo = e.simple || (e.simple = simplify(e, 11)); set.far = noRay(new T3.InstancedMesh(geo, plainMat(), n)); set.farN = 0; g.add(set.far);
      set.at.forEach(a => state().desks.push(a)); }
    state()[kind === 'tree' ? 'trees' : 'sets'].push(set);
  }
  let plain = null; const plainMat = () => plain || (plain = new T3.MeshLambertMaterial({ vertexColors: true, side: T3.DoubleSide }));

  /* a rough copy of a model: nearby corners are joined, so small parts melt into one light shape */
  function simplify(e, cells = 7) {
    const step = Math.max(e.h, e.w) / cells, P = [], C = [], v = V(), at = new Map(), pts = [], tri = [];
    for (const p of e.parts) {
      const g = p.geo, pos = g.attributes.position, k = pos.normalized ? (pos.array instanceof Int16Array ? 1 / 32767 : pos.array instanceof Uint16Array ? 1 / 65535 : pos.array instanceof Int8Array ? 1 / 127 : 1 / 255) : 1;
      const mats = Array.isArray(p.mat) ? p.mat : [p.mat], count = g.index ? g.index.count : pos.count, groups = g.groups.length && mats.length > 1 ? g.groups : [{ start: 0, count, materialIndex: 0 }];
      for (const gr of groups) { const own = p.vc ? g.attributes.color : null, c = mats[gr.materialIndex || 0].color, ids = [];
        for (let i = gr.start; i < Math.min(count, gr.start + gr.count); i++) { const j = g.index ? g.index.getX(i) : i;
          v.set(pos.getX(j) * k, pos.getY(j) * k, pos.getZ(j) * k).applyMatrix4(p.m); const key = [Math.round(v.x / step), Math.round(v.y / step), Math.round(v.z / step)].join();
          if (!at.has(key)) { at.set(key, pts.length); pts.push([0, 0, 0, 0]); } const q = pts[at.get(key)]; q[0] += v.x; q[1] += v.y; q[2] += v.z; q[3]++; ids.push(at.get(key)); }
        for (let i = 0; i < ids.length; i += 3) if (ids[i] !== ids[i + 1] && ids[i + 1] !== ids[i + 2] && ids[i] !== ids[i + 2]) tri.push([ids[i], ids[i + 1], ids[i + 2], own ? { r: own.getX(gr.start + i), g: own.getY(gr.start + i), b: own.getZ(gr.start + i) } : c]); } }
    const done = new Set();
    for (const [a, b, c, col] of tri) { const key = [a, b, c].sort().join(); if (done.has(key)) continue; done.add(key); for (const i of [a, b, c]) { const q = pts[i]; P.push(q[0] / q[3], q[1] / q[3], q[2] / q[3]); C.push(col.r, col.g, col.b); } }
    const geo = new T3.BufferGeometry(); geo.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new T3.Float32BufferAttribute(C, 3)); geo.computeVertexNormals(); return geo;
  }

  const mA = new T3.Matrix4(), mB = new T3.Matrix4(), mC = new T3.Matrix4(), ax = V(), q = new T3.Quaternion(), one = V(1, 1, 1), p0 = V(), sc = V();
  function placeSet(set, dt) {
    const R = set.rule, L = low() ? 1 : 0, reach = R.reach && !E.mapMode ? R.reach[L] : 1e9, full = R.full && !E.mapMode ? R.full[L] : 1e9, still = calm(), size = Math.max(set.e.h, set.e.w);
    let key = '', k = 0, f = 0, live = false; const pick = set.pick || (set.pick = []), fars = set.fars || (set.fars = []); pick.length = fars.length = 0;
    for (let i = 0; i < set.n; i++) { const a = set.at[i], d = Math.hypot(a.x - eye.x, a.z - eye.z);
      if (d > reach || a.off || !seen(a.x, set.y + set.e.h * a.s * 0.5, a.z, size * a.s * 0.8 + 0.4)) continue;
      if (d > full && set.far) { fars.push(i); continue; }
      // 0 = as stored, 1 = needs its own pose this frame
      const grow = reach < 1e8 ? ease(clamp((reach - d) / (reach * 0.35))) : 1, move = !still && d < 7 && (R.sway || set.kind === 'chair');
      if (move || grow < 1) live = true; pick.push([i, d, grow, move]); key += i + (grow < 1 ? 'g' : '') + ','; }
    if (set.far) { const fk = fars.join(); if (fk !== set.farKey) { set.farKey = fk; fars.forEach((i, j) => { const a = set.at[i]; q.setFromAxisAngle(ax.set(0, 1, 0), a.ry); set.far.setMatrixAt(j, mA.compose(p0.set(a.x, set.y, a.z), q, sc.set(a.s, a.s, a.s))); }); set.far.count = fars.length; set.far.visible = fars.length > 0; set.far.instanceMatrix.needsUpdate = true; } }
    if (key === set.key && !live && !set.was) return; set.key = key; set.was = live;
    for (const [i, d, grow, move] of pick) { const a = set.at[i]; let pose = null;
      if (move || grow < 1) {
        const near = move ? clamp((7 - d) / 3) : 0, t = E.t, w = (R.sway || 0) * near; let x = Math.sin(t * 1.5 + a.ph) * w, z = Math.cos(t * 1.1 + a.ph * 1.7) * w * 0.7, yaw = 0;
        if (move && R.lean && d < 1.5) { const b = ease(1 - d / 1.5) * 0.75 * R.lean; x += (a.z - eye.z) / (d || 1) * b; z -= (a.x - eye.x) / (d || 1) * b; }   // lean away from the player
        if (move && set.kind === 'chair') { const want = d < 1.5 ? clamp(((a.x - eye.x) * Math.cos(a.ry) - (a.z - eye.z) * Math.sin(a.ry)) * 2, -1, 1) * (1.5 - d) * 0.6 : 0; yaw = set.turn[i] += (want - set.turn[i]) * Math.min(1, dt * 5); }
        q.setFromEuler(new T3.Euler(x, yaw, z)); const g = 0.25 + 0.75 * grow;
        pose = mA.compose(p0.set(a.x, set.y, a.z), q, sc.set(g, g, g)).multiply(mB.makeTranslation(-a.x, -set.y, -a.z)); }
      for (const { im, base } of set.ims) im.setMatrixAt(k, pose ? mC.multiplyMatrices(pose, base[i]) : base[i]); k++; }
    for (const { im } of set.ims) { im.count = k; im.visible = k > 0; im.instanceMatrix.needsUpdate = true; }
  }

  /* ================= far trees: one flat picture each, all drawn together ================= */
  let atlas = null;
  function drawAtlas(sets) {
    const names = sets.map(s => s.name).join(); if (atlas && atlas.names === names && atlas.low === low()) return atlas;
    if (atlas) atlas.rt.dispose();
    const N = Math.ceil(Math.sqrt(sets.length * 4)), px = low() ? 170 : 300, rt = new T3.WebGLRenderTarget(N * px, N * px, { minFilter: T3.LinearFilter, magFilter: T3.LinearFilter, generateMipmaps: false });
    rt.texture.encoding = T3.sRGBEncoding;
    const scn = new T3.Scene(), hemi = E.hemi.clone(), sun = E.sun.clone(); sun.castShadow = false; scn.add(hemi, sun, sun.target);
    const r = E.r, tone = r.toneMapping, old = r.getClearColor(new T3.Color()).clone(), oa = r.getClearAlpha(), auto = r.shadowMap.autoUpdate;
    r.toneMapping = T3.NoToneMapping; r.shadowMap.autoUpdate = false; r.setClearColor('#2c4a30', 0); r.setRenderTarget(rt); r.clear();
    sets.forEach((s, i) => { const hold = new T3.Group(), w = s.e.w * 1.3, h = s.e.h * 1.04;
      s.e.parts.forEach(p => { const m = new T3.Mesh(p.geo, p.mat); m.matrixAutoUpdate = false; m.matrix.copy(p.m); m.frustumCulled = false; hold.add(m); }); scn.add(hold);
      const cam = new T3.OrthographicCamera(-w / 2, w / 2, h, 0, 0.01, w * 4);
      for (let j = 0; j < 4; j++) { const c = i * 4 + j, X = c % N, Y = Math.floor(c / N), a = j * Math.PI / 2; cam.position.set(Math.sin(a) * w * 2, 0, Math.cos(a) * w * 2); cam.lookAt(0, 0, 0);
        rt.viewport.set(X * px, Y * px, px, px); rt.scissor.set(X * px, Y * px, px, px); rt.scissorTest = true; r.setRenderTarget(rt); r.render(scn, cam); }
      scn.remove(hold); });
    r.setRenderTarget(null); r.toneMapping = tone; r.shadowMap.autoUpdate = auto; r.setClearColor(old, oa);
    return atlas = { names, rt, N, low: low(), mat: new T3.MeshBasicMaterial({ map: rt.texture, alphaTest: 0.5, side: T3.DoubleSide }) };
  }
  function treesTick() {
    if (!S.trees.length) return;
    if (!S.cards) { drawAtlas(S.trees); const n = S.trees.reduce((a, s) => a + s.n, 0), geo = new T3.BufferGeometry(), idx = [];
      for (let i = 0; i < n; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
      ['position', 'uv'].forEach((k, j) => geo.setAttribute(k, new T3.BufferAttribute(new Float32Array(n * 4 * (3 - j)), 3 - j).setUsage(T3.DynamicDrawUsage)));
      geo.setIndex(idx); S.cards = noRay(new T3.Mesh(geo, atlas.mat)); E.root.add(S.cards); }
    const pos = S.cards.geometry.attributes.position, uv = S.cards.geometry.attributes.uv, P = pos.array, U = uv.array, c = E.cam.position, L = low() ? 1 : 0, N = atlas.N, e = 0.5 / (atlas.rt.width / N); let k = 0;
    S.trees.forEach((s, si) => { const full = E.mapMode ? 0 : RULE.tree.full[L];
      s.at.forEach(a => { const d = Math.hypot(a.x - eye.x, a.z - eye.z); if (a.near === undefined) a.near = d < full; else if (d < full) a.near = true; else if (d > full + 1.5) a.near = false;   // a small gap stops flicker at the edge
        a.off = !a.near; if (a.near || !seen(a.x, s.e.h * a.s / 2, a.z, Math.max(s.e.h, s.e.w) * a.s * 0.75)) return;
        const az = Math.atan2(c.x - a.x, c.z - a.z), j = ((Math.round((az - a.ry) / (Math.PI / 2)) % 4) + 4) % 4, cell = si * 4 + j, w = s.e.w * 1.3 * a.s / 2, h = s.e.h * 1.04 * a.s, rx = Math.cos(az) * w, rz = -Math.sin(az) * w;
        const u0 = (cell % N + e) / N, u1 = (cell % N + 1 - e) / N, v0 = (Math.floor(cell / N) + e) / N, v1 = (Math.floor(cell / N) + 1 - e) / N, o = k * 12, t = k * 8;
        P[o] = a.x - rx; P[o + 1] = 0; P[o + 2] = a.z - rz; P[o + 3] = a.x + rx; P[o + 4] = 0; P[o + 5] = a.z + rz; P[o + 6] = a.x + rx; P[o + 7] = h; P[o + 8] = a.z + rz; P[o + 9] = a.x - rx; P[o + 10] = h; P[o + 11] = a.z - rz;
        U[t] = u0; U[t + 1] = v0; U[t + 2] = u1; U[t + 3] = v0; U[t + 4] = u1; U[t + 5] = v1; U[t + 6] = u0; U[t + 7] = v1; k++; }); });
    S.cards.geometry.setDrawRange(0, k * 6); S.cards.visible = k > 0; pos.needsUpdate = uv.needsUpdate = true;
  }

  /* ================= background people ================= */
  const mixUp = T3.AnimationMixer.prototype.update;
  T3.AnimationMixer.prototype.update = function (dt) { const d = this._root && this._root.userData && this._root.userData.czCrowd; if (d) { d.mixer = this; if (d.far) return this; } return mixUp.call(this, dt); };
  const act0 = T3.AnimationMixer.prototype.clipAction;      // in calm mode the game never moves them, so note their player here too
  T3.AnimationMixer.prototype.clipAction = function () { const d = this._root && this._root.userData && this._root.userData.czCrowd; if (d) d.mixer = this; return act0.apply(this, arguments); };
  const make0 = window.personMake;
  window.personMake = function () { const c = make0.apply(this, arguments); if (c && any()) { c.userData.czCrowd = { c, far: false, ry: null, said: 0 }; state().people.push(c.userData.czCrowd); } return c; };
  function still(p) {   // the person as one plain mesh, in the pose they are standing in
    if (calm()) mixUp.call(p.mixer, 0.01);   // stand naturally instead of in the model's blank pose
    p.c.updateMatrixWorld(true); const m = window.CZ_FREEZE(p.c); m.geometry.applyMatrix4(mA.copy(p.c.matrixWorld).invert()); const full = m.geometry; full.computeBoundingBox();
    m.geometry = simplify({ h: full.boundingBox.max.y - full.boundingBox.min.y, w: 0, parts: [{ geo: full, mat: m.material, m: new T3.Matrix4(), vc: true }] }, 42); m.material = plainMat(); full.dispose(); m.visible = false; p.kids = p.c.children.slice(); p.still = m; p.c.add(m);
  }
  function setFar(p, far) { if (p.far === far) return; p.far = far; p.still.visible = far; if (far) p.kids.forEach(k => p.c.remove(k)); else p.kids.forEach(k => p.c.add(k)); }
  function peopleTick(dt) {
    if (!window.CZ_FREEZE) return; const L = low(), R = L ? 6 : 11, max = L ? 3 : 7, still0 = calm();
    let made = 0; const row = [];
    for (const p of S.people) { if (!p.c.parent) continue; if (!p.still) { if (!p.mixer || made++ > 1) continue; still(p); }   // two a frame, so arriving never stutters
      const c = p.c.position; if (p.x !== undefined) p.moving = Math.hypot(c.x - p.x, c.z - p.z) > 0.002; p.x = c.x; p.z = c.z;
      p.d = Math.hypot(c.x - eye.x, c.z - eye.z, (c.y - eye.y) * 1.5); row.push(p); }
    row.sort((a, b) => a.d - b.d).forEach((p, i) => { const vis = seen(p.c.position.x, p.c.position.y + 1, p.c.position.z, 1.4), lim = R + (p.far ? 0 : 1.5);
      p.c.visible = vis && !p.c.userData.gone && (p.d > 9 || Math.hypot(p.c.position.x - E.cam.position.x, p.c.position.z - E.cam.position.z) > 0.95); setFar(p, !(vis && (i < max && p.d < lim || p.moving && p.d < 20)));
      if (p.moving) p.ry = null; if (p.far || p.moving || p.c.position.y > 1.2) return;
      // close by: turn toward the player, and wave once
      if (p.ry === null) p.ry = p.c.rotation.y; const hi = p.d < 3.6 && !E.locked && !still0, want = hi ? Math.atan2(eye.x - p.c.position.x, eye.z - p.c.position.z) : p.ry;
      const dr = Math.atan2(Math.sin(want - p.c.rotation.y), Math.cos(want - p.c.rotation.y)); if (Math.abs(dr) > 0.01) p.c.rotation.y += dr * Math.min(1, dt * 3.5);
      if (hi && p.d < 2.9 && E.t - p.said > 25 && E.t - (S.waved || -9) > 4) { p.said = S.waved = E.t; wave(p); } });
  }
  function wave(p) { const clips = PACK.people && PACK.people.clips; if (!clips || !clips.Wave) return; const idle = p.mixer.existingAction(clips.Idle), w = p.mixer.clipAction(clips.Wave); if (!idle) return;
    w.reset().setLoop(T3.LoopOnce); w.clampWhenFinished = true; w.setEffectiveWeight(1).play(); w.crossFadeFrom(idle, 0.3, false);
    const back = e => { if (e.action !== w) return; p.mixer.removeEventListener('finished', back); idle.reset().setEffectiveWeight(1).play(); idle.crossFadeFrom(w, 0.4, false); }; p.mixer.addEventListener('finished', back); }

  /* ================= plain scenery joined into a few meshes ================= */
  function join() {
    const cells = new Map(), v = V(), n = V(), nm = new T3.Matrix3(), parts = []; E.root.updateMatrixWorld(true);
    for (const o of E.root.children) { const m = o.material;
      if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || !o.visible || o.children.length || !m || Array.isArray(m) || m.map || m.transparent || m.opacity < 1 || m.vertexColors || !o.geometry.attributes.normal) continue;
      if (!/^(Box|Cylinder|Cone|Sphere|Plane|Torus)/.test(o.geometry.type) || !(m.isMeshLambertMaterial || m.isMeshBasicMaterial) || m.emissive && (m.emissive.r || m.emissive.g || m.emissive.b)) continue;
      const key = [m.type, m.side, Math.floor((o.position.x + 9) / 18)].join('|'); if (!cells.has(key)) cells.set(key, { m, list: [] }); cells.get(key).list.push(o); }
    for (const { m, list } of cells.values()) { if (list.length < 3) continue; const P = [], N = [], C = [];
      const rec = list.map(o => { const g = o.geometry, pos = g.attributes.position, nor = g.attributes.normal, c = o.material.color, start = P.length / 3; nm.getNormalMatrix(o.matrixWorld);
        const count = g.index ? g.index.count : pos.count; for (let i = 0; i < count; i++) { const j = g.index ? g.index.getX(i) : i; v.fromBufferAttribute(pos, j).applyMatrix4(o.matrixWorld); n.fromBufferAttribute(nor, j).applyMatrix3(nm).normalize(); P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); C.push(c.r, c.g, c.b); }
        o.layers.set(31); return { o, start, count, m: o.material, col: c.getHex(), pos: o.position.clone(), rot: o.rotation.y, s: o.scale.clone() }; });
      const geo = new T3.BufferGeometry(); geo.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new T3.Float32BufferAttribute(N, 3)); geo.setAttribute('color', new T3.Float32BufferAttribute(C, 3)); geo.computeBoundingSphere();
      const mat = new T3[m.type]({ vertexColors: true, side: m.side, toneMapped: m.toneMapped, fog: m.fog }); mat.userData.own = true; const mesh = new T3.Mesh(geo, mat); E.root.add(mesh); parts.push({ mesh, rec }); }
    S.merged = parts;
  }
  /* if the game later moves, hides or recolors one of the joined pieces, that piece goes back to being its own object */
  function watchJoined() { for (const { mesh, rec } of S.merged) for (let i = rec.length - 1; i >= 0; i--) { const r = rec[i], o = r.o;
    if (o.parent === E.root && o.visible && o.material === r.m && o.material.color.getHex() === r.col && o.position.equals(r.pos) && o.rotation.y === r.rot && o.scale.equals(r.s)) continue;
    const a = mesh.geometry.attributes.position; for (let k = r.start; k < r.start + r.count; k++) a.setXYZ(k, 0, -50, 0); a.needsUpdate = true; o.layers.set(0); rec.splice(i, 1); } }

  /* ================= extras that wake up near the player ================= */
  const add = o => { E.root.add(o); return o; };
  const glow = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T3.CanvasTexture(c); };
  const soft = (color, map, opacity = 1) => { const m = new T3.MeshBasicMaterial({ color, map: map || null, transparent: true, opacity, depthWrite: false, blending: T3.AdditiveBlending, side: T3.DoubleSide, fog: false }); m.userData.own = true; return m; };
  function woodsExtras() {
    const g = glow(), fires = [[0, -9, 0], [-9, 0, Math.PI / 2], [0, 9, Math.PI]].map(([x, z, ry]) => { const f = new T3.Group(); f.position.set(x + Math.sin(ry - 0.9) * 2.6, 0.06, z + Math.cos(ry - 0.9) * 2.6);
      const tongues = [['#e8551a', 0.24, 0.8], ['#ff9a1f', 0.16, 0.58], ['#ffd45a', 0.09, 0.36]].map(([c, r, h]) => { const geo = new T3.ConeGeometry(r, h, 7); geo.translate(0, h / 2, 0); const fm = soft(c, null, 0.92); fm.blending = T3.NormalBlending; const m = noRay(new T3.Mesh(geo, fm)); m.renderOrder = 3; f.add(m); return m; });
      const pool = noRay(new T3.Mesh(new T3.PlaneGeometry(3.4, 3.4), soft('#c8641e', g, 0.3))); pool.rotation.x = -Math.PI / 2; pool.position.y = 0.03; f.add(pool);
      const spark = noRay(new T3.Points(new T3.BufferGeometry().setAttribute('position', new T3.BufferAttribute(new Float32Array(30), 3)), new T3.PointsMaterial({ color: '#ffc45a', size: 0.05, transparent: true, depthWrite: false, blending: T3.AdditiveBlending }))); spark.material.userData.own = true; f.add(spark); f.visible = false; return { f: add(f), tongues, pool, spark }; });
    S.extras.push(t => fires.forEach(({ f, tongues, pool, spark }, i) => { const d = Math.hypot(f.position.x - eye.x, f.position.z - eye.z), k = ease(clamp((13 - d) / 7)); f.visible = k > 0 && seen(f.position.x, 0.5, f.position.z, 2); if (!f.visible) return; const st = calm();
      tongues.forEach((m, j) => { const w = st ? 1 : 0.85 + Math.sin(t * (9 + j * 3) + i + j) * 0.13 + Math.sin(t * 17 + j) * 0.06; m.scale.set(k, k * w, k); m.rotation.y = st ? 0 : t * (1 + j); m.position.x = st ? 0 : Math.sin(t * 6 + j) * 0.02; });
      pool.material.opacity = k * (st ? 0.24 : 0.24 + Math.sin(t * 8 + i) * 0.05); spark.visible = !st && !low() && d < 7;
      if (spark.visible) { const a = spark.geometry.attributes.position; for (let j = 0; j < 10; j++) { const u = (t * 0.6 + j * 0.1 + i * 0.3) % 1; a.setXYZ(j, Math.sin(j * 2.4 + u * 3) * 0.16 * (0.4 + u), 0.25 + u * 1.3, Math.cos(j * 1.9 + u * 2) * 0.16 * (0.4 + u)); } a.needsUpdate = true; } }));
    // butterflies keep to the flowers nearest the player; leaves drift down around them
    const wing = new T3.PlaneGeometry(0.11, 0.15); wing.translate(0.055, 0, 0); wing.rotateX(-Math.PI / 2); const cols = ['#f4a261', '#ffd166', '#8ecae6', '#e76f8a', '#f1faee', '#b388eb'];
    const flies = noRay(new T3.InstancedMesh(wing, new T3.MeshLambertMaterial({ color: '#fff', side: T3.DoubleSide }), 12)); flies.material.userData.own = true; const home = cols.map((_, i) => ({ x: 0, z: 0, y: 0.8, u: i * 1.3 })), c = new T3.Color(); for (let i = 0; i < 12; i++) flies.setColorAt(i, c.set(cols[i >> 1])); add(flies);
    const leafGeo = new T3.CircleGeometry(0.05, 6); leafGeo.scale(0.62, 1.25, 1); const leaves = noRay(new T3.InstancedMesh(leafGeo, new T3.MeshLambertMaterial({ color: '#fff', side: T3.DoubleSide }), 18)); leaves.material.userData.own = true; for (let i = 0; i < 18; i++) leaves.setColorAt(i, c.set(['#c98b2b', '#a8552f', '#7f9a3a'][i % 3])); add(leaves);
    const eu = new T3.Euler(), spots = []; S.sets.filter(s => /flower|Flowers/i.test(s.name)).forEach(s => spots.push(...s.at)); let pickT = 0;
    S.extras.push((t, dt) => { const go = !calm() && !low(); flies.visible = go && spots.length > 0; leaves.visible = go; if (!go) return;
      if ((pickT -= dt) < 0) { pickT = 1.5; const near = spots.map(a => [Math.hypot(a.x - eye.x, a.z - eye.z), a]).filter(a => a[0] > 1.4).sort((a, b) => a[0] - b[0]); home.forEach((h, i) => { const s = near[(i * 2) % Math.min(14, near.length || 1)]; if (s) h.to = s[1]; }); }
      if (flies.visible) { home.forEach((h, i) => { if (!h.to) return; if (!h.x) { h.x = h.to.x; h.z = h.to.z; } const gx = h.to.x + Math.sin(t * 0.9 + h.u) * 0.7, gz = h.to.z + Math.cos(t * 0.7 + h.u * 2) * 0.7, dx = gx - h.x, dz = gz - h.z; h.x += dx * Math.min(1, dt * 1.1); h.z += dz * Math.min(1, dt * 1.1); h.y = 0.75 + Math.sin(t * 2.3 + h.u) * 0.22;
        const flap = 0.25 + Math.abs(Math.sin(t * 9 + h.u)) * 1.1, yaw = Math.atan2(dx, dz); for (let w = 0; w < 2; w++) { q.setFromEuler(eu.set(0, yaw + (w ? Math.PI : 0), 0)); mA.compose(p0.set(h.x, h.y, h.z), q, one); mA.multiply(mB.makeRotationZ(flap)); flies.setMatrixAt(i * 2 + w, mA); } }); flies.instanceMatrix.needsUpdate = true; }
      for (let i = 0; i < 18; i++) { const u = (t * (0.07 + (i % 5) * 0.012) + i * 0.137) % 1, a = i * 2.4, r = 1.5 + (i * 7 % 11) * 0.65, y = 5 * (1 - u); p0.set(Math.round(eye.x / 4) * 4 + Math.cos(a) * r + Math.sin(t + i) * 0.4, y, Math.round(eye.z / 4) * 4 + Math.sin(a) * r + Math.cos(t * 0.8 + i) * 0.4); q.setFromEuler(eu.set(t * 1.4 + i, i, Math.sin(t * 2 + i))); const k = Math.min(1, u * 6, (1 - u) * 8) * clamp((p0.distanceTo(E.cam.position) - 2.6) / 1.5); leaves.setMatrixAt(i, mA.compose(p0, q, sc.set(k, k, k))); } leaves.instanceMatrix.needsUpdate = true; });
  }
  function assemblyExtras() {
    // light falling from each dome, seen while you are in that room
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const g2 = cv.getContext('2d'), im = g2.createImageData(64, 128);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) { const v = y / 127, half = 0.16 + v * 0.3, u = Math.abs(x / 63 - 0.5) / half, a = u < 1 ? Math.pow(Math.cos(u * Math.PI / 2), 2) * Math.pow(1 - v, 0.8) * Math.min(1, v * 9) : 0, k = (y * 64 + x) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = 255; im.data[k + 3] = a * 255; }
    g2.putImageData(im, 0, 0); const ray = new T3.CanvasTexture(cv);
    const beams = [[AS_HX, AS_HR, 9.6], [AS_SX, AS_SR, 7.8]].map(([x, r, h]) => { const b = add(noRay(new T3.Mesh(new T3.PlaneGeometry(r * 1.25, h), soft('#ffdf9e', ray, 0)))); b.position.set(x, h / 2, 0); b.renderOrder = 2; return { b, x, r }; });
    S.extras.push(t => beams.forEach(({ b, x, r }) => { const d = Math.hypot(eye.x - x, eye.z), k = low() ? 0 : ease(clamp((r + 3 - d) / 5)); b.visible = k > 0.01; b.rotation.y = Math.atan2(E.cam.position.x - x, E.cam.position.z); b.material.opacity = k * (calm() ? 0.3 : 0.3 + Math.sin(t * 0.7) * 0.04); }));
    // papers and a pen on the desks closest to the player
    const n = 16, sheet = new T3.BoxGeometry(0.21, 0.008, 0.28), pen = new T3.CylinderGeometry(0.009, 0.006, 0.17, 5); pen.rotateX(Math.PI / 2);
    const P = add(noRay(new T3.InstancedMesh(sheet, M('#fbf7ea'), n * 2))), K = add(noRay(new T3.InstancedMesh(pen, M('#1f3f8f'), n))); let lastKey = '';
    S.extras.push(() => { const near = S.desks.map(a => [Math.hypot(a.x - eye.x, a.z - eye.z), a]).filter(a => a[0] < (low() ? 3 : 6)).sort((a, b) => a[0] - b[0]).slice(0, low() ? 6 : n); const key = eye.x.toFixed(2) + eye.z.toFixed(2) + near.length; if (key === lastKey) return; lastKey = key;
      near.forEach(([d, a], i) => { const g = ease(clamp(((low() ? 3 : 6) - d) / 2)), an = 1.5 * Math.PI - a.ry, cx = Math.cos(an), cz = Math.sin(an), senate = a.x > 0, y = senate ? 0.86 : 0.885, back = senate ? 0.5 : 0.55, x = a.x - cx * back, z = a.z - cz * back, tw = Math.sin(a.ph * 9) * 0.25;
        const put = (im, j, side, up, turn) => { q.setFromEuler(new T3.Euler(0, a.ry + turn, 0)); im.setMatrixAt(j, mA.compose(p0.set(x - cz * side, y + up, z + cx * side), q, sc.set(g, g, g))); }; put(P, i * 2, -0.07, 0, tw); put(P, i * 2 + 1, -0.03, 0.009, tw + 0.3); put(K, i, 0.13, 0.008, 0.4); });
      P.count = near.length * 2; K.count = near.length; P.visible = K.visible = near.length > 0; P.instanceMatrix.needsUpdate = K.instanceMatrix.needsUpdate = true; });
  }

  /* flags ripple when you are near */
  function flags() {
    E.root.traverse(o => { if (!o.userData || !o.userData.flag) return; const W = o.userData.flag, a = o.geometry.attributes.position, ph = o.position.x + o.position.z, at = o.getWorldPosition(V());
      S.extras.push(t => { const d = Math.hypot(at.x - eye.x, at.z - eye.z); if (calm() || d > 12 || !seen(at.x, at.y, at.z, 1)) return; const k = clamp((12 - d) / 5) * 0.045 * W; for (let j = 0; j < a.count; j++) { const u = (a.getX(j) + W / 2) / W; a.setZ(j, Math.sin(t * 2.2 - u * 5 + ph) * k * u); } a.needsUpdate = true; }); });
  }

  /* ================= a few real birds, so that birdsong always has a bird behind it =================
     They hop and peck a little way off, and fly to a new spot when the player walks up. */
  const BIRDS = { woods: 5, cloister: 5, campus: 6, quad: 6 };
  function birdShape() {
    const P = [], C = [], c = new T3.Color(), put = (g, col, m) => { g = g.index ? g.toNonIndexed() : g; g.applyMatrix4(m); const a = g.attributes.position; c.set(col); for (let i = 0; i < a.count; i++) { P.push(a.getX(i), a.getY(i), a.getZ(i)); C.push(c.r, c.g, c.b); } }, M4 = (x, y, z, sx, sy, sz, rx = 0) => new T3.Matrix4().compose(V(x, y, z), new T3.Quaternion().setFromEuler(new T3.Euler(rx, 0, 0)), V(sx, sy, sz));
    put(new T3.SphereGeometry(1, 8, 6), '#ffffff', M4(0, 0.1, 0, 0.055, 0.055, 0.095, -0.25)); put(new T3.SphereGeometry(1, 8, 6), '#ffffff', M4(0, 0.175, 0.075, 0.042, 0.042, 0.045)); put(new T3.ConeGeometry(0.014, 0.05, 5), '#e09a2b', M4(0, 0.172, 0.135, 1, 1, 1, Math.PI / 2));
    put(new T3.SphereGeometry(1, 7, 5), '#f3e3c8', M4(0, 0.085, 0.045, 0.043, 0.042, 0.06)); put(new T3.BoxGeometry(0.04, 0.01, 0.1), '#d8d8d8', M4(0, 0.115, -0.12, 1, 1, 1, 0.25)); for (const s of [-1, 1]) { put(new T3.BoxGeometry(0.007, 0.06, 0.007), '#7a5a32', M4(s * 0.02, 0.03, 0.01, 1, 1, 1)); put(new T3.SphereGeometry(0.007, 5, 4), '#14161c', M4(s * 0.036, 0.185, 0.095, 1, 1, 1)); }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
  }
  let birdGeo = null, wingGeo = null;
  const open = (x, z) => { const B = E.sc.clampBox; if (B && (x < B[0] + 1 || z < B[1] + 1 || x > B[2] - 1 || z > B[3] - 1)) return false; if (E.sc.name === 'woods' && Math.hypot(x, z) > 13) return false; return !E.sc.colliders.some(k => x > k.x1 - 0.4 && x < k.x2 + 0.4 && z > k.z1 - 0.4 && z < k.z2 + 0.4); };
  function spot(b, near) { for (let i = 0; i < 24; i++) { const a = Math.random() * 6.28, r = near + Math.random() * 6, x = eye.x + Math.sin(a) * r, z = eye.z + Math.cos(a) * r; if (open(x, z)) return [x, z]; } return null; }
  function birdsTick(dt) {
    const n0 = BIRDS[E.sc.name]; if (!n0 || E.mapMode || E.cine) { if (S.birds) S.birds.body.visible = S.birds.wing.visible = false; return; }
    if (!S.birds) { if (age < 40) return; birdGeo = birdGeo || birdShape(); if (!wingGeo) { wingGeo = new T3.BufferGeometry(); wingGeo.setAttribute('position', new T3.Float32BufferAttribute([0, 0, 0.05, 0.17, 0, -0.01, 0, 0, -0.06], 3)); wingGeo.computeVertexNormals(); }
      const n = low() ? 3 : n0, body = add(noRay(new T3.InstancedMesh(birdGeo.clone(), new T3.MeshLambertMaterial({ vertexColors: true }), n))), wing = add(noRay(new T3.InstancedMesh(wingGeo.clone(), new T3.MeshLambertMaterial({ color: '#fff', side: T3.DoubleSide }), n * 2))), c = new T3.Color(), cols = ['#8a6b4a', '#4a6fa5', '#a5533f', '#6d7480', '#8a6b4a', '#c9a24a'];
      body.material.userData.own = wing.material.userData.own = true; for (let i = 0; i < n; i++) { body.setColorAt(i, c.set(cols[i])); wing.setColorAt(i * 2, c); wing.setColorAt(i * 2 + 1, c); }
      S.birds = { body, wing, list: Array.from({ length: n }, (_, i) => ({ i, y: 0, ry: Math.random() * 6, ph: i * 1.7, fly: null, wait: 1 + Math.random() * 5 })) }; }
    const B = S.birds, t = E.t, st = calm(); B.body.visible = true; let wings = false;
    for (const b of B.list) {
      if (b.x === undefined) { const s = spot(b, 4.5); if (!s) { mA.makeScale(0, 0, 0); B.body.setMatrixAt(b.i, mA); continue; } b.x = s[0]; b.z = s[1]; }
      const d = Math.hypot(b.x - eye.x, b.z - eye.z); b.d = d;
      if (!b.fly && (d > 19 || (d < 2.6 && !st))) { const s = spot(b, d > 19 ? 6 : 6.5); if (s) { if (d > 19 || st) { b.x = s[0]; b.z = s[1]; } else b.fly = { u: 0, a: [b.x, b.z], b: s, T: 1.4 + Math.hypot(s[0] - b.x, s[1] - b.z) * 0.13 }; } }
      let y = 0, tip = 0;
      if (b.fly) { const f = b.fly; f.u += dt / f.T; const u = Math.min(1, f.u), e = ease(u); b.x = f.a[0] + (f.b[0] - f.a[0]) * e; b.z = f.a[1] + (f.b[1] - f.a[1]) * e; y = Math.sin(Math.PI * u) * 2.6; b.ry = Math.atan2(f.b[0] - f.a[0], f.b[1] - f.a[1]); if (u >= 1) { b.fly = null; b.wait = 1 + Math.random() * 3; } }
      else if (!st) { b.wait -= dt; if (b.wait < 0) { b.wait = 1.2 + Math.random() * 4; if (Math.random() < 0.5) b.peck = 1; else { const a = b.ry + (Math.random() - 0.5) * 2, x = b.x + Math.sin(a) * 0.35, z = b.z + Math.cos(a) * 0.35; if (open(x, z)) { b.ry = a; b.hop = { u: 0, a: [b.x, b.z], b: [x, z] }; } } }
        if (b.hop) { const h = b.hop; h.u = Math.min(1, h.u + dt * 3.2); b.x = h.a[0] + (h.b[0] - h.a[0]) * h.u; b.z = h.a[1] + (h.b[1] - h.a[1]) * h.u; y = Math.abs(Math.sin(h.u * Math.PI * 2)) * 0.07; if (h.u >= 1) b.hop = null; }
        if (b.peck) { b.peck -= dt * 1.1; tip = Math.max(0, Math.sin((1 - b.peck) * Math.PI * 2)) * 0.9; if (b.peck <= 0) b.peck = 0; } }
      b.y = y; q.setFromEuler(new T3.Euler(tip, b.ry, 0, 'YXZ')); B.body.setMatrixAt(b.i, mA.compose(p0.set(b.x, y + 0.01, b.z), q, sc.set(1.25, 1.25, 1.25)));
      for (let s = 0; s < 2; s++) { if (!b.fly) mB.makeScale(0, 0, 0); else { wings = true; mB.makeTranslation(0, 0.13, 0).multiply(mC.makeRotationZ(Math.sin(t * 26 + b.ph) * 0.9)); if (s) mB.makeScale(-1, 1, 1).multiply(mC.makeTranslation(0, 0.13, 0)).multiply(mC.makeRotationZ(Math.sin(t * 26 + b.ph) * 0.9)); } B.wing.setMatrixAt(b.i * 2 + s, mC.multiplyMatrices(mA, mB)); }
    }
    B.wing.visible = wings; B.body.instanceMatrix.needsUpdate = B.wing.instanceMatrix.needsUpdate = true;
  }
  /* sound.js asks this before it lets a bird sing: is one close by and on screen? */
  window.CZ_BIRD = () => { if (!S || !S.birds || !S.birds.body.visible) return null; const l = S.birds.list.filter(b => b.d < 14 && !b.fly && seen(b.x, 0.2, b.z, 0.3)); return l.length ? l[Math.floor(Math.random() * l.length)] : null; };

  /* ================= leaving an area: hand back the memory its people used ================= */
  const clear0 = window.clearScene;
  window.clearScene = function () {
    const free = o => { if (o.isSkinnedMesh && o.skeleton) o.skeleton.dispose(); };
    try { if (E.root) E.root.traverse(free); if (S) for (const p of S.people) (p.kids || []).forEach(k => k.traverse(free)); } catch (e) { console.warn(e); }
    return clear0.apply(this, arguments);
  };

  /* ================= each frame ================= */
  function tick(dt) {
    if (!any() || !E.root) { S = null; return; } state(); age++; tickN++; look();
    if (age === 8) flags(); birdsTick(dt);
    if (!on()) { peopleTick(dt); for (const f of S.extras) f(E.t, dt); return; }
    if (age === 3) join(); else if (S.merged && tickN % 6 === 0) watchJoined();
    if (!S.dressed && (E.sc.name === 'assembly' ? age > 5 : S.trees.length)) { S.dressed = true; (E.sc.name === 'woods' ? woodsExtras : assemblyExtras)(); }
    treesTick(); for (const s of S.trees) placeSet(s, dt); for (const s of S.sets) placeSet(s, dt); peopleTick(dt); for (const f of S.extras) f(E.t, dt);
  }
  /* if something goes wrong, put the scene back exactly as the game built it */
  function undo() { if (!S) return;
    for (const { mesh, rec } of S.merged || []) { mesh.visible = false; rec.forEach(r => r.o.layers.set(0)); }
    for (const s of S.trees.concat(S.sets)) { if (s.far) s.far.visible = false; for (const { im, base } of s.ims) { base.forEach((m, i) => im.setMatrixAt(i, m)); im.count = s.n; im.visible = true; im.instanceMatrix.needsUpdate = true; } }
    if (S.cards) S.cards.visible = false; for (const p of S.people) { if (p.still) setFar(p, false); p.c.visible = true; } }
  let bad = 0; const t0 = E.onTickGlobal;
  E.onTickGlobal = dt => { if (t0) t0(dt); if (bad > 3) return; try { tick(dt); } catch (e) { console.warn('detail', e); if (++bad > 3) try { undo(); } catch (x) {} } };
  Object.defineProperty(window.CZ_DETAIL, 's', { get: () => S });
})();
