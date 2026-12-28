/* inquiry.js: PILOT for Chapter 2, Level 2 (The Philadelphia Room).
   Each stage gets one clear job: take a first stand, meet real sources, teach one deal, build a case, choose how to show it.
   Only the lessons listed in PLANS change. To switch it off: localStorage.setItem('cz_inquiry','0'), then reload. */
(() => {
  'use strict';
  try { if (localStorage.getItem('cz_inquiry') === '0') return; } catch (e) {}
  const level = id => LEVELS.find(l => l.id === id);
  if (!level('c2l2')) return;

  /* ---------- content ---------- */
  const SCALE = ['Never', 'Rarely', 'Sometimes', 'Often', 'Always'];
  const PLANS = { c2l2: {
    question: 'Can a deal be fair if the people it affects are not in the room?',
    print: 'print_philadelphia_room.html',
    sources: [
      { who: 'Gouverneur Morris', where: 'Delegate for Pennsylvania · in the room', when: 'August 8, 1787',
        quote: 'Are they men? Then make them Citizens and let them vote. Are they property? Why then is no other property included?',
        plain: 'He is attacking the plan to count enslaved people for House seats while giving them no rights.', cite: 'Madison’s notes of the Convention' },
      { who: 'Cherokee leaders', where: 'Treaty of Hopewell · not in the room', when: 'November 28, 1785',
        quote: '…they shall have the right to send a deputy of their choice, whenever they think fit, to Congress.',
        plain: 'The United States had already promised that the Cherokee could send a deputy to Congress. No Native nation had a delegate at the Convention.', cite: 'Treaty of Hopewell, Article 12' },
      { who: 'Elizabeth Willing Powel', where: 'Philadelphia host and thinker · not in the room', when: 'September 18, 1787',
        quote: 'Well Doctor what have we got a republic or a monarchy',
        plain: 'She asked Benjamin Franklin what the delegates had made. He answered, “A republic… if you can keep it.” No woman was a delegate.', cite: 'James McHenry’s journal' },
      { who: 'Prince Hall', where: 'Free Black leader in Boston · not in the room', when: 'February 27, 1788',
        quote: 'What then are our Lives and Lebeties worth',
        plain: 'He and other free Black men petitioned Massachusetts after three free Black men were kidnapped to be sold. “Lebeties” is how he spelled liberties. A month later the state banned the slave trade.', cite: 'Petition to the Massachusetts General Court' }],
    deals: [
      { id: 'g', name: 'The representation deal', a: 'Large states wanted seats based on population.', b: 'Small states wanted one equal vote each.', deal: 'The House goes by population. The Senate gives every state two.',
        gained: 'Large states won the House. Small states kept an equal voice in the Senate.', paid: 'People in large states, who have less say per person in the Senate.', out: 'Rhode Island sent no one, and no woman was a delegate.' },
      { id: 't', name: 'The counting deal', a: 'Southern delegates wanted enslaved people counted for House seats.', b: 'Northern delegates objected: people with no rights or votes should not add power to the men who enslaved them.', deal: 'Three of every five enslaved people were counted.',
        gained: 'Slaveholding states got more House seats and more electoral votes.', paid: 'Enslaved people, who were counted but gained no rights and no vote.', out: 'Enslaved people: nearly 700,000 in the 1790 census.' },
      { id: 'c', name: 'The trade deal', a: 'Northern delegates wanted Congress to control trade.', b: 'Southern delegates feared export taxes and an end to the slave trade.', deal: 'Congress regulates trade, but no export taxes and no ban on importing enslaved people before 1808.',
        gained: 'Merchants got one national trade policy. Southern planters got both guarantees.', paid: 'Africans who were captured and sold into slavery in the years before 1808.', out: 'Free Black Americans like Prince Hall, and Native nations whose trade Congress would now regulate.' },
      { id: 'e', name: 'The president deal', a: 'Some delegates wanted Congress to choose the president.', b: 'Others wanted a direct vote of the people.', deal: 'Each state chooses electors, equal to its House members plus two senators.',
        gained: 'States got a say through electors. The counting deal gave slaveholding states extra ones.', paid: 'Voters, who choose electors instead of choosing the president directly.', out: 'Everyone who could not vote in their state, including almost all women.' }],
    claims: [
      { id: 'need', t: 'The deals were necessary. Without them, there might be no Constitution.' },
      { id: 'unfair', t: 'The deals were unfair. The people who paid for them had no voice.' },
      { id: 'both', t: 'Both are true. The deals saved the Convention and did lasting harm.' },
      { id: 'own', t: 'I have my own claim.' }],
    evidence: [
      { id: 'lock', t: 'Big and small states were deadlocked until the Great Compromise passed on July 16, 1787.', s: ['need', 'both'] },
      { id: 'sign', t: 'After four months of deals, 39 delegates from 12 states signed the Constitution.', s: ['need', 'both'] },
      { id: 'morris', t: 'Morris asked why enslaved people should be counted but not made citizens.', s: ['unfair', 'both'] },
      { id: 'census', t: 'The 1790 census counted nearly 700,000 enslaved people. None had a vote or a delegate.', s: ['unfair', 'both'] },
      { id: 'hopewell', t: 'A 1785 treaty promised the Cherokee a deputy to Congress, but no Native nation had a delegate at the Convention.', s: ['unfair', 'both'] },
      { id: 'hall', t: 'Prince Hall’s 1788 petition helped win a state ban on the slave trade.', s: ['unfair', 'both'] }],
    weak: [
      { t: 'We can’t know what would have happened without the deals.', r: 'Good catch. “What if” claims are hard to prove, so careful writers say “might” or “could.”' },
      { t: 'Much of what we know comes from Madison’s notes, one man’s record.', r: 'Good catch. One record means one point of view, so historians compare it with others.' },
      { t: 'Delegates disagreed with each other, so “the framers” did not all think the same thing.', r: 'Good catch. Naming who said what makes a claim stronger.' }],
    tiles: [
      { y: 'by 1787', t: 'Congress is too weak under the Articles' }, { y: 'summer 1787', t: 'Big and small states deadlock' }, { y: 'July 16, 1787', t: 'The Great Compromise passes' },
      { y: 'September 17, 1787', t: 'Mason won’t sign without a bill of rights' }, { y: 'March 1788', t: 'After petitions, Massachusetts bans the slave trade' },
      { y: '1791', t: 'The Bill of Rights is ratified' }, { y: '1868', t: 'The 14th Amendment replaces the three-fifths rule' }],
    panels: ['In the room', 'Outside the room', 'Today'],
    rubric: [['Accurate', 'Names a real deal and what each side wanted'], ['Evidence', 'Uses a source or fact from today'], ['Power', 'Says who gained, who paid and who had no voice'], ['Connection', 'Links to my community or a place I know well (optional)']]
  } };

  /* shorter cards: one idea each. The key facts, vocabulary and check questions stay. */
  (() => { const L = level('c2l2'), C = L.cls, short = {
    'Philadelphia, summer 1787': ['<b>55 delegates</b> from <b>12 states</b> met from <b>May 25 to September 17, 1787</b>. <b>Rhode Island</b> sent no one.', '<b>George Washington</b> presided. <b>James Madison</b> took the fullest notes. Everyone swore to keep the debates <b>secret</b>.'],
    'Big states vs. small states': ['<b>Virginia Plan</b> (James Madison, presented by Edmund Randolph): two houses, <b>both based on population</b>.', '<b>New Jersey Plan</b> (William Paterson): one house, <b>one equal vote per state</b>.'],
    'The Great Compromise': ['<b>Roger Sherman</b> and <b>Oliver Ellsworth</b> of Connecticut split the difference on <b>July 16, 1787</b>.', '<b>House of Representatives:</b> based on population. <b>Senate:</b> two senators for every state.'],
    'The Three-Fifths Compromise': ['<b>Three of every five enslaved people</b> were counted for House seats and direct taxes.', 'Slaveholding states gained seats and electoral votes. Enslaved people gained <b>nothing</b>. The <b>14th Amendment (1868)</b> later replaced it.'],
    'The Commerce Clause and the trade deal': ['Congress may <b>regulate commerce</b> with other nations, <b>among the states</b> and with Native American tribes (Article I, Section 8).', 'In return: <b>no taxes on exports</b>, and no ban on importing enslaved people <b>before 1808</b>.'],
    'Choosing a president': ['Should <b>Congress</b> choose, or <b>the people</b>? The answer was the <b>Electoral College</b>: each state gets electors equal to its House members plus two senators.', '<b>Thirty-nine delegates signed</b> on September 17, 1787. <b>George Mason</b> and two others refused. Mason wanted a <b>bill of rights</b>.'] };
    C.forEach(c => { if (short[c.title]) c.pts = short[c.title]; });
    const q = OH_DEALS[0].qs.find(q => q.q === 'Who proposed it?'); if (q) q.skip = true;   // replaced by building a case
  })();

  /* ---------- helpers ---------- */
  const plan = L => PLANS[L && L.id], mine = L => { STATE.inq = STATE.inq || {}; return STATE.inq[L.id] = STATE.inq[L.id] || {}; };
  const words = s => String(s || '').trim().split(/\s+/).filter(Boolean).length;
  const group = () => STATE.profile && STATE.profile.path === 'group';
  const val = (p, s) => { const e = p.querySelector(s); return e ? e.value.trim() : ''; };
  const wait = fn => new Promise(res => fn(v => { ACTIVE_Q = null; res(v); }));
  // the quest's closing step clears the number keys, so let it finish before the next screen opens
  const settled = async () => { for (let i = 0; i < 60; i++) { await new Promise(r => setTimeout(r, 30)); if (!BUSY) return; } };
  const err = (p, t) => { const e = p.querySelector('.iq-err'); e.textContent = t; e.hidden = !t; if (t) autoSpeak(t); };
  const head = (k, h, extra = '') => `<header class="ph"><div><p class="kicker">${k}</p><h2>${h}</h2></div>${extra}</header>`;
  const css = document.createElement('style');
  css.textContent = `.iq-scale{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin:12px 0}.iq-scale .opt{justify-content:center;flex-direction:column;gap:4px;text-align:center;padding:12px 6px}
    .iq .opt.on,.iq-pick.on{border-color:var(--cu2);background:#dff1ed;box-shadow:inset 0 0 0 1px var(--cu2)}
    .iq-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:10px;margin:10px 0}
    .iq-card{background:#fff;border:2px solid var(--line);border-radius:12px;padding:12px 14px}.iq-card h3{margin-bottom:2px}.iq-card small{color:var(--muted);display:block}
    .iq-card blockquote{margin:8px 0;padding:8px 12px;border-left:4px solid var(--gold);background:var(--stone2);font-size:1.08em}
    .iq-pick{display:block;width:100%;text-align:left;border:2px solid var(--line);border-radius:12px;background:#fff;color:var(--ink);padding:12px 14px;min-height:56px}
    .iq dl{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;margin:8px 0 0}.iq dt{font-weight:700;color:var(--cu2)}.iq dd{margin:0}
    .iq-4{grid-template-columns:repeat(4,1fr)}.iq-4 .iq-pick,.iq-4 .opt{min-height:0;padding:10px 12px}@media(max-width:900px){.iq-4{grid-template-columns:1fr 1fr}}.iq textarea,.iq input[type=text]{width:100%}.iq input[type=text]{font:16px var(--body);padding:10px 12px;border:1.5px solid var(--line);border-radius:8px;background:#fff;min-height:44px;color:var(--ink)}.iq label{display:grid;gap:5px;font-weight:700;margin-top:10px}.iq label.tick{display:flex;gap:10px;align-items:center;font-weight:400}.iq label.tick input{width:22px;height:22px;flex:none}
    .iq-n{color:var(--muted);font-weight:400}.iq canvas{width:100%;border-radius:8px;border:2px solid var(--line);display:block}
    .iq table{border-collapse:collapse;width:100%;margin-top:6px}.iq td{border:1px solid var(--line);padding:6px 10px;background:#fff}.iq td:first-child{font-weight:700;white-space:nowrap}
    .iq .tray{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:8px}.iq-chain{display:grid;gap:6px;margin:8px 0;padding-left:1.4em;min-height:30px}.iq-chain li{background:#e3f3e8;border-radius:8px;padding:7px 10px}
    @media(max-width:560px){.iq-scale{grid-template-columns:1fr}.iq-scale .opt{flex-direction:row}}`;
  document.head.appendChild(css);

  /* ---------- 1. Dispatch: a private first stand ---------- */
  const scale = on => `<div class="iq-scale opts">${SCALE.map((s, i) => `<button class="opt ${on === i ? 'on' : ''}" type="button" data-s="${i}" aria-pressed="${on === i}"><kbd>${i + 1}</kbd><span>${s}</span></button>`).join('')}</div>`;
  const bindScale = (p, set) => { const go = n => { const b = p.querySelectorAll('.iq-scale .opt')[n]; if (!b) return; p.querySelectorAll('.iq-scale .opt').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); set(n); };
    p.querySelectorAll('.iq-scale .opt').forEach((b, i) => b.onclick = () => go(i)); return go; };
  function firstStand(L) { const T = plan(L), M = mine(L);
    return wait(done => { let pick = null;
      const p = panel(`<div class="iq">${head('Today’s big question', T.question)}
        <p class="sub">Where do you stand right now? There is no right answer and no score. This is private, and you can change your mind later. ${spkBtn(T.question + ' Where do you stand right now? There is no right answer and no score. ' + SCALE.join(', '))}</p>
        ${scale(null)}<label>What makes you think so? <span class="iq-n">(optional)</span><input type="text" id="iq_why" maxlength="160" placeholder="It could be about school, a game, home or the news."></label>
        <p class="err iq-err" hidden></p><div class="row"><button class="ghost" id="iq_pass" type="button">I’d rather pass</button><button class="go" id="iq_go" type="button">Save my first stand <kbd>Space</kbd></button></div></div>`, 'wide');
      const go = bindScale(p, n => { pick = n; err(p, ''); });
      const fin = pass => { if (!pass && pick === null) return err(p, 'Pick a spot on the scale, or choose “I’d rather pass.”'); M.first = pass ? null : pick; M.why = pass ? '' : val(p, '#iq_why'); save(); closePanel(); done(); };
      p.querySelector('#iq_pass').onclick = () => fin(true); p.querySelector('#iq_go').onclick = () => fin(false);
      ACTIVE_Q = { pick: go, cont: () => fin(false) };
      autoSpeak(T.question + ' Where do you stand right now? There is no right answer and no score. ' + optText(SCALE)); }); }

  /* ---------- 2. Class: four real sources ---------- */
  function gallery(L) { const T = plan(L), M = mine(L);
    return wait(done => { const seen = new Set(); let pick = null;
      const p = panel(`<div class="iq">${head('Real voices · 1785 to 1788', 'Who decided? Whose voice is missing?', `<p class="count" id="iq_n">0 / 4</p>`)}
        <p class="sub">Open all four. One of these people was in the room in Philadelphia. ${spkBtn('Open all four. One of these people was in the room in Philadelphia.')}</p>
        <div class="iq-g iq-4">${T.sources.map((s, i) => `<button class="iq-pick" type="button" data-i="${i}"><b>${i + 1}. ${s.who}</b><br><small>${s.where}</small></button>`).join('')}</div>
        <div id="iq_src" aria-live="polite"></div><div id="iq_ask" hidden><p class="qtext">Which voice would you most want to hear more from? <span class="iq-n">(Any answer counts.)</span></p><div class="iq-g iq-4">${T.sources.map((s, i) => `<button class="opt" type="button" data-v="${i}"><span>${s.who}</span></button>`).join('')}</div></div>
        <div class="row"><button class="go" id="iq_go" type="button" disabled>Next <kbd>Space</kbd></button></div></div>`, 'wide');
      const open = i => { const s = T.sources[i]; if (!s) return; seen.add(i); const say = `${s.who}. ${s.when}. ${s.quote} ${s.plain}`;
        p.querySelectorAll('[data-i]').forEach((b, k) => b.classList.toggle('on', seen.has(k))); p.querySelector('#iq_n').textContent = `${seen.size} / 4`;
        p.querySelector('#iq_src').innerHTML = `<div class="iq-card"><h3>${s.who} ${spkBtn(say)}</h3><small>${s.where} · ${s.when}</small><blockquote>“${s.quote}”</blockquote><p style="margin:0">${s.plain}</p><small>Source: ${s.cite}</small></div>`; autoSpeak(say);
        if (seen.size === T.sources.length) p.querySelector('#iq_ask').hidden = false; };
      const fin = () => { if (pick === null) return; M.voice = T.sources[pick].who; save(); closePanel(); done(); };
      p.querySelectorAll('[data-i]').forEach(b => b.onclick = () => open(+b.dataset.i));
      p.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { pick = +b.dataset.v; p.querySelectorAll('[data-v]').forEach(x => x.classList.toggle('on', x === b)); p.querySelector('#iq_go').disabled = false; });
      p.querySelector('#iq_go').onclick = fin; ACTIVE_Q = { pick: open, cont: fin }; }); }

  /* ---------- 3. Practice Trial: become the expert on one deal, then teach it ---------- */
  const sheet = d => `<div class="iq-card"><h3>${d.name} ${spkBtn(`${d.name}. ${d.a} ${d.b} The deal: ${d.deal} Who gained: ${d.gained} Who paid: ${d.paid} Not in the room: ${d.out}`)}</h3><dl><dt>One side</dt><dd>${d.a}</dd><dt>Other side</dt><dd>${d.b}</dd><dt>The deal</dt><dd>${d.deal}</dd><dt>Who gained</dt><dd>${d.gained}</dd><dt>Who paid</dt><dd>${d.paid}</dd><dt>Not in the room</dt><dd>${d.out}</dd></dl></div>`;
  function expert(L) { const T = plan(L), M = mine(L), G = group();
    return wait(done => { let d = null;
      const p = panel(`<div class="iq">${head('Practice Trial · part 1', G ? 'Split up, then teach each other' : 'Become the expert on one deal')}
        ${G ? `<div class="gtip"><b>Jigsaw for six:</b> students 1 and 5 take representation, 2 and 6 take counting, 3 takes trade and 4 takes the president. Open each sheet in turn. Its expert reads it, then teaches it without looking. Then you’ll sort the clerk’s cards together.</div>` : '<p class="sub">Pick the deal you’re most curious about. You’ll explain it in one sentence.</p>'}
        <div class="iq-g iq-4">${T.deals.map((x, i) => `<button class="iq-pick" type="button" data-d="${i}"><b>${i + 1}. ${x.name}</b></button>`).join('')}</div><div id="iq_sheet" aria-live="polite"></div>
        <div id="iq_teach" hidden><label>Teach it in one sentence. Who gained, and who paid?<textarea id="iq_t" rows="2" maxlength="260" placeholder="In this deal, … gained …, and … paid for it."></textarea></label>
        <p class="err iq-err" hidden></p><div class="row"><button class="ghost" id="iq_loud" type="button">I taught it out loud</button><button class="go" id="iq_go" type="button">Sort the clerk’s cards</button></div></div></div>`, 'wide');
      const seen = new Set();
      const open = i => { if (!T.deals[i]) return; d = T.deals[i]; seen.add(i); p.querySelectorAll('[data-d]').forEach((b, k) => b.classList.toggle('on', G ? seen.has(k) : k === i)); p.querySelector('#iq_sheet').innerHTML = sheet(d);
        p.querySelector('#iq_teach').hidden = G && seen.size < T.deals.length; autoSpeak(d.name + '. The deal: ' + d.deal + ' Who gained: ' + d.gained + ' Who paid: ' + d.paid); };
      p.querySelectorAll('[data-d]').forEach(b => b.onclick = () => open(+b.dataset.d));
      const fin = loud => { const t = val(p, '#iq_t'); if (!loud && words(t) < 6) return err(p, 'Write at least 6 words, or teach it out loud to a partner.'); M.expert = d.name; M.teach = loud ? '(taught out loud)' : t; save(); closePanel(); done(); };
      p.querySelector('#iq_loud').onclick = () => fin(true); p.querySelector('#iq_go').onclick = () => fin(false); ACTIVE_Q = { pick: open };
      if (!G) autoSpeak('Pick the deal you’re most curious about. ' + optText(T.deals.map(x => x.name))); }); }

  /* ---------- 4. Quest: build a case ---------- */
  async function buildCase(L) { const T = plan(L), M = mine(L); if (!RUN) return; const K = { ev: [], claim: null };
    const step1 = () => wait(done => { let c = null;
      const p = panel(`<div class="iq">${head('Build your case · 1 of 3', 'What is your claim?')}<p class="qtext">${T.question} Think about the four deals. ${spkBtn(T.question + ' ' + optText(T.claims.map(x => x.t)))}</p>
        <div class="opts">${T.claims.map((x, i) => `<button class="opt" type="button" data-c="${i}"><kbd>${i + 1}</kbd><span>${x.t}</span></button>`).join('')}</div>
        <label id="iq_ownl" hidden>My claim<input type="text" id="iq_own" maxlength="150" placeholder="The deals were…"></label><p class="err iq-err" hidden></p><div class="row"><button class="go" id="iq_go" type="button">Find my evidence</button></div></div>`, 'wide');
      const pick = i => { if (!T.claims[i]) return; c = T.claims[i]; p.querySelectorAll('[data-c]').forEach((b, k) => b.classList.toggle('on', k === i)); p.querySelector('#iq_ownl').hidden = c.id !== 'own'; err(p, ''); };
      p.querySelectorAll('[data-c]').forEach((b, i) => b.onclick = () => pick(i));
      const fin = () => { if (!c) return err(p, 'Pick the claim closest to what you think.'); const own = val(p, '#iq_own'); if (c.id === 'own' && words(own) < 4) return err(p, 'Write your claim in at least 4 words.'); K.claim = c.id; K.text = c.id === 'own' ? own : c.t; done(); };
      p.querySelector('#iq_go').onclick = fin; ACTIVE_Q = { pick, cont: fin }; if (K.claim) { pick(T.claims.findIndex(x => x.id === K.claim)); if (K.claim === 'own') p.querySelector('#iq_own').value = K.text; }   // back from the evidence
      autoSpeak('What is your claim? ' + optText(T.claims.map(x => x.t))); });
    const step2 = () => wait(done => { const on = K.on || [], warned = new Set(), moved = K.seen && K.seen !== K.text; K.seen = K.text;
      const p = panel(`<div class="iq">${head('Build your case · 2 of 3', 'Choose two pieces of evidence', '<p class="count" id="iq_n">0 / 2</p>')}<p class="qtext">My claim: ${esc(K.text)}</p>
        <div class="row" style="justify-content:flex-start;margin:0 0 4px"><button class="ghost" id="iq_back" type="button">Change my claim</button><span class="iq-n">Evidence can change your mind. Your work here will be saved.</span></div>
        <div class="iq-g">${T.evidence.map((x, i) => `<button class="iq-pick" type="button" data-e="${i}">${x.t}</button>`).join('')}</div><div class="fb" id="iq_fb" aria-live="polite"></div>
        <label>How does your evidence support your claim?<textarea id="iq_x" rows="2" maxlength="260" placeholder="This shows… because…"></textarea></label><p class="err iq-err" hidden></p>
        <div class="row"><button class="ghost" id="iq_loud" type="button">I explained it out loud</button><button class="go" id="iq_go" type="button">Test my case</button></div></div>`, 'wide');
      const fb = t => { p.querySelector('#iq_fb').innerHTML = t ? `<p>${t} ${spkBtn(t)}</p>` : ''; if (t) autoSpeak(t); };
      p.querySelectorAll('[data-e]').forEach((b, i) => b.onclick = () => { const x = T.evidence[i], k = on.indexOf(x);
        if (k >= 0) { on.splice(k, 1); b.classList.remove('on'); fb(''); }
        else if (on.length >= 2) fb('You have two pieces. Tap one to put it back first.');
        else if (K.claim !== 'own' && !x.s.includes(K.claim) && !warned.has(x.id)) { warned.add(x.id); fb('That fact is true, but it may point the other way. Look for one that backs your claim, or tap it again if you can explain the link.'); }
        else { on.push(x); b.classList.add('on'); fb(''); autoSpeak(x.t); }
        p.querySelector('#iq_n').textContent = `${on.length} / 2`; err(p, ''); });
      on.forEach(x => p.querySelector(`[data-e="${T.evidence.indexOf(x)}"]`).classList.add('on')); p.querySelector('#iq_n').textContent = `${on.length} / 2`; p.querySelector('#iq_x').value = K.draft || '';
      p.querySelector('#iq_back').onclick = () => { K.on = on; K.draft = val(p, '#iq_x'); done('back'); };
      const fin = loud => { if (on.length < 2) return err(p, 'Choose two pieces of evidence.'); const t = val(p, '#iq_x'); if (!loud && words(t) < 6) return err(p, 'Explain the link in at least 6 words, or say it out loud to a partner.'); K.ev = on.map(x => x.t); K.link = loud ? '(explained out loud)' : t; done(); };
      p.querySelector('#iq_loud').onclick = () => fin(true); p.querySelector('#iq_go').onclick = () => fin(false); if (moved && on.length) fb('You changed your claim. Check that your evidence and explanation still back it up.'); else autoSpeak('Choose two pieces of evidence for your claim. If the evidence changes your mind, you can change your claim.'); });
    const step3 = () => wait(done => { let w = null;
      const p = panel(`<div class="iq">${head('Build your case · 3 of 3', 'What weakens it?')}<p class="qtext">Strong thinkers name the weak spot themselves. Which one is a challenge for your case? ${spkBtn('Which one is a challenge for your case? ' + optText(T.weak.map(x => x.t)))}</p>
        <div class="opts">${T.weak.map((x, i) => `<button class="opt" type="button" data-w="${i}"><kbd>${i + 1}</kbd><span>${x.t}</span></button>`).join('')}</div><div class="fb" id="iq_fb" aria-live="polite"></div><div class="row"><button class="go" id="iq_go" type="button" disabled>Rest my case <kbd>Space</kbd></button></div></div>`, 'wide');
      const pick = i => { if (!T.weak[i]) return; w = T.weak[i]; p.querySelectorAll('[data-w]').forEach((b, k) => b.classList.toggle('on', k === i)); p.querySelector('#iq_fb').innerHTML = `<p>${w.r} ${spkBtn(w.r)}</p>`; autoSpeak(w.r); p.querySelector('#iq_go').disabled = false; };
      p.querySelectorAll('[data-w]').forEach((b, i) => b.onclick = () => pick(i));
      const fin = () => { if (w) { K.weak = w.t; done(); } }; p.querySelector('#iq_go').onclick = fin; ACTIVE_Q = { pick, cont: fin }; autoSpeak('What weakens your case? ' + optText(T.weak.map(x => x.t))); });
    dlgHide(); E.locked = true;
    do { await step1(); if (!RUN) return; } while (await step2() === 'back' && RUN); if (!RUN) return; await step3(); if (!RUN) return;
    ['on', 'draft', 'seen'].forEach(k => delete K[k]); M.case = K; RUN.possible += 10; RUN.earned += 10; addPts(10); save(); closePanel(); E.locked = true; sfx('chime'); toast('<b>Case complete.</b> It goes on your Charter Page. +10');
  }

  /* ---------- 5. Wrap-Up: did your stand move? then choose how to show it ---------- */
  function lastStand(L) { const T = plan(L), M = mine(L); setStage('Wrap-Up', 8);
    return wait(done => { let pick = null; const had = M.first !== null && M.first !== undefined;
      const p = panel(`<div class="iq">${head('Back to the big question', T.question)}<p class="sub">${had ? `At the start you said <b>${SCALE[M.first]}</b>${M.why ? `: “${esc(M.why)}”` : ''}. Where are you now?` : 'You passed at the start. Where are you now?'} Staying put is fine too. ${spkBtn(T.question + ' Where are you now?')}</p>
        ${scale(null)}<label>What moved you, or kept you in place? <span class="iq-n">(optional)</span><input type="text" id="iq_why" maxlength="160"></label>
        <label class="tick"><input type="checkbox" id="iq_show"> Show my first and last stand on my Charter Page</label><p class="err iq-err" hidden></p>
        <div class="row"><button class="ghost" id="iq_pass" type="button">I’d rather pass</button><button class="go" id="iq_go" type="button">Next <kbd>Space</kbd></button></div></div>`, 'wide');
      const go = bindScale(p, n => { pick = n; err(p, ''); });
      const fin = pass => { if (!pass && pick === null) return err(p, 'Pick a spot on the scale, or choose “I’d rather pass.”'); M.last = pass ? null : pick; M.moved = pass ? '' : val(p, '#iq_why'); M.show = !pass && p.querySelector('#iq_show').checked; save(); closePanel(); done(); };
      p.querySelector('#iq_pass').onclick = () => fin(true); p.querySelector('#iq_go').onclick = () => fin(false); ACTIVE_Q = { pick: go, cont: () => fin(false) };
      autoSpeak(T.question + ' Where are you now? ' + optText(SCALE)); }); }

  /* three simple comic scenes, drawn in code */
  function scene(g, i, x, y, w, h) { const S = w / 300; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.scale(S, S); const H = h / S;
    const R = (c, a, b, d, e) => { g.fillStyle = c; g.fillRect(a, b, d, e); }, O = (c, a, b, r) => { g.fillStyle = c; g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); };
    const man = (a, b, coat, skin) => { R(coat, a - 13, b, 26, 40); O(skin, a, b - 9, 10); };
    if (i === 0) { R('#d9c9a8', 0, 0, 300, H); R('#8fb3c9', 40, 18, 40, 62); R('#8fb3c9', 220, 18, 40, 62); [60, 105, 150, 195, 240].forEach((a, k) => man(a, 78, ['#3a4a6b', '#6d2f3a', '#2f5d50', '#5a4a3a', '#3b3f58'][k], '#e8c4a0')); R('#5a3a22', 24, 112, 252, H); R('#f4ead2', 120, 118, 60, 26); }
    if (i === 1) { R('#b9c9d2', 0, 0, 300, H); R('#8f4a34', 0, 0, 120, H); R('#3a2416', 38, 42, 46, H); O('#d9b55a', 76, 100, 3); R('#8a8f7a', 0, H - 20, 300, 30); [150, 190, 230, 270].forEach((a, k) => man(a, H - 62, ['#7a4a8a', '#a8552f', '#2f6b6b', '#8a6a2e'][k], ['#6b4430', '#a86b45', '#5a3825', '#e0b38f'][k])); }
    if (i === 2) { R('#cfe3ea', 0, 0, 300, H); R('#7da37a', 0, H - 34, 300, 40); R('#efe9dc', 80, 58, 140, H - 92); g.fillStyle = '#c9b48a'; g.beginPath(); g.moveTo(70, 58); g.lineTo(150, 22); g.lineTo(230, 58); g.fill(); [96, 122, 166, 192].forEach(a => R('#cfc4ad', a, 62, 10, H - 98)); [40, 262].forEach((a, k) => man(a, H - 66, ['#2c4a7a', '#8a3b32'][k], ['#8d5a3b', '#e0b38f'][k])); }
    g.restore(); }

  function product(p, L) { const T = plan(L), M = mine(L); let kind = null, chain = [];
    const box = p.querySelector('.refl'); const host = document.createElement('div'); host.className = 'iq'; box.hidden = true; box.after(host);
    const KINDS = [['write', 'Write a short paragraph'], ['comic', 'Caption a three-panel comic'], ['map', 'Build a cause-and-effect map'], ['paper', 'Make it on paper']];
    host.innerHTML = `<p class="qtext" style="margin-top:14px">Choose how to show what you learned ${spkBtn(L.reflect + ' Choose how to show it. ' + optText(KINDS.map(k => k[1])))}</p><p class="sub">${L.reflect.replace('In your own words: ', '')}</p>
      <div class="iq-g iq-4">${KINDS.map(k => `<button class="iq-pick" type="button" data-k="${k[0]}"><b>${k[1]}</b></button>`).join('')}</div><div id="iq_make"></div>
      <details style="margin-top:10px"><summary><b>What strong work does</b> (the same for every choice)</summary><table>${T.rubric.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table></details>`;
    const make = host.querySelector('#iq_make');
    const show = k => { kind = k; p.querySelector('#rferr').hidden = true; host.querySelectorAll('[data-k]').forEach(b => b.classList.toggle('on', b.dataset.k === k));
      if (k === 'write') make.innerHTML = '<label>My paragraph<textarea id="iq_w" rows="4" placeholder="In the … deal, … wanted … and … wanted …. The people who had no voice were …"></textarea></label>';
      if (k === 'comic') { make.innerHTML = `<div class="iq-g">${T.panels.map((n, i) => `<label>${i + 1}. ${n}<canvas width="300" height="170" data-p="${i}" role="img" aria-label="Comic panel: ${n}"></canvas><input type="text" maxlength="90" data-cap="${i}" placeholder="${['What are they saying or deciding?', 'What would someone outside say?', 'Who is in the room now?'][i]}"></label>`).join('')}</div>`; make.querySelectorAll('canvas').forEach((c, i) => scene(c.getContext('2d'), i, 0, 0, 300, 170)); }
      if (k === 'map') { chain = []; make.innerHTML = `<p class="how">Tap 3 to 5 events in the order they happened, so each one leads to the next.</p><ol class="iq-chain"></ol><div class="tray">${shuffle(T.tiles.map((t, i) => i)).map(i => `<button class="card" type="button" data-t="${i}">${T.tiles[i].t}</button>`).join('')}</div><button class="ghost" id="iq_undo" type="button">Undo</button><p class="fb" id="iq_mfb" aria-live="polite"></p><label>The most important link is…<input type="text" id="iq_l" maxlength="160" placeholder="… led to … because …"></label>`;
        const draw = () => { make.querySelector('.iq-chain').innerHTML = chain.map(i => `<li>${T.tiles[i].t} <small>(${T.tiles[i].y})</small></li>`).join(''); make.querySelectorAll('[data-t]').forEach(b => { const on = chain.includes(+b.dataset.t); b.disabled = on; b.classList.toggle('placed', on); }); };
        const say = t => { make.querySelector('#iq_mfb').textContent = t; if (t) autoSpeak(t); };
        make.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const i = +b.dataset.t; if (chain.length >= 5) return say('Five is enough. Undo one to swap it.'); if (chain.length && i < chain[chain.length - 1]) { say(`Check the dates: “${T.tiles[i].t}” (${T.tiles[i].y}) came before your last event.`); return; } chain.push(i); say(''); draw(); });
        make.querySelector('#iq_undo').onclick = () => { chain.pop(); say(''); draw(); }; }
      if (k === 'paper') make.innerHTML = `<p class="how">Draw, write or build it on paper and hand it to your teacher. <a href="${T.print}" target="_blank" rel="noopener">Open the printable version</a></p><label>What will you make, and what will it show?<textarea id="iq_w" rows="2" maxlength="260" placeholder="A poster that shows…"></textarea></label>`; };
    host.querySelectorAll('[data-k]').forEach(b => b.onclick = () => show(b.dataset.k));
    const stop = m => { const e = p.querySelector('#rferr'); e.textContent = m; e.hidden = false; autoSpeak(m); return false; };
    const ready = () => { let text = '';
      if (!kind) return stop('Choose one of the four ways to show what you learned.');
      if (kind === 'write' || kind === 'paper') { text = val(host, '#iq_w'); if (words(text) < 8) return stop('Write at least 8 words in your own words.'); if (kind === 'paper') text = 'On paper: ' + text; }
      if (kind === 'comic') { const c = [0, 1, 2].map(i => val(host, `[data-cap="${i}"]`)); if (c.some(x => words(x) < 3)) return stop('Give each panel a caption of at least 3 words.'); M.caps = c; text = 'My comic: ' + c.map((x, i) => `${T.panels[i]}: ${x}`).join(' / '); }
      if (kind === 'map') { const l = val(host, '#iq_l'); if (chain.length < 3) return stop('Add at least 3 events to your map.'); if (words(l) < 6) return stop('Explain your most important link in at least 6 words.'); M.chain = chain.map(i => `${T.tiles[i].t} (${T.tiles[i].y})`); text = 'My map’s most important link: ' + l; }
      M.kind = kind; M.text = text; save(); p.querySelector('#rf').value = text; return true; };
    p.querySelector('#mk').addEventListener('click', e => { if (!ready()) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  }

  /* ---------- Charter Page: the case, the stand and the comic or map ---------- */
  const extraH = L => { const M = plan(L) && STATE.inq && STATE.inq[L.id]; if (!M || !M.case) return 0; return 400 + (M.kind === 'comic' ? 270 : 0) + (M.kind === 'map' ? 60 + 32 * M.chain.length : 0); };
  function drawExtra(L, g, y) { const T = plan(L), M = mine(L), K = M.case;
    const lab = t => { g.textAlign = 'left'; g.fillStyle = '#6a625a'; g.font = '600 17px Georgia, serif'; g.fillText(t, 110, y); y += 30; };
    const txt = (t, n = 2) => { g.fillStyle = '#22262e'; g.font = '20px Georgia, serif'; y = wrapText(g, t, 110, y, 780, 26, n); };
    lab('MY CASE'); txt('Claim: ' + K.text); K.ev.forEach(e => txt('Evidence: ' + e)); if (!/^\(/.test(K.link)) txt('Why it fits: ' + K.link, 3); txt('What could weaken it: ' + K.weak); y += 14;
    if (M.show) { lab('MY STAND'); txt(`${T.question} First: ${M.first === null || M.first === undefined ? 'passed' : SCALE[M.first]}. Now: ${SCALE[M.last]}.`); y += 14; }
    if (M.kind === 'comic') { lab('MY COMIC'); y -= 14; M.caps.forEach((c, i) => { const x = 110 + i * 266; scene(g, i, x, y, 248, 140); g.strokeStyle = '#22262e'; g.lineWidth = 2; g.strokeRect(x, y, 248, 140); g.fillStyle = '#22262e'; g.font = '17px Georgia, serif'; wrapText(g, c, x, y + 164, 246, 21, 3); }); }
    if (M.kind === 'map') { lab('MY MAP'); M.chain.forEach((c, i) => { txt((i ? '→ ' : '') + c, 1); y += 4; }); } }

  /* ---------- hooks: every other lesson runs exactly as before ---------- */
  const d0 = window.dispatch, c0 = window.classStage, t0 = window.trialStage, w0 = window.wrap;
  window.dispatch = async L => { await d0(L); if (RUN && plan(L)) await firstStand(L); };
  window.classStage = async L => { await c0(L); if (RUN && plan(L)) await gallery(L); };
  window.trialStage = async L => { if (plan(L)) { setStage('Practice Trial', 12); await expert(L); if (!RUN) return; } return t0(L); };
  window.wrap = async L => { if (!plan(L)) return w0(L); if (!mine(L).case || !RUN.cased) { await buildCase(L); if (!RUN) return; } await settled(); if (!RUN) return; await lastStand(L); if (!RUN) return; const r = w0(L); product($('#panel'), L); return r; };
  window.INQ = { plans: PLANS, extraH, drawExtra, async caseStep(id) { const L = level(id); if (!RUN || !plan(L)) return; await buildCase(L); if (RUN) RUN.cased = true; } };
})();
