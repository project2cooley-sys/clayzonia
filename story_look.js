/* ============================================================================
   Clayzonia - story outfits, first upgrade: Union Station only.
   Hero, Porter Gus, Dani and Tobias use the modern townspeople models.
   Turn off:  localStorage.setItem('cz_newlook','0')  then reload.
   If a model file fails to load, the original figure simply stays.
   ========================================================================== */
(() => {
  'use strict';
  const SCENE = 'station';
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
  function outfitFor(o) {
    if (o.player) {
      const f = o.body === 'f', base = f ? 'w_Casual' : 'm_Casual_Hoodie';
      const id = { skin: o.skin, hair: o.hair };
      if (!academy) return { base, ...id, backpack: '#7a5230',
        cloth: f ? { White: o.top, Orange: '#34496b', Grey: '#3a3a40' } : { Purple: o.top, LightBlue: '#34496b' } };
      return { base, ...id, backpack: '#7a5230', pin: true, swap: f ? 'w_Suit' : 'm_Suit',
        cloth: f ? { Black: '#1f2c55', White: '#f4f1e8' } : { Suit: '#1f2c55', Tie: '#c9a24a', White: '#f4f1e8', Black: '#17171c' },
        legs: '#4a4d5a', shoes: '#231a14' };
    }
    if (o.cast === 'gus') return { base: 'm_Suit', skin: o.skin, hair: '#4a4540', porter: true,
      cloth: { Suit: '#6b4526', Tie: '#1d2a44', White: '#efe6d2', Black: '#1b1512' } };
    if (o.cast === 'dani') return { base: 'w_Casual', skin: o.skin, hair: o.hair, backpack: '#8a3b32',
      cloth: { White: '#2c4a7a', Orange: '#3d3f48', Grey: '#d9d4c7' } };
    if (o.cast === 'tobias') return { base: 'm_Casual_2', skin: o.skin, hair: o.hair, backpack: '#2f5d50',
      cloth: { LightBrown: '#6d2f3a', LightBlue: '#3b4a63', Red_Dark: '#2b2b30', White: '#e8e4da' } };
    return null;
  }

  function paint(mesh, look) {
    const part = partOf(mesh);
    const one = m => {
      const n = (m.name || '');
      let c = null;
      if (/^skin/i.test(n)) c = new THREE.Color(look.skin || '#c68a5e').multiplyScalar(/dark/i.test(n) ? 0.85 : 1);
      else if (part === 'Head') { if (!/^(eye|red|black|white)/i.test(n)) c = look.hair || '#2a1c14'; }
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
    if (look.porter) {
      // wide and deep enough to cover the model's swept-up hair
      const skull = bounds(all.filter(m => partOf(m) === 'Head'), p => p.y > head.max.y - 0.11), sc = skull.getCenter(V());
      const top = head.max.y, r = (skull.max.x - skull.min.x) * 0.53, deep = (skull.max.z - skull.min.z) * 0.53 / r;
      const oval = m => { m.updateMatrixWorld(true); return m; };
      const ring = (rt, rb, h, color, y) => { const g = C(rt, h, rb); g.scale(1, 1, deep); return oval(put('Head', g, color, sc.x, y, sc.z)); };
      ring(r * 1.03, r, 0.1, '#5a3a20', top - 0.02);
      ring(r * 1.02, r * 1.02, 0.028, '#c9a24a', top - 0.068);
      put('Head', B(r * 1.6, 0.018, 0.1), '#1b1512', sc.x, top - 0.088, sc.z + r * deep + 0.025, 0.2);
      for (const k of [0, 1, 2]) put('Torso', C(0.016, 0.012), '#d9b55a', 0.035, chestY - 0.06 - k * 0.085, front - 0.012, Math.PI / 2);
      put('Chest', B(0.07, 0.045, 0.012), '#d9b55a', 0.1, chestY + 0.06, front - 0.02);
    }
    if (look.pin) {
      put('Chest', C(0.028, 0.012), '#d9b55a', 0.1, chestY + 0.03, front - 0.012, Math.PI / 2);
      put('Chest', C(0.014, 0.016), '#2f6b4f', 0.1, chestY + 0.03, front - 0.01, Math.PI / 2);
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

  /* ---------- swap the new rig into the existing character object ---------- */
  function dress(c, o) {
    const look = outfitFor(o);
    if (!look) return;
    peopleLoad().then(P => {
      if (!P || !P.models[look.base] || (look.swap && !P.models[look.swap])) return;
      const rig = THREE.SkeletonUtils.clone(P.models[look.base]);
      if (look.swap) swapParts(rig, P.models[look.swap]);
      const holder = new THREE.Group();
      holder.add(rig);
      skinned(rig).forEach(m => { m.frustumCulled = false; paint(m, look); });
      holder.updateMatrixWorld(true);
      const bb = bounds(skinned(rig)), height = (o.cast === 'gus' ? 1.86 : 1.76);
      const scale = height / Math.max(0.1, bb.max.y - bb.min.y);
      addDetails(holder, rig, look);

      const mixer = new THREE.AnimationMixer(rig), acts = {};
      for (const n of ['Idle', 'Walk', 'Wave', 'Interact']) if (P.clips[n]) acts[n] = mixer.clipAction(P.clips[n]);
      // stand the soles on the floor, measured in the pose the player actually sees
      if (acts.Idle) { acts.Idle.play(); mixer.update(0); holder.updateMatrixWorld(true); }
      const floor = bounds(skinned(rig).filter(m => partOf(m) === 'Feet')).min.y;
      if (acts.Idle) acts.Idle.stop();
      holder.scale.setScalar(scale);
      holder.position.y = -floor * scale;
      if (o.player) { const run = bakeRun(look.base, P); if (run) acts.Run = mixer.clipAction(run); }

      const shadow = c.userData.__czShadow;
      c.children.slice().forEach(k => { if (k !== shadow) c.remove(k); });
      c.scale.setScalar(1);
      c.add(holder);
      const { it, cx, cz } = c.userData;   // keep what the game itself stores on the figure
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
      if (enabled() && o && !o.stone && E.sc && E.sc.name === SCENE && (o.player || /^(gus|dani|tobias)$/.test(o.cast))) {
        c.czChar = { gesture: null };
        if (o.player) { hero = c; heroOpts = o; }
        dress(c, o);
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
      if (hero && heroOpts && hero.parent) dress(hero, heroOpts);
    }
  };
})();
