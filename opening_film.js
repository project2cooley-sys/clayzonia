/* ============================================================================
   Clayzonia - the opening as one continuous film (opening.mp4).
   Replaces the four-slide opening. Narration, captions, music, the Narrator
   switch and Skip still belong to the game. If the video cannot play, the
   original in-game opening runs instead.
   Turn off:  localStorage.setItem('cz_film','0')  then reload.
   ========================================================================== */
(() => {
  'use strict';
  const SRC = 'opening.mp4';
  const original = window.openingCutscene;
  const enabled = () => { try { return localStorage.getItem('cz_film') !== '0'; } catch (e) { return true; } };

  window.openingCutscene = function () {
    if (!enabled() || !document.createElement('video').canPlayType('video/mp4; codecs="avc1.64001f"')) return original();
    return new Promise(resolve => {
      const P = STATE.profile || {};
      closePanel(); dlgHide(); if (MODAL) closeModal();
      const you = `You are ${P.charName || P.name || 'a first-year'}, from ${P.hood || 'Georgia'}. ${P.back || ''} Your ticket is stamped, your bag is packed, and the overnight Union Line leaves Union Station at dusk, bound for Clayzonia, Georgia.`;
      // [start time in the film, narration clip, opening shot the text comes from]
      const cues = [[0.8, 'op1', 0], [23, 'op2', 1], [52, 'op3', 2], [73.8, 'op4_' + (P.char ?? 0), 3]];

      const el = document.createElement('div');
      el.id = 'cine';
      el.innerHTML = `<video muted playsinline preload="auto" aria-label="Opening film"></video>
        <div class="cine-bot"><div class="cine-cap" aria-live="polite"><p class="kicker"></p><p class="cine-txt"></p></div>
        <div class="cine-btns"><button class="ghost cine-narr" type="button" id="cine_narr"></button><button class="ghost" type="button" id="cine_again">Hear it again</button><button class="ghost" type="button" id="cine_pause">Pause <kbd>Space</kbd></button><button class="ghost" type="button" id="cine_skip">Skip the opening</button><button class="go" type="button" id="cine_next" hidden>Board the train <kbd>Space</kbd></button></div></div>`;
      el.style.cssText = 'display:flex;flex-direction:column;background:#000;pointer-events:auto';
      const q = s => el.querySelector(s);
      const v = q('video'), bar = q('.cine-bot');
      v.style.cssText = 'flex:1;min-height:0;width:100%;object-fit:contain';
      bar.style.cssText = 'position:static;flex:none;max-height:34vh;min-height:19vh';
      document.body.appendChild(el);
      $('#hud').hidden = true; E.hideLabels = true;
      // the 3D world is hidden behind the film, so stop drawing it (easier on Chromebooks)
      const draw = E.r.render; E.r.render = () => {};
      music('story');

      const kick = q('.kicker'), txt = q('.cine-txt'), nb = q('#cine_narr'), ab = q('#cine_again'), pb = q('#cine_pause'), xb = q('#cine_next'), sb = q('#cine_skip');
      let cue = -1, done = false, timer = 0, paused = false, ended = false, lastT = -1, stuck = 0, plain = '';
      const narrOn = () => SET.narrator !== false;
      const showNarr = () => { nb.innerHTML = narrOn() ? 'Narrator: <b>On</b>' : 'Narrator: <b>Off</b>'; nb.setAttribute('aria-pressed', String(narrOn())); ab.hidden = !narrOn(); };
      const hushAll = () => { stopVO(); try { speechSynthesis.cancel(); } catch (e) {} };
      const speak = () => { hushAll(); if (cue < 0 || !narrOn()) return; if (!playVO(cues[cue][1], () => {})) narrate(plain, () => {}); };
      const caption = n => {
        cue = n;
        const shot = OPENING[cues[n][2]], [head, body] = INTRO_CARDS[shot.card];
        kick.textContent = shot.kicker;
        txt.innerHTML = `<b>${head}.</b> ${body || esc(you)}`;
        plain = strip(head + '. ' + (body || you));
        speak();
      };
      const cueAt = t => cues.reduce((n, c, i) => t >= c[0] ? i : n, -1);

      const close = () => {
        if (done) return false;
        done = true; clearInterval(timer); v.pause(); v.removeAttribute('src'); v.load(); hushAll();
        E.r.render = draw; ACTIVE_Q = null; CINE = null; el.remove();
        $('#hud').hidden = false; E.hideLabels = false;
        return true;
      };
      const finish = skipped => {
        if (!close()) return;
        E.cine = null; if (!E.sc || E.sc.name !== 'station') loadScene('station'); E.player.visible = true;
        resolve(skipped);
      };
      const fallback = why => { if (!close()) return; console.warn('opening film unavailable (' + why + '), using the in-game opening'); original().then(resolve); };

      const setPaused = p => {
        if (ended) return;
        paused = p; pb.innerHTML = (p ? 'Play' : 'Pause') + ' <kbd>Space</kbd>';
        const a = VO;
        if (p) { v.pause(); if (a) a.pause(); try { speechSynthesis.pause(); } catch (e) {} }
        else { v.play().catch(() => {}); if (a && narrOn()) a.play().catch(() => {}); try { speechSynthesis.resume(); } catch (e) {} }
      };
      const tick = () => {
        if (done) return;
        if (!paused && !ended) {
          const n = cueAt(v.currentTime);
          if (n > cue) caption(n);
          // fall back if the file never gets going
          if (v.currentTime === lastT && !document.hidden) { if (++stuck > (v.currentTime ? 200 : 80)) fallback('stalled'); } else stuck = 0;
          lastT = v.currentTime;
        }
      };

      v.onended = () => { ended = true; pb.hidden = true; sb.hidden = true; xb.hidden = false; xb.focus({ preventScroll: true }); ACTIVE_Q = { cont: () => finish(false) }; };
      v.onerror = () => fallback('load error');
      pb.onclick = () => setPaused(!paused);
      sb.onclick = () => finish(true);
      xb.onclick = () => finish(false);
      nb.onclick = () => { SET.narrator = !narrOn(); save(); showNarr(); speak(); };
      ab.onclick = () => {
        if (cue < 0) return;
        ended = false; pb.hidden = false; sb.hidden = false; xb.hidden = true; ACTIVE_Q = { cont: () => setPaused(!paused) };
        v.currentTime = Math.max(0, cues[cue][0] - 0.3); speak(); setPaused(false);
      };
      showNarr();
      ACTIVE_Q = { cont: () => setPaused(!paused) };
      CINE = { next: () => setPaused(!paused), finish };

      v.src = SRC;
      v.play().catch(() => fallback('playback blocked'));
      timer = setInterval(tick, 100);
    });
  };
})();
