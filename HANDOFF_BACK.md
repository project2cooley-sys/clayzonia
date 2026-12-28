# Handoff back (in progress)

## Changed
- Ardent and Vane: Headmaster Ardent now uses the female figure and Provost Vane the male figure (looks_cast.js, plus the backup figures' body type in game.js). At the owner's request; differs from the character sheet.
- Item 18: music now drops while a recorded character line plays (it already did for the narrator and the computer voice). Recordings were measured and are already even, so none were changed.
- Item 21: "Read everything aloud" now reads questions, choices, hints, sorting and ordering directions, and feedback. Feedback and hints also have a speaker button.
- Item 22: every clip already had captions. The islands clip's are small handwriting, so the same words also show in large text under it.
- Item 23: calm mode now stops flags, clouds, fountain, statue props, fireworks, blinking lights, the title camera, the Hydra's sway, and the shake, flash and sparks in the Ratification Gauntlet; the train scenery slows down. If the computer asks for reduced motion, a new student starts in calm mode.
- Item 24: at 1180 px wide and under, the objective, stage, buttons and map no longer cover each other.
- Item 25: with chapter codes on, reloading the page used to erase all progress. Each chapter now keeps its own save on the computer (localStorage clayzonia_saves_v1), with "Continue" or "I'm a different student". Lessons also save after each stage, score included. Boss rounds still restart from the beginning.
- Fonts load from this folder instead of Google (font_*.woff2, FONT_LICENSES.txt).
- Items 10-13 (story_look.js, looks_cast.js): one-piece robes with soft folds and a closed front (all robed characters), smaller glasses placed on the eyes, thin scarf ends, dark eyes and brows for fair-haired women (they were painted the hair color), and different trousers and accessories for the officials. Skin, hair and main colors were kept.

- Facts: the 17 corrections the owner approved on Dec 28, 2026 (Selective Service, regulatory agencies, campaign money, Voting Rights Act, Cabinet sorting, Magna Carta, Convention, midnight judges and others), plus the consent-of-the-governed line in Chapter 1, Level 2.
- Clips: the old dialogue box no longer shows behind a clip, and the clip is sized so its buttons stay on screen on short displays.

## Tested (headless browser)
- An automatic player finished lessons and boss rounds start to finish, with some wrong answers on purpose.
- All 33 lessons and 9 boss rounds start without page errors. Save, reload, continue and mid-lesson resume. Music level under a voice. Overlaps at 1366, 1024 (large text), 800 and 640 px wide.

## Not tested
- A real Chromebook, Securly, a real computer voice, or full playthroughs.

## Lines needing re-recording

### Headmaster Ardent (29)
- `66o045` Welcome to Clayzonia Academy, {N}. The Preamble page was torn from a passenger’s copy tonight, and pages have been cut from our founding copy of the Constitution in the archive below us.
- `k53n12` Someone is erasing the rules that limit power. One principle at a time.
- `a36z2e` So we will teach you the principles, one at a time, and you will help us put them back. Rest now. Class begins at dawn.
- `yrufym` The Charter Stone is our oldest monument. Every first-year answers five House placement questions here.
- `1kbpnyu` Answer honestly. There are no wrong answers tonight, only true ones.
- `1aczkpo` Which House will you join?
- `47ykip` Before you sit, one more task.
- `1kck4lx` The face of the Charter Stone is carved with the six goals of the Preamble. Tonight, on the train, you saw six troubles. Match each trouble to the goal that answers it.
- `3bqh9b` {N}, the camps are shouting at each other. The blackout has every level of government reaching for the same problems at once.
- `1pi7mt7` Eight disputes. For each one, decide which government should handle it, then carry it to that camp. And then, the hard part: getting all three to accept the answer.
- `xhpsn` Three camps, one answer, {N}. Supreme within its powers. Sovereign within theirs.
- `1l5qj8k` You know what kept the lights on in the story the Clarion keeps printing? Not one government. All of them, at once, each doing the part it was built for. A strongman would have you think that’s weakness. It’s the strongest thing we have.
- `1quyna9` Here is a question to take with you, since you know I can’t help myself: what happens to a free people that stops believing it can govern itself?
- `do1ydj` Three camps in these woods: the United States to the north, the State of Georgia to the west, Clayton County to the south. Each holds some power. Ask each one what it can do, and decide what kind of power it is.
- `ic2nku` Five kinds of power: enumerated, implied, concurrent, reserved, denied. The Founders tried the Articles of Confederation first, with almost all the power in the states, and it nearly failed. Federalism was their second try.
- `1ck4a8o` Start at the stone. Then hear each camp’s side.
- `xtbdb2` The national government is supreme within its powers. The states are sovereign within theirs. Where exactly the line falls, Americans have argued for more than two hundred years.
- `d91lo0` The counter on that board tracks an imaginary amendment. Take it through every step of Article V.
- `1fn2vmu` Two-thirds to propose, three-fourths to ratify. Eleven thousand proposals, twenty-seven amendments. The Founders made the Constitution hard to change, so that a frightened majority couldn’t rewrite it overnight.
- `v34473` Visit the county camp, City Hall, the state camp and the referendum box. Bring good questions.
- `1ewz4ks` The government you meet most often isn’t in Washington. It’s the county clerk, the city water department, the school board, and the sheriff. And it answers to you, at the ballot box, in referendums and recalls.
- `eyv2gm` Welcome to House Assembly. Your scarf suits you. Assembly students think every problem can be solved with a good committee.
- `1193r3n` Your answers point to House Assembly. You may accept it, or choose for yourself. Consent of the governed starts tonight.
- `24wz0h` Welcome to House Mandate. Your scarf suits you. Mandate students are sure they run the place.
- `14y8u1z` Your answers point to House Mandate. You may accept it, or choose for yourself. Consent of the governed starts tonight.
- `13ugcvh` Welcome to House Verdict. Your scarf suits you. Verdict students answer every argument with “cite your source.”
- `dwt32` Your answers point to House Verdict. You may accept it, or choose for yourself. Consent of the governed starts tonight.
- `859tzi` Welcome to House Commons. Your scarf suits you. Commons students are always handing out flyers.
- `cohtm9` Your answers point to House Commons. You may accept it, or choose for yourself. Consent of the governed starts tonight.

### Provost Vane (1)
- `1hepi43` Welcome, {N}. I am Provost Vane. If you ever find the rules here… slow, come and see me. I get things done.

### Headmaster Ardent: Chapter 9 opening lines with no recording today (4)
- Level 1: "Hello, {N}. You may know me as the headmaster…"
- Level 2: "{N}, three Gulf states have passed laws…"
- Level 3: "{N}, people are saying the Constitution could be rewritten…"
- Level 4: "Last lesson in the woods, {N}…"

## Pilot: Chapter 2, Level 2 (The Philadelphia Room) - waiting for the owner's preview
Lives in `inquiry.js` and changes this lesson only. Off switch: localStorage cz_inquiry='0', then reload.
- Dispatch: a private first stand on the big question. No score, passing allowed.
- Class: the six cards are shorter; four real sources follow, with "Who decided? Whose voice is missing?"
- Practice Trial: become the expert on one deal and teach it (group path: jigsaw for six), then the usual sort.
- Quest: "Who proposed it?" is replaced by building a case: claim, two pieces of evidence, what weakens it.
  Students can go back from the evidence and change their claim; their evidence and writing are kept.
- Wrap-Up: return to the first stand, then choose a paragraph, comic, cause-and-effect map or paper. One rubric.
- `print_philadelphia_room.html`: four printable pages, including a discussion card.
- No recorded line changed, so there is nothing new to re-record.
Tested: automatic play start to finish in four setups (solo and group; comic, map, paragraph, paper; 640 to 1366 wide), no page errors. Neighboring lessons c2l1, c2l3, c3l1 and c8l4 also finish.
Not tested: a real student, a real Chromebook, how the read-aloud voice sounds, how long the lesson takes in class.
Quotes checked against: Madison's notes, Aug 8, 1787 (Avalon Project); Treaty of Hopewell, Article 12; McHenry's journal (Library of Congress); Prince Hall petition, Feb 27, 1788 (Massachusetts Historical Society).

## Small approved fixes
- Gulf memo now reads "Inspect meat and poultry plants on the Gulf coast" (Agriculture).
- Delaware now says "the fewest people of any state"; Rhode Island says "smallest in land". Neither line had its own recording.

## Repository
Moved from mrcooley-design to project2cooley-sys. The old address redirects for git.

## Batch 3: Boundary Woods and Assembly Wing (`detail.js`) - waiting for the owner's preview
Far things are simple; near things gain shape, movement and extras. Off switch: localStorage cz_detail='0', then reload.
- People: one still figure far away, moving nearby; the closest turn and wave. Trees: flat pictures far away, real trees nearby.
- Plants grow in, sway and lean away from the player. Chairs simplify far away and swivel up close.
- New extras: campfires, butterflies, drifting leaves, desk papers, rippling flags, light under the domes. Calm mode stops the movement; low graphics drops most extras.
- Average over five views each (pieces drawn / triangles): Woods 183 to 125 / 343k to 73k. Assembly 514 to 76 / 281k to 79k. Moving body parts in the Assembly: 292 to 10-63.
- Memory: entering an area left about 409 small textures behind every time; now about 31.
- In calm mode, background people in these two areas now stand naturally instead of in the model's blank pose.
Tested: all Chapter 4 and 9 lessons and both bosses played to the end, plus samples elsewhere; calm mode and low graphics; no page errors.
Not tested: a real Chromebook. Speeds measured here come from a computer with no graphics chip.

## Sound (`sound.js`) - waiting for the owner's preview
- Theme music plays only on the title page and character select. All other music requests, the Charter Page fanfare included, are now silent.
- Every location has its own quiet mix (table at the top of sound.js). The campfire and Cloister fountain get louder as you walk up to them.
- Background sounds drop to under half while anyone speaks and to a quarter during clips. Calm mode halves them.
- The Pressroom press thumps about a third as often; the Court gavel is much softer.
- The Métis clip is muted because its soundtrack is only music. The other 11 clips have narration and effects, no music, and are unchanged.
- The old music is still inside game.js, unused, in case it is wanted back.
- New files: amb_room, amb_study, amb_train, amb_water, amb_wind, amb_night, amb_fire and knock_radio (.mp3), made with code.
Measured: every location about -34 to -43 dB, far below the voices. Not tested: how it sounds to a person, or on Chromebook speakers.
