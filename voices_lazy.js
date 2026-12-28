/* voices_lazy.js: the core narration (about 5 MB) downloads after the title screen
   instead of before it. Chapter voice files add to it, so entering a chapter waits for it. */
(() => {
  'use strict';
  let ready = null, loaded = false;
  const load = () => ready || (ready = new Promise(res => {
    const s = document.createElement('script');
    s.src = 'voices_core.js';
    s.onload = () => { loaded = true; res(true); };
    s.onerror = () => { s.remove(); ready = null; res(false); };       // try again next time
    setTimeout(() => res(loaded), 45000);                              // never strand a student
    document.body.appendChild(s);
  }));
  const chapter = window.lockLoad;
  if (chapter) window.lockLoad = ch => {
    if (!loaded) panel(`<div class="title-card"><p class="kicker">${esc(ch.name)}</p><h2>Opening your chapter…</h2><p class="tag">Loading the narration. This takes a few seconds.</p></div>`);
    // without the core file the chapter file cannot load, so carry on without recorded lines
    return load().then(() => chapter(loaded ? ch : { ...ch, voices: null }));
  };
  if (document.readyState === 'complete') load(); else addEventListener('load', () => setTimeout(load, 200));
})();
