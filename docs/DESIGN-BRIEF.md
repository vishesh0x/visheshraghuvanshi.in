# Design brief: visheshraghuvanshi.in

For the builder. Research only, no site was built in this pass. Date: 20 December 2026.
Owner: Vishesh Raghuvanshi. Personal site, not professional. Portfolio stays on visheshraghuvanshi.cv.
Sections: Now, Life list, Bookshelf, Sketchbook, Milestones, Dashboard (login).
Hard rules from Vishesh: warm journal feel, cream paper, serif display, animated icons throughout and tasteful, reduced motion respected, no em dashes in any copy or UI text. Ship with clearly dummy demo seed data. Everything editable from the dashboard. Fork friendly. One click clear demo data.

## 1. Direction in five lines (unslop method, adapted)

- Product: a personal journal on the open web. One person, kept over years.
- Character: warm, handwritten in the margins, unhurried. A notebook that happens to be a website.
- World: cream paper, brown ink, a red pencil, a green bookmark ribbon, ruled lines, taped corners, date stamps.
- Moments that carry colour: the red pencil accent on the active nav mark, a done life list item, the Now date stamp. Nowhere else by default.
- Signature detail: a hand drawn underline stroke under the current section title and under links on hover, drawn in with stroke dashoffset. It is the one motif repeated everywhere, so the site reads as one hand.

If swapping the name and colours would make this design fit any SaaS landing page, it has failed. It must only fit a personal journal.

## 2. What the research actually found

### 2.1 Attached skills, read in full, scripts reviewed and not run

Extracted to `research/skills/brand-reel-studio/` and `research/skills/d3motion-pro/`.

**brand-reel-studio v10** (34 files, 1.1 MB zip)
- Contents: `SKILL.md` (67 lines), references `build.md`, `critique.md`, `motion.md`, `portable.md` (409 lines, the big one), `review.md`, `studio-contract.md`, `ten-brands.md`, `white-and-boards.md`, assets `reel.html` and `studio.html`, example reels, and scripts `build.py`, `check-motion.mjs`, `check-studio.mjs`, `compare.py`, `export-boards.py`.
- What it is: a logo and brand identity studio workflow. Show logo concepts first, then build a brand guide, a looping SVG motion reel, and an offline studio page with exports.
- Script review: `build.py` assembles locally authored brand projects, validates SVG (rejects script, foreignObject, event handlers, external hrefs), embeds fonts as data URLs, and optionally calls Inkscape as a subprocess for bounds. `export-boards.py` also shells out to Inkscape. No network calls, no eval, no destructive commands found in a grep for curl, fetch, eval, rm. Safe in intent, but not needed here, so nothing was run.
- Applicable here: motion choreography thinking (section 6), the critique rubric, small size icon testing at 16, 24, 48, 128 px, one accent ranked by job, hide the logo and ask what still identifies it, inspect real rendered frames instead of trusting syntax, keep approved elements unchanged during revisions.
- Not applicable, do not import: its rule that light canvases must be opaque #FFFFFF and never ivory or cream. Vishesh asked for cream paper, so user direction wins and that rule is rejected for this site. Also reject: six slide brand boards, logo concept workflow, 20 to 30 second reels, studio export hub, example brands (Velocity, Groovlet and the ten studies). Do not copy any example brand, palette, or choreography.

**d3motion-pro** (6 files, 19 KB zip)
- Contents: `SKILL.md` (88 lines), references `design-tokens.md`, `interactions.md` (27 recipes), `motion-engine.md`, `ui-patterns.md`, and `scripts/d3motion-core.js`.
- What it is: spring physics UI and deterministic motion graphics, tied to d3motion.pro export.
- Script review: `d3motion-core.js` is pure math helpers (clamp, mix, spring, soft, expo, io, spring presets, a spring solver). No network, no DOM writes in the part read, no eval. Safe, but do not copy it wholesale. Reimplement the two or three helpers actually needed, in the site's own code, so there is no mystery dependency.
- Applicable here: spring presets and where each belongs, concentric radii, tabular numbers for animated counts, crossfade state swaps instead of hard threshold swaps, animate only transform and opacity (plus clip-path and stroke-dashoffset), reduced motion rule, anti-slop checklist, checkbox checkmark draw, copy button crossfade, pagination dot stretch, odometer for counts.
- Not applicable, do not import: its dark neutral plus royal blue palette, Plus Jakarta Sans or Inter as display, bento motion grids, cursor refine demos, goo menus, jelly sliders, magnetic buttons, the `window.d3Motion` export hook, and its "every card must feel alive" pressure. On a journal, most things should be still. Alive everywhere becomes noise.

### 2.2 Named skills searched on the web

Nothing was installed or run. Downloaded instructions were treated as untrusted and only principles were extracted.

1. **unslop: found, but the name is ambiguous. Three different things use it.**
   - Design one, most likely intended: https://github.com/heydamir/unslop by Damir Sokolovsky. Audit first, five line direction, then nine passes in order: spacing, color, icons, copy, type, layout, details, visuals, motion. Tells it hunts: purple gradients, glows, gradient text, emoji labels, shouty copy, uneven spacing, arbitrary values like mt-[13px]. Licence reported as CC BY 4.0. Trust: author is a checkable designer, repo is readable, principles are sound. It ships snapshot scripts, so do not run them blind.
   - Writing one: unslop in Cursor pstack by Lauren Tan, forked in several repos, for removing AI tells from text. Also useful here for copy. Its rule to avoid em dashes matches Vishesh's own rule.
   - A third "Linear Precision" unslop by avivgerz-hue that pushes an obsidian dark system and an `npx unslop-mcp` audit. Reject for this site: wrong look, and it wants you to run an npx package.
   - Taken: audit before editing, direction in five lines, pass order with spacing first and motion last, one tinted neutral ramp, three text roles, one accent used rarely, no hue to hue gradients, no glows, emoji never as icons, copy with no exclamation marks and no hype words.

2. **hallmark: found.** https://github.com/nutlope/hallmark by Hassan El Mghari at Together AI, MIT. Anti AI slop design skill: structural variety so consecutive builds do not converge, one idea per screen, a hard floor of rules, slop test gates, pre-emit self critique on philosophy, hierarchy, execution, specificity, restraint, variety. Trust: named author, large adoption, readable source. Caution: it is aimed at landing pages, not app or dashboard UI, and some floor rules are rigid (for example never one italic word in a roman heading, hero fully visible at 1280 by 800). Taken: every colour and font through a token, never `transition: all`, never animate width, height, top or left, `overflow-x: clip`, score the result on the six axes before calling it done, vary structure per section instead of repeating one card grid.

3. **ui-ux-pro-max: found.** https://github.com/nextlevelbuilder/ui-ux-pro-max-skill by Next Level Builder, MIT. A searchable local database: about 80 styles, 194 product palettes, 74 font pairings, 141 UX guidelines, icons, GSAP presets, chart types, stack guidance, queried by a Python search script. Trust: very large adoption, MIT, script is described as standard library only with no network calls. Caution: it is a data dump, so its output is generic by design and can push a template look. There is also a paid premium tier upsell. Taken only as a checklist: accessibility and touch targets first, then performance, layout, type and colour, animation, forms, navigation. Do not let its palette or style picks override section 3 below.

4. **impeccable: found.** https://github.com/pbakaus/impeccable by Paul Bakaus, Apache 2.0, grew out of Anthropic's frontend-design skill. One skill, about 23 to 24 commands (critique, audit, polish, distill, animate, bolder, quieter and so on), seven domain references (typography, colour and contrast, spatial, motion, interaction, responsive, UX writing), and a deterministic detector for AI design tells. Trust: named, credible author, open licence, large adoption. Caution: installer and engine binary, plus a paid Pro tier. Do not install. Taken: its anti-pattern list, which is the sharpest of the set: no Inter for everything, no purple to blue gradients, no cards nested in cards, no grey text on coloured backgrounds, no rounded square icon tile above every heading, no side tab borders, no bounce easing everywhere, no dark glows, watch line length, cramped padding, small touch targets, skipped heading levels.

5. **Andrej Karpathy skills: found, with a naming caveat.** https://github.com/multica-ai/andrej-karpathy-skills (originally forrestchang). Karpathy did not write it. Jiayuan Zhang turned Karpathy's January 2026 post about coding agent mistakes into one short CLAUDE.md, also packaged as a skill named karpathy-guidelines. Four rules: think before coding, simplicity first, surgical changes, goal driven execution. Trust: text only, no code to run, ideas are sound. Licence declared MIT in files though no LICENSE file was detected in one check. Taken as build discipline, not design: state assumptions, minimum code that solves it, touch only what the task needs, define checkable success criteria and loop until verified. For this site that means: no framework extras, no animation library if CSS and a little JS do it, verify with screenshots at real sizes.

### 2.3 Where the sources conflict, what wins

- Cream paper (Vishesh) beats brand-reel-studio white rule and d3motion neutral surfaces.
- Serif display (Vishesh) beats d3motion and unslop Linear Inter or Plus Jakarta defaults, and agrees with impeccable's warning against Inter everywhere.
- Stillness with small animated icons (Vishesh, tasteful) beats d3motion "every card alive" and brand reel continuous motion.
- One red pencil accent beats ui-ux-pro-max palette variety and d3motion per domain accents. Small functional colours for status are allowed, listed in section 3, and they stay muted.
- Hallmark structural variety applies between sections, not inside the dashboard, where consistency matters more.

## 3. Design system

### 3.1 Palette, light warm (default)

All colours through tokens. No literal colour outside the token block.

| Token | Hex | Use |
|---|---|---|
| --paper | #FAF3E7 | page background, cream paper |
| --paper-raised | #FFFDF8 | cards, entries, dashboard panels. Warm white, never pure #FFFFFF |
| --paper-sunken | #F3E9D7 | trays, code, input wells, shelf boards |
| --paper-edge | #E8DCC6 | hairlines, ruled lines, borders |
| --ink | #2B2118 | primary text. Contrast on paper 14.28 to 1 |
| --ink-soft | #5C4A38 | secondary text. 7.64 to 1 |
| --ink-faint | #7A6753 | captions, dates, meta. 4.89 to 1, smallest text only at 13px and up |
| --pencil | #A63D2A | the one accent. Active nav, links, done marks, primary button. 5.73 to 1 on paper, paper text on it also 5.73 to 1 |
| --pencil-soft | #F2DDD4 | accent tint background for selected rows, demo badge |
| --ribbon | #3F6212 | success, finished, growing. 6.42 to 1 |
| --ochre | #8A5A12 | warning, in progress, demo data marker. 5.36 to 1 |
| --ochre-soft | #F5E7C8 | demo banner and badge background |

Rules: no gradients except a barely visible paper vignette if wanted, and even then one hue, paper to paper-sunken, never hue to hue. No glows. No coloured shadows. Shadow colour is always warm brown at low alpha: `0 1px 2px rgba(43,33,24,.06), 0 8px 24px -8px rgba(43,33,24,.12)`.

Paper texture: optional, very subtle. Use an inline SVG feTurbulence noise at 3 to 4 percent opacity as a fixed overlay, pointer-events none. If it costs performance or looks dirty on mobile, drop it. The cream colour alone carries the feel.

### 3.2 Palette, warm dark

Not black, not blue grey. Lamplight on brown paper.

| Token | Hex | Use |
|---|---|---|
| --paper | #1E1710 | page background |
| --paper-raised | #2A2016 | cards and panels |
| --paper-sunken | #17110B | wells and trays |
| --paper-edge | #3D2F20 | hairlines |
| --ink | #F3E9D7 | primary text. 14.72 to 1 |
| --ink-soft | #C9B79C | secondary. 9.06 to 1 |
| --ink-faint | #A8957A | meta. 6.11 to 1 |
| --pencil | #E07856 | accent. 5.90 to 1 on paper, dark text on it 5.90 to 1 |
| --pencil-soft | #3A241B | accent tint |
| --ribbon | #A3B86B | success. 8.12 to 1 |
| --ochre | #D9A94A | warning and demo marker |
| --ochre-soft | #33270F | demo background |

Theme choice: respect prefers-color-scheme first visit, manual toggle in nav, stored choice wins. Toggle icon is a sun and moon crossfade, see section 5. No flash of wrong theme: inline a tiny script in head that sets data-theme before paint.

### 3.3 Typography

Free fonts, OFL, via Fontsource self hosted or Google Fonts. Self host with Fontsource if the stack allows, so forks work offline and there is no third party request. Request only axes used.

- Display serif: **Fraunces**, variable, opsz 9 to 144, wght 300 to 700, SOFT and WONK axes available. Set `font-optical-sizing: auto`. Headlines weight 500 to 600, never 800 or 900. Letter spacing -0.01em at large sizes. WONK on for the site name and section titles only, off in body headings, so it feels hand set without becoming a gimmick.
- Text serif: **Newsreader**, variable, opsz 6 to 72, wght 400 to 600, italics. Body copy, Now entries, book notes, milestone text. 18px, line height 1.65, measure 62 to 68 characters.
- Sans for UI and dashboard: **Inter** is banned as a default look here, so use **Public Sans** or **Instrument Sans**, variable, 400 to 600. Nav, labels, buttons, forms, dashboard tables. 15px UI, 13px meta.
- Handwriting, sparingly: **Caveat**, wght 500 to 600. Margin notes, demo badge scribble, empty state asides, sketch captions, "replace me" hints. Never for body text, never below 18px, never for anything a visitor must read to navigate. Maximum one handwritten element per screen region.
- Mono for dates and counts where alignment matters: **IBM Plex Mono** 400 to 500, or the sans with tabular numbers. Prefer tabular numbers in the sans to save a font file. Use mono only in dashboard for IDs, slugs, and seed markers.

Type scale, 1.25 ratio, rem based:
- Display XL (site name on home): clamp(2.75rem, 6vw, 4.5rem), Fraunces 560, line height 1.02
- H1 section title: clamp(2.25rem, 4.5vw, 3.25rem), Fraunces 540, line height 1.08
- H2: 1.75rem Fraunces 540, line height 1.15
- H3: 1.25rem Fraunces 560, line height 1.25
- Body: 1.125rem Newsreader 420, line height 1.65
- UI: 0.9375rem sans 450, line height 1.5
- Meta and captions: 0.8125rem sans 500, ink-faint, letter spacing 0.01em
- Eyebrow labels: use rarely, at most one per section, 0.75rem sans 600, uppercase, letter spacing 0.12em, ink-faint. An eyebrow above every heading is an AI tell, so most sections get none. Prefer a date or a handwritten note instead.

Sentence case headings. No title case. No italic single word inside a roman heading as decoration. Italics are for book titles and real emphasis in Newsreader.

### 3.4 Spacing, layout, radii

- 4px base grid. Spacing tokens: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128. No one off values. Smaller space inside a group than between groups.
- Page container: max width 1120px, side padding 24px mobile, 40px tablet, 64px desktop. Reading column: max width 680px.
- Section rhythm: 96px between major sections desktop, 64px mobile. Section title block then 32px then content.
- Radii, concentric rule from d3motion: inner radius equals outer radius minus padding, minimum 4px. Tokens: --r-card 16px, --r-panel 12px, --r-tile 10px, --r-row 8px, --r-input 8px, --r-pill 999px. Journal feel means modest radii. No rounded-3xl on everything. Sketchbook photos get 4px radius like taped prints. Book covers get 3px on the left edge look, see section 4.
- Borders: 1px solid --paper-edge. Ruled lines under list rows instead of boxed cards wherever the content is a list. Cards only where the thing is an object: a book, a sketch, a milestone photo.
- Touch targets minimum 44px. Focus visible: 2px solid --pencil, offset 2px, never removed.
- `overflow-x: clip` on html and body. Never 100vw.

## 4. Layout per section

Global chrome:
- Top bar, sticky, paper at 92 percent opacity with backdrop blur 8px only here, hairline bottom border. Left: site name in Fraunces with a small animated mark (section 5). Centre or right: nav links Now, Life list, Bookshelf, Sketchbook, Milestones. Right: theme toggle, Dashboard link (quiet, sans, ink-soft; becomes "Open dashboard" when logged in).
- Mobile: nav collapses to a bottom bar with five icon plus label items, 56px tall, safe area padding, active item gets pencil underline stroke and filled icon state. This suits a journal you check on a phone. Top bar keeps name and theme toggle only.
- Footer: one ruled line, then name, year, a handwritten "kept by hand, mostly" style line only if Vishesh writes it, links to .cv site and email if he wants them public, and a small "Fork this journal" link if the repo is public. No newsletter box, no social icon row by default.
- Home is not a marketing hero. It opens like a journal cover plus today's page: site name large, one or two lines in Newsreader about what this place is (editable in dashboard), the Now entry latest first, then a contents list of the five sections as a table of contents with dotted leaders and counts, like a book index. Counts animate with tabular numbers. That contents list is the signature layout. No three feature cards, no CTA buttons, no stats band.

**Now**
- Single reading column, 680px. Date stamp at top in mono or small caps sans: day, date, place if set. Entries newest first, each with date, optional title in Fraunces H3, Newsreader body, optional photo with taped corner treatment.
- A thin vertical margin line on desktop at left of the column, with handwritten margin notes in Caveat aligned to entries when present. On mobile margin notes become inline asides under the entry.
- Populated: as above. Empty: see section 7. Demo: entries carry the demo marker, section 8.

**Life list**
- Not a to-do app. A list of things to do in life, grouped by state: Dreaming, Planning, Done. Or by theme if Vishesh prefers, editable groups in dashboard. Default groups by state because done items deserve their own moment.
- Each item: hand drawn style checkbox (animated check draw when done), title in Newsreader 20px, one line why it matters in ink-soft, optional target year or place as meta, done date and a short note or photo when completed.
- Done items: title gets a pencil strikethrough stroke that draws in, ink-soft, plus ribbon green date. Not greyed out to invisibility. Done is the point.
- Progress shown as a sentence, not a dashboard widget: "14 of 60, so far" with a thin hand ruled progress line, pencil fill, width animated by transform scaleX. No percentage ring, no confetti.
- Filters as quiet text tabs with sliding underline, not pills with icons.

**Bookshelf**
- Real shelf metaphor, restrained. Books as cover thumbnails standing on a shelf board line (--paper-sunken board, 6px, with soft shadow under). Grid 3 columns mobile, 5 to 6 desktop. Cover aspect 2 by 3, object-fit cover, 3px radius, 1px edge border.
- States: Reading now (one book featured larger at top with progress line and current page note), Finished, Want to read. Tabs or stacked shelves by state.
- Each book: title, author, rating as small filled dots or stars drawn as SVG (5, pencil fill), one line note, finished date. Hover or focus lifts the book 4px and tilts -1deg, like pulling it from the shelf. Reduced motion: no lift.
- No cover image: generate a clothbound placeholder in CSS. Solid muted colour chosen from a fixed set of six cloth colours by hashing the title, title and author set in Fraunces on the cover, thin double rule frame. Never a gradient blob, never initials in a circle.
- Cloth colours: #7A3B2E, #3F6212, #8A5A12, #44546A, #6B4E71, #2F5D5A, with cream text. Check contrast per colour before shipping.

**Sketchbook**
- Masonry-ish grid with varied aspect ratios, images as taped prints: paper-raised mount padding 10px, 4px radius, slight rotation alternating -0.6deg and 0.5deg on desktop only, tape strip at top centre (semi transparent ochre-soft rectangle, 64 by 18px, rotate -2deg). Rotation off on mobile and reduced motion.
- Caption under each in Caveat 20px plus date in meta sans. Click opens a lightbox: paper background, image large, caption, prev and next arrows, keyboard support, close on escape, focus trapped.
- Uploads go through Cloudflare image transformation, so serve responsive sizes and never distort aspect ratio.

**Milestones**
- Vertical timeline, one ruled line down the left on mobile, centre alternating on desktop only if entries have photos, otherwise left aligned list is calmer. Default: left line at 24px, entries to the right, date in meta, title Fraunces H3, text Newsreader, optional photo.
- Node on the line is a small animated icon per milestone type (flag, star, home, plane, book, pencil) that draws in when scrolled into view.
- Year markers as large Fraunces numerals in ink-faint at the side, sticky while that year scrolls past on desktop.

**Dashboard**
- See section 9. Same paper and ink, denser, sans led, no handwritten font except demo hints.

## 5. Animated icon plan

Principle: icons are hand drawn line icons, one set, one stroke. 24px viewBox, stroke width 1.75, round caps and joins, currentColor, no fills except active state accents. Draw them as inline SVG components so parts can animate. Do not use emoji as icons anywhere. Do not use a rounded square tile behind every icon.

Techniques allowed, in order of preference:
1. Stroke draw: `pathLength="1"`, stroke-dasharray 1, stroke-dashoffset animated 1 to 0. For checkmarks, underlines, timeline nodes, empty state drawings.
2. Small transform: translate, rotate, scale on a named part of the icon, transform-origin set per part. For page turn, flag wave, pencil wiggle.
3. Crossfade swap: two layered states, opacity crossfade with soft easing. For theme toggle, copy to copied, play states. Never hard swap at a threshold.
4. Spring pop: scale 1 to 0.92 to 1.06 to 1, only on selection or completion. Use the d3motion pop feel (stiffness 520, damping 16) approximated in CSS with cubic-bezier(0.34, 1.56, 0.64, 1) over 320ms. No bounce easing on layout.
5. Ambient loop: only two places in the whole site, listed below, slow and pausable. Everything else animates on interaction or first entry, then rests.

Timing: hover 160 to 220ms, state change 240 to 360ms, draw in 480 to 700ms, page entry stagger 40ms per item, maximum total 400ms. Easing: ease-out cubic `cubic-bezier(0.22, 1, 0.36, 1)` for entry, ease-in-out for crossfades, spring bezier only for pop. Never linear for physical movement, never `transition: all`.

Reduced motion: `@media (prefers-reduced-motion: reduce)` sets all icon animation durations to 0.01ms, removes loops, rotation, lift, parallax and stagger, keeps instant state change plus a 120ms opacity fade. Also honour it in JS for scroll triggered draws: show final state immediately. Content must never depend on animation to become visible. If JS fails, icons show complete.

Per place:

- **Site mark**: a small open notebook or a pencil drawing a line. On load, the line draws once under the name (600ms), then rests. On hover, pencil tip moves 2px and line redraws. Ambient: none.
- **Nav, Now**: a sun or clock. Hover: hands rotate to a new time, 300ms. Active: sun rays draw in, pencil colour.
- **Nav, Life list**: a flag on a pole or a checklist. Hover: flag waves (skew or path morph, 2 cycles, then rest). Active: check draws in the box.
- **Nav, Bookshelf**: a book. Hover: cover opens, right page rotates -18deg around spine. Active: bookmark ribbon slides down 4px in ribbon green.
- **Nav, Sketchbook**: a pencil. Hover: pencil tilts and draws a short squiggle beneath. Active: squiggle stays, pencil colour.
- **Nav, Milestones**: a winding path with a star. Hover: dash offset travels along path once. Active: star fills pencil and pops once.
- **Nav, Dashboard**: a key or a desk lamp. Hover: key turns 25deg. Keep quiet, it is not a public section.
- **Theme toggle**: sun and moon crossfade with rotate 40deg and scale 0.8 to 1, 320ms. Label updates for screen readers.
- **Life list checkbox**: empty hand drawn square with slightly uneven corners. Checking draws the tick stroke 360ms, then the title strikethrough draws 400ms, then a tiny pop. Unchecking reverses without pop.
- **Book rating**: stars fill left to right with 40ms stagger on entry only if the book is in view. Hover on dashboard rating input previews fill.
- **Reading progress**: bookmark ribbon icon slides along the progress line as page count changes in dashboard preview.
- **Sketchbook**: camera or pencil empty state draws itself. Lightbox arrows slide 3px on hover. Close icon rotates 90deg on hover.
- **Milestones nodes**: type icon stroke draws in on scroll into view, once, 500ms, threshold 0.4, then rests. Year numeral fades in.
- **Now date stamp**: stamp icon presses down scale 1.04 to 1 with slight rotate -2deg on entry, like a rubber stamp. Once per page load.
- **Copy link, share**: copy icon crossfades to check plus "Copied" text, resets after 1600ms (d3motion recipe, kept).
- **External link**: arrow slides up right 2px on hover.
- **Form states**: success check draws, error icon shakes once with damped 4px movement, loading spinner is a pencil drawing a circle, stroke dash rotating, not a generic ring. Respect reduced motion: static "Saving" text instead.
- **Empty states**: larger 64 to 80px line drawings, section 7, draw in once.
- **Ambient loops, only two**: the Now sun rays breathe very slowly (opacity 0.7 to 1, 4s) on the home contents list only, and the demo badge pencil scribble underline redraws every 8s in dashboard only. Both stop under reduced motion and when tab hidden. If either annoys Vishesh, delete both. Stillness is the default.

Icon accessibility: decorative icons aria-hidden true. Icon only buttons get aria-label. State conveyed by icon also in text (Done, Reading, Demo). Colour never the only signal.

## 6. Motion rules for the whole site

- Motion explains a change or rewards a completion. If it does neither, cut it.
- One gesture per screen region. Nav underline, section title underline, and link underline are the same stroke motif, so they count as one idea.
- Entry: content fades and rises 8px, stagger 40ms, total under 400ms. No repeated fade ins on scroll for every paragraph. Scroll trigger only for milestone nodes, life list progress line, and sketchbook prints (fade only).
- Page transitions: if Astro view transitions are used, keep them to a 180ms crossfade plus nav underline slide. No slide, zoom, or morph theatrics. Disable under reduced motion.
- Hover lifts: maximum translateY -4px, shadow grows slightly, 200ms. Cards do not tilt in 3D. No magnetic buttons, no goo, no jelly, no cursor followers, no parallax backgrounds.
- Numbers that change (counts, progress, page numbers) use tabular numbers and roll or crossfade, never jitter layout. Odometer only in dashboard totals, small.
- Verify motion by watching it: record or screenshot mid animation frames, check first and last frames match resting states, check no text collision during nav underline slide. Syntax passing is not visual review (brand-reel-studio rule, kept).
- Performance: animate transform and opacity only, plus stroke-dashoffset and clip-path where named. No animating width, height, top, left. Will-change only during animation, removed after.

## 7. Empty states

Every section ships with a designed empty state, because demo data can be cleared in one click and forks start empty. Empty is a normal state, not an error.

Pattern for all: centred in the section column, 72px line drawing icon that draws in once, one Fraunces line, one Newsreader sentence, and if logged in, one primary button to add the first item. If not logged in, no button and no login nag. Handwritten Caveat aside optional, one per empty state maximum.

- Now empty: blank page with a pencil resting. "Nothing written yet." Sentence: "The first entry will land here." Logged in button: "Write the first entry".
- Life list empty: flag on a hill, no flag raised yet. "No dreams listed yet." Sentence: "Add the first thing you want to do in this life." Button: "Add a dream".
- Bookshelf empty: empty shelf board with one bookend. "The shelf is empty." Sentence: "Books you are reading will stand here." Button: "Add a book".
- Sketchbook empty: blank taped print. "No sketches yet." Sentence: "Drawings will be taped up here." Button: "Add a sketch".
- Milestones empty: path with a starting dot. "The path starts here." Sentence: "Milestones will mark the way." Button: "Add a milestone".
- Search or filter with no results (dashboard and bookshelf): smaller, no big drawing. "Nothing matches that." plus a clear filter text button.
- Image missing or failed: paper-sunken block with pencil icon and caption text, same aspect ratio, no broken image glyph.

Empty state copy is editable in dashboard settings, with these as defaults, so a fork can change the voice without code.

## 8. Demo seed data pattern

Requirement: clearly dummy data, everything editable, one click clear, fork friendly.

Data rules for the builder:
- Every seeded row carries `is_demo = 1`. Real rows created or edited by the owner become `is_demo = 0`. Editing a demo row in dashboard asks nothing, it just saves and flips the flag, with a small toast: "Saved. This is yours now."
- Seed content must be obviously fictional and warm, never plausible personal facts about Vishesh. Use a fictional keeper voice: for example a Now entry about watering a plant named after a planet, a life list item about learning to juggle oranges, a book with an invented title and author, a sketch placeholder drawing, a milestone about the first page of this journal. Never seed his real dreams. The four examples he mentioned in conversation (horse riding, flying an aircraft, bungee jumping, Everest) were examples only and must not appear as his list.
- Seed images: generated line drawings or simple SVG placeholders stored in the repo, not stock photos of people or places. Label sketch seeds as demo in the caption.
- Counts: seed enough to show populated states well. Suggested: 3 Now entries, 9 life list items across states with 2 done, 8 books across states with 1 reading, 6 sketches, 5 milestones. Enough to judge layout, not so much that clearing feels heavy.

Public site indicator, tasteful:
- If any demo data is visible on a page, show one small marker, not a badge on every item. Placement: under the section title, a Caveat note in ochre with a pencil scribble underline: "demo entries, replace them in the dashboard" when logged in, and "demo entries" when logged out. 18px Caveat, ochre colour, no pill background, no warning triangle.
- Individual demo items get a tiny ochre dot before the date or in the corner of the card, with title attribute and screen reader text "demo entry". Subtle enough for a visitor, clear enough for the owner.
- Home contents list: if demo data exists anywhere, one line under the contents in ink-faint sans: "Showing demo entries. Clear them in the dashboard." Logged out visitors see "Showing demo entries." only.
- No modal, no banner across the top, no red. Demo is a feature for forks, not an error.

Dashboard indicator and first run:
- First login with demo data present: a welcome panel at top of dashboard, paper-raised, ochre-soft left border 3px, Fraunces heading "Make it yours", three short steps in sans: 1. Edit anything, it becomes yours. 2. Or clear all demo data in one click. 3. Change the site name, about line, and empty state words in Settings. Buttons: "Clear demo data" (pencil solid), "Keep exploring" (quiet, dismisses panel for this session), "Open settings" (text link).
- Persistent until demo count reaches zero: a slim bar under dashboard header: pencil icon, "Demo data: 31 entries" with tabular count, buttons "Clear all demo data" and "View site". Bar uses ochre-soft background, ochre text for the label, ink for counts. It disappears completely when count is zero. No nagging after that.
- Clear demo data flow: one click opens a confirm dialog, not a page. Dialog lists counts per section, states real entries are kept, primary button "Clear demo data", cancel quiet. After clearing: success check draw animation, toast "Demo data cleared. The journal is yours.", dashboard refreshes to empty states with add buttons, public site shows empty states. Offer undo for 10 seconds in the toast if the backend can soft delete, otherwise state clearly in dialog that it cannot be undone. Prefer soft delete with a `deleted_at` so undo is real.
- Per section in dashboard: demo rows show an ochre "Demo" chip (11px sans 600 uppercase, ochre-soft background, ochre text, pill radius) next to the title, plus filter tabs All, Mine, Demo. Bulk action per section: "Clear demo in this section".
- Settings page: site name, about line, keeper name, empty state copy, footer line, social links, theme default. All seeded with demo values and marked demo until edited. A fork should never need to edit code to remove Vishesh's name. Check: search the codebase for his name outside seed and config defaults before shipping the fork story.

## 9. Dashboard and admin look

Same journal, working clothes. Paper background, sans led, denser, calm.

- Layout: left sidebar 240px desktop (collapses to top bar plus horizontal scroll tabs on mobile), content max width 960px, padding 32px. Sidebar: site name small, nav with animated icons matching public nav plus Overview, Settings, View site, Log out. Active item: pencil-soft background, pencil text, underline stroke on icon.
- Overview: greeting in Fraunces, date, demo bar if present (section 8), then counts per section as a ruled list with dotted leaders like the home contents, each row linking to its editor. Recent edits list below. No chart widgets, no stat cards with big numbers and trend arrows. If a chart is ever needed, one thin line in pencil on paper, labelled plainly.
- Editors: list plus form. List rows: drag handle (six dots, keyboard reorder with buttons for accessibility), title, state chip, demo chip if present, date, edit and delete icon buttons with labels. Form: labels above inputs in sans 13px 600, inputs paper-raised, 1px paper-edge border, 8px radius, 44px height, focus pencil border plus ring. Textareas in Newsreader 17px so writing feels like the site. Image upload: dashed border drop area, preview as taped print, alt text field required with a hint.
- Save behaviour: explicit Save button primary pencil solid, plus autosave draft indicator for long text ("Draft saved 10:42" in ink-faint, tabular time). Success: check draw in button, text crossfades to "Saved", resets after 1600ms. Errors: inline under field in pencil colour with icon, summary at top if multiple. Never toast only for errors.
- Delete: confirm dialog naming the item, destructive button in pencil colour (it is the red here), cancel quiet. Undo toast where soft delete allows.
- Login page: centred card on paper, site name Fraunces, key icon that turns on focus in password field, email and password fields, "Forgot password" link (Resend flow), error shake once. No social login buttons unless Vishesh asks. Rate limit message in plain words.
- Tables only where tabular data is real, for example a list of entries with dates. Header row ink-faint uppercase 11px, row hairlines, no zebra stripes, hover paper-sunken.
- Density: row height 52px, form field gap 20px, section gap 40px. Dashboard must work at 360px wide without horizontal scroll.

## 10. Anti-slop checklist for the builder

Score before calling any screen done. Philosophy, hierarchy, execution, specificity, restraint, variety, 1 to 5 each. Anything under 3 gets a revision pass.

- No purple or blue gradients, no gradient text, no glows, no glassmorphism except the top bar blur.
- No emoji as icons, labels, or bullets. No decorative emoji in headings.
- No Inter everywhere, no Arial, no system font stack as the design. Fraunces, Newsreader, chosen sans, Caveat sparingly.
- No three identical feature cards, no hero plus features plus CTA plus footer template, no stats band, no testimonial carousel.
- No rounded square icon tile above every heading. No cards nested in cards. No side tab accent borders except the demo welcome panel, which is functional.
- No eyebrow label above every heading. At most one per section, usually none.
- No grey text on coloured backgrounds. Text on pencil uses paper colour. Text on cloth book covers uses cream.
- No exclamation marks in UI copy. No hype words: seamless, unlock, supercharge, elevate, journey as a noun for a list, curated, vibrant, delve. Plain words, sentence case.
- No em dashes anywhere. Search the built output for the character before shipping. Use commas, colons, or full stops.
- Spacing only from the token scale. No arbitrary pixel values in markup. Equal things equal size. Group spacing smaller than section spacing.
- One accent. Pencil red carries action and active state. Ribbon green and ochre only for status and demo. If a screen has three bright colours competing, remove two.
- Hierarchy by size, weight, and space before colour or shadow. Headings weight 540 to 600, not 800.
- Every image is real content or a labelled demo drawing. No stock blob, no fake photo, no avatar initials in gradient circles.
- Icons one set, one stroke, tested at 16px. If an icon is unclear at 16px, simplify the drawing, do not add a label tile.
- Motion passes section 6. Reduced motion tested, keyboard tested, focus visible, contrast checked, 320, 375, 414, 768 widths checked with screenshots actually looked at.
- Demo data obviously demo, editable, clearable in one click, empty states designed. A fork can remove every trace of the original owner from dashboard and settings alone.
- Copy says what a thing is. "Life list", "Bookshelf", "Sketchbook". No greeting headline, no "Welcome back" with a wave, no unverifiable claims.

## 11. Build notes, minimal

- Stack already chosen by Vishesh: Astro, Hono, Cloudflare image transformation, D1, R2, Resend for forgot password if needed, repo vishesh0x/visheshraghuvanshi.in. This brief does not change that.
- Keep JS small. Icons as inline SVG components with CSS animation. Scroll draws with one IntersectionObserver. Spring pop with CSS bezier. No animation library unless a specific interaction proves it needs one, and then justify it in the PR.
- Tokens in one CSS file, light and dark blocks. No literal colours or font families outside token blocks.
- Fonts self hosted via Fontsource variable packages where possible. Subset latin. Preload display and text serif only.
- Success criteria, checkable: home, five sections, dashboard, login render populated and empty and demo states at 375 and 1280 widths in light and dark; reduced motion on and off; clear demo flow works and undo works if promised; no em dash character in output; contrast ratios in section 3 verified in the built CSS; screenshots reviewed by a human eye before done.

## 12. Sources

Attached, read locally: `research/skills/brand-reel-studio/SKILL.md` and references, `research/skills/d3motion-pro/SKILL.md` and references. Scripts reviewed, none run.

Web, searched 20 December 2026, nothing installed or run:
- unslop design: https://github.com/heydamir/unslop
- hallmark: https://github.com/nutlope/hallmark
- ui-ux-pro-max: https://github.com/nextlevelbuilder/ui-ux-pro-max-skill
- impeccable: https://github.com/pbakaus/impeccable
- Andrej Karpathy skills: https://github.com/multica-ai/andrej-karpathy-skills
- Fraunces, Newsreader, Caveat are OFL variable fonts on Google Fonts and Fontsource, with optical size axes on Fraunces (9 to 144) and Newsreader (6 to 72).
