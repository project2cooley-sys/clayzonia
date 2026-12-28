/* ============================================================================
   Clayzonia - story outfits: Union Station, the train and the Great Hall.
   The hero, the station trio and everyone in the dining car use the modern
   townspeople models.
   Turn off:  localStorage.setItem('cz_newlook','0')  then reload.
   If a model file fails to load, the original figure simply stays.
   ========================================================================== */
(() => {
  'use strict';
  const SCENES = /^(station|train|greathall)$/;
  let studentN = 0;
  const HEIGHT = { gus: 1.86, conductor: 1.82, hesketh: 1.68, pim: 1.8, sela: 1.72, ilse: 1.68, tomas: 1.22, quill: 1.8, masked: 1.8, ardent: 1.86, vane: 1.78, student: 1.72 };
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
  function whoIs(o) {
    if (o.player) return 'hero';
    if (E.sc.name === 'station') return /^(gus|dani|tobias)$/.test(o.cast) ? o.cast : null;
    if (E.sc.name === 'greathall' && o.simple && !o.cast) return 'student';
    return Object.keys(HEIGHT).find(k => LOOKS[k] === o) || null;   // named cast
  }
  function outfitFor(o, who) {
    if (o.player) {
      const f = o.body === 'f', base = f ? 'w_Casual' : 'm_Casual_Hoodie';
      const id = { skin: o.skin, hair: o.hair };
      const house = { scarf: o.scarf, scarf2: o.scarf2 };
      if (!academy && E.sc.name !== 'greathall') return { base, ...id, ...house, backpack: '#7a5230',
        cloth: f ? { White: o.top, Orange: '#34496b', Grey: '#3a3a40' } : { Purple: o.top, LightBlue: '#34496b' } };
      return { base, ...id, ...house, backpack: '#7a5230', pin: true, swap: f ? 'w_Suit' : 'm_Suit',
        cloth: f ? { Black: '#1f2c55', White: '#f4f1e8' } : { Suit: '#1f2c55', Tie: o.scarf || '#c9a24a', White: '#f4f1e8', Black: '#17171c' },
        legs: '#4a4d5a', shoes: '#231a14' };
    }
    if (o.cast === 'gus') return { base: 'm_Suit', skin: o.skin, hair: '#4a4540', porter: true,
      cloth: { Suit: '#6b4526', Tie: '#1d2a44', White: '#efe6d2', Black: '#1b1512' } };
    if (o.cast === 'dani') return { base: 'w_Casual', skin: o.skin, hair: o.hair, backpack: '#8a3b32',
      cloth: { White: '#2c4a7a', Orange: '#3d3f48', Grey: '#d9d4c7' } };
    if (o.cast === 'tobias') return { base: 'm_Casual_2', skin: o.skin, hair: o.hair, backpack: '#2f5d50',
      cloth: { LightBrown: '#6d2f3a', LightBlue: '#3b4a63', Red_Dark: '#2b2b30', White: '#e8e4da' } };
    const id = { skin: o.skin, hair: o.hair };
    if (who === 'student') {
      const f = o.body === 'f', heads = f ? ['w_Casual', 'w_Suit', 'w_Formal'] : ['m_Suit', 'm_Casual_2', 'm_Casual_Hoodie'];
      const base = heads[studentN++ % heads.length];
      return { base, swap: f ? 'w_Suit' : 'm_Suit', ...id, allHair: base === 'w_Formal', frozen: true, scarf: o.scarf, scarf2: o.scarf2,
        cloth: f ? { Black: '#1f2c55', White: '#f4f1e8' } : { Suit: '#1f2c55', Tie: o.scarf, White: '#f4f1e8', Black: '#17171c' },
        legs: '#4a4d5a', shoes: '#231a14' };
    }
    if (who === 'ardent') return { base: 'm_Suit', ...id, locs: true, gown: { color: '#3a3858', trim: '#d9a92e', sleeves: true }, scarf: '#d9a92e', twin: true,
      cloth: { Suit: '#2b2a3a', Tie: '#d9a92e', White: '#e8e4da', Black: '#17151c' } };
    if (who === 'vane') return { base: 'w_Suit', ...id, pin: '#e76f51', gown: { color: '#2f2136', trim: '#6e4a7e', collar: true }, scarf: '#5a3f68',
      cloth: { Black: '#1c1c22', White: '#cfc8d2' } };
    if (who === 'conductor') return { base: 'm_Suit', ...id, hair: '#7d7d7d', cap: ['#1d2a44', '#141c30'], buttons: true,
      cloth: { Suit: '#1d2a44', Tie: '#9e1b32', White: '#efe6d2', Black: '#121318' } };
    if (who === 'hesketh') return { base: 'w_Formal', ...id, allHair: true, brooch: true,
      cloth: { Red: '#5b2a6e', LimeGreen: '#5b2a6e', Brown: '#3a1b47', Gold: '#d9b55a' } };
    if (who === 'pim') return { base: 'm_Suit', ...id, topHat: '#3a2a1a',
      cloth: { Suit: '#3f6a3a', Tie: '#c98a2e', White: '#e9d9b0', Black: '#2a1f17' } };
    if (who === 'sela') return { base: 'w_Suit', ...id, pin: true,
      cloth: { Black: '#22325e', White: '#e8e4da' } };
    if (who === 'ilse') return { base: 'w_Casual', ...id,
      cloth: { White: '#666a72', Orange: '#45474f', Grey: '#3a3c43' } };
    if (who === 'tomas') return { base: 'm_Casual_2', ...id, headScale: 1.18,
      cloth: { LightBrown: '#6b6e74', LightBlue: '#3f434c', Red_Dark: '#2b2b30', White: '#d8d5cc' } };
    if (who === 'quill') return { base: 'm_Suit', ...id, glasses: true, satchel: '#6b4a2e', gown: { color: '#6a533d', trim: '#3f2f21', sleeves: true },
      cloth: { Suit: '#5a4a3a', Tie: '#2f4a3a', White: '#e8e4da', Black: '#211a14' } };
    if (who === 'masked') return { base: 'm_Casual_Hoodie', skin: '#3a3a3a', hair: '#0d0d10', mask: true,
      cloth: { Purple: '#0d0d10', White: '#141418', LightBlue: '#141418' }, shoes: '#0d0d10' };
    return null;
  }

  function paint(mesh, look) {
    const part = partOf(mesh);
    const one = m => {
      const n = (m.name || '');
      let c = null;
      if (/^skin/i.test(n)) c = new THREE.Color(look.skin || '#c68a5e').multiplyScalar(/dark/i.test(n) ? 0.85 : 1);
      else if (part === 'Head') { if (look.allHair || !/^(eye|red|black|white)/i.test(n)) c = look.hair || '#2a1c14'; }
      else if (part === 'Legs' && look.legs) c = look.legs;
      else if (part === 'Feet' && look.shoes) c = look.shoes;
      else c = look.cloth[n];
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
      if (look.glasses) {
        for (const x of [-0.047, 0.047]) put('Head', new THREE.TorusGeometry(0.032, 0.006, 6, 18), '#c9a24a', x, ey, fz + 0.012);
        put('Head', B(0.03, 0.006, 0.006), '#c9a24a', 0, ey + 0.008, fz + 0.012);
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
      const top = bone('Hips').getWorldPosition(V()).y + 0.1, hem = 0.1, len = top - hem, zc = (torso.max.z + torso.min.z) / 2;
      // full-length skirt, open at the front, with trimmed edges and hem
      const gap = Math.PI * 0.05, r0 = 0.195, r1 = 0.32, flat = 0.86;
      // floor length, so the trousers underneath are never seen: drop them
      all.filter(m => partOf(m) === 'Legs').forEach(m => m.parent && m.parent.remove(m));
      const skirt = new THREE.CylinderGeometry(r0, r1, len, 24, 4, true, gap, Math.PI * 2 - gap * 2);
      skirt.scale(1, 1, flat);
      two(put('Hips', skirt, G.color, 0, hem + len / 2, zc));
      const band = new THREE.CylinderGeometry(r1 - 0.004, r1 + 0.008, 0.045, 24, 1, true, gap, Math.PI * 2 - gap * 2);
      band.scale(1, 1, flat);
      two(put('Hips', band, G.trim, 0, hem + 0.022, zc));
      for (const side of [-1, 1]) {
        const at = (r, y) => V().set(side * Math.sin(gap) * r, y, zc + Math.cos(gap) * r * flat);
        const edge = new THREE.TubeGeometry(new THREE.LineCurve3(at(r0, top), at(r1, hem)), 4, 0.014, 6);
        put('Hips', edge, G.trim, 0, 0, 0);
        if (!look.twin) put('Chest', B(0.03, 0.27, 0.016), G.trim, side * 0.09, chestY - 0.06, front + 0.006, 0, -side * 0.12);
      }
      const belt = new THREE.CylinderGeometry(r0 + 0.012, r0 + 0.012, 0.115, 24, 1, true);
      belt.scale(1, 1, flat);
      two(put('Hips', belt, G.trim, 0, top + 0.005, zc));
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
        const cuff = el.clone().lerp(wr, 0.82), trim = el.clone().lerp(wr, 0.68);
        tube('UpperArm', sh, el, 0.062, 0.07, G.color);
        tube('LowerArm', el, cuff, 0.068, 0.094, G.color);
        tube('LowerArm', trim, cuff, 0.092, 0.098, G.trim);
      }
    }
    if (look.scarf) {
      const neck = Math.min(head.min.y + 0.035, body.max.y - 0.01);
      const loop = new THREE.TorusGeometry(0.092, 0.034, 8, 20);
      loop.scale(1, 0.9, 1);
      put('Neck', loop, look.scarf, 0, neck, 0.008, Math.PI / 2 + 0.22);
      for (const x of look.twin ? [-0.052, 0.052] : [0.062]) {
        const h = look.twin ? 0.38 : 0.25;
        put('Chest', B(look.twin ? 0.04 : 0.065, h, 0.022), look.scarf, x, neck - h / 2 - 0.015, front + 0.03);
        put('Chest', B(look.twin ? 0.044 : 0.069, 0.04, 0.028), look.scarf2 || look.scarf, x, neck - h, front + 0.03);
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

  /* ---------- background students: posed once, then one plain mesh each ----------
     No skeleton or animation at run time, so a full hall stays cheap.          */
  let flat = null;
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
  function dress(c, o, who) {
    const look = outfitFor(o, who);
    if (!look) return;
    peopleLoad().then(P => {
      if (!P || !P.models[look.base] || (look.swap && !P.models[look.swap])) return;
      const rig = THREE.SkeletonUtils.clone(P.models[look.base]);
      if (look.swap) swapParts(rig, P.models[look.swap]);
      const holder = new THREE.Group();
      holder.add(rig);
      skinned(rig).forEach(m => { m.frustumCulled = false; paint(m, look); });
      holder.updateMatrixWorld(true);
      const bb = bounds(skinned(rig)), height = HEIGHT[who] || 1.76, seated = !!c.userData.seated;
      const scale = height / Math.max(0.1, bb.max.y - bb.min.y);
      addDetails(holder, rig, look);

      const mixer = new THREE.AnimationMixer(rig), acts = {};
      if (!seated) for (const n of ['Idle', 'Walk', 'Wave', 'Interact']) if (P.clips[n]) acts[n] = mixer.clipAction(P.clips[n]);
      if (seated) { holder.updateMatrixWorld(true); }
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
        const idle = bakeSit(body, P, 'Idle', hipY, height, low), talk = look.frozen ? null : bakeSit(body, P, 'Interact', hipY, height, low);
        if (!idle) return;                                   // keep the original seated figure
        // a child gets a slightly larger head, so the clip must not reset its size
        const fit = k => { if (!look.headScale) return k; const n = k.clone(); n.tracks = n.tracks.filter(t => t.name !== 'Head.scale'); return n; };
        if (look.headScale) rig.getObjectByName('Head').scale.multiplyScalar(look.headScale);
        acts.Idle = mixer.clipAction(fit(idle));
        if (talk) acts.Interact = acts.Wave = mixer.clipAction(fit(talk));
        holder.position.y = -low * scale;
        c.position.y = 0;
      } else holder.position.y = -floor * scale;
      holder.scale.setScalar(scale);
      if (o.player || who === 'masked') { const run = bakeRun(look.base, P); if (run) acts.Run = mixer.clipAction(run); }

      const shadow = c.userData.__czShadow;
      c.children.slice().forEach(k => { if (k !== shadow) c.remove(k); });
      c.scale.setScalar(1);
      c.add(holder);
      const { it, cx, cz } = c.userData;   // keep what the game itself stores on the figure
      if (look.frozen) {
        play({ acts, cur: null }, 'Idle', 0); mixer.update(Math.random() * 3);
        c.remove(holder);                       // measure in the figure's own space, not the room's
        c.add(freeze(holder));
        c.userData = { seated: true, it, cx, cz, __czShadow: shadow };
        return;
      }
      c.userData = { czRig: { mixer, acts, cur: null, once: 0 }, it, cx, cz, __czShadow: shadow, phase: Math.random() * 6 };
      play(c.userData.czRig, 'Idle', 0);
      mixer.update(Math.random() * 2);
      if (E.animChars) E.animChars.push(c); else E.animChars = [c];
    }).catch(e => console.warn('story outfit failed', e));
  }

  function play(z, name, fade = 0.18) {
    if (z.cur === name || !z.acts[name]) return;
    const next = z.acts[name], prev = z.acts[z.cur];
    next.reset().setEffectiveWeight(1).play();
    if (prev) { if (fade) next.crossFadeFrom(prev, fade, false); else prev.stop(); }
    z.cur = name;
  }

  function animate(c, speed, dt) {
    const u = c.userData, z = u.czRig;
    u.frame = E.frame;
    if (c.czChar && c.czChar.gesture) {
      const g = c.czChar.gesture; c.czChar.gesture = null;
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
  const make0 = window.makeChar, char0 = window.animChar, model0 = window.animModel, inter0 = window.interact;
  window.makeChar = function (o) {
    const c = make0.apply(this, arguments);
    try {
      if (o && o.player) studentN = 0;
      const who = enabled() && o && !o.stone && E.sc && SCENES.test(E.sc.name) ? whoIs(o) : null;
      if (who) {
        c.czChar = { gesture: null };
        if (o.player) { hero = c; heroOpts = o; }
        dress(c, o, who);
      }
    } catch (e) { console.warn(e); }
    return c;
  };
  window.animChar = function (c, speed, dt) { return c.userData.czRig ? animate(c, speed, dt) : char0.apply(this, arguments); };
  window.animModel = function (c, speed, dt) { return c.userData.czRig ? animate(c, speed, dt) : model0.apply(this, arguments); };
  window.interact = function (o) {
    if (o && o.obj && o.obj.czChar && typeof o.act === 'function') {
      const act = o.act, who = o.obj, g = o.name === 'Porter Gus' ? 'Wave' : 'Interact';
      o.act = function () { if (!calm()) who.czChar.gesture = g; return act.apply(this, arguments); };
    }
    return inter0.apply(this, arguments);
  };

  window.CZ_STORY = function (flag) {
    if (flag === 'arrive') academy = false;
    if (flag === 'academy' && !academy) {
      academy = true;
      if (hero && heroOpts && hero.parent) dress(hero, heroOpts, 'hero');
    }
  };
})();
