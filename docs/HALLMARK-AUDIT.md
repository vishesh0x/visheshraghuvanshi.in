# Hallmark audit: visheshraghuvanshi.in

Date: 20 December 2026.
Site head: 1447a1b.
Auditor: Muse.
This audit changes no code.
This audit pushes no code.

## 1. Hallmark facts

- Source: https://github.com/nutlope/hallmark
- Clone path: `~/workspace/hallmark-skill/`
- Clone commit: 04977e15f3dfd6ee4b74c887dac3eb52665d6c92
- Commit date: 11 November 2026.
- Version: 2.0.0. The version is in `package.json`.
- Author account: nutlope. The last commit author name is Youssef.
- Maker line in the README: Made by Together AI.
- Licence: MIT.
- Skill entry: `skills/hallmark/SKILL.md`.
- Gate list: `skills/hallmark/references/gates.md`.
- Audit method file: `skills/hallmark/references/redesign.md`.
- The clone has 50 theme files in `references/themes/`.
- The clone has 26 reference files.
- The clone has 10 scripts in `skills/hallmark/scripts/`.
- This audit ran no Hallmark script.
- The clone content failed an execution risk check.
- The check bars script runs from the clone.
- This audit read the clone text only.
- A person applied each gate by hand.
- The `sloplint.mjs` tool did not run.
- Machine gate counts can differ from the counts in this report.

## 2. Method

Hallmark audit stops before any edit.
The audit loads `gates.md` section 1, section 4, and section 5.
The audit walks the judged gates from screenshots.
The audit reports findings by tier.
Each finding cites a gate number.
Each finding cites a file and a line, or a screenshot.
The audit gives the lightest depth that settles each finding.
Depths are polish, restyle, and full.
Polish fixes tells, contrast, states, motion, and tokens.
Restyle changes colour, type, radius, shadow, and motion.
Full changes the system and the composition.

Genre: editorial.
Scope: public pages are pages. Dashboard pages are app screens.
The design direction is the owner choice.
The direction is a quiet journal.
Warm paper. Burnt sienna accent.
Newsreader for titles. Hanken Grotesk for text.
Plain top bar. Ink panel footer.
This audit does not mark the direction as a fault.
This audit marks execution faults only.

### Pages in scope

Home. Now. Life list. Life list detail.
Bookshelf. Book detail. Sketchbook.
Milestones. Milestone detail. Stats.
Contact. Privacy. Terms. 404.
Login. Setup. Dashboard overview.
Dashboard life list, books, drawings, milestones.
Dashboard inbox, settings, and security.

### Evidence

- The audit used a local build with sample data.
- The audit took 57 screenshots.
- Screenshot folder: `screenshots/hallmark-audit/`.
- Desktop width: 1440 pixels.
- Mobile width: 390 pixels.
- Themes: light and dark.
- The audit read each screenshot.
- The audit measured render values in a browser.
- Widths checked: 320, 375, 768, 1280, 1440, and 1920 pixels.
- No page had horizontal scroll at those widths.
- Setup was complete in the local build.
- The setup route showed the login page in the local build.
- The audit read the setup page code and the login screenshot.

## 3. The read

Line 1: The page is a personal journal. A visitor reads entries. A visitor can send one message.
Line 2: The type system works and stays. Two faces. One accent. Left aligned heads. Hairline rules.
Line 3: The worst tells are template punctuation, literal colours outside tokens, and equal tile rows.
Line 4: Sample drawing dates show 1969. Field edges fail contrast. The footer focus ring fails contrast.

## 4. Scores

Hallmark defines no total score.
Hallmark defines tiers and grades.
Grades are FAIL, REFLEX, WAIVED, WARN, ANSWERED, and NOTE.
Hallmark defines a pre-emit critique with six axes.
Each axis scores 1 to 5.
This audit gives the critique for the site as found.

| Axis | Score | Reason |
| --- | --- | --- |
| P, philosophy | 4 | The journal has a clear tone. |
| H, hierarchy | 4 | Heads survive a squint test. |
| E, execution | 3 | Token debt and small defects remain. |
| S, specificity | 4 | The index shape fits one person. |
| R, restraint | 4 | Decoration is low. |
| V, variety | 3 | Pages share one rhythm. |

Weakest axes: E and V.
Fix E first. Polish settles most E faults.

### Counts

- Floor FAIL findings: 11.
- Reflex findings: 14.
- Reflex waived by owner choice: 1.
- Finish findings: 8.
- Plain defects with no gate: 3.
- Gates with a pass: the rest of section 4.

Counts group one fault type as one finding.
One finding can cover many lines.

## 5. Floor findings

Floor gates never waive.
Fix each Floor finding at polish depth, unless a note says more.

### F-01. Gate 48 and gate 7a. Literal colours outside tokens

Gate 48: a colour literal outside the token block fails.
Gate 7a: `#fff` outside the token block fails.

Evidence:

- `src/styles/global.css` has 41 literal colours after line 100.
- `#12110e` appears 13 times after the token block.
- `#fff` appears 8 times after the token block.
- The admin sidebar has a second palette in literals.
- Sidebar background: `#12110e`. Text: `#f4f1e8`.
- Sidebar muted text: `#8a8578`. Nav text: `#b9b4a6`.
- `src/lib/site.ts:221` holds six cloth colours for book covers.
- `src/lib/logo.ts:64` holds three literal colours.
- `src/layouts/Base.astro:75` holds theme colour `#F4F1EA`.
- The theme colour stays light in the dark theme.

Effect: a token change does not change the full site.
The dark theme and the light theme can drift apart.

Fix: lift each literal into a token.
Add sidebar tokens, footer tokens, and cloth tokens.
Set the theme colour from the active theme.

Depth: polish.

### F-02. Gate 20. No Hallmark stamp

Gate 20: the first lines of CSS hold the Hallmark stamp.
`src/styles/global.css` starts with a design comment.
The comment is clear. The comment is not a Hallmark stamp.

Effect: no machine record of waivers or critique.
This fault is process debt. The fault is not a visual fault.

Fix: add a stamp only if Hallmark runs on this site again.
Do not add a stamp for form alone.

Depth: polish.

### F-03. Gate 63. Template punctuation

Gate 63: middle dot meta strings fail.
Arrows glued to link text fail.
Decorative status dots before labels fail.

Evidence:

- Contents rows end with an arrow. `src/pages/index.astro:146`.
- Mobile menu rows end with an arrow. `src/layouts/Base.astro:189`.
- Footer text reads Back to the top with an up arrow. `src/layouts/Base.astro:276`.
- Stats rows end with an arrow. See `desktop-stats-light.png`.
- Recent item titles start with an ochre dot. See `desktop-home-light.png`.
- Sketch titles start with an ochre dot. See `desktop-sketchbook-light.png`.
- Admin meta joins facts with middle dots. `src/pages/admin/books.astro:66`.
- Admin recent edits join kind and date with a middle dot. `src/pages/admin/index.astro:179`.
- Life list rows add a middle dot before the word next. `src/pages/life-list.astro:176`.

The ochre dot carries one fact: the entry is a sample.
The dot still reads as a status dot.
A text chip can carry the same fact with no dot.

Fix: remove glued arrows.
Use columns, hairlines, or a verb as the label.
Replace the sample dot with the Demo chip from the dashboard.
Join admin meta with line breaks or columns.

Depth: polish.

### F-04. Gate 54. Eyebrow labels

Gate 54: short inert type before a heading fails.
Legal forms include a byline, a time, and a label element.

Evidence:

- Contents rows start with ordinal numbers 01 to 06. See `desktop-home-light.png`.
- Mobile menu rows start with ordinal numbers 01 to 07. See `mobile-menu-open-light.png`.
- Now rows put a category label over each title. See `desktop-home-light.png`.
- Recent items put a category label over each title.
- Footer columns start with small heads: Site, Social links, Legal pages.
- Dashboard sidebar groups start with Content and Site labels.

Judgement: the Now labels carry a fact. Reading is not Drawing.
The ordinal numbers carry no fact. The numbers announce order only.
Footer heads name link groups. The heads help a screen reader.
The ordinal numbers are the clear eyebrow fault.

Fix: remove ordinal numbers, or make each number a real count.
Keep labels that carry a fact.
Keep footer heads as headings.

Depth: polish.

### F-05. Gate 40. Field edge contrast

Gate 40: a field edge needs 3 to 1 contrast or more.

Evidence:

- Light field edge `--line` on `--surface`: 1.36 to 1.
- Dark field edge `--line` on `--surface`: 1.28 to 1.
- Input border rule: `src/styles/global.css` near line 967.
- See `desktop-contact-light.png`. Fields read as faint boxes.

Body text contrast is strong.
Light ink on paper: 15.56 to 1.
Light ink2 on paper: 8.17 to 1.
Light ink3 on paper: 5.21 to 1.
Dark ink on paper: 15.17 to 1.
Dark ink3 on paper: 5.89 to 1.
Accent text on paper: 5.49 to 1 in light, 7.64 to 1 in dark.

Fix: give fields a darker edge token.
Use ink3 for the field edge, or a new field edge token.
Keep hairline rules faint. Rules are not field edges.

Depth: polish.

### F-06. Gate 26a. Focus ring contrast on the footer

Gate 26a: a focus ring needs 3 to 1 contrast or more.
The ring must appear at once.

Evidence:

- Ring rule: `src/styles/global.css` near line 133.
- Ring colour is `--cobalt`. The value is green.
- Green on light paper: 5.46 to 1. Pass.
- Green on the ink footer: 2.85 to 1. Fail.
- The footer holds many links. See `desktop-home-light.png`.

Fix: set a light ring colour inside the footer and the sidebar.
Use the dark theme green value there. Contrast is 9.14 to 1 on dark paper.

Depth: polish.

### F-07. Gate 10a. Width transition

Gate 10a: never animate width, height, top, or left.
Evidence: `src/styles/global.css:644` transitions width for 600ms.
The rule animates the reading progress line.

Fix: animate transform scaleX. Set transform origin to the left.

Depth: polish.

### F-08. Gate 34. 100vw width

Gate 34: never use 100vw widths.
`overflow-x: clip` must sit on html and body.

Evidence:

- `src/styles/global.css:477` uses 100vw in the footer wordmark size.
- Clip rules exist. No horizontal scroll measured at six widths.
- The fault is a rule fault, not a visible fault today.

Fix: size the wordmark from the container width.
Use container query units, or a clamp with rem values.

Depth: polish.

### F-09. Gate 50. Display heads and image tracks

Gate 50: image grid tracks use `minmax(0, 1fr)`.
Display heads carry `overflow-wrap: break-word` and `min-width: 0`.

Evidence:

- No `overflow-wrap` rule exists in `global.css`.
- Detail grid uses a bare 1fr track. `src/styles/global.css:920`.
- Reading feature uses `190px 1fr`. `src/styles/global.css:758`.
- A long owner name or title can force overflow.

Fix: add break-word and min-width to display heads.
Change image tracks to `minmax(0, 1fr)`.

Depth: polish.

### F-10. Gate 76. Empty image source

Gate 76: an image with no source fails.
The sketchbook lightbox image starts with an empty source.
The image starts with empty alt text.
See `desktop-sketchbook-light.png` for the grid. The lightbox stays hidden.

Fix: create the image element on open, or set a real placeholder source.
Set alt text from the drawing title on open.
Return focus to the drawing button on close.

Depth: polish.

### F-11. Gate 39a. Input focus from border

Gate 39a: a focus ring must not come from border alone.
Border width must not shift between states.

Evidence:

- Input focus removes the outline. `src/styles/global.css` near line 970.
- Focus changes border colour and adds a soft shadow.
- Border width stays 1px. No shift occurs.
- The soft shadow is faint. Contrast of the shadow is low.

Fix: keep the border. Add an outline at 3 to 1 or more.
Use the focus ring token for fields too.

Depth: polish.

## 6. Plain defects

These defects have no gate number.
A plain defect gets a fix at any depth.

### D-01. Sample drawing dates show 1969

Evidence:

- Home shows 20 Dec 1969 for the latest drawing. See `desktop-home-light.png`.
- Sketchbook shows 1969 dates for all three drawings. See `desktop-sketchbook-light.png`.
- The API returns drawn_date 1969-12-20 for the first drawing.
- Seed offsets are minus 12, minus 30, and minus 55 days. `src/lib/seed.ts:48`.
- The sketch list is a module level constant.
- Workers give module scope code an epoch clock.
- The date maths runs at module load. The base date is 1 January 1970.

Effect: sample data looks broken on first run.
A fork owner sees a false date in three places.

Fix: compute sketch dates inside the seed function.
Do not compute dates at module load.

Depth: polish.

### D-02. Count grammar

Evidence:

- Stats reads: 1 books are in progress. See `desktop-stats-light.png`.
- Dashboard reads: 1 messages need a reply. See `desktop-admin-overview-light.png`.
- Dashboard reads: 1 unread messages.

Fix: add singular and plural forms for each count line.

Depth: polish.

### D-03. Token names from old designs

Evidence:

- `--cobalt` holds a green value in both themes.
- `--verm`, `--mari`, `--pink`, and `--cream` remain.
- `--mono` points to the sans face.
- Alias tokens repeat the same values in a second layer.

Effect: a new editor reads the wrong colour from the name.
The focus ring reads as cobalt. The ring shows green.

Fix: rename tokens to role names.
Use accent, done, sample, paper, ink, and line.
Keep old names as aliases for one release, then remove the aliases.

Depth: polish.

## 7. Reflex findings

A Reflex gate is a model default.
A build can waive one Reflex gate on the record.
Fix or waive each finding.

### R-01. Gate 65. The named look. Waived

Gate 65: cream paper, a high contrast serif display, and a terracotta accent.
The site has warm paper, Newsreader display type, and burnt sienna.
The owner chose this direction.
The owner pinned the look in his own commits.
Guard result: waived by owner choice.
This audit does not mark the direction as a fault.

### R-02. Gate 42. Chrome by reflex

Gate 42: the AI nav and the AI footer need a named decision.
Nav: wordmark left, inline links, button right, hairline under.
Footer: link columns, social row, copyright line.
See `desktop-home-light.png`.

The footer wordmark breaks the template. The wordmark is the signature.
The nav is plain by owner choice.

Fix: name the chrome in a design note, or change one element.
A name on the record settles the gate.

Depth: polish.

### R-03. Gate 3. Equal tile rows

Gate 3: three equal columns of icon tiles read as a template.

Evidence:

- Recent items: four equal columns. Icon and label over each title.
- Sketchbook: three equal columns.
- See `desktop-home-light.png` and `desktop-sketchbook-light.png`.

The sketchbook grid is a gallery. Equal columns fit a gallery.
Recent items mix four kinds. Equal columns flatten the kinds.

Fix: vary recent item widths.
Give the drawing more width. Give text items less width.

Depth: polish for recent items. No change for the sketchbook grid.

### R-04. Gate 9. One section rhythm

Gate 9: each section separated the same way reads as a template.
Every section uses a hairline and a similar gap.
Home, stats, contact, and dashboard pages share the rhythm.

Fix: vary two seams.
Use a tinted band once. Use more space once.
Keep hairlines as the main device.

Depth: polish.

### R-05. Gate 77. Thin sections

Gate 77: a body under three quarters of the container reads thin.

Evidence:

- Life list content sits in the left half at desktop width. See `desktop-life-list-light.png`.
- Bookshelf sections leave the right half empty. See `desktop-bookshelf-light.png`.
- Stats lower half holds one short section. See `desktop-stats-light.png`.
- Security and inbox pages leave the right half empty.

Reading width is a valid reason for a narrow column.
The empty right half still needs a job.
A margin note column can hold counts, dates, or filters.

Fix: put section facts in the right margin.
Do not widen prose past a good measure.

Depth: polish.

### R-06. Gate 78. Small section heads

Gate 78: the median h2 under the hero needs 40px or more at 1440 width.
Home h2 sizes measured: 22px, 48px, 13px, 13px, 13px.
Contents head is 22px. Footer heads are 13px.
Recent items head is 48px.

Footer heads are link group labels. Small size fits the role.
The Contents head is a section head at label size.

Fix: raise section heads to a section size.
Keep footer heads small, and use a lower heading level or a p element.

Depth: polish.

### R-07. Gate 59. Section gaps

Gate 59: gaps under 120px between sections at 1440 width need a guard.
Section gaps on home measure under 120px.
The journal is dense by design. Rules separate the sections.
Guard result: dense structure with rules. The guard holds.
Record the guard in a design note.

Depth: polish.

### R-08. Gate 25. Long prose lines

Gate 25: running prose width stays from 45ch to 75ch.
Life list summary width measured 1144px at 19px type.
The line holds about 110 characters.
See `desktop-life-list-light.png`.

Fix: cap summary and note prose at 65ch.
Keep tables and rows at full width.

Depth: polish.

### R-09. Gate 24b. Off scale spacing

Gate 24b: spacing stays on a scale.
No `--space-*` tokens exist.
Padding, margin, and gap values use many literal sizes.
Common values: 8, 10, 12, 14, 16, 18, 20, 24, 28, and 40 pixels.
Odd values include 3, 7, 11, 13, 26, and 44 pixels.

Gate 24a passes only because no space token exists.
The absence of a scale is the fault.

Fix: add a space scale. Map each literal to the scale.
Keep optical nudges at three or fewer per page.

Depth: polish.

### R-10. Gate 26b and gate 39b. Control states and sizes

Gate 26b: controls need active and disabled states.
Hover rules: 69. Active rules: 2. Disabled rules: 0.

Gate 39b: marketing control height stays from 44px to 52px.
App UI can use 32px to 40px with a larger hit area.

Measured mobile targets under 44px:

- Filter chips: 40px tall.
- Footer links: 32px tall.
- Logo link: 30px tall.
- Recent item title links: 22px tall.
- Book title links: 37px tall.

Fix: add disabled styles for buttons and inputs.
Raise chip height to 44px.
Add vertical padding to footer and title links.
Keep the visual size. Grow the hit area.

Depth: polish.

### R-11. Gate 11 and gate 12. Hover and easing

Gate 11: one hover signal per element. Feedback sits on the container.
Book covers lift on hover. The image moves with the cover.
Contents arrows slide on hover.

Gate 12: no bounce or overshoot easing on UI state.
`--ease-pop` overshoots. Chart bars and icons use the pop ease.

Fix: keep one signal per element.
Use ease-out for state changes.
Keep pop ease for one character moment at most, or remove the pop ease.

Depth: polish.

### R-12. Gate 23 and gate 74. Book cloth colours

Gate 23: accent past about 5 percent of a viewport needs a posture.
Gate 74: a stock swatch palette reads as a framework default.

Evidence:

- Cloth colours: blue, orange red, black, purple, yellow, pink. `src/lib/site.ts:221`.
- Bookshelf covers fill much of the first screen with saturated colour.
- See `desktop-bookshelf-light.png`.
- The colours fight the paper and sienna system.

Real book covers will replace sample covers.
Generated covers still show for books with no cover image.

Fix: mix cloth colours from the site palette.
Use paper, ink, sienna, green, and ochre tints.
Keep one strong colour for a rare cover.

Depth: polish.

### R-13. Gate 80. Drawn sample images

Gate 80: a drawn illustration past icon size reads as generated.
Sample sketches are line drawings of mountains, a cup, and hands.
Sample images are labelled as samples.
The drawings stand in for owner sketches.
Guard result: labelled stand-ins. The guard holds in part.
The pale blue and yellow grounds still fight the palette.

Fix: set sample grounds to paper tones.
Keep the line style. The line style fits a sketchbook.

Depth: polish.

### R-14. Gate 66 and gate 69. Decoration text and echo

Gate 66: a locale strip is decoration text.
The nav shows city and time. The footer repeats city and time.
The clock is a fact. The clock does no job for a visitor.

Gate 69: one fact in four or more sections reads as filler.
Counts appear in contents rows, stats rows, dashboard rows, and menu rows.
Each count sits in a different tool. The echo is mild.

Fix: keep the clock in one place, or remove the clock.
Keep counts where a reader acts on the count.

Depth: polish.

### R-15. Gate 82. Counting dots in life in weeks

Gate 82: 24 or more identical marks for a quantity read as a device.
The stats page can show life in weeks as a dot grid.
The grid shows only with a birthdate set.
Sample data has no birthdate. The grid did not render in this audit.
The number also sits in type next to the grid.

Judgement: the grid is the content, not a substitute for content.
Record the reason if the grid stays.

Depth: polish.

## 8. Finish findings

Finish checks never block a ship.
Answer each finding on the record.

- F7. Pill radius sits on many selectors. Audit counts 8 uses of 999px.
- F11. Link underline offset needs a check against 0.25em.
- F14. Helper text slots have no reserved min-height. Forms can jump.
- F15. Radius levels vary: 4, 6, 8, 10, 12, 14, and 16 pixels.
- F16. Selection colour is set. Caret colour and scrollbar colour are not set.
- F19. Font weights in use: 13 values from 300 to 750.
- F21. Footer h2 heads follow page h1 with no h2 section head on some pages.
- F24. Sketch cards pair a hairline border with a soft shadow.

Pass notes:

- F3. Display heads use text-wrap balance.
- F6. Dates and counts use tabular figures.
- F23. Pages have lang, title, and meta description.
- F25. Mobile shows the same content as desktop.

## 9. Accessibility summary

### Contrast

Pass pairs, light theme:

- Ink on paper 15.56 to 1.
- Ink2 on paper 8.17 to 1.
- Ink3 on paper 5.21 to 1.
- Accent text on paper 5.49 to 1.
- Green on paper 5.46 to 1.
- White on accent fill 5.30 to 1.
- Paper on ink footer 15.56 to 1.

Pass pairs, dark theme:

- Ink on paper 15.17 to 1.
- Ink2 on paper 9.48 to 1.
- Ink3 on paper 5.89 to 1.
- Accent text on paper 7.64 to 1.
- Green on paper 9.14 to 1.

Fail pairs:

- Field edge on surface 1.36 to 1 light, 1.28 to 1 dark. Gate 40.
- Focus ring on ink footer 2.85 to 1. Gate 26a.
- Ochre sample dot on paper 2.36 to 1. The dot is decorative after F-03.

### Focus

- A global focus-visible ring exists.
- The ring appears at once. Gate 15 passes.
- Checkbox focus has a ring.
- Field focus uses border and shadow. See F-11.
- Footer ring contrast fails. See F-06.

### Touch targets

- Nav links: 44px tall.
- Icon buttons: 44 by 44 pixels.
- Buttons: 48px min height.
- Chips, footer links, and title links fall under 44px. See R-10.

### Reduced motion

- A reduced motion block exists at the end of `global.css`.
- The block cuts animation and transition time.
- The block stops rise, spinner, and hover transforms.
- Gate 27 passes. This is strong work.

### Heading order

- Each public page has one h1.
- Section heads use h2.
- Footer group heads use h2 at 13px.
- Heading order has no skipped level on home.
- Footer heads can drop to a lower level. See R-06.

### Motion and visibility

- Rise animation runs from CSS. Content shows with no script.
- Gate 62 passes.
- No auto rotating content exists. Gate 18 passes.
- No video exists. Gate 28 passes.

## 10. Gates with a pass

- Gate 1. Display face is Newsreader, not a system face.
- Gate 2a and 2b. No gradients. No gradient text.
- Gate 4. No card inside a card found.
- Gate 6a. Hero uses no vh size.
- Gate 6b. Hero is left aligned. No centred stack.
- Gate 8. Shape is a journal index, not hero, features, call to action.
- Gate 18. No auto rotation.
- Gate 19. No buzzwords. No em dashes. No en dashes.
- Gate 22. Page neutrals carry warm chroma. Sidebar greys are the exception in F-01.
- Gate 27. Reduced motion fallback exists.
- Gate 29. No glow, no aurora, no blurred orbs.
- Gate 30a. No emoji icons. One icon set.
- Gate 33. Icons hide from assistive tech, or carry a label.
- Gate 34 render half. No horizontal scroll at six widths.
- Gate 37. Two font families.
- Gate 38i. No italic word inside a roman heading. The suffix sits on a new line.
- Gate 38iii. No accented word in a heading.
- Gate 44b. Headline and text fit at 1280 by 800. H1 bottom measured at 427px.
- Gate 44d. Container caps at 1240px. Gutter at 1920 width measures 340px.
- Gate 46a. Sample facts carry sample labels. Dates in D-01 are the exception.
- Gate 47. No drawn browser or phone frames.
- Gate 49a. Nav labels do not wrap.
- Gate 53. No CSS only radio tabs.
- Gate 56. One sticky bar per view.
- Gate 58. Home words per 900px window measured 77, 74, and 49. Limit is about 80.
- Gate 62. Content is visible with scripting off.
- Gate 64. No mono costume. Dates use tabular sans figures.
- Gate 67. No tracked caps labels.
- Gate 68. No empty slot frames.
- Gate 70. Contact form sends to a real inbox. No fake send.
- Gate 75. Body text is 16.5px. Meta text is 13px or more.
- Gate 83. Photos do not cover the page.
- Gate 84. No fake product mock.
- Gate 85. Page ends on content, not an email sign-up.

## 11. Taste choices, not faults

- Warm paper, serif display, and sienna accent. Owner choice. Gate 65 waived.
- Plain top bar with a hairline. Owner choice.
- Ink footer with a giant name. Owner choice. The footer is the signature.
- Narrow reading column on list pages. Valid measure. R-05 asks for a margin job only.
- Faint hairline rules. Rules are not field edges. F-05 covers field edges only.
- Italic margin notes beside titles. The notes are the journal voice.
- Grain over paper at low opacity. The grain does not hurt contrast pairs in section 9.

## 12. Fix order

Polish depth settles each item in this list.
No restyle is necessary.
No full redesign is necessary.

1. Fix sample drawing dates. D-01.
2. Fix field edge contrast. F-05.
3. Fix footer focus ring contrast. F-06.
4. Lift literal colours into tokens. F-01.
5. Remove glued arrows and sample dots. F-03.
6. Fix count grammar. D-02.
7. Raise small touch targets. R-10.
8. Cap prose at 65ch. R-08.
9. Mix book cloth colours from the palette. R-12.
10. Add disabled states. R-10.
11. Change width transition to transform. F-07.
12. Add overflow-wrap to heads. F-09.
13. Fix lightbox image source and focus return. F-10.
14. Add a space scale. R-09.
15. Vary recent item widths and two section seams. R-03 and R-04.
16. Rename tokens to role names. D-03.
17. Record chrome, rhythm, and clock decisions in a design note. R-02, R-07, R-14.

## 13. Limits

- Hallmark scripts did not run. See section 1 for the reason.
- Gate counts come from a hand walk, not from sloplint.
- Screenshots use sample data. Real entries can change balance.
- Life in weeks did not render. Sample data has no birthdate.
- Setup page audit used code and the login screenshot.
- Contrast values come from token maths.
- Grain and image grounds can shift local contrast by a small amount.

## 14. Fix record

Date: 20 December 2026.
The owner said: fix all findings now.
Each finding below is fixed, unless a note says more.
The design direction did not change.
Gate 65 stays waived by owner choice.

### Floor findings

- F-01 fixed. Literal colours sit in tokens only.
  The grain data URI is the one exception.
  Standalone SVG colours sit in named constants.
  A standalone SVG cannot read CSS tokens.
- F-02 fixed. The stylesheet top holds the Hallmark stamp.
- F-03 fixed. Glued arrows are gone.
  Sample dots are Demo chips now.
  Admin meta facts sit in separate spans.
  Document titles keep a middle dot.
  A title is not visible meta text.
- F-04 fixed. Ordinal numbers are gone.
  Labels with a fact stay.
  Footer heads are paragraphs now.
- F-05 fixed. Field edge contrast is 3.43 to 1 in light.
  Field edge contrast is 3.31 to 1 in dark.
  The gate needs 3 to 1 or more.
- F-06 fixed. Footer focus ring contrast is 8.49 to 1 in light.
  Footer focus ring contrast is 9.63 to 1 in dark.
  Sidebar focus ring contrast is 9.14 to 1.
- F-07 fixed. The progress line uses transform scaleX.
- F-08 fixed. The footer wordmark uses container units.
  Image sizes attributes still use 100vw.
  A sizes attribute is not a CSS width.
- F-09 fixed. Display heads break long words.
  Image tracks use minmax with a zero minimum.
- F-10 fixed. The lightbox creates the image on open.
  Alt text comes from the drawing title.
  Focus returns to the drawing button on close.
- F-11 fixed. Field focus adds an outline.
  Border width does not shift.

### Plain defects

- D-01 fixed. Seed dates compute inside the seed function.
  Sample drawing dates show the current year.
- D-02 fixed. Count lines use singular and plural forms.
  A helper gives each count label.
- D-03 fixed. Tokens use role names.
  Accent, done, and sample replace old colour names.
  Old token names are gone.

### Reflex findings

- R-01 waived. The owner chose the direction.
- R-02 recorded. The design note below names the chrome.
- R-03 fixed. Recent items use varied widths.
  The drawing item is wider than text items.
- R-04 fixed. Two seams differ on the home page.
  One seam is a tinted band. One seam has more space.
- R-05 fixed. Margin facts sit in the right margin.
  Life list, bookshelf, and stats pages hold margin facts.
- R-06 fixed. Section heads reach section size.
  Footer heads stay small. Footer heads are paragraphs.
- R-07 recorded. The design note below records the guard.
- R-08 fixed. Summary and note prose cap at 65ch.
- R-09 fixed. A space scale holds spacing values.
  Margin, padding, and gap values use the scale.
  Optical values of 2px, 3px, and 5px stay.
  Those values align icons and text baselines.
- R-10 fixed. Disabled states exist for controls.
  Chips are 44px tall.
  Footer links reach 44px hit height.
  Title links reach 44px hit height.
  The logo link reaches 44px hit height.
- R-11 fixed. The pop ease is gone.
  State changes use ease-out.
  Each hover has one signal.
- R-12 fixed. Book cloth colours come from the palette.
  Five tints and one strong sienna form the set.
  Each cover pair passes 4.5 to 1 text contrast.
- R-13 fixed. Sample image grounds use paper tones.
- R-14 fixed in part. The footer clock repeat is gone.
  The clock shows in the nav only.
  Counts stay in each tool. The echo is mild.
- R-15 recorded. The design note below records the reason.
  Legend dots for life in weeks stay.
  The dots are a legend, not status dots.

### Finish findings

- F7 fixed. Pill radius sits on pill shapes only.
- F11 fixed. Underline offset is 0.25em.
- F14 fixed. Helper text slots reserve height.
- F15 fixed. The radius scale has four levels, plus pill.
- F16 fixed. Caret colour and scrollbar colour are set.
- F19 fixed. Text weights use three scale values.
  Display titles keep optical weights.
- F21 fixed. Footer heads are paragraphs.
  Heading order has no skip from footer heads.
- F24 fixed. Sketch cards keep the border only.
  The soft shadow is gone.

### Design note

The plain top bar and the ink footer are owner choices.
The footer wordmark is the signature.
Section gaps stay under 120px.
Hairline rules separate the sections.
The journal is dense by design.
The clock shows in the nav only.
Counts repeat in contents, stats, and dashboard rows.
Each count sits in a different tool.
The life in weeks grid is the content.
The number also sits in type next to the grid.

### Scores after fix

| Axis | Score | Reason |
| --- | --- | --- |
| P, philosophy | 4 | The journal has a clear tone. |
| H, hierarchy | 4 | Heads survive a squint test. |
| E, execution | 4 | Tokens, contrast, and defects are fixed. |
| S, specificity | 4 | The index shape fits one person. |
| R, restraint | 4 | Decoration is low. |
| V, variety | 4 | Seams, widths, and margins vary now. |

### Checks after fix

- All tests pass. The count is in the fix report.
- New tests check seed dates, grammar, cloth, and contrast.
- Screenshots sit in `screenshots/hallmark-fix/`.
- Desktop and mobile shots exist.
- Light theme and dark theme shots exist.
