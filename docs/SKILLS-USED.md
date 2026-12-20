# Skills used: honest account

Date: 20 December 2026. Vishesh asked whether the skills he named
were actually used. Short answer: yes as principles, no as
installed code. Nothing untrusted was installed or run blindly.
The two attached skill zips were extracted, read in full, and
their scripts reviewed line by line for network calls, eval and
destructive commands; none were executed. The five named skills
were found on the web, read as untrusted instructions, and only
principles were taken. Full findings are in research/DESIGN-BRIEF.md
section 2; this note maps each skill to visible evidence in the
built site.

## unslop (heydamir/unslop)

Found: Damir Sokolovsky design audit skill, CC BY 4.0 reported.
The name is ambiguous; a writing version and a Linear Precision
version also exist and were not used.
Applied: audit before editing, five line direction (brief section
1), pass order spacing then colour then icons then copy then type
then layout then details then motion, one tinted neutral ramp,
three text roles, one accent used rarely, no hue to hue gradients,
no glows, emoji never as icons, plain copy. Visible in the token
block and icon set in src/styles/global.css and
src/lib/icon-paths.ts, and in copy across src/pages.
Rejected: the Linear Precision obsidian direction and its npx
audit package. Wrong look, and running an npx package from a
skill is exactly what was avoided.

## hallmark (nutlope/hallmark)

Found: Hassan El Mghari anti slop design skill, MIT.
Applied: every colour and font through tokens, never
transition all, never animate width, height, top or left,
overflow-x clip, structural variety between sections (contents
index, shelf, timeline, taped prints, ruled lists instead of one
repeated card grid), self critique before calling screens done.
Visible in src/styles/global.css and the five section layouts.
Rejected: rigid landing page floor rules that fight a journal,
for example hero fully visible at one viewport size. The home is
a cover plus contents, not a landing hero.

## ui-ux-pro-max (nextlevelbuilder)

Found: searchable database of styles, palettes, font pairings and
UX guidelines, MIT, with a paid tier upsell.
Applied: only as a checklist order. Accessibility and touch
targets first (44px targets, focus rings, contrast table in
FONT-PALETTE-RESEARCH.md), then performance, layout, type and
colour, animation, forms, navigation.
Rejected: letting its palette or style database pick the look.
A data dump produces template output; the journal identity came
from the brief instead. Its search script was not run.

## impeccable (pbakaus/impeccable)

Found: Paul Bakaus design skill, Apache 2.0, grew out of the
frontend-design skill, with an installer, engine binary and paid
Pro tier. Not installed.
Applied: the anti-pattern list, which is the sharpest of the set.
No Inter everywhere, no purple gradients, no cards in cards, no
grey text on coloured backgrounds, no rounded square icon tile
above every heading, no side tab borders except the functional
demo panel, no bounce easing on layout, line length and touch
targets watched. Visible across src/styles/global.css.
Rejected: installer and engine binary. Principles only.

## Karpathy skills (multica-ai/andrej-karpathy-skills)

Found: not written by Andrej Karpathy. Jiayuan Zhang distilled
Karpathy January 2026 post on coding agent mistakes into four
rules: think before coding, simplicity first, surgical changes,
goal driven execution.
Applied: build discipline, not design. No animation library, CSS
and a little JS only, one shared icon source instead of two
copies, checkable success criteria verified with typecheck, tests,
build and screenshots looked at by eye.
Rejected: treating the name as Karpathy authorship. It is a
distillation and is credited as such here and in the brief.

## brand-reel-studio v10 (attached zip)

Found: logo and brand identity studio workflow, 34 files.
Scripts build.py and export-boards.py reviewed: local assembly,
SVG validation, optional Inkscape subprocess, no network, no
eval, no destructive commands. None run.
Applied: motion choreography thinking, critique rubric, icon
testing at 16, 24, 48 and 128px (the contact sheet checks 16, 20,
22 and 64px in light and dark), one accent ranked by job, inspect
real rendered frames instead of trusting syntax, keep approved
elements unchanged during revisions.
Rejected: its rule that light canvases must be opaque white and
never cream. Vishesh asked for cream paper, so user direction
wins. Also rejected: brand boards, logo concept workflow, reels,
studio export hub, and every example brand and palette.

## d3motion-pro (attached zip)

Found: spring physics UI and motion graphics recipes, tied to a
commercial export tool. Its core script is pure math helpers;
reviewed, not copied wholesale and not run as a dependency.
Applied: spring pop feel approximated with one CSS bezier,
concentric radii tokens, tabular numbers for counts, crossfade
state swaps (theme toggle, copy to copied), animate only
transform, opacity, clip-path and stroke-dashoffset, reduced
motion rules, checkbox tick draw, copy crossfade timing.
Visible in the icon and motion sections of src/styles/global.css.
Rejected: dark neutral plus royal blue palette, Plus Jakarta or
Inter display, bento motion grids, goo menus, jelly sliders,
magnetic buttons, cursor demos, and the pressure that every card
must feel alive. On a journal, stillness is the default and only
two ambient loops exist in the whole site.

## Safety summary

Attached scripts: reviewed, none run. Named skills: read only,
nothing installed, no npx, no installer, no engine binary.
Principles were reimplemented in the site own code. Where skills
conflicted with Vishesh direction (cream paper, serif display,
tasteful stillness, one red accent), Vishesh direction won.
