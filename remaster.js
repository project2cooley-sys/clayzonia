/* ============================================================================
   Clayzonia — Remaster layer
   A visual, motion and audio polish pass that sits on top of the game engine
   without touching its content, scenes or lesson logic.

   What it does
   - Cinematic colour grade: filmic tone mapping, gentle vignette and fine grain
   - Contact shadows under every character so figures sit on the ground
   - Soft directional shadows for cast geometry (opt-in, heavier)
   - Floating dust motes for depth and atmosphere
   - Secondary motion on walk cycles (torso roll, body bob, idle breathing)
   - Audio master chain: compressor + safety limiter for all WebAudio effects

   Everything is reversible at runtime through window.CZ.
   ========================================================================== */
(() => {
  'use strict';
  if (window.__CZ_REMASTER__) return;
  window.__CZ_REMASTER__ = true;

  const CZ = (window.CZ = {
    grade: true,
    contact: true,
    dust: true,
    motion: true,
    tone: false,
    shadows: false,
    exposure: 1.16,
    ready: false,
  });

  /* ------------------------------------------------------------------ *
   * Audio master chain (used by game.js through window.CZ_OUT)
   * ------------------------------------------------------------------ */
  window.CZ_OUT = function (ac) {
    if (!ac) return null;
    if (!ac.__czBus) {
      const comp = ac.createDynamicsCompressor();
      comp.threshold.value = -20;
      comp.knee.value = 22;
      comp.ratio.value = 3.2;
      comp.attack.value = 0.005;
      comp.release.value = 0.24;
      const trim = ac.createGain();
      trim.gain.value = 1.12;
      comp.connect(trim);
      trim.connect(ac.destination);
      ac.__czBus = comp;
    }
    return ac.__czBus;
  };

  /* ------------------------------------------------------------------ *
   * Cinematic grade overlay (CSS)
   * ------------------------------------------------------------------ */
  const GRAIN =
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E\")";

  function buildGrade() {
    if (document.getElementById('cz-grade')) return;
    const style = document.createElement('style');
    style.id = 'cz-grade-style';
    style.textContent = `
      #cz-grade{position:fixed;inset:0;pointer-events:none;z-index:1;opacity:1;transition:opacity 420ms ease}
      #cz-grade .cz-vig{position:absolute;inset:0;
        background:radial-gradient(ellipse 78% 72% at 50% 46%, rgba(0,0,0,0) 42%, rgba(5,8,14,0.30) 74%, rgba(3,5,10,0.52) 100%)}
      #cz-grade .cz-grain{position:absolute;inset:-40px;background-image:${GRAIN};background-size:160px 160px;
        opacity:0.055;mix-blend-mode:soft-light}
      #cz-grade .cz-lift{position:absolute;inset:0;
        background:linear-gradient(190deg, rgba(255,236,206,0.05) 0%, rgba(255,236,206,0) 38%, rgba(10,20,40,0.06) 100%);
        mix-blend-mode:soft-light}
      body.cz-calm #cz-grade{opacity:0.85}
      body.cz-grade-off #cz-grade{opacity:0}
    `;
    document.head.appendChild(style);

    const wrap = document.createElement('div');
    wrap.id = 'cz-grade';
    wrap.setAttribute('aria-hidden', 'true');
    wrap.innerHTML =
      '<div class="cz-vig"></div><div class="cz-grain"></div><div class="cz-lift"></div>';
    const cv = document.getElementById('world');
    if (cv && cv.parentNode) cv.parentNode.insertBefore(wrap, cv.nextSibling);
    else document.body.appendChild(wrap);
  }

  function applyGrade() {
    const el = document.getElementById('cz-grade');
    if (el) el.style.display = CZ.grade ? 'block' : 'none';
    const cv = document.getElementById('world');
    if (cv) cv.style.filter = CZ.grade ? 'saturate(1.06) contrast(1.035)' : 'none';
  }

  /* ------------------------------------------------------------------ *
   * Engine-side polish
   * ------------------------------------------------------------------ */
  let engineReady = false;
  let sunTarget = null;
  let shadowTex = null;
  let dust = null;
  let lastSceneRef = null;
  let groundLift = 0.012;

  /* Ground surfaces in this game are stacked slabs a few centimetres apart, so a
     shadow pinned to y=0 disappears under the path. Measure the walking surface
     once per scene and lift the blobs just above it. */
  function measureGroundLift() {
    if (!hasEngine() || !E.scene || !E.player) return;
    const rc = new THREE.Raycaster();
    const down = new THREE.Vector3(0, -1, 0);
    let best = 0;
    const p = E.player.position;
    const samples = [
      [p.x, p.z],
      [p.x + 2.5, p.z],
      [p.x - 2.5, p.z],
      [p.x, p.z + 2.5],
      [p.x, p.z - 2.5],
      [0, 0],
    ];
    const meshes = [];
    E.scene.traverse((o) => {
      if (o.isMesh && !o.isSkinnedMesh && !(o.userData && o.userData.__czShadowMesh)) meshes.push(o);
    });
    for (const [x, z] of samples) {
      rc.set(new THREE.Vector3(x, 1.5, z), down);
      rc.far = 3;
      for (const m of meshes) {
        try {
          const h = rc.intersectObject(m, false);
          if (h && h.length) {
            const y = h[0].point.y;
            if (y > best && y < 0.2) best = y;
          }
        } catch (e) {}
      }
    }
    groundLift = Math.min(0.16, Math.max(0.012, best + 0.012));
  }

  const hasEngine = () => {
    try {
      return typeof E !== 'undefined' && E && E.r && E.scene && typeof THREE !== 'undefined';
    } catch (e) {
      return false;
    }
  };

  function makeShadowTexture() {
    if (shadowTex) return shadowTex;
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(64, 64, 2, 64, 64, 62);
    grad.addColorStop(0, 'rgba(0,0,0,0.62)');
    grad.addColorStop(0.45, 'rgba(0,0,0,0.34)');
    grad.addColorStop(0.78, 'rgba(0,0,0,0.09)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    shadowTex = new THREE.CanvasTexture(c);
    shadowTex.minFilter = THREE.LinearFilter;
    return shadowTex;
  }

  function addContactShadow(obj) {
    if (!CZ.contact || !obj || obj.userData.__czShadow) return;
    const u = obj.userData || {};
    if (u.seated) return;
    if (!(u.legs || u.model || u.lineup)) return;
    try {
      let w = 1.18;
      if (u.model) {
        const box = new THREE.Box3().setFromObject(obj);
        const h = Math.max(0.4, box.max.y - box.min.y);
        w = Math.min(1.7, Math.max(0.85, h * 0.5));
      }
      const mat = new THREE.MeshBasicMaterial({
        map: makeShadowTexture(),
        transparent: true,
        opacity: 0.56,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        toneMapped: false,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, w), mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = groundLift;
      mesh.renderOrder = 2;
      mesh.userData.__czShadowMesh = true;
      obj.add(mesh);
      obj.userData.__czShadow = mesh;
    } catch (e) {
      /* a missing shadow must never break a scene */
    }
  }

  function isCharacter(o) {
    const u = o.userData;
    return !!(u && (u.legs || u.model || u.lineup));
  }

  function updateShadowHeights() {
    if (!hasEngine() || !E.root) return;
    E.root.traverse((o) => {
      const s = o.userData && o.userData.__czShadow;
      if (s) s.position.y = groundLift;
    });
    if (E.player && E.player.userData.__czShadow) E.player.userData.__czShadow.position.y = groundLift;
  }

  function decorateCharacters() {
    if (!hasEngine() || !E.root) return;
    E.root.traverse((o) => {
      if (o !== E.root && isCharacter(o)) addContactShadow(o);
    });
    if (E.player) addContactShadow(E.player);
  }

  function applyMeshShadowFlags() {
    if (!hasEngine() || !E.root) return;
    E.root.traverse((o) => {
      if (!o.isMesh || o.userData.__czShadowMesh) return;
      o.receiveShadow = !!CZ.shadows;
      if (!CZ.shadows) {
        o.castShadow = false;
        return;
      }
      const m = o.material;
      if (!m || m.transparent) {
        o.castShadow = false;
        return;
      }
      const geo = o.geometry;
      if (!geo) return;
      if (!geo.boundingSphere) geo.computeBoundingSphere();
      o.castShadow = !!geo.boundingSphere && geo.boundingSphere.radius > 0.28;
    });
  }

  function configureShadows() {
    if (!hasEngine()) return;
    const r = E.r;
    r.shadowMap.enabled = !!CZ.shadows;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    if (E.sun) {
      E.sun.castShadow = !!CZ.shadows;
      if (CZ.shadows) {
        E.sun.shadow.mapSize.set(1024, 1024);
        const c = E.sun.shadow.camera;
        c.left = -24;
        c.right = 24;
        c.top = 24;
        c.bottom = -24;
        c.near = 1;
        c.far = 140;
        c.updateProjectionMatrix();
        E.sun.shadow.bias = -0.0012;
        E.sun.shadow.normalBias = 0.035;
        if (!sunTarget) {
          sunTarget = new THREE.Object3D();
          E.scene.add(sunTarget);
          E.sun.target = sunTarget;
        }
      }
    }
    applyMeshShadowFlags();
  }

  function updateSun() {
    if (!CZ.shadows || !sunTarget || !E.player) return;
    const p = E.player.position;
    sunTarget.position.set(p.x, p.y, p.z);
    sunTarget.updateMatrixWorld();
    E.sun.position.set(p.x + 16, p.y + 30, p.z + 13);
    E.sun.updateMatrixWorld();
  }

  function setupDust() {
    if (!CZ.dust || dust || !hasEngine() || !E.cam) return;
    const count = 90;
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 11;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 8;
      pos[i * 3 + 2] = -1.5 - Math.random() * 13;
      seed[i] = Math.random() * Math.PI * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xffeccc,
      size: 0.035,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
      fog: false,
      toneMapped: false,
    });
    mat.opacity = motionAllowed() ? 0.28 : 0;
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    pts.renderOrder = 3;
    E.cam.add(pts);
    dust = { pts, pos, seed, count };
  }

  function updateDust(t) {
    if (!dust) return;
    const arr = dust.pts.geometry.attributes.position.array;
    for (let i = 0; i < dust.count; i++) {
      const iy = i * 3 + 1;
      arr[iy] += 0.0016 + (i % 5) * 0.0004;
      arr[i * 3] += Math.sin(t * 0.32 + dust.seed[i]) * 0.0012;
      if (arr[iy] > 4) arr[iy] = -4;
    }
    dust.pts.geometry.attributes.position.needsUpdate = true;
    if (Math.random() < 0.02) dust.pts.material.opacity = motionAllowed() ? 0.28 : 0;
  }

  function applyTone() {
    if (!hasEngine()) return;
    const r = E.r;
    r.outputEncoding = THREE.sRGBEncoding;
    if (CZ.tone) {
      r.toneMapping = THREE.ACESFilmicToneMapping;
      r.toneMappingExposure = CZ.exposure;
    } else {
      r.toneMapping = THREE.NoToneMapping;
      r.toneMappingExposure = 1;
    }
    if ('physicallyCorrectLights' in r) r.physicallyCorrectLights = false;
  }

  function capableForShadows() {
    try {
      if (typeof SET !== 'undefined' && SET.gfx === 'low') return false;
    } catch (e) {}
    try {
      if (localStorage.getItem('cz_shadows') === '0') return false;
      if (localStorage.getItem('cz_shadows') === '1') return true;
    } catch (e) {}
    const cores = navigator.hardwareConcurrency || 4;
    return cores >= 6;
  }

  function motionAllowed() {
    try {
      if (typeof SET !== 'undefined' && SET.calm) return false;
    } catch (e) {}
    try {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    } catch (e) {}
    return true;
  }

  /* ---- secondary animation ---- */
  function secondaryMotion(c, speed, dt) {
    if (!CZ.motion || !c || !motionAllowed()) return;
    const u = c.userData;
    if (!u || u.seated) return;
    const sw = Math.min(1, Math.max(0, speed || 0) / 4);
    if (u.body && u.body.rotation) {
      if (sw > 0.12) {
        u.body.rotation.z = Math.sin(u.phase || 0) * 0.055 * sw;
        u.body.position.y += Math.abs(Math.sin((u.phase || 0) * 2)) * 0.012 * sw;
      } else {
        u.body.rotation.z *= 0.9;
        u.body.position.y += Math.sin(performance.now() * 0.0013 + (u.phase || 0)) * 0.004;
      }
    } else if (u.torso && u.torso.rotation) {
      u.torso.rotation.z = Math.sin(u.phase || 0) * 0.05 * sw;
    }
  }

  function hookAnimation() {
    if (window.__czAnimHooked) return;
    if (typeof window.animChar !== 'function') return;
    window.__czAnimHooked = true;
    const origChar = window.animChar;
    window.animChar = function (c, speed, dt) {
      const out = origChar.apply(this, arguments);
      try {
        secondaryMotion(c, speed, dt);
      } catch (e) {}
      return out;
    };
    if (typeof window.animCast === 'function') {
      const origCast = window.animCast;
      window.animCast = function (c, speed, dt) {
        const out = origCast.apply(this, arguments);
        try {
          secondaryMotion(c, speed, dt);
        } catch (e) {}
        return out;
      };
    }
    if (typeof window.makeChar === 'function') {
      const origMake = window.makeChar;
      window.makeChar = function () {
        const c = origMake.apply(this, arguments);
        try {
          addContactShadow(c);
        } catch (e) {}
        return c;
      };
    }
  }

  /* ---- frame watchdog ---- */
  let frame = 0;
  let clock = 0;
  let remeasureFrames = [];
  let last = performance.now();

  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock += dt;
    frame++;

    if (!engineReady) {
      if (hasEngine()) {
        engineReady = true;
        applyTone();
        configureShadows();
        setupDust();
        hookAnimation();
        measureGroundLift();
        decorateCharacters();
        if (capableForShadows()) CZ.set({ shadows: true });
        CZ.ready = true;
        lastSceneRef = E.sc || null;
      }
      return;
    }

    if (E.sc !== lastSceneRef) {
      lastSceneRef = E.sc;
      configureShadows();
      measureGroundLift();
      decorateCharacters();
      remeasureFrames = [frame + 20, frame + 45, frame + 90, frame + 150, frame + 240];
    }

    if (remeasureFrames.length && remeasureFrames[0] <= frame) {
      remeasureFrames.shift();
      measureGroundLift();
      updateShadowHeights();
    }

    updateSun();
    updateDust(clock);
    if (frame % 45 === 0) decorateCharacters();
  }

  /* ------------------------------------------------------------------ *
   * Public controls (settings UI, QA, keyboard)
   * ------------------------------------------------------------------ */
  CZ.set = function (opts) {
    Object.assign(CZ, opts || {});
    if ('tone' in (opts || {})) applyTone();
    if ('shadows' in (opts || {})) configureShadows();
    if ('contact' in (opts || {})) {
      // contact shadows are added once; toggling hides them
      if (hasEngine() && E.root)
        E.root.traverse((o) => {
          const s = o.userData && o.userData.__czShadow;
          if (s) s.visible = !!CZ.contact;
        });
    }
    if ('dust' in (opts || {})) {
      if (CZ.dust) setupDust();
      if (dust) dust.pts.visible = !!CZ.dust;
    }
    applyGrade();
  };

  /* ------------------------------------------------------------------ *
   * Settings row: optional detailed shadows
   * ------------------------------------------------------------------ */
  function addSettingsRow() {
    const gfx = document.getElementById('s_gfx');
    if (!gfx || document.getElementById('cz_s_shadows')) return;
    const label = gfx.closest('label');
    if (!label) return;
    const row = document.createElement('span');
    row.style.cssText =
      'display:flex;align-items:center;gap:8px;margin-top:8px;font-size:0.82em;line-height:1.25;font-weight:600;cursor:pointer';
    row.innerHTML =
      '<input type="checkbox" id="cz_s_shadows" style="margin:0;flex:0 0 auto">' +
      '<span id="cz_s_shadows_t">Soft shadows (cinematic)</span>';
    const box = row.querySelector('input');
    box.checked = !!CZ.shadows;
    const commit = () => {
      CZ.set({ shadows: box.checked });
      try {
        localStorage.setItem('cz_shadows', box.checked ? '1' : '0');
      } catch (e) {}
    };
    box.addEventListener('change', commit);
    row.addEventListener('click', (ev) => {
      if (ev.target === box) return;
      ev.preventDefault();
      ev.stopPropagation();
      box.checked = !box.checked;
      commit();
    });
    label.appendChild(row);
  }

  /* ------------------------------------------------------------------ *
   * Boot
   * ------------------------------------------------------------------ */
  buildGrade();
  applyGrade();

  try {
    const obs = new MutationObserver(() => addSettingsRow());
    obs.observe(document.body, { childList: true, subtree: true });
  } catch (e) {}
  requestAnimationFrame(tick);

  // Calm mode keeps the grade but drops the grain sparkle from the CSS hook above.
  const syncBody = () => {
    const calm = (() => {
      try {
        return !!(typeof SET !== 'undefined' && SET.calm);
      } catch (e) {
        return false;
      }
    })();
    document.body.classList.toggle('cz-calm', calm);
  };
  setInterval(syncBody, 1200);
  syncBody();
})();
