# Clayzonia - Civics Lessons: handoff notes

A working 3D browser civics RPG (Three.js r128) set in Clayzonia, Georgia, played by
high school American Government students on school Chromebooks.

## Working rules (from the owner)
- Build on what exists. Do not start over. Do not remove or rewrite working features without asking.
- No magic, wands, or Harry Potter names.
- School-appropriate: no crime, gore, or sexual content.
- Historically accurate dates, votes, people and events. If unsure of a fact, say so instead of guessing.
- Self-contained, works behind Securly school filtering, education-style title.
- Free assets only.
- Small character models. When graphics and performance conflict, choose performance.
- High text contrast. IEP-friendly: short rounds, instant feedback, read-aloud, calm mode, no dead-end failures.
- American narrator voice.
- No story spoilers in menus, maps, previews, or locked content.
- The character sheet for the story cast is internal; never show it to students.
- `main` is the students' live site (GitHub Pages). Never push or merge to `main`. Work on a branch.

## Files
- index.html: load order matters.
- game.js: the game. About 8.5 MB with embedded base64 data. NEVER print or read it whole;
  search with `rg -o ".{0,100}pattern.{0,100}" game.js`, or edit by exact string replacement.
- remaster.js: visual, motion and audio polish. world.js: open-world town. opening_film.js: opening.
- looks_cast.js: one design per named character. story_look.js: builds and animates them.
  Turn new designs off with localStorage cz_newlook='0'.
- voices_*.js, voices_lazy.js: recorded dialogue (491 clips).
- cut_*.mp4, opening.mp4: pre-rendered videos (they still show the old character designs).
- CHANGES.txt, REMASTER.txt, CREDITS.txt: history and asset credits. Keep credits up to date.

## Current state
- Unpublished on top of `main`: a new clip and unscored due process question (Chapter 7, Level 3),
  3D pause during clips, narration loading after the title screen, re-recorded dialogue
  (one voice per character, narrator for the rest), and new character designs in every scene.
- Every lesson started without page errors in a headless browser. Not all were played to the end.
- Not tested on a real Chromebook.

## Open items
- Owner to decide: "Headmaster Josephine Ardent" looks and sounds male, and "Provost Aurelian Vane"
  female (inherited from the original 3D figures). Swapping needs design and voice changes.
- Videos still use the old character designs.
- Owner's own list of further edits: (add here)

## Voices
Do not delete or regenerate recordings. If you change a spoken line, list it under
"Lines needing re-recording" in your handoff summary. Recordings are keyed to the line text.

## Testing
Serve the folder (`python3 -m http.server 3000`) and open http://localhost:3000.
Keep the browser console free of errors. Keep draw calls low (renderer.info.render.calls).

## Handing back
Work on a branch named `claude-edits`, started from `claude-handoff`. Commit in small steps.
When finished, write HANDOFF_BACK.md: what changed, what was tested, what was not,
lines needing re-recording, and any facts you were unsure of.
