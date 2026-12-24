/**
 * The small pictures on the stamps. Each one is flat cut-paper shapes in a
 * 100 x 120 box. The classes a and b are the 2 print colours, w is the paper.
 */
const MOTIFS = {
  peaks: '<circle class="b" cx="70" cy="34" r="13"/><path class="a" d="M8 88 36 38l16 24 12-14 28 36v28H8Z"/><path class="w" d="m36 38 12 18-6 6-6-6-8 5-3-4ZM64 48l10 13-7 2-6-4-4-4Z"/>',
  dome: '<circle class="b" cx="50" cy="52" r="34"/><path class="a" d="M50 28c3 6 20 13 20 28 0 6-3 10-5 12h13v24H22V68h13c-2-2-5-6-5-12 0-15 17-22 20-28ZM14 44h6v48h-6Zm66 0h6v48h-6ZM8 92h84v20H8Z"/><path class="w" d="M43 92V80a7 7 0 0 1 14 0v12Z"/>',
  gate: '<circle class="b" cx="50" cy="48" r="30"/><path class="a" d="M24 34h52v8H24Zm4 10h44v50H60V68a10 10 0 0 0-20 0v26H28ZM8 94h84v18H8Z"/>',
  fort: '<circle class="b" cx="66" cy="40" r="17"/><path class="a" d="M8 62h8v-8h8v8h8v-8h8v8h10V42h6v6h6v-6h6v6h6v-6h6v20h12v50H8Z"/><path class="w" d="M30 96V84a6 6 0 0 1 12 0v12Zm38-28h6v10h-6Z"/>',
  temple: '<circle class="b" cx="50" cy="50" r="33"/><path class="a" d="M47 20h6v8c10 8 14 24 15 42h14v22H18V70h14c1-18 5-34 15-42ZM8 92h84v20H8Z"/><path class="w" d="M43 92V78h14v14ZM38 58h24v4H38Zm3-12h18v4H41Z"/>',
  palm: '<circle class="b" cx="64" cy="46" r="20"/><path class="a" d="M42 96c-2-20 0-34 6-46-8-4-18-2-24 6 0-10 10-16 22-12-4-8-12-12-20-10 8-8 22-4 26 7 4-9 14-13 24-8-9 0-15 5-18 11 10-1 18 6 18 16-6-8-14-11-21-9-5 12-6 26-4 45Z"/><path class="b" d="M8 92q10.500-6 21 0t21 0 21 0 21 0v20H8Z"/>',
  hills: '<circle class="b" cx="30" cy="38" r="12"/><path class="b" d="M8 80q24-28 48-6 18-18 36-6v44H8Z"/><path class="a" d="M8 96q26-26 50-4 16-14 34-6v26H8Z"/><path class="a" d="M66 88V66l-8 4 8-16 8 16-8-4Z"/>',
  bridge: '<circle class="b" cx="50" cy="40" r="16"/><path class="a" d="M24 34h6v28h40V34h6v28h16v8H8v-8h16Z"/><path class="a" d="M8 60C16 56 22 46 27 34h1c8 18 36 18 44 0h1c5 12 11 22 19 26v4C80 60 74 50 72 44c-8 14-36 14-44 0-2 6-8 16-20 20ZM24 70h6v24h-6Zm46 0h6v24h-6Z"/><path class="b" d="M8 92q10.500-6 21 0t21 0 21 0 21 0v20H8Z"/>',
  tiger: '<circle class="b" cx="27" cy="38" r="11"/><circle class="b" cx="73" cy="38" r="11"/><path class="b" d="M50 28c20 0 32 14 32 33S68 98 50 98 18 80 18 61s12-33 32-33Z"/><path class="a" d="M46 28h8l-4 18ZM34 32l7 13-9-6ZM66 32l-7 13 9-6ZM18 58l14 4-14 4Zm64 0-14 4 14 4ZM22 76l12-2-9 8Zm56 0-12-2 9 8ZM44 74h12l-6 7Z"/><circle class="a" cx="39" cy="60" r="4"/><circle class="a" cx="61" cy="60" r="4"/><path class="w" d="M38 80q12 14 24 0-4 12-12 12T38 80Z"/>',
  kite: '<path class="a" d="m56 20 26 30-26 34-26-34Z"/><path class="b" d="M56 20v64l26-34ZM56 84l8 12H48Z"/><path class="w" d="M30 49h52v2.500H30Z"/><path class="a" d="M55 94c-4 8-22 2-30 14h-4c6-18 26-8 31-15Z"/>',
  wheat: '<circle class="b" cx="50" cy="44" r="26"/><path class="a" d="M48 112V44h4v68ZM50 22c6 6 6 12 0 18-6-6-6-12 0-18Zm3 22c2-8 7-11 14-11 0 8-5 12-14 11Zm-6 0c-9 1-14-3-14-11 7 0 12 3 14 11Zm6 16c2-8 7-11 14-11 0 8-5 12-14 11Zm-6 0c-9 1-14-3-14-11 7 0 12 3 14 11Zm6 16c2-8 7-11 14-11 0 8-5 12-14 11Zm-6 0c-9 1-14-3-14-11 7 0 12 3 14 11Z"/>',
  charminar: '<circle class="b" cx="50" cy="58" r="32"/><path class="a" d="M22 30c0-5 4-6 4-10 0 4 4 5 4 10v18h12V34h16v14h12V30c0-5 4-6 4-10 0 4 4 5 4 10v64H64V78a14 14 0 0 0-28 0v16H22ZM8 94h84v18H8Z"/>',
  roof: '<circle class="b" cx="72" cy="36" r="13"/><path class="a" d="M10 48q40 18 80-4v10q-10 6-16 6v34H64V62H52v32H42V62H30v32H20V58q-6-1-10-3ZM8 94h84v18H8Z"/>',
  boat: '<circle class="b" cx="28" cy="38" r="13"/><path class="a" d="M48 26 78 72H48ZM44 38v34H26ZM18 78h66L72 94H30Z"/><path class="b" d="M8 92q10.500-6 21 0t21 0 21 0 21 0v20H8Z"/>',
  book: '<path class="b" d="M22 30h48v66H22Z"/><path class="a" d="M30 24h48v66H30Z"/><path class="w" d="M38 36h32v5H38Zm0 10h22v5H38ZM30 84h48v3H30Z"/>',
  pencil: '<path class="b" d="M18 96q16-16 30-2t34-6v8q-20 14-36 4t-28 4Z"/><path class="a" d="m66 22 14 11-38 48-18 8 4-19Z"/><path class="w" d="m59 31 14 11-3 4-14-11Z"/>',
  chart: '<path class="b" d="M20 62h16v34H20Zm44-18h16v52H64Z"/><path class="a" d="M42 26h16v70H42ZM14 96h72v6H14Z"/>',
  letter: '<path class="b" d="M22 38h64v46H22Z"/><path class="a" d="M14 44h64v46H14Z"/><path class="w" d="m14 44 32 26 32-26v6L46 76 14 50Z"/>',
  clock: '<circle class="b" cx="54" cy="62" r="33"/><circle class="a" cx="48" cy="58" r="33"/><path class="w" d="M45 36h6v20l15 9-3 5-18-11Z"/>',
  flag: '<path class="a" d="M28 24h6v74h-6Z"/><path class="b" d="M34 28q14-8 26 0t24 0v32q-12 8-24 0t-26 0Z"/><path class="a" d="M8 98q26-12 50-4t34 0v18H8Z"/>',
  page: '<path class="b" d="M30 24h46v70H30Z"/><path class="a" d="M22 30h46v70H22Z"/><path class="w" d="M30 42h30v5H30Zm0 12h30v5H30Zm0 12h20v5H30Z"/>',
} as const;
export type Motif = keyof typeof MOTIFS;
export const motifSvg = (name: Motif): string => MOTIFS[name];

/** The perforated outline: half circles cut into each edge of a 100 x 120 sheet. */
export const STAMP_EDGE =
  'M0 0' + 'h2a3 3 0 0 0 6 0h2'.repeat(10) + 'v2a3 3 0 0 0 0 6v2'.repeat(12) + 'h-2a3 3 0 0 0-6 0h-2'.repeat(10) + 'v-2a3 3 0 0 0 0-6v-2'.repeat(12) + 'Z';

/** Each place gets something it is known for. */
export const PLACE_MOTIFS: Record<string, Motif> = {
  JK: 'boat', LA: 'peaks', HP: 'peaks', UK: 'peaks', SK: 'peaks', AR: 'peaks',
  PB: 'wheat', HR: 'wheat', BR: 'wheat', CH: 'roof', DL: 'gate', MH: 'gate', UP: 'dome', RJ: 'fort', GJ: 'kite', MP: 'tiger',
  WB: 'bridge', OD: 'temple', TN: 'temple', AP: 'temple', KA: 'temple', TS: 'charminar',
  CG: 'hills', JH: 'hills', ML: 'hills', AS: 'hills', NL: 'hills', TR: 'hills', MZ: 'hills', MN: 'hills',
  GA: 'palm', LD: 'palm', AN: 'palm', DN: 'palm', KL: 'boat', PY: 'boat',
};
/** 5 ink pairs. A stamp takes one by its number, so neighbours differ. */
export const INKS = 5;
