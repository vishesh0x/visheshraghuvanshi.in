# Design system

The date is 24 December 2026. The numbers in square brackets are the references in part 1.

## 1. The study

| No. | Reference | Take | Leave |
| --- | --- | --- | --- |
| 1 | Eduard Bodak navigation | A pill that slides between links while the label rolls to a second colour. | The dark frame and the cream page. |
| 2 | Wander trip map | One illustrated map carries the page, and small marks on it are the data. | Purple buttons and dense side panels. |
| 3 | Bogdan chart cards | Hatching for what remains, and a big number with its total in grey. | A page made only of cards. |
| 4 | Front Line | Dithered pictures in few colours, with thick lettering. | Mint ground, capital labels, military tone. |
| 5 | Doodle 404 | A worried face drawn on the zero. | The grey footer under it. |
| 6 | Matthew Yu sketchbook | A real sketchbook that turns its pages, with a caption beside it. | Tiny faint text and a blurred name. |
| 7 | Oobi footer | One flat colour field and eyes that follow the pointer. | The 3D render and loud capitals. |
| 8 | Wandor footer | Cut-paper pictures of real places with a white edge. | The typewriter logo. |
| 9 | Matt footer | A small character next to a large question. | Beige ground and numbered columns. |
| 10 | rewampui footer | A dithered mountain view, the name behind the peaks, and day that turns to night. | Heavy pictures and green fields. |
| 11 | tokyo studios footer | A very large name with the sun behind it. | The empty grey. |
| 12 | Tired AI footer | A figure beside a stack of books who blinks. | Tan and brown. |
| 13 | Jakarta Sans poster | Few inks, and a title partly hidden by the hills. | The cowboy theme and its blue and cream pair. |
| 14 | Cloth books | Depth when a book opens, then calm on the shelf. | Beige with a serif. |
| 15 | Book cover grid | Covers that tip out a little on hover. | The bare grey grid. |
| 16 | Library app | A row of coloured spines where the chosen one shows its cover. | The black phone interface. |
| 17 | Spanish app | One friendly character who explains the page. | The product page template and app badges. |
| 18 | Matt Rothenberg stamps | A stamp for each place, with the ink printed slightly off. | One orange for everything. |
| 19 | Calvin | Halftone dots as an edge between two colours. | The blurred title. |
| 20 | Industrial posters | Solid colour panels that are not afraid of size. | Technical jargon as decoration. |
| 21 | Collections app | A picture at the top, a gallery under it, and clear keyboard focus. | The window frame and icon rail. |

**The shared direction:** a printed travel album. Stamps, spines, a sketchbook and one dithered view, in the colours of a hill station at sunrise.

## 2. The system

### Colour

The colours come from the picture on the home page [10, 13]. Night-blue is the ink, raspberry is for actions, and sun, sky and blush mark the sections. No green is a main colour. The success colour is a dark teal and shows only in messages.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--background` | #EDF3FC | #0F1738 | The page |
| `--surface` | #FFFFFF | #18224E | Forms, tiles, menus |
| `--raised` | #DCE7F8 | #222E63 | Hover, selected |
| `--text` | #14204F | #F2F5FE | Titles, text |
| `--text-soft` | #33407A | #D0D8F3 | Long text |
| `--muted` | #56639A | #A6B1DC | Dates, notes |
| `--border` | #C5D3EC | #2F3C78 | Lines |
| `--accent` | #B92256 | #FF86B0 | Buttons, links, progress |
| `--success` | #0E6A73 | #6CD0D4 | Sent, saved |
| `--warning` | #8A5000 | #FFC46B | Sample data |
| `--danger` | #A8200D | #FF9A85 | Errors, delete |

Each text colour has a contrast of 4.5 to 1 or more on background, surface and raised, in both themes. `tests/hallmark-fixes.test.ts` checks this. Sun #FFCD4A, sky #BFD6F2 and blush #F6C9DC always carry night-blue text, at 10 to 1.

### Type

- **Londrina Solid Black** for titles: hand-cut street lettering, close to the stamps [18] and posters [20]. Line height 0.92 to 1.05, letter-spacing 0. Never for text under 16 px.
- **Gabarito** for all other text, 400 to 700. Line height 1.55 for text and 1.2 to 1.4 for short lines.
- Steps in px: 12 tab labels, 13 hints, 15 notes, 17 phone text, 18 text, 22 list titles, 24 to 32 group titles, 36 to 56 section titles, 64 to 144 page titles.

### Space and grid

The step is 4 px. The page is 1240 px wide, or 1480 px on a screen of 1700 px. The side margin is 48 px, and 20 px on a phone. The breakpoints are 560, 700, 900, 1080 and 1700 px.

### Shape, depth and texture

- Radius: 6 px small, 10 px inputs, 14 to 16 px tiles, 26 px speech bubbles, and a full pill for buttons and the menu [1].
- Shadow: only on things that lie on the page, which are stamps, menus and sheets.
- Dots: the edge of the footer and the home picture [4, 19]. Never behind text to read.
- Hatching: the part of a bar that is not done [3]. Dashes: a place not visited yet.
- Blur: only behind the bar at the bottom of a phone screen.

### Motion

- 160 ms for colour and press, 240 ms for small moves, 520 ms for a page or a book that turns.
- `--ease-out` for things that arrive, `--ease-turn` for pages [6, 14], `--ease-pop` for stamps only [18].
- The stamps land from the north-west to the south-east, 40 ms apart. The train takes 46 seconds.
- With reduced motion, all movement stops and every state still shows.

### Components

| Part | Where the idea comes from | States |
| --- | --- | --- |
| Menu | Sliding pill and rolling label [1] | The pill moves on hover and focus, and rests on the open page |
| Button | Solid pill | Darker on hover, 97% size on press, ring on focus, faded when off, spinner while it works |
| Input | White field, 3 to 1 edge | Ring on focus, red edge and a sentence on error |
| Home picture | Dithered hills, name behind the peaks [4, 10, 11, 13] | Day and night follow the theme |
| Stamp map | Trip map and city stamps [2, 8, 18] | A stamp when visited, a dashed slot when not, the chosen one large |
| Spines | Library and cloth books [14, 15, 16] | Hover, focus or tap opens one book |
| Sketchbook | Turning pages [6] | Buttons, swipe, count |
| Number tiles | Grey total and hatched bar [3] | The label underlines on hover |
| Contact | A conversation with the stick figure [9, 17] | Form, sending, sent, error |
| Footer | One colour, one question, one figure [7, 9, 12] | Eyes follow the pointer, and he blinks |
| 404 | The worried zero [5] | The same eyes |
| Dashboard | Dark side menu, clear focus [21] | Active, selected, loading bars, empty |

### Voice

1. Say what is there. "17 visited, 19 to go", not "Explore my journey".
2. Use short whole sentences and everyday words.
3. A button says what happens next. An error says how to fix it.

## 3. The files

- `src/styles/global.css` has the tokens as CSS custom properties and all component styles.
- `docs/tailwind-theme.css` has the same tokens as a Tailwind CSS 4 theme. The site does not load it.
- `src/lib/motifs.ts` has the stamp pictures. `PLACE_MOTIFS` gives each place its picture.
- `scripts/build-scene.py` draws the home picture. `scripts/build-fonts.sh` makes the font files.
