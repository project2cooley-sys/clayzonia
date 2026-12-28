/* ============================================================================
   Clayzonia - character designs, in every scene.
   Named people wear the design in looks_cast.js; everyone else gets a light,
   still version in the same style.
   Turn off:  localStorage.setItem('cz_newlook','0')  then reload.
   If a model file fails to load, the original figure simply stays.
   ========================================================================== */
(() => {
  'use strict';
  const SPECS = window.CZ_SPECS || {};
  let studentN = 0;
    const enabled = () => { try { return localStorage.getItem('cz_newlook') !== '0'; } catch (e) { return true; } };
  let academy = false;            // story flag for the hero's blazer (not saved)
  let hero = null, heroOpts = null;

  const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
  const calm = () => { try { return !!SET.calm; } catch (e) { return false; } };
  const lin = c => new THREE.Color(c).convertSRGBToLinear();
  const lambert = (c, skin) => new THREE.MeshLambertMaterial({ color: lin(c), skinning: !!skin });
  const partOf = o => { for (let p = o; p; p = p.parent) { const m = /_(Head|Body|Legs|Feet)/.exec(p.name || ''); if (m) return m[1]; } return null; };
  const skinned = root => { const a = []; root.traverse(o => { if (o.isSkinnedMesh) a.push(o); }); return a; };

  /* ---------- who wears what ---------- */
  const BY_CAST = { gus: 'Porter Gus', dani: 'Dani', tobias: 'Tobias', marcus: 'Marcus', rowan: 'Rowan', quill: 'Professor Quill', pell: 'Mr. Pell',
    ardent: 'Headmaster Ardent', vane: 'Provost Vane', eze: 'Professor Eze', montoya: 'Professor Montoya', hbell: 'Judge Bell', dee: 'Ms. Washington',
    tomas: 'Tomas', speaker: 'House officer (speaker)', senn: '-Senn', ithar: '-Ithar', vael: '-Vael' };
  const BY_LOOK = { conductor: 'Conductor', hesketh: 'Delegate Hesketh of Aldmere', pim: 'Pim Larkspur', sela: 'Envoy Sela Marsh', ilse: 'Ilse Varga',
    tomas: 'Tomas', quill: 'Professor Quill', ardent: 'Headmaster Ardent', vane: 'Provost Vane', crown: 'Rowan' };
  const ALIAS = { 'gus': 'Porter Gus', 'chief justice bell': 'Judge Bell', 'professor bell': 'Judge Bell', 'speaker rowan': 'Rowan', 'speaker rowan ashby': 'Rowan',
    'the vice president': 'Vice president', 'the speaker of the house': 'House officer (speaker)', 'the president pro tempore of the senate': 'President pro tempore',
    'the secretary of state': 'Secretary of state', 'the secretary of the treasury': 'Treasury secretary' };
  const STONE = { '#54110c': ['Statue of hobbes', '#aba18d'], '#143711': ['Statue of locke', '#412511'], '#0d2052': ['Statue of rousseau', '#1d1109'], '#29145a': ['Statue of montesquieu', '#dcd2bc'] };
  let byName = null;
  function nameKey(name) {
    if (!name) return null;
    if (!byName) { byName = {}; for (const k in SPECS) { byName[k.toLowerCase()] = k; byName[SPECS[k].n.toLowerCase()] = k; } Object.assign(byName, ALIAS); }
    const n = String(name).split(' · ')[0].replace(/\s*\([^)]*\)/, '').trim().toLowerCase();
    return byName[n] || null;
  }
  function keyOf(o, name) {
    if (o.cast) { const k = BY_CAST[o.cast] || (SPECS['-' + o.cast] ? '-' + o.cast : null); if (k && SPECS[k]) return k; }
    for (const k in BY_LOOK) if (LOOKS[k] === o) return BY_LOOK[k];
    if (typeof LOOK4 !== 'undefined' && name) {
      if (o === LOOK4.m2 && /Hale/.test(name)) return 'Representative Hale';
      if (o === LOOK4.s2 && /Ames/.test(name)) return 'Senator Ames';
    }
    return nameKey(name);
  }
  const light = c => { const k = new THREE.Color(c || '#000000'); return k.r * 0.3 + k.g * 0.59 + k.b * 0.11 > 0.42; };
  const shade = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
  /* a design for someone who is not on the character sheet, from the game's own colours */
  let plain = 0;
  function townsLook(o) {
    const f = o.body === 'f', top = o.coat || o.robe || o.top || o.tint || '#3b3f58', bottom = o.bottom || '#2b2b33';
    const formal = o.coat || o.robe;
    const base = f ? (formal ? 'w_Suit' : 'w_Casual') : formal ? 'm_Suit' : ['m_Casual_2', 'm_Casual_Hoodie'][String(top + (o.hair || '')).length % 2];
    const cloth = { m_Suit: { Suit: top, Tie: o.scarf || shade(top, 0.6), White: '#eeeae2', Black: '#17151c' },
      w_Suit: { Black: top, White: '#eeeae2' }, w_Casual: { White: top, Orange: bottom, Grey: '#d9d4c7' },
      m_Casual_2: { LightBrown: top, LightBlue: bottom, Red_Dark: '#2b2b30', White: '#e8e4da' },
      m_Casual_Hoodie: { Purple: top, LightBlue: bottom, White: '#e8e4da' } }[base];
    const look = { base, skin: o.skin, hair: o.hair, cloth, scarf: o.scarf };
    if (o.robe) look.gown = { color: o.robe, trim: shade(o.robe, 0.55), sleeves: true };
    if (o.hairStyle === 'bun') look.bun = true;
    if (o.hairStyle === 'locs') look.locs2 = o.hair;
    if (o.scale && o.scale < 0.8) { look.headScale = 1.18; look.h = 1.22; }
    return look;
  }
  /* uniform worn by students in the academy */
  function uniform(o) {
    const f = o.body === 'f';
    return { swap: f ? 'w_Suit' : 'm_Suit', legs: '#4a4d5a', shoes: '#231a14',
      cloth: f ? { Black: '#1f2c55', White: '#f4f1e8' } : { Suit: '#1f2c55', Tie: o.scarf || '#c9a24a', White: '#f4f1e8', Black: '#17171c' } };
  }
  function heroSpec() {
    try { return SPECS['-' + String(STATE.profile.charName).split(' ')[0].toLowerCase()] || null; } catch (e) { return null; }
  }
  /* returns { look, live }: live figures can move; the rest are a single still mesh */
  function outfitFor(o, name, scene) {
    if (o.player) {
      const f = o.body === 'f', s = heroSpec(), base = f ? 'w_Casual' : 'm_Casual_Hoodie';
      const id = { skin: (s && s.skin) || o.skin, hair: (s && s.hair) || o.hair };
      const extra = s ? { locs2: s.locs2, bun: s.bun, glasses: s.glasses, brooch: s.brooch } : {};
      const house = { scarf: o.scarf, scarf2: o.scarf2, backpack: '#7a5230', h: (s && s.h) || 1.76 };
      const civil = scene === 'train' || scene === 'station';
      if (!academy && civil) return { live: true, look: s ? { ...s, ...house, base: s.base, scarf: o.scarf } : { base, ...id, ...house,
        cloth: f ? { White: o.top, Orange: '#34496b', Grey: '#3a3a40' } : { Purple: o.top, LightBlue: '#34496b' } } };
      return { live: true, look: { base, ...id, ...extra, ...house, pin: true, ...uniform(o) } };
    }
    if (o.stone) {
      const st = STONE[o.stone]; if (!st || !SPECS[st[0]]) return null;
      const srgb = c => '#' + new THREE.Color(c).convertLinearToSRGB().getHexString();
      const s = SPECS[st[0]], body = srgb(o.stone), hair = srgb(st[1]), trim = srgb(shade(o.stone, 1.9));
      return { live: false, look: { ...s, skin: srgb(o.stoneSkin || o.stone), hair, locs2: s.locs2 && hair, beard: s.beard && hair, bow: s.bow && trim,
        cloth: { Suit: body, Tie: body, White: trim, Black: body }, gown: { color: body, trim, sleeves: true }, legs: body, shoes: body,
        h: 1.76 * (o.scale || 1) } };
    }
    if (o.mask) return { live: true, look: { base: 'm_Casual_Hoodie', skin: '#3a3a3a', hair: '#0d0d10', mask: true, h: 1.8,
      cloth: { Purple: '#0d0d10', White: '#141418', LightBlue: '#141418' }, shoes: '#0d0d10' } };
    const key = keyOf(o, name);
    if (key) {
      const s = SPECS[key], look = { ...s };
      if (o === LOOKS.crown) look.crown = '#d9b55a';
      return { key, live: true, look };
    }
    if (o.simple && o.scarf && !o.cast) {
      const f = o.body === 'f', heads = f ? ['w_Casual', 'w_Suit', 'w_Formal'] : ['m_Suit', 'm_Casual_2', 'm_Casual_Hoodie'];
      const base = heads[plain++ % heads.length];
      return { live: false, look: { base, skin: o.skin, hair: o.hair, allHair: base === 'w_Formal', scarf: o.scarf, scarf2: o.scarf2, h: 1.72, ...uniform(o) } };
    }
    return { live: !!name, look: townsLook(o) };
  }

  function paint(mesh, look) {
    const part = partOf(mesh);
    const one = m => {
      const n = (m.name || '');
      let c = null;
      if (/^skin/i.test(n)) c = new THREE.Color(look.skin || '#c68a5e').multiplyScalar(/dark/i.test(n) ? 0.85 : 1);
      // the women's heads name their eyes Brown and their eyebrows Hair_Brown: keep both darker than fair or gray hair
      else if (part === 'Head' && n === 'Brown' && /^w_/.test(look.base)) c = look.eyes || '#2a1a12';
      else if (part === 'Head' && n === 'Hair_Brown') c = look.brow || (light(look.hair) ? shade(look.hair, 0.5) : look.hair);
      else if (part === 'Head') { if (look.allHair || !/^(eye|red|black|white)/i.test(n)) c = look.hair || '#2a1c14'; }
      else if (part === 'Legs' && look.legs) c = look.legs;
      else if (part === 'Feet' && look.shoes) c = look.shoes;
      else c = look.gown && look.gown.sleeves && part === 'Body' && (n === 'Suit' || (n === 'Black' && /^w_/.test(look.base))) ? look.gown.color : look.cloth[n];
      const out = c != null ? lambert(c, true) : lambert('#ffffff', true);
      if (c == null) out.color.copy(m.color);
      out.name = n;
      return out;
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(one) : one(mesh.material);
  }

  /* Borrow body, legs and shoes from a second model, bound to the first skeleton */
  function swapParts(rig, donor) {
    const bones = {};
    rig.traverse(o => { if (o.isBone) bones[o.name] = o; });
    const parent = skinned(rig)[0].parent.parent;
    skinned(rig).filter(m => partOf(m) !== 'Head').forEach(m => m.parent.remove(m));
    skinned(donor).filter(m => partOf(m) !== 'Head').forEach(src => {
      const m = new THREE.SkinnedMesh(src.geometry, src.material);
      m.name = 'x_' + partOf(src);
      const sk = new THREE.Skeleton(src.skeleton.bones.map(b => bones[b.name]), src.skeleton.boneInverses);
      parent.add(m);
      m.bind(sk, src.bindMatrix);
    });
  }

  /* True posed bounds of skinned meshes. The model files store quantized
     (normalized integer) values, which r128's boneTransform does not decode. */
  function norm(attr) {
    const a = attr.array, k = !attr.normalized ? 1 :
      a instanceof Int8Array ? 1 / 127 : a instanceof Uint8Array ? 1 / 255 :
      a instanceof Int16Array ? 1 / 32767 : a instanceof Uint16Array ? 1 / 65535 : 1;
    return (i, j) => (j === 0 ? attr.getX(i) : j === 1 ? attr.getY(i) : j === 2 ? attr.getZ(i) : attr.getW(i)) * k;
  }
  function bounds(meshes, keep) {
    const box = new THREE.Box3(), v = V(), p = V(), sum = V(), mat = new THREE.Matrix4();
    for (const m of meshes) {
      const g = m.geometry.attributes, pos = norm(g.position), wt = norm(g.skinWeight), sk = m.skeleton;
      for (let i = 0; i < g.position.count; i += 3) {
        v.set(pos(i, 0), pos(i, 1), pos(i, 2)).applyMatrix4(m.bindMatrix);
        sum.set(0, 0, 0);
        for (let j = 0; j < 4; j++) {
          const w = wt(i, j);
          if (!w) continue;
          const b = j === 0 ? g.skinIndex.getX(i) : j === 1 ? g.skinIndex.getY(i) : j === 2 ? g.skinIndex.getZ(i) : g.skinIndex.getW(i);
          mat.multiplyMatrices(sk.bones[b].matrixWorld, sk.boneInverses[b]);
          sum.addScaledVector(p.copy(v).applyMatrix4(mat), w);
        }
        p.copy(sum).applyMatrix4(m.bindMatrixInverse).applyMatrix4(m.matrixWorld);
        if (!keep || keep(p)) box.expandByPoint(p);
      }
    }
    return box;
  }

  /* ---------- jog: transfer the game's jog clip onto the townspeople skeleton ---------- */
  const RUNS = {};
  const MAP = [['Hips', 'pelvis'], ['Abdomen', 'spine_01'], ['Torso', 'spine_02'], ['Chest', 'spine_03'], ['Neck', 'neck_01'], ['Head', 'Head']];
  for (const [t, s] of [['L', 'l'], ['R', 'r']]) MAP.push(
    ['Shoulder' + t, 'clavicle_' + s],
    ['UpperArm' + t, 'upperarm_' + s, 'LowerArm' + t, 'lowerarm_' + s],
    ['LowerArm' + t, 'lowerarm_' + s, 'Wrist' + t, 'hand_' + s],
    ['UpperLeg' + t, 'thigh_' + s, 'LowerLeg' + t, 'calf_' + s],
    ['LowerLeg' + t, 'calf_' + s, 'Foot' + t, 'foot_' + s],
    ['Foot' + t, 'foot_' + s]);

  function bakeRun(key, P) {
    if (key in RUNS) return RUNS[key];
    try {
      const clip = AS.clips.Jog_Fwd_Loop;
      const src = THREE.SkeletonUtils.clone(AS.chars.Male_Peasant), tgt = THREE.SkeletonUtils.clone(P.models[key]);
      const sb = {}, tb = {};
      src.traverse(o => { if (o.isBone) sb[o.name] = o; });
      tgt.traverse(o => { if (o.name && !o.isMesh) tb[o.name] = o; });
      src.updateMatrixWorld(true); tgt.updateMatrixWorld(true);
      const wq = o => o.getWorldQuaternion(Q()), wp = o => o.getWorldPosition(V());
      const dir = (a, b) => wp(b).sub(wp(a)).normalize();
      const rows = MAP.filter(r => tb[r[0]] && sb[r[1]]).map(r => ({
        t: tb[r[0]], s: sb[r[1]], rest: wq(tb[r[0]]), inv: wq(sb[r[1]]).invert(),
        align: r[2] ? Q().setFromUnitVectors(dir(tb[r[0]], tb[r[2]]), dir(sb[r[1]], sb[r[3]])) : Q(), q: [] }));
      const feet = ['L', 'R'].map(s => ({ f: tb['Foot' + s], k: tb['LowerLeg' + s], off: tb['LowerLeg' + s].worldToLocal(wp(tb['Foot' + s])), p: [] }));
      const body = tb.Body, bodyRest = wp(body), srcHip = wp(sb.pelvis).y, ratio = bodyRest.y / srcHip, bodyPos = [];
      const mixer = new THREE.AnimationMixer(src); mixer.clipAction(clip).play();
      const N = 32, times = [];
      for (let i = 0; i <= N; i++) {
        const t = clip.duration * i / N; times.push(t);
        mixer.setTime(i === N ? 0 : t); src.updateMatrixWorld(true);
        const p = bodyRest.clone(); p.y += (wp(sb.pelvis).y - srcHip) * ratio;
        body.position.copy(body.parent.worldToLocal(p)); bodyPos.push(body.position.x, body.position.y, body.position.z);
        body.updateMatrixWorld(true);
        for (const r of rows) {
          const world = wq(r.s).multiply(r.inv).multiply(r.align).multiply(r.rest);
          r.t.quaternion.copy(wq(r.t.parent).invert().multiply(world));
          r.t.updateMatrixWorld(true);
        }
        for (const x of feet) {
          x.f.position.copy(x.f.parent.worldToLocal(x.k.localToWorld(x.off.clone())));
          x.p.push(x.f.position.x, x.f.position.y, x.f.position.z);
          x.f.updateMatrixWorld(true);
        }
        rows.forEach(r => r.q.push(r.t.quaternion.x, r.t.quaternion.y, r.t.quaternion.z, r.t.quaternion.w));
      }
      const tracks = rows.map(r => new THREE.QuaternionKeyframeTrack(r.t.name + '.quaternion', times, r.q));
      feet.forEach(x => tracks.push(new THREE.VectorKeyframeTrack(x.f.name + '.position', times, x.p)));
      tracks.push(new THREE.VectorKeyframeTrack(body.name + '.position', times, bodyPos));
      return RUNS[key] = new THREE.AnimationClip('Run', clip.duration, tracks);
    } catch (e) { console.warn('jog transfer failed, using walk', e); return RUNS[key] = null; }
  }

  /* ---------- seated poses for the dining car ----------
     The model files have no sitting clip, so one is built from a standing clip:
     hips lowered to the bench, thighs forward, shins down, feet flat.          */
  const SITS = {};
  function bakeSit(key, P, name, hipY, height, floor) {
    const id = key + name + height;
    if (id in SITS) return SITS[id];
    try {
      const clip = P.clips[name], rig = THREE.SkeletonUtils.clone(P.models[key]);
      const b = {}; rig.traverse(o => { if (o.name && !o.isMesh) b[o.name] = o; });
      rig.updateMatrixWorld(true);
      const wq = o => o.getWorldQuaternion(Q()), wp = o => o.getWorldPosition(V());
      const legs = ['L', 'R'].map(s => ({ u: b['UpperLeg' + s], k: b['LowerLeg' + s], f: b['Foot' + s],
        off: b['LowerLeg' + s].worldToLocal(wp(b['Foot' + s])), x: s === 'L' ? 1 : -1 }));
      const body = b.Body, moved = [body, ...legs.flatMap(l => [l.u, l.k, l.f])];
      const aim = (bone, from, to, want) => {
        const q = Q().setFromUnitVectors(to.sub(from).normalize(), want.normalize()).multiply(wq(bone));
        bone.quaternion.copy(wq(bone.parent).invert().multiply(q)); bone.updateMatrixWorld(true);
      };
      const mixer = new THREE.AnimationMixer(rig); mixer.clipAction(clip).play();
      const N = 24, times = [], pos = moved.map(() => []), rot = moved.map(() => []);
      for (let i = 0; i <= N; i++) {
        times.push(clip.duration * i / N);
        mixer.setTime(i === N ? 0 : clip.duration * i / N); rig.updateMatrixWorld(true);
        const keep = moved.map(o => [o.position.clone(), o.quaternion.clone()]);
        const hip = wp(legs[0].u).y, p = wp(body); p.y += hipY - hip;
        body.position.copy(body.parent.worldToLocal(p)); body.updateMatrixWorld(true);
        for (const l of legs) {
          aim(l.u, wp(l.u), wp(l.k), V().set(l.x * 0.06, 0.02, 1));
          aim(l.k, wp(l.k), l.k.localToWorld(l.off.clone()), V().set(0, -1, 0.05));
          l.f.position.copy(l.f.parent.worldToLocal(l.k.localToWorld(l.off.clone()))); l.f.updateMatrixWorld(true);
        }
        moved.forEach((o, j) => { pos[j].push(...o.position.toArray()); rot[j].push(...o.quaternion.toArray()); });
        moved.forEach((o, j) => { o.position.copy(keep[j][0]); o.quaternion.copy(keep[j][1]); });
      }
      const names = moved.map(o => o.name);
      const tracks = clip.tracks.filter(t => !names.includes(t.name.split('.')[0]));
      moved.forEach((o, j) => tracks.push(new THREE.VectorKeyframeTrack(o.name + '.position', times, pos[j]),
        new THREE.QuaternionKeyframeTrack(o.name + '.quaternion', times, rot[j])));
      return SITS[id] = new THREE.AnimationClip('Sit' + name, clip.duration, tracks);
    } catch (e) { console.warn('seated pose failed', e); return SITS[id] = null; }
  }

  /* ---------- clothing details pinned to bones ---------- */
  function addDetails(holder, rig, look) {
    const bone = n => rig.getObjectByName(n);
    holder.updateMatrixWorld(true);
    const all = skinned(rig), head = bounds(all.filter(m => partOf(m) === 'Head')), body = bounds(all.filter(m => partOf(m) === 'Body'));
    const hc = head.getCenter(V()), bs = body.getSize(V());
    const chestY = body.min.y + bs.y * 0.7;
    // depth of the torso only, so arms and hands do not push details away from the body
    const torso = bounds(all.filter(m => partOf(m) === 'Body'), p => Math.abs(p.x) < 0.09 && Math.abs(p.y - chestY + 0.06) < 0.14);
    const front = torso.max.z, back = torso.min.z;
    const put = (b, geo, color, x, y, z, rx = 0, rz = 0) => {
      const m = new THREE.Mesh(geo, lambert(color));
      m.position.set(x, y, z); m.rotation.set(rx, 0, rz);
      holder.add(m); m.updateMatrixWorld(true);
      if (bone(b)) bone(b).attach(m);
      return m;
    };
    const B = (w, h, d) => new THREE.BoxGeometry(w, h, d), C = (r, h, r2 = r) => new THREE.CylinderGeometry(r, r2, h, 14);
    if (look.porter || look.cap) {
      const [main, peak] = look.cap || ['#5a3a20', '#1b1512'];
      // wide and deep enough to cover the model's swept-up hair
      const skull = bounds(all.filter(m => partOf(m) === 'Head'), p => p.y > head.max.y - 0.11), sc = skull.getCenter(V());
      const top = head.max.y, r = (skull.max.x - skull.min.x) * 0.53, deep = (skull.max.z - skull.min.z) * 0.53 / r;
      const oval = m => { m.updateMatrixWorld(true); return m; };
      const ring = (rt, rb, h, color, y) => { const g = C(rt, h, rb); g.scale(1, 1, deep); return oval(put('Head', g, color, sc.x, y, sc.z)); };
      ring(r * 1.03, r, 0.1, main, top - 0.02);
      ring(r * 1.02, r * 1.02, 0.028, '#c9a24a', top - 0.068);
      put('Head', B(r * 1.6, 0.018, 0.1), peak, sc.x, top - 0.088, sc.z + r * deep + 0.025, 0.2);
      for (const k of [0, 1, 2]) put('Torso', C(0.016, 0.012), '#d9b55a', 0.035, chestY - 0.06 - k * 0.085, front - 0.012, Math.PI / 2);
      put('Chest', B(0.07, 0.045, 0.012), '#d9b55a', 0.1, chestY + 0.06, front - 0.02);
    }
    if (look.buttons) for (const k of [0, 1, 2]) put('Torso', C(0.016, 0.012), '#d9b55a', 0.035, chestY - 0.06 - k * 0.085, front - 0.012, Math.PI / 2);
    const hs = head.getSize(V());
    if (look.topHat) {
      put('Head', C(hs.x * 0.62, 0.02), look.topHat, hc.x, head.max.y - 0.045, hc.z);
      put('Head', C(hs.x * 0.4, 0.2), look.topHat, hc.x, head.max.y + 0.06, hc.z);
      put('Head', C(hs.x * 0.41, 0.035), '#c9a24a', hc.x, head.max.y - 0.018, hc.z);
    }
    if (look.brooch) put('Chest', C(0.028, 0.012), '#d9b55a', 0.06, chestY + 0.06, front - 0.014, Math.PI / 2);
    if (look.glasses || look.mask) {
      // eye height and face depth, measured from the head itself
      const eyes = all.filter(m => partOf(m) === 'Head'), ey = head.min.y + hs.y * 0.42;
      const face = bounds(eyes, p => Math.abs(p.x) < 0.07 && Math.abs(p.y - ey) < 0.035);
      const fz = face.isEmpty() ? head.max.z : face.max.z;
      const eyeM = eyes.filter(m => /^(Eye|Brown)$/.test(m.material.name || '')), eb = bounds(eyeM), er = bounds(eyeM, p => p.x > 0);
      const gy = eb.isEmpty() ? ey : eb.min.y + 0.011, gx = er.isEmpty() ? 0.041 : Math.max(0.034, Math.min(0.046, (er.min.x + er.min.x + 0.026) / 2)), gz = eb.isEmpty() ? fz : eb.max.z;
      if (look.glasses) {
        for (const x of [-gx, gx]) put('Head', new THREE.TorusGeometry(0.0255, 0.0034, 6, 20), '#a9812f', x, gy, gz + 0.012);
        put('Head', B(Math.max(0.012, gx * 2 - 0.05), 0.004, 0.004), '#a9812f', 0, gy + 0.006, gz + 0.013);
      }
      if (look.mask) put('Head', B(hs.x * 0.66, 0.07, 0.03), '#050507', 0, ey, fz);
    }
    if (look.satchel) {
      const hip = body.min.y + 0.02, side = body.getCenter(V()).x + 0.21;
      put('Hips', B(0.09, 0.2, 0.24), look.satchel, side, hip, 0.02);
      put('Hips', B(0.095, 0.07, 0.245), '#4a3220', side, hip + 0.07, 0.02);
    }
    if (look.gown) {
      const G = look.gown, two = m => { m.material.side = THREE.DoubleSide; return m; };
      // waist taken from the hip bone: the body mesh's lowest point is the hands
      const top = bone('Hips').getWorldPosition(V()).y + 0.17, hem = 0.085, len = top - hem;
      const waist = bounds(all.filter(m => partOf(m) === 'Body'), p => Math.abs(p.x) < 0.165 && Math.abs(p.y - top) < 0.045);
      const zc = waist.isEmpty() ? (torso.max.z + torso.min.z) / 2 : (waist.max.z + waist.min.z) / 2;
      const rx = waist.isEmpty() ? 0.16 : (waist.max.x - waist.min.x) / 2 + 0.004, rz = waist.isEmpty() ? 0.13 : (waist.max.z - waist.min.z) / 2 + 0.006;
      // floor length, so the trousers underneath are never seen: drop them
      all.filter(m => partOf(m) === 'Legs').forEach(m => m.parent && m.parent.remove(m));
      // cloth falls from the waist over the hips, then opens into soft folds toward the hem; closed all the way round
      const flat = 0.86, gap = 0, fold = 9;
      const at = (a, k0) => {                                 // a: angle from the front, k: 0 at the waist, 1 at the hem
        const k = Math.max(0, k0);
        const hip = Math.min(1, k * 4) * (2 - Math.min(1, k * 4)), flare = 0.1 * Math.pow(k, 1.5), soft = 1 + 0.075 * Math.pow(k, 0.8) * Math.cos(a * fold);
        return V().set(Math.sin(a) * (rx + (0.222 - rx) * hip + flare) * soft, top - len * k0, zc + Math.cos(a) * (rz + (0.222 * flat - rz) * hip + flare * flat) * soft);
      };
      const cloth = (k0, k1, rows, out, tuck) => {
        const cols = 54, P = [], I = [];
        for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
          // tuck: the first row turns in toward the body, so no gap shows at the waist
          const p = at(gap + (Math.PI * 2 - gap * 2) * i / cols, k0 + (k1 - k0) * (tuck ? Math.max(0, j - 1) / (rows - 1) : j / rows)), w = tuck && !j ? 0.7 : 1 + out;
          P.push(p.x * w, p.y, zc + (p.z - zc) * w);
          if (i < cols && j < rows) { const n = j * (cols + 1) + i; I.push(n, n + cols + 1, n + 1, n + 1, n + cols + 1, n + cols + 2); }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
        return g;
      };
      two(put('Hips', cloth(0, 1, 9, 0), G.color, 0, 0, 0));
      two(put('Hips', cloth(0.965, 1, 1, 0.012), G.trim, 0, 0, 0));
      for (const side of [-1, 1]) {
        const line = []; for (let k = 0; k <= 8; k++) { const p = at(side * 0.075, k / 8); p.z += 0.004; line.push(p); }
        put('Hips', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 14, 0.0075, 5), G.trim, 0, 0, 0);
        if (!look.twin && !look.scarf) put('Chest', B(0.018, 0.25, 0.008), G.trim, side * 0.085, chestY - 0.05, front - 0.002, 0, -side * 0.14);
      }
      // a narrow sash in place of the wide belt
      two(put('Hips', cloth(-0.012, 0.045, 3, 0.03, true), G.trim, 0, 0, 0));
      if (G.collar) {
        const c = new THREE.CylinderGeometry(0.11, 0.085, 0.085, 20, 1, true, Math.PI * 0.3, Math.PI * 1.4);
        two(put('Neck', c, G.color, 0, head.min.y + 0.045, -0.005));
      }
      // wide sleeves, fitted along each arm bone
      if (G.sleeves) for (const s of ['L', 'R']) {
        const pos = n => bone(n + s).getWorldPosition(V());
        const tube = (name, from, to, a, b, color) => {
          const d = to.clone().sub(from), g = new THREE.CylinderGeometry(a, b, d.length() * 1.06, 14, 1, true);
          const m = new THREE.Mesh(g, lambert(color));
          m.material.side = THREE.DoubleSide;
          m.position.copy(from).addScaledVector(d, 0.5);
          m.quaternion.setFromUnitVectors(V().set(0, -1, 0), d.normalize());
          holder.add(m); m.updateMatrixWorld(true); bone(name + s).attach(m);
        };
        const sh = pos('UpperArm'), el = pos('LowerArm'), wr = pos('Wrist');
        const cuff = el.clone().lerp(wr, 0.86), trim = el.clone().lerp(wr, 0.79);
        // rounded shoulder and elbow join the two halves, so the sleeve reads as one piece of cloth
        const joint = (name, p, rad) => { const m = put('Chest', new THREE.SphereGeometry(rad, 12, 8), G.color, p.x, p.y, p.z); bone(name + s).attach(m); };
        joint('UpperArm', sh, 0.066); joint('LowerArm', el, 0.0655);
        tube('UpperArm', sh, el, 0.066, 0.064, G.color);
        tube('LowerArm', el, cuff, 0.064, 0.088, G.color);
        tube('LowerArm', trim, cuff, 0.0865, 0.0895, G.trim);
      }
    }
    if (look.scarf) {
      const neck = Math.min(head.min.y + 0.035, body.max.y - 0.01);
      const loop = new THREE.TorusGeometry(0.086, 0.026, 8, 22);
      loop.scale(1, 0.9, 1.25);
      put('Neck', loop, look.scarf, 0, neck + 0.004, 0.014, Math.PI / 2 + 0.06);
      // thin cloth ends that lie on the chest and widen a little toward a slanted hem
      const chest = all.filter(m => partOf(m) === 'Body');
      const end = (x, w, h0, h1, lift, color) => {
        const rows = 7, P = [], I = []; let z = 0;
        for (let j = 0; j <= rows; j++) {
          const k = h0 + (h1 - h0) * j / rows, y = neck + 0.002 - k, near = bounds(chest, p => Math.abs(p.x - x) < 0.05 && Math.abs(p.y - y) < 0.05);
          const zz = near.isEmpty() ? front : near.max.z; z = j ? Math.max(zz, z - 0.012) : Math.max(zz, 0.108);
          const half = w * (0.36 + 0.5 * k / 0.3), lean = x * 0.12 * k / 0.3;
          for (const c of [-1, 0, 1]) P.push(x + lean + c * half, y - (j === rows ? c * Math.sign(x) * 0.012 : 0), z + lift + (c ? 0 : 0.006));
          if (j < rows) for (const c of [0, 1]) { const n = j * 3 + c; I.push(n, n + 3, n + 1, n + 1, n + 3, n + 4); }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
        put('Chest', g, color, 0, 0, 0).material.side = THREE.DoubleSide;
      };
      const tip = new THREE.Color(look.scarf2 || look.scarf).multiplyScalar(look.scarf2 ? 1 : 0.78).getStyle();
      for (const [x, h] of look.twin ? [[-0.05, 0.36], [0.05, 0.36]] : [[0.055, 0.27], [0.012, 0.19]]) {
        end(x, look.twin ? 0.04 : 0.052, 0, h, 0.012, look.scarf);
        end(x, look.twin ? 0.04 : 0.052, h - 0.03, h, 0.015, tip);
      }
    }
    if (look.locs) for (let i = 0; i <= 17; i++) {
      // long thin locs around the sides and back, leaving the face clear
      const a = Math.PI * (i / 17 * 1.1 - 0.05), len = 0.23 + ((i * 7) % 5) * 0.014, grey = ['#8f8f99', '#b4b4bd', '#a2a2ac'][i % 3];
      const out = V().set(Math.cos(a), 0, -Math.sin(a));
      const from = V().set(hc.x + out.x * hs.x * 0.46, hc.y + 0.08, hc.z + out.z * hs.z * 0.44);
      const to = from.clone().addScaledVector(out, 0.035); to.y -= len;
      const d = to.clone().sub(from), m = put('Head', new THREE.CylinderGeometry(0.012, 0.009, d.length(), 6), grey,
        (from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2);
      const q = new THREE.Quaternion().setFromUnitVectors(V().set(0, -1, 0), d.normalize()), head0 = m.parent.getWorldQuaternion(new THREE.Quaternion());
      m.quaternion.copy(head0.invert().multiply(q));
      put('Head', new THREE.SphereGeometry(0.0115, 6, 4), '#d9a92e', to.x, to.y + 0.02, to.z).scale.y = i % 4 ? 0.7 : 1.3;
    }
    if (look.backpack) {
      const soft = (w, h, d, r = 0.05) => {
        const sh = new THREE.Shape(), x = w / 2, y = h / 2;
        sh.moveTo(-x + r, -y); sh.lineTo(x - r, -y); sh.quadraticCurveTo(x, -y, x, -y + r); sh.lineTo(x, y - r);
        sh.quadraticCurveTo(x, y, x - r, y); sh.lineTo(-x + r, y); sh.quadraticCurveTo(-x, y, -x, y - r);
        sh.lineTo(-x, -y + r); sh.quadraticCurveTo(-x, -y, -x + r, -y);
        const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.018, bevelSegments: 2, curveSegments: 4 });
        g.translate(0, 0, -d / 2);
        return g;
      };
      const y = chestY - 0.13, z = back - 0.065, dark = lin(look.backpack).multiplyScalar(0.55).convertLinearToSRGB().getStyle();
      put('Torso', soft(0.23, 0.29, 0.08, 0.075), look.backpack, 0, y, z);
      put('Torso', soft(0.15, 0.1, 0.035, 0.03), dark, 0, y - 0.065, z - 0.065);
      // shoulder straps: follow the measured front, top and back of the body
      for (const x of [-0.085, 0.085]) {
        const near = p => Math.abs(p.x - x) < 0.035;
        const at = h => bounds(all.filter(m => partOf(m) === 'Body'), p => near(p) && Math.abs(p.y - h) < 0.045);
        const top = bounds(all.filter(m => partOf(m) === 'Body'), near).max.y;
        const pts = [];
        const low = at(chestY - 0.17), mid = at(chestY), high = at(chestY + 0.09);
        if ([low, mid, high].some(q => q.isEmpty())) continue;
        pts.push(new THREE.Vector3(x * 1.25, chestY - 0.17, low.max.z - 0.004), new THREE.Vector3(x, chestY, mid.max.z + 0.006),
          new THREE.Vector3(x, chestY + 0.09, high.max.z + 0.006), new THREE.Vector3(x, top + 0.006, (high.max.z + high.min.z) / 2),
          new THREE.Vector3(x, chestY + 0.07, high.min.z - 0.008), new THREE.Vector3(x, y + 0.08, z + 0.03));
        put('Chest', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.013, 5), dark, 0, 0, 0);
      }
    }
  }

  /* ---------- hair, hoods and finishing touches ---------- */
  function extras(holder, rig, look) {
    holder.updateMatrixWorld(true);
    const all = skinned(rig), head = bounds(all.filter(m => partOf(m) === 'Head')), body = bounds(all.filter(m => partOf(m) === 'Body'));
    const hc = head.getCenter(V()), hs = head.getSize(V()), R = hs.x * 0.5, chin = head.min.y;
    const put = (b, geo, color, x, y, z, rx = 0, rz = 0) => {
      const m = new THREE.Mesh(geo, lambert(color)); m.material.side = THREE.DoubleSide; m.position.set(x, y, z); m.rotation.set(rx, 0, rz);
      holder.add(m); m.updateMatrixWorld(true); const bn = rig.getObjectByName(b); if (bn) bn.attach(m); return m;
    };
    const Sp = (r, a, b, c, d) => new THREE.SphereGeometry(r, 12, 10, a, b, c, d);
    if (look.afro) { const m = put('Head', Sp(R * 1.16), look.hair, hc.x, head.max.y - R * 0.62, hc.z - R * 0.42); m.scale.set(1.08, 1, 0.92); }
    if (look.bun) put('Head', Sp(R * 0.45), look.hair, hc.x, head.max.y - 0.07, head.min.z + 0.03);
    if (look.pony) { const m = put('Head', Sp(R * 0.38), look.hair, hc.x, hc.y - 0.05, head.min.z - 0.01); m.scale.y = 2; }
    if (look.wrap) { const m = put('Head', Sp(R * 1.04, 0, Math.PI * 2, 0, Math.PI * 0.42), look.wrap, hc.x, head.max.y - R * 0.93, hc.z - 0.015); m.rotation.x = -0.28; put('Head', Sp(R * 0.42), look.wrap, hc.x, head.max.y - 0.01, hc.z - 0.07); }
    if (look.beard) put('Head', Sp(0.052, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), look.beard, hc.x, chin + hs.y * 0.25, head.max.z - 0.065);
    if (look.locs2) for (let i = 0; i <= 14; i++) { const a = Math.PI * (i / 14 * 1.1 - 0.05); put('Head', new THREE.CylinderGeometry(0.014, 0.011, 0.24, 6), look.locs2, hc.x + Math.cos(a) * hs.x * 0.47, hc.y - 0.05, hc.z - Math.sin(a) * hs.z * 0.45); }
    const front = bounds(all.filter(m => partOf(m) === 'Body'), p => Math.abs(p.x) < 0.09 && Math.abs(p.y - (body.min.y + (body.max.y - body.min.y) * 0.7)) < 0.14).max.z;
    if (look.bow) for (const x of [-1, 1]) put('Chest', new THREE.ConeGeometry(0.03, 0.06, 4), look.bow, x * 0.03, Math.min(chin, body.max.y) - 0.02, front + 0.012, 0, x * Math.PI / 2);
    if (look.apron) { const hy = rig.getObjectByName('Hips').getWorldPosition(V()).y; put('Hips', new THREE.BoxGeometry(0.26, 0.42, 0.012), look.apron, 0, hy - 0.13, front + 0.025); }
    if (look.lapel) put('Chest', new THREE.CylinderGeometry(0.011, 0.011, 0.006, 12), look.lapel, 0.075, body.min.y + (body.max.y - body.min.y) * 0.8, front + 0.002, Math.PI / 2);
    if (look.square) put('Chest', new THREE.BoxGeometry(0.036, 0.018, 0.006), look.square, 0.088, body.min.y + (body.max.y - body.min.y) * 0.77, front - 0.002, 0, 0.12);
    if (look.badge) { const y0 = body.max.y - 0.03, y1 = body.min.y + (body.max.y - body.min.y) * 0.62;
      for (const x of [-1, 1]) put('Chest', new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V().set(x * 0.07, y0, front - 0.06), V().set(x * 0.05, (y0 + y1) / 2 + 0.03, front + 0.004), V().set(0, y1, front + 0.012)]), 8, 0.0045, 4), look.badge, 0, 0, 0);
      put('Chest', new THREE.BoxGeometry(0.052, 0.07, 0.006), '#f4f1e8', 0, y1 - 0.035, front + 0.014); put('Chest', new THREE.BoxGeometry(0.052, 0.018, 0.008), look.badge, 0, y1 - 0.01, front + 0.014); }
    if (look.pearls) { const m = put('Chest', new THREE.TorusGeometry(0.074, 0.0085, 6, 26), look.pearls, 0, body.max.y - 0.018, 0.046); m.rotation.x = Math.PI / 2 + 0.3; }
    if (look.streak) put('Head', Sp(R * 0.5), look.streak, hc.x, head.max.y - 0.045, head.min.z + 0.01);
    if (look.headphones) { put('Head', new THREE.TorusGeometry(R * 0.98, 0.012, 6, 20, Math.PI), '#222228', hc.x, hc.y + 0.02, hc.z - 0.01); for (const x of [-1, 1]) put('Head', Sp(0.04), '#222228', hc.x + x * R * 0.96, hc.y, hc.z - 0.01); }
    if (look.hoodDown) { const m = put('Neck', Sp(0.11), look.hoodDown, 0, chin, head.min.z + 0.02); m.scale.set(1.2, 0.7, 0.8); }
    if (look.hoodUp) { put('Head', Sp(R * 1.4, Math.PI * 0.8, Math.PI * 1.4, 0, Math.PI * 0.82), look.hoodUp, hc.x, hc.y, hc.z); for (const x of [-0.04, 0.04]) { const e = put('Head', Sp(0.016), look.glow, x, hc.y, head.max.z + 0.005); e.material.emissive = lin(look.glow); } }
    if (look.crown) { put('Head', new THREE.CylinderGeometry(R * 0.66, R * 0.6, 0.06, 12, 1, true), look.crown, hc.x, head.max.y + 0.01, hc.z); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; put('Head', new THREE.ConeGeometry(0.018, 0.05, 4), look.crown, hc.x + Math.cos(a) * R * 0.64, head.max.y + 0.06, hc.z + Math.sin(a) * R * 0.64); } }
  }

  /* ---------- background students: posed once, then one plain mesh each ----------
     No skeleton or animation at run time, so a full hall stays cheap.          */
  let flat = null;
  window.CZ_FREEZE = freeze;            // detail.js uses it for background people
  function freeze(holder) {
    holder.updateMatrixWorld(true);
    const P = [], N = [], C = [], v = V(), n = V(), p = V(), q = V(), s = V(), t = V(), mat = new THREE.Matrix4(), nm = new THREE.Matrix3();
    holder.traverse(m => {
      if (!m.isMesh) return;
      const g = m.geometry, mats = Array.isArray(m.material) ? m.material : [m.material];
      const pos = norm(g.attributes.position), nor = norm(g.attributes.normal);
      const wt = m.isSkinnedMesh ? norm(g.attributes.skinWeight) : null, sk = m.skeleton;
      const count = g.index ? g.index.count : g.attributes.position.count;
      const groups = Array.isArray(m.material) ? g.groups : [{ start: 0, count, materialIndex: 0 }];
      nm.getNormalMatrix(m.matrixWorld);
      for (const gr of groups) {
        const col = mats[gr.materialIndex].color;
        for (let k = gr.start; k < Math.min(count, gr.start + gr.count); k++) {
          const i = g.index ? g.index.getX(k) : k;
          v.set(pos(i, 0), pos(i, 1), pos(i, 2)); n.set(nor(i, 0), nor(i, 1), nor(i, 2));
          if (wt) {
            v.applyMatrix4(m.bindMatrix); t.copy(v).add(n);
            s.set(0, 0, 0); q.set(0, 0, 0);
            for (let j = 0; j < 4; j++) {
              const w = wt(i, j);
              if (!w) continue;
              const si = g.attributes.skinIndex, b = j === 0 ? si.getX(i) : j === 1 ? si.getY(i) : j === 2 ? si.getZ(i) : si.getW(i);
              mat.multiplyMatrices(sk.bones[b].matrixWorld, sk.boneInverses[b]);
              s.addScaledVector(p.copy(v).applyMatrix4(mat), w); q.addScaledVector(p.copy(t).applyMatrix4(mat), w);
            }
            v.copy(s).applyMatrix4(m.bindMatrixInverse); n.copy(q).applyMatrix4(m.bindMatrixInverse).sub(v).normalize();
          }
          v.applyMatrix4(m.matrixWorld); n.applyMatrix3(nm).normalize();
          P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); C.push(col.r, col.g, col.b);
        }
      }
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    geo.computeBoundingSphere();
    flat = flat || new THREE.MeshLambertMaterial({ vertexColors: true });
    return new THREE.Mesh(geo, flat);
  }

  /* ---------- swap the new rig into the existing character object ---------- */
  const STILL = new Map();        // finished still figures, shared by look-alikes
  const shown = c => c.userData.czRig || c.userData.czStill;
  function dress(c, o) {
    peopleLoad().then(P => {
      if (!P || !c.czChar) return;
      // decided here, after the game has had the chance to name the figure
      const made = outfitFor(o, c.czName, c.czScene);
      if (!made) return;
      const look = made.look;
      if (!P.models[look.base] || (look.swap && !P.models[look.swap])) return;
      const seated = !!(c.userData.seated || o.sit);
      const sig = JSON.stringify(look) + seated + made.live;
      if (c.czSig === sig) return;
      const height = look.h || 1.76;
      let still = !made.live && STILL.get(sig), built = null;
      if (!still) {
        built = build(P, o, look, height, seated, made.live);
        if (!built) return;                                   // keep the original figure
        still = built.still;
        if (!made.live) STILL.set(sig, still);
      }
      place(c, o, sig, made.live ? built : null, still, seated);
    }).catch(e => console.warn('character design failed', e));
  }

  function build(P, o, look, height, seated, live) {
    const rig = THREE.SkeletonUtils.clone(P.models[look.base]);
    if (look.balding) look.allHair = false;
    if (look.swap) swapParts(rig, P.models[look.swap]);
    const holder = new THREE.Group();
    holder.add(rig);
    skinned(rig).forEach(m => { m.frustumCulled = false; paint(m, look); });
    holder.updateMatrixWorld(true);
    const bb = bounds(skinned(rig));
    const scale = height / Math.max(0.1, bb.max.y - bb.min.y);
    addDetails(holder, rig, look);
    extras(holder, rig, look);

    const mixer = new THREE.AnimationMixer(rig), acts = {};
    if (!seated) for (const n of ['Idle', 'Walk', 'Wave', 'Interact']) if (P.clips[n]) acts[n] = mixer.clipAction(P.clips[n]);
    // stand the soles on the floor, measured in the pose the player actually sees
    if (acts.Idle) { acts.Idle.play(); mixer.update(0); holder.updateMatrixWorld(true); }
    const floor = bounds(skinned(rig).filter(m => partOf(m) === 'Feet')).min.y;
    if (acts.Idle) acts.Idle.stop();
    if (seated) {
      // hip joint just above the bench cushion (0.46 high), whatever the figure's size
      const feet = P.clips.Idle && mixer.clipAction(P.clips.Idle).play();
      mixer.update(0); holder.updateMatrixWorld(true);
      const low = bounds(skinned(rig).filter(m => partOf(m) === 'Feet')).min.y;
      if (feet) feet.stop();
      const hipY = 0.57 / scale + low;
      const body = look.swap || look.base;
      const idle = bakeSit(body, P, 'Idle', hipY, height, low), talk = live ? bakeSit(body, P, 'Interact', hipY, height, low) : null;
      if (!idle) return null;
      // a child gets a slightly larger head, so the clip must not reset its size
      const fit = k => { if (!look.headScale) return k; const n = k.clone(); n.tracks = n.tracks.filter(t => t.name !== 'Head.scale'); return n; };
      acts.Idle = mixer.clipAction(fit(idle));
      if (talk) acts.Interact = acts.Wave = mixer.clipAction(fit(talk));
      holder.position.y = -low * scale;
    } else holder.position.y = -floor * scale;
    if (look.headScale) rig.getObjectByName('Head').scale.multiplyScalar(look.headScale);
    holder.scale.setScalar(scale);
    if (o.player || o.mask) { const run = bakeRun(look.base, P); if (run) acts.Run = mixer.clipAction(run); }

    const z = { acts, mixer, cur: null, once: 0, holder, player: !!o.player };
    play(z, 'Idle', 0);
    mixer.update(Math.random() * 2);
    z.still = freeze(holder);           // one mesh, one draw call: shown when the player is not close
    return z;
  }

  function place(c, o, sig, z, still, seated) {
    const old = c.userData, shadow = old.__czShadow;
    // remove the old figure only; anything the game added to it since (a marker, a prop) stays
    (c.czOrig || []).forEach(k => { if (k !== shadow && k.parent === c) c.remove(k); });
    if (old.model) { c.scale.setScalar(1); if (seated) c.position.y = 0; }
    const mesh = new THREE.Mesh(still.geometry, still.material);
    const parts = z ? [z.holder, mesh] : [mesh];
    parts.forEach(k => c.add(k));
    c.czOrig = parts; c.czSig = sig;
    const { it, cx, cz, top, head } = old;   // keep what the game itself stores on the figure
    const keep = { it, cx, cz, top, head, __czShadow: shadow, legs: [], arms: [] };
    if (!z) { c.userData = { ...keep, seated: true, czStill: true }; return; }
    z.mesh = mesh; z.holder.visible = z.player; mesh.visible = !z.player;
    c.userData = { ...keep, seated, czRig: z, phase: Math.random() * 6 };
    if (!E.animChars) E.animChars = [];
    if (!E.animChars.includes(c)) E.animChars.push(c);
  }

  function play(z, name, fade = 0.18) {
    if (z.cur === name || !z.acts[name]) return;
    const next = z.acts[name], prev = z.acts[z.cur];
    next.reset().setEffectiveWeight(1).play();
    if (prev) { if (fade) next.crossFadeFrom(prev, fade, false); else prev.stop(); }
    z.cur = name;
  }

  /* Only people close to the player (or the story camera) are animated. */
  const here = V();
  function near(c) {
    c.getWorldPosition(here);
    const R = SET.gfx === 'low' ? 5 : 9, d = p => Math.hypot(p.x - here.x, p.z - here.z);
    return (E.pos && d(E.pos) < R) || (E.cine && E.cam && d(E.cam.position) < R);
  }

  function animate(c, speed, dt) {
    const u = c.userData, z = u.czRig;
    u.frame = E.frame;
    const g = c.czChar && c.czChar.gesture;
    const live = z.player || speed > 0.2 || !!g || z.once > 0 || near(c);
    z.holder.visible = live; z.mesh.visible = !live;
    if (!live) return;
    if (g) {
      c.czChar.gesture = null;
      if (z.acts[g] && speed < 0.2) { z.cur = null; z.acts[g].setLoop(THREE.LoopOnce); play(z, g); z.once = z.acts[g].getClip().duration; }
    }
    z.once = Math.max(0, z.once - dt);
    const want = speed > 2.6 && z.acts.Run ? 'Run' : speed > 0.2 ? 'Walk' : 'Idle';
    if (want !== 'Idle') z.once = 0;
    if (!z.once) play(z, want);
    if (z.acts.Walk) z.acts.Walk.timeScale = Math.min(2.2, Math.max(0.8, speed / 1.5));
    if (z.acts.Run) z.acts.Run.timeScale = Math.min(1.5, Math.max(0.75, speed / 4));
    z.mixer.update(dt);
  }

  /* ---------- hooks ---------- */
  const make0 = window.makeChar, char0 = window.animChar, model0 = window.animModel, inter0 = window.interact, seat0 = window.seatChar;
  window.makeChar = function (o) {
    const c = make0.apply(this, arguments);
    try {
      if (o && o.player) plain = 0;
      if (enabled() && o && !o.proc && !drawing && E.sc) {
        c.czChar = { gesture: null }; c.czO = o; c.czScene = E.sc.name; c.czOrig = c.children.slice();
        if (o.player) { hero = c; heroOpts = o; }
        dress(c, o);
      }
    } catch (e) { console.warn(e); }
    return c;
  };
  window.seatChar = function (c) {
    if (c.czSig) { c.userData.seated = true; dress(c, c.czO); c.rotation.y = arguments[1]; return; }
    const r = seat0.apply(this, arguments);
    if (c.czChar) c.czOrig = c.children.slice();
    return r;
  };
  window.animChar = function (c, speed, dt) { if (c.userData.czRig) return animate(c, speed, dt); if (c.userData.czStill) return; return char0.apply(this, arguments); };
  window.animModel = function (c, speed, dt) { if (c.userData.czRig) return animate(c, speed, dt); if (c.userData.czStill) return; return model0.apply(this, arguments); };
  window.interact = function (o) {
    const who = o && o.obj;
    if (who && who.czChar) {
      if (o.name) { who.czName = o.name; if (shown(who)) dress(who, who.czO); }
      if (typeof o.act === 'function') {
        const act = o.act, g = o.name === 'Porter Gus' ? 'Wave' : 'Interact';
        o.act = function () { if (!calm()) who.czChar.gesture = g; return act.apply(this, arguments); };
      }
    }
    return inter0.apply(this, arguments);
  };

  /* Character-select portraits: show the old ones at once, then redraw them with the new designs. */
  const portraits0 = window.makePortraits;
  let drawing = false, redrawn = false;
  window.makePortraits = function () {
    drawing = true;
    let pics;
    try { pics = portraits0.apply(this, arguments); } finally { drawing = false; }
    if (enabled() && !redrawn && pics[0]) { redrawn = true; redraw(pics).catch(e => console.warn('portraits', e)); }
    return pics;
  };
  async function redraw(pics) {
    const P = await peopleLoad();
    if (!P) return;
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.setSize(180, 200); r.outputEncoding = THREE.sRGBEncoding;
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#fff4e4', '#5a6070', 1.0));
    const sun = new THREE.DirectionalLight('#ffffff', 0.6); sun.position.set(1.5, 3, 4); sc.add(sun);
    const cam = new THREE.PerspectiveCamera(26, 180 / 200, 0.1, 20);
    CHARACTERS.forEach((ch, i) => {
      const spec = SPECS['-' + ch.name.split(' ')[0].toLowerCase()];
      if (!spec || !P.models[spec.base]) return;
      const z = build(P, {}, { ...spec }, spec.h, false, false);
      z.still.rotation.y = 0.25; sc.add(z.still);
      cam.position.set(0, spec.h * 0.93, 1.55); cam.lookAt(0, spec.h * 0.86, 0);
      r.render(sc, cam);
      const url = r.domElement.toDataURL('image/png'), old = pics[i];
      sc.remove(z.still); z.still.geometry.dispose();
      pics[i] = url;                       // the game keeps this same list
      document.querySelectorAll('img').forEach(im => { if (im.src === old) im.src = url; });
    });
    r.dispose(); try { r.forceContextLoss(); } catch (e) {}
  }

  window.CZ_STORY = function (flag) {
    if (flag === 'arrive') academy = false;
    if (flag === 'academy' && !academy) {
      academy = true;
      if (hero && heroOpts && hero.parent) dress(hero, heroOpts);
    }
  };
})();
