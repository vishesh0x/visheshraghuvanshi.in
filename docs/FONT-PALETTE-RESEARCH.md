# Font and palette research

Date: 20 December 2026. Question from Vishesh: research beautiful,
creative, viral fonts and palettes, compare honestly with the built
site, apply only what clearly wins. No em dashes in this note either.

## Verdict in one paragraph

The current families win and stay: Fraunces for display, Newsreader
for reading, Instrument Sans for UI, Caveat for handwritten accents,
all self hosted through Fontsource, all SIL OFL 1.1. That is not
inertia. The 2026 trend sources below name Fraunces as the flagship
personality serif and Newsreader and Caveat as current picks, so
swapping families would trade a proven system for churn. What did
change: the palette was refined toward the current warm story
(butter cream, chocolate ink, brick red, olive, ochre) with better
contrast on every pair, Fraunces is set larger, tighter and softer
on the cover and section titles, and award level patterns were
adopted where they fit a readable journal (last section).

## Display serif candidates

| Candidate | Character | Licence and loading | Verdict |
|---|---|---|---|
| Fraunces (current) | Old style soft serif, SOFT and WONK axes, optical size 9 to 144, weight 100 to 900 | OFL 1.1, Google Fonts and Fontsource variable | Keep. The trend flagship, see sources. One file covers site name to book covers, and WONK gives the hand set feel no rival matches. |
| Instrument Serif | Condensed high contrast editorial, regular and italic only | OFL 1.1, static, Google Fonts and Fontsource | Reject as display. Beautiful for one huge headline, but one weight cannot carry H2, H3, contents, covers and dashboard. Sources also warn it is becoming the default startup serif. |
| Young Serif | Heavy old style, bouncy, one weight | OFL 1.1, Google Fonts | Reject. Warm and bookish, but a single heavy weight shouts at section size and cannot do quiet headings. |
| Gloock | Heavy high contrast newspaper display, one weight | OFL 1.1, Google Fonts | Reject. Drama without range, wrong register for a calm journal. |
| DM Serif Display | High contrast transitional, one weight plus italic | OFL 1.1, Google Fonts | Reject. Invitation elegance, thin strokes suffer at small heading sizes. |
| Bodoni Moda | Fashion Didone, optical sizes | OFL 1.1, Google Fonts | Reject. Luxury fashion voice, not a notebook. |
| Cormorant | Garamond drama, hairlines | OFL 1.1, Google Fonts | Reject. Hairlines vanish on cream at journal sizes. |
| Shrikhand | Fat retro Gujarati and Latin display | OFL 1.1, Google Fonts | Reject with respect. Joyful and viral for food and packaging, far too loud for daily reading. |
| Zodiak, Boska, Gambetta (Fontshare) | Sharp contemporary serifs | Fontshare licence, not Google Fonts or Fontsource | Reject on the brief rule: fonts must be free OFL and loadable via Google Fonts or Fontsource. |

## Text serif and UI sans candidates

| Candidate | Verdict |
|---|---|
| Newsreader (current) | Keep. Built for screen reading, optical size 6 to 72, real italics. Trend sources list it for long reading and playful italic emphasis. |
| Source Serif 4 | Strong workhorse, more institutional. Newsreader is warmer and already tuned here. |
| Lora | Warm calligraphic body serif, but no optical size axis and a more generic blog feel. |
| Literata | Bookish and calm, less screen tuned than Newsreader. |
| Instrument Sans (current UI) | Keep. Editorial grotesk with a width axis, quiet next to Fraunces, not Inter. |
| Bricolage Grotesque | The viral grotesque of 2026, with ink traps. Reject for UI: its character fights the serif instead of supporting it, and dashboard text needs calm. |
| Public Sans, Figtree, Manrope | Fine quiet sans faces. None beats the current pairing enough to justify a swap. |

## Handwriting candidates

| Candidate | Verdict |
|---|---|
| Caveat (current) | Keep. Fast semi cursive note hand, variable weight, among the most used handwriting families on Google Fonts. Reads as margin notes, which is the job. |
| Shantell Sans | Marker hand with Bounce, Informality and Spacing axes, OFL 1.1. Delightful, but it reads as printed marker, closer to a poster than a margin note, and the file is large. |
| Kalam | Neat slanted pen hand, Devanagari plus Latin, OFL 1.1. The strongest rival. Slightly schoolbook next to Caveat at caption size. |
| Patrick Hand, Indie Flower, Shadows Into Light | Neat print, round playful, thin casual. All OFL 1.1. Each reads younger or thinner than the journal voice. |
| Reenie Beanie, Nothing You Could Do | Scratchy pencil hands. Charming for one annotation, too faint for captions. |

## Palette candidates

| Direction | Verdict |
|---|---|
| Current cream, brown ink, red pencil | Right identity, refined rather than replaced. See final palette. |
| Earthy editorial: cream, moss, sage, terracotta, walnut | Close cousin. Its moss and terracotta fail text contrast on cream (2.57 to 1 and 3.44 to 1 in the source), so it works as fills only. Our brick and olive pass as text. |
| Sage field with deep olive ink and rust | Handsome magazine look, but sage fields would fight book covers and sketch prints, and the journal would read as a brand site. |
| Burgundy, butter yellow, chocolate, olive (2026 colour story) | Adopted as refinement. Brick red pencil, butter cream paper, chocolate ink, olive ribbon. Same journal, more current, better contrast. |
| Transformative teal, royal purple, electric blue | Rejected. Trend colours that would break the warm paper world and the no purple rule. |
| Achromatic black on white (Refero editorial) | Rejected for this site. Vishesh asked for cream paper; warmth is the identity. |

## Final palette and contrast

Light, on paper #FBF3DF unless stated. WCAG AA needs 4.5 to 1 for
normal text. Every pair below passes, including on raised and
sunken surfaces, which the old ink-faint failed on sunken (4.48).

| Token | Hex | Contrast |
|---|---|---|
| --paper | #FBF3DF | canvas |
| --paper-raised | #FFFDF4 | card surface |
| --paper-sunken | #F3E5C3 | trays and shelf boards |
| --paper-edge | #E4D2AC | hairlines |
| --ink | #2A1B10 | 15.04 to 1 |
| --ink-soft | #5A4230 | 8.41 to 1 |
| --ink-faint | #7A5F45 | 5.35 to 1, 4.73 to 1 on sunken |
| --pencil | #9C2F1D | 6.69 to 1, paper text on it 6.69 to 1, 5.69 to 1 on pencil-soft |
| --pencil-soft | #F6DDCE | accent tint |
| --ribbon | #4C5E1F | 6.48 to 1, 5.88 to 1 on ribbon-soft |
| --ochre | #8A5A0E | 5.35 to 1, 4.82 to 1 on ochre-soft |

Dark, on paper #1E140D: ink #F6EAD2 at 15.17 to 1, ink-soft
#D2BFA0 at 10.08, ink-faint #B39B7C at 6.80, pencil #EE8F66 at
7.54, ribbon #B7C476 at 9.62, ochre #E3B355 at 9.34. All pass AA
with room to spare. Cloth book cover colours were checked too:
cream text sits between 6.43 and 7.64 to 1 on all six cloths.

What changed in code: tokens in src/styles/global.css, favicon
stroke, cloth olive and ochre in src/lib/site.ts, demo sketch
colours in src/lib/seed.ts. Fraunces cover size rose to
clamp(3rem, 7vw, 5.25rem) at SOFT 85, WONK 1, tracking -0.02em,
line height 0.98. Section titles SOFT 80. Headings tracking
-0.018em. No font files added or removed.

## Award research: Awwwards and Refero Styles

Looked at, inspiration only, nothing copied: Awwwards Site of the
Day coverage and winner pattern analyses (Huy Phan portfolio,
Gionatan Nese, Kononenko, plus 2026 winner surveys), and Refero
Styles editorial systems (Refero itself, AfterQuery, Art +
Commerce, Accept & Proceed, Creative Intelligence Company).

Adopted, because they fit a warm readable fast journal:

- Type does the work, one contrasting voice per role, roles never
  swap. Already true here; cover type got bigger and tighter.
- Index style presentation. The home contents list gained small
  tabular index numbers (01 to 06) and the title and arrow move
  on hover, like an editorial index.
- One giant pale numeral for scale. The cover carries the current
  year in huge sunken-cream Fraunces behind the name. Decoration
  only, aria-hidden, content contrast untouched.
- Handwritten annotation layer as the personality element. Caveat
  margin notes, demo notes and sketch captions already do this.
- Small confident UI text, generous section rhythm, hairline
  structure, colour from the work itself. Already the system;
  palette refinement deepened it.
- Primary targets move on hover. Contents rows, icon parts, book
  covers and prints all move; utility links only change colour.
- Regular weight serif authority with negative tracking, from
  Refero editorial systems. Fraunces stays at 540 to 580, never
  800, tracking tightened at display sizes.

Rejected, and why:

- WebGL scenes, Three.js, GSAP scroll choreography, Lenis smooth
  scroll. Heavy, and a journal should scroll like paper.
- Loaders and counters. The page is fast; a loader would be theatre.
- Scroll hijacking, pinned scrollytelling, horizontal panels.
  Reading order matters more than spectacle here.
- Cursor followers and magnetic buttons. Brief already bans them;
  winners keep the native cursor anyway.
- Oversized type at 200px plus, near invisible grey text, tiny
  10px credits as real content. Unreadable, fails contrast.
- Monochrome black on white and saturated field colour. Cream
  paper and one brick accent are the identity.
- Pinboard scatter layouts and full bleed image floods. The
  sketchbook already has taped prints with slight rotation, which
  is the journal version of the same idea.

## Sources

- Font trends 2026, Gleam Studio: https://www.gleamstudio.design/blog-post/font-trends-2026
- Font trends 2026, Made Good Designs: https://madegooddesigns.com/font-trends-2026/
- Trendy fonts 2026: https://madegooddesigns.com/trendy-fonts/
- Best free fonts 2026: https://designflea.com/best-free-fonts-2026/
- Best new serif Google Fonts 2026: https://summitthemes.com/blog/best-new-serif-google-fonts-2026/
- Free serif fonts with a handmade feel, licences checked: https://mindfulpixels.com/free-serif-fonts-handmade-feel.php
- Cool Google Fonts: https://www.cedilla.studio/blog/cool-google-fonts
- Instrument Serif vs Fraunces, editorial alternatives: https://lucky.graphics/learn/pp-editorial-new-free-alternatives-2026/
- Best fonts for websites 2026: https://www.gleamstudio.design/blog-post/best-fonts-for-websites
- Handwriting fonts, licence checked: https://www.fontmaker.co/guides/best-free-handwriting-fonts
- Shantell Sans: https://shantellsans.com/
- Earthy website design palette: https://digitalheroesco.com/styles/organic-earthy/
- Colour trends 2026, Creatis report: https://creatis.in/blogs/journal/colours-chosen-at-creatis-autumn-2026
- Interior colour trends 2026: https://www.herseygroup.com/blog/beyond-grey-dominant-interior-color-trends-defining-2026/
- Huy Phan portfolio, Site of the Day: https://dokle.design/awards/huy-phan-portfolio-typography-one-red-serif
- Gionatan Nese portfolio, Site of the Day: https://dokle.design/awards/gionatan-nese-portfolio-homepage-pile-of-thumbnails
- Kononenko, Site of the Day: https://dokle.design/awards/kononenko-serif-numbers-architecture-site
- Awwwards winner art direction survey: https://github.com/juliobsz/skills/blob/main/awwwards/references/art-direction.md
- Awwwards winner typography survey: https://github.com/juliobsz/skills/blob/main/awwwards/references/typography.md
- Refero Styles, Refero system: https://styles.refero.design/style/3f296d6e-6a1c-45db-829b-afb078d49ab4
- Refero Styles, AfterQuery: https://refero.design/styles/e49c753b-2a77-4527-b281-b5b1504dab42
- Refero Styles, Art + Commerce: https://refero.design/styles/6195f20f-2706-4548-a0e0-4f3a2fa92cbf
- Refero Styles, Accept & Proceed: https://refero.design/styles/02d34b64-6bce-4c42-91fd-0a896a7f0106
- Refero Styles, Creative Intelligence Company: https://refero.design/styles/e665876b-12ed-4ef3-843a-5d41a9cc27af

Licences: Fraunces, Newsreader, Instrument Sans and Caveat are
SIL OFL 1.1, self hosted via Fontsource variable packages in
package.json, so forks work offline with no third party request.
