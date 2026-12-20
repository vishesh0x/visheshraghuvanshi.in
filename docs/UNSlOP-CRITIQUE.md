# Unslop critique, 20 December 2026

A critique pass over every screenshot (desktop, mobile, light, dark,
dashboard, login, contact, legal, empty states), with the before set in
`screenshots/before/` and the after set in `screenshots/`. Inspiration
only from the nine named sites; nothing copied. Note: `research/` and
`screenshots/` are gitignored, so this file and the screenshots need a
force-add if they should ship with the repo.

## What did not look good, and the fix

1. Footer was an afterthought. Small name, socials and legal links at
   one weight wrapping onto a second row, the footer note orphaned.
   Fix: footer is now the closing page of the journal. Ink-brown band
   in both themes, the display name set large in Fraunces, the
   dashboard footer text as a handwritten Caveat sign-off, then three
   grouped columns (Journal, Elsewhere with the social icons, Fine
   print with Contact, Privacy, Terms) and a base row with year and
   back to the top. Still fully editable from Settings; no owner name
   is hardcoded.
2. Navbar was crowded and flat. Seven icon-plus-label items, theme and
   Dashboard all at the same weight, an unexplained gap before the
   actions. Fix: nav icons quiet (ink-faint) until hover or active,
   when they take the pencil red; a hairline separator before the
   actions; Dashboard as an outlined pill so the one owner action
   reads as an action. Mobile topbar keeps contact, theme and
   dashboard icons, with the site name truncating instead of pushing.
3. Cover year collided with the name. The giant pale 2026 overlapped
   the last letters of the display name and read as an accident.
   Fix: smaller, higher, paler, clipped by the topbar, clearly
   scenery behind the name.
4. Cover had no way in. Name, tagline, bio, byline, then a large
   empty band before Now. Fix: tighter cover padding, the byline on a
   ruled line, and one clear action row: "Start with Now" primary,
   "The life list" quiet. Now peeks above the fold on desktop.
5. Red everywhere. Pencil red on every nav icon, contents icon,
   underline, chip and button meant nothing stood out. Fix: accent
   budget. Icons rest in ink-faint and take red on hover or active;
   red stays for the primary button, active states, section markers
   and links in prose.
6. Contact page wasted the right half. One 680px column: form, then
   Elsewhere far below, empty paper on the right at desktop widths.
   Fix: two columns on desktop, form left, Elsewhere right and
   sticky, stacking on mobile. Social labels and addresses no longer
   wrap mid-word.
7. Underline dots. Inactive nav and filter tabs showed a stray red
   dot where the hand-drawn underline starts (round line cap with a
   full dash offset). Fix: underlines are transparent until hover or
   active.
8. Empty states were cavernous. Fix: padding cut from 64px to 44px
   so an empty journal still feels like a page, not a void.
9. Mobile bottom bar active state was colour only. Fix: active tab
   gets the pencil-soft wash behind icon and label, safe-area
   padding kept.
10. Inbox detail actions wrapped awkwardly with Delete stranded.
    Fix: Delete pushed to the far end of the action row.

Kept on purpose: the contents index with dotted leaders, ruled Now
entries, taped sketch prints, cloth book covers, the milestone path,
demo dots and Caveat margin notes. Those are the journal, not slop.

## Inspiration, site by site

- PrettySites.io. Adopted: one strong concept per site, type as
  scenery (cover year, footer name). Rejected: WebGL particle
  scenes, video heroes, commerce theatrics. A journal should be
  still and readable.
- navbar.gallery. Adopted: a small static bar is right under seven
  destinations; a consistent link treatment is the signature (here,
  the hand-drawn underline); bottom bar for mobile. Rejected: rotary
  dials, rings, mega menus, dropdowns. The journal has flat
  sections and needs none of them.
- Typewolf. Adopted: dramatic scale contrast between display serif
  and quiet sans meta, subtle details over novelty. Rejected: adding
  typefaces. The four-font system (Fraunces, Newsreader, Instrument
  Sans, Caveat) already covers display, text, UI and handwriting.
- cta.gallery. Adopted: buttons say exactly what happens (Send
  message, Write another, Reply by email, Start with Now), a
  reassurance line next to the primary action, one primary per
  screen. Rejected: urgency, social proof, popups, conversion
  theatrics. Nothing here is for sale.
- footer.design. Adopted: the footer as a designed moment, big name
  in display type, grouped links, a sign-off line, a year stamp.
  Rejected: electric colour fields, upside-down type, ASCII
  creatures, gradient blobs, newsletter boxes.
- awwwards.com. Adopted: type does the work, small confident UI
  meta, index-style lists with dotted leaders, one personality
  element (the handwriting), grain, short transform and opacity
  motion. Rejected: WebGL as a baseline, loaders, custom cursors,
  smooth-scroll hijacking, marquees, dark glow.
- scrolltide.co. Adopted: measurements over adjectives, one accent
  with a budget per viewport, no gradient text or glass, grain
  around 3.5 percent, one easing curve, transform-only motion,
  reduced-motion gating, a contrast floor. Rejected: paid templates
  and prompts, 3D scroll scenes, shader hero backgrounds.
- canvasui.dev. Adopted: only the idea that paper is the right
  material. The existing CSS SVG grain already gives that at almost
  no cost. Rejected: HTML-in-canvas experiments and liquid, glass,
  shatter or cloth distortions over journal text.
- shaders.com. Adopted: the principle of a static fallback first and
  pausing anything decorative off screen. Rejected: installing a
  WebGPU shader package (about 2.5 MB) for animated gradients,
  aurora, chrome or cursor ripples. Journal paper stays still; the
  grain overlay is the whole effect, it needs no JavaScript, and
  reduced motion is respected by there being nothing to reduce.

## Honest before and after

Before: a warm, coherent journal with a weak ending. The footer
trailed off, the navbar was busy, the cover year fought the name,
contact left half the page empty, and red was spent everywhere.
After: the same journal, same palette and type, with a footer that
closes the page, a calmer navbar, a cover that invites you in, a
contact page that uses its width, and red reserved for what matters.
Nothing was added that a fork cannot edit from the dashboard, and no
shader, canvas or WebGL was added.
