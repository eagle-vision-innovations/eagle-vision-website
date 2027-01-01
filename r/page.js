// Built from the Shelf to Supper app. Don't edit it here.
const SERVER = "https://fqgjblhaxxmtpkxpwhok.supabase.co", SERVER_KEY = "sb_publishable_Rnl8ArKOOGiyOMVGXRQPLw_191F3TZA";
const UNITS = [
  'each', 'can', 'clove', 'head', 'bunch', 'slice', 'pack', 'carton', 'jar', 'bottle',
  'tsp', 'tbsp', 'cup', 'floz', 'pint', 'quart', 'ml', 'l',
  'oz', 'lb', 'g', 'kg',
]         ;
const VOLUME                                = {
  tsp: 1, tbsp: 3, floz: 6, cup: 48, pint: 96, quart: 192, ml: 0.202884, l: 202.884,
};
const WEIGHT                                = { g: 1, kg: 1000, oz: 28.3495, lb: 453.592 };
const PLURAL                                = {
  can: 'cans', clove: 'cloves', head: 'heads', bunch: 'bunches', slice: 'slices', pack: 'packs',
  carton: 'cartons', jar: 'jars', bottle: 'bottles', cup: 'cups', pint: 'pints', quart: 'quarts',
};
const LABEL                                = { floz: 'fl oz', l: 'L', ml: 'mL' };
const EPSILON = 1e-3;
const round = (n        ) => Math.round(n * 1000) / 1000;
const isCount = (u      ) => !(u in VOLUME) && !(u in WEIGHT);
const isMetricSmall = (u      ) => u === 'g' || u === 'ml';
function direct(n        , from      , to      )                {
  if (from === to) return n;
  for (const table of [VOLUME, WEIGHT]) {
    const a = table[from], b = table[to];
    if (a !== undefined && b !== undefined) return (n * a) / b;
  }
  return null;
}
function convert(n        , from      , to      , links             = [])                {
  const plain = direct(n, from, to);
  if (plain !== null) return plain;
  for (const link of links) {
    if (!(link.amount > 0)) continue;
    const forward = direct(n, from, link.from);
    if (forward !== null) {
      const out = direct(forward * link.amount, link.to, to);
      if (out !== null) return out;
    }
    const back = direct(n, from, link.to);
    if (back !== null) {
      const out = direct(back / link.amount, link.from, to);
      if (out !== null) return out;
    }
  }
  return null;
}
function stepFor(u      )         {
  if (isMetricSmall(u)) return 50;
  if (u === 'cup' || u === 'lb' || u === 'tsp' || u === 'kg' || u === 'l' || u === 'pint' || u === 'quart') return 0.5;
  return 1;
}
function stepDown(n        , u      )         {
  const step = stepFor(u);
  if (n > step + EPSILON) return round(n - step);
  return !isCount(u) && n > 0.25 ? round(Math.max(0.25, n / 2)) : n;
}
const up = (n        , to        ) => round(Math.ceil((n - EPSILON) / to) * to);
/**
 * Scales a recipe amount to the number of people. As written, it stays as written. Scaled
 * amounts round up: things you can't split go to a whole one, the rest to a quarter.
 */
function scale(n        , u      , serves        , people        )         {
  if (people === serves) return n;
  const raw = (n * people) / serves;
  if (isMetricSmall(u)) return up(raw, 5);
  if (!isCount(u)) return up(raw, 0.25);
  return up(raw, Number.isInteger(n) ? 1 : 0.5);
}
const toBuy = (n        , u      ) => (isCount(u) ? up(n, 1) : isMetricSmall(u) ? up(n, 5) : up(n, 0.25));
const FRACTIONS                     = [[0.125, '⅛'], [0.25, '¼'], [0.333, '⅓'], [0.375, '⅜'], [0.5, '½'], [0.625, '⅝'], [0.667, '⅔'], [0.75, '¾'], [0.875, '⅞']];
function formatNumber(n        )         {
  const whole = Math.floor(n + 0.005), rest = n - whole;
  const mark = FRACTIONS.find(([v]) => Math.abs(v - rest) < 0.006);
  if (mark) return (whole || '') + mark[1];
  return String(Math.round(n * 100) / 100);
}
const unitLabel = (u      , n = 1) => (n > 1 ? PLURAL[u] : undefined) ?? LABEL[u] ?? u;
const formatAmount = (n        , u      ) =>
  u === 'each' ? formatNumber(n) : `${formatNumber(n)} ${unitLabel(u, n)}`;
const noAmount = (u      , note = '') => u === 'each' && /^(?:to taste|as needed|for )/.test(note);
const amountAndNote = (n        , u      , note = '') =>
  noAmount(u, note) ? note : [formatAmount(n, u), note].filter(Boolean).join(', ');
const GLYPHS                         = {
  '¼': '1/4', '⅓': '1/3', '½': '1/2', '⅔': '2/3', '¾': '3/4', '⅛': '1/8', '⅜': '3/8', '⅝': '5/8', '⅞': '7/8', '⅙': '1/6', '⅚': '5/6', '⅕': '1/5', '⅖': '2/5', '⅗': '3/5', '⅘': '4/5',
};
const FRACTION_CHARS = Object.keys(GLYPHS).join('');
const ANY_GLYPH = new RegExp(`[${FRACTION_CHARS}]`, 'g');
function parseAmount(text        )                {
  const clean = text.replace(ANY_GLYPH, (c) => ` ${GLYPHS[c]}`).replace(',', '.').trim();
  const m = /^(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/.exec(clean);
  const n = m
    ? Number(m[1] ?? 0) + Number(m[2]) / Number(m[3])
    : /^(\d+\.?\d*|\.\d+)$/.test(clean) ? Number(clean) : NaN;
  return Number.isFinite(n) && n > 0 && n <= 100000 ? round(n) : null;
}
const PLATE = '<ellipse cx="52" cy="54" rx="37" ry="36" fill="#000" opacity=".16"/><circle cx="50" cy="50" r="36" fill="#fff"/><circle cx="50" cy="50" r="30" fill="#f1f2f0"/>';
const ART                                                        = {
  quesadillas: ['#d9e4dc', PLATE + '<g stroke="#b9792c" stroke-width="1.2" stroke-linejoin="round" fill="#eab95f"><path d="M48 47L25 41A25 25 0 0 1 45 24z"/><path d="M53 47L55 24A25 25 0 0 1 75 42z"/><path d="M52 53L75 58A25 25 0 0 1 54 76z"/><path d="M47 53L46 76A25 25 0 0 1 26 59z"/></g><g fill="#b9792c"><circle cx="39" cy="34" r="2"/><circle cx="64" cy="35" r="2.4"/><circle cx="62" cy="64" r="2"/><circle cx="38" cy="65" r="2.4"/></g><g fill="none" stroke="#3f7d3a" stroke-width="2.4" stroke-linecap="round"><path d="M47 45L29 40M54 45L56 28M54 55L71 59M46 55L45 72"/></g>'],
  tacos: ['#cfdde4', PLATE + '<g><circle cx="30" cy="37" r="4" fill="#4a2630"/><circle cx="37" cy="33" r="5" fill="#f7cf4b"/><circle cx="45" cy="33" r="4" fill="#4a2630"/><circle cx="51" cy="36" r="4" fill="#4f8f42"/><path d="M24 45A17 15 0 0 1 58 45z" fill="#e6b65a"/></g><g><circle cx="48" cy="50" r="4" fill="#4f8f42"/><circle cx="55" cy="46" r="5" fill="#f7cf4b"/><circle cx="63" cy="46" r="4" fill="#4a2630"/><circle cx="69" cy="50" r="4" fill="#f7cf4b"/><path d="M42 58A17 15 0 0 1 76 58z" fill="#e6b65a"/></g><g><circle cx="33" cy="63" r="4" fill="#4a2630"/><circle cx="40" cy="59" r="5" fill="#f7cf4b"/><circle cx="48" cy="60" r="4" fill="#4f8f42"/><path d="M27 71A16 14 0 0 1 59 71z" fill="#efc673"/></g>'],
  spaghetti: ['#e6d6cb', PLATE + '<circle cx="50" cy="50" r="25" fill="#e9b94f"/><g fill="none" stroke="#fbdf8f" stroke-width="2.6" stroke-linecap="round"><path d="M29 50a21 21 0 0 1 40-9M71 53a21 21 0 0 1-39 9M35 49a15 15 0 0 1 29-3M65 53a15 15 0 0 1-29 3M41 49a9 9 0 0 1 17-1M59 52a9 9 0 0 1-17 1M47 50a3 3 0 0 1 6 0"/></g><g fill="#3f7d3a"><path d="M40 40l5-2-2 5zM60 58l5-1-3 4zM56 38l4 1-4 3zM42 62l4 1-4 3z"/></g><g fill="#fffdf4"><path d="M48 44h5v2h-5zM54 52h5v2h-5zM43 54h4v2h-4z"/></g>'],
  chicken: ['#d3e0d2', PLATE + '<ellipse cx="39" cy="50" rx="14" ry="20" fill="#fffaf0"/><g fill="#e4dac4"><ellipse cx="35" cy="42" rx="2" ry="1"/><ellipse cx="42" cy="47" rx="2" ry="1"/><ellipse cx="35" cy="55" rx="2" ry="1"/><ellipse cx="41" cy="61" rx="2" ry="1"/></g><g fill="#b8682f" stroke="#7d3f18" stroke-width="1.2"><rect x="50" y="32" width="24" height="9" rx="4.5"/><rect x="51" y="44" width="25" height="9" rx="4.5"/><rect x="50" y="56" width="24" height="9" rx="4.5"/></g><g fill="#4f8f42"><circle cx="57" cy="42" r="1.8"/><circle cx="67" cy="54" r="1.8"/><circle cx="62" cy="36" r="1.6"/><circle cx="60" cy="61" r="1.8"/></g>'],
  curry: ['#c9d9d6', PLATE + '<circle cx="50" cy="50" r="28" fill="#dd8a26"/><path d="M50 22A28 28 0 0 0 28 67C36 60 38 38 50 22z" fill="#fffaf0"/><g fill="#f6d492" stroke="#c07a25" stroke-width=".8"><circle cx="52" cy="38" r="4.5"/><circle cx="64" cy="42" r="4.5"/><circle cx="56" cy="51" r="4.5"/><circle cx="67" cy="55" r="4.5"/><circle cx="46" cy="61" r="4.5"/><circle cx="58" cy="66" r="4.5"/></g><path d="M58 32q8-4 9 4-7 3-9-4zM45 71q5-6 9-1-4 5-9 1z" fill="#3f7d3a"/>'],
  stirfry: ['#e2dccb', PLATE + '<circle cx="50" cy="50" r="26" fill="#7a3f1d"/><g fill="#d99a5b"><rect x="44" y="30" width="15" height="8" rx="4"/><rect x="52" y="52" width="16" height="8" rx="4"/><rect x="33" y="60" width="15" height="8" rx="4"/></g><g fill="#a9cf7c"><path d="M35 46h5v9h-5zM60 42h5v8h-5zM50 66h5v7h-5z"/></g><g fill="#35772f"><circle cx="33" cy="44" r="5"/><circle cx="41" cy="43" r="5"/><circle cx="37" cy="39" r="5"/><circle cx="58" cy="41" r="5"/><circle cx="66" cy="41" r="5"/><circle cx="62" cy="36" r="5"/><circle cx="48" cy="66" r="4.5"/><circle cx="56" cy="66" r="4.5"/><circle cx="52" cy="62" r="4.5"/></g>'],
  chili: ['#d6dfe6', PLATE + '<circle cx="50" cy="50" r="28" fill="#a12c17"/><g fill="#4a2028"><ellipse cx="37" cy="42" rx="5" ry="3.4"/><ellipse cx="62" cy="38" rx="5" ry="3.4"/><ellipse cx="66" cy="55" rx="5" ry="3.4"/><ellipse cx="40" cy="62" rx="5" ry="3.4"/><ellipse cx="55" cy="68" rx="5" ry="3.4"/></g><g fill="#d5492c"><circle cx="48" cy="34" r="3.4"/><circle cx="32" cy="53" r="3.4"/><circle cx="62" cy="64" r="3"/></g><path d="M40 51c0-9 9-9 12-7 8-1 9 10 2 12-6 3-14 2-14-5z" fill="#fffaf0"/><path d="M45 47l7-2M50 53l7-3" stroke="#eda52f" stroke-width="2" stroke-linecap="round"/>'],
  sausage: ['#e8ddd0', '<rect x="15" y="25" width="70" height="52" rx="6" fill="#5d666b"/><rect x="18" y="26" width="64" height="47" rx="4" fill="#8d979c"/><g stroke-linecap="round" fill="none" stroke-width="8"><path d="M27 37q8-5 15 0M53 62q8 5 16 0M32 62q6-5 12-1" stroke="#7b3a20"/></g><g stroke-linecap="round" fill="none" stroke-width="4.5"><path d="M51 34q8 0 10 7M27 49q7 5 13 1M68 47q6 4 4 9" stroke="#cf3a22"/><path d="M69 34q5 3 4 8M47 47q6 5 11 1M25 57q0 6 4 9" stroke="#eda52f"/></g><g fill="none" stroke="#f3e4ef" stroke-width="2"><path d="M44 41q5 4 9 1M59 55q5 2 7-2"/></g>'],
  pasta: ['#e6d6cb', PLATE + '<circle cx="50" cy="50" r="26" fill="#c9442a"/><g stroke="#f4cf78" stroke-width="7" stroke-linecap="round"><path d="M34 40l11-6M55 34l11 7M36 55l12 4M58 52l11-5M46 45l9 4M53 67l11-6M37 66l8 4"/></g><g stroke="#d9a53f" stroke-width="1.4" stroke-linecap="round"><path d="M35 41l10-5M56 35l10 7M37 56l10 4M59 53l10-5M47 46l8 4M54 68l10-6"/></g><g fill="#3f7d3a"><path d="M47 38l6-1-3 5zM62 59l5-2-2 5zM40 49l5 0-3 4z"/></g>'],
  noodles: ['#d5dde2', PLATE + '<circle cx="50" cy="50" r="28" fill="#b8692c"/><g fill="none" stroke="#f3d48b" stroke-width="3" stroke-linecap="round"><path d="M28 46q7-8 14 0t14 0 14 0M27 54q7-8 14 0t14 0 16 0M31 62q7-8 14 0t14 0 8-1M34 38q6-7 12 0t12 0 8 0"/></g><g fill="#4f8f42"><circle cx="40" cy="42" r="2.4"/><circle cx="60" cy="50" r="2.4"/><circle cx="45" cy="60" r="2.4"/><circle cx="55" cy="36" r="2.2"/></g><g stroke="#e8792b" stroke-width="3" stroke-linecap="round"><path d="M50 44l7-3M35 57l6 3M60 61l5-4"/></g><path d="M62 18L88 40M68 14L92 36" stroke="#7b3a20" stroke-width="2.6" stroke-linecap="round"/>'],
  wrap: ['#d9e4dc', PLATE + '<g transform="rotate(-24 50 50)"><rect x="22" y="33" width="56" height="15" rx="7.5" fill="#eab95f"/><rect x="22" y="53" width="56" height="15" rx="7.5" fill="#efc673"/><g fill="#b9792c"><circle cx="38" cy="38" r="1.8"/><circle cx="50" cy="42" r="2"/><circle cx="42" cy="58" r="2"/><circle cx="54" cy="62" r="1.8"/></g><ellipse cx="75" cy="40.5" rx="5" ry="7.5" fill="#fbf0d2"/><ellipse cx="75" cy="60.5" rx="5" ry="7.5" fill="#fbf0d2"/><g fill="#4f8f42"><circle cx="75" cy="37" r="2.2"/><circle cx="75" cy="57" r="2.2"/></g><g fill="#cf3a22"><circle cx="75" cy="43" r="2.2"/><circle cx="75" cy="63" r="2.2"/></g></g>'],
  nachos: ['#cfdde4', '<rect x="15" y="25" width="70" height="52" rx="6" fill="#5d666b"/><rect x="18" y="26" width="64" height="47" rx="4" fill="#8d979c"/><g fill="#f0bf55" stroke="#c98a2b" stroke-width="1.2" stroke-linejoin="round"><path d="M22 44l14-12 4 16zM40 32l16-2-7 14zM58 33l16 3-11 12zM24 66l5-16 12 11zM43 48l15-1-6 15zM61 50l15 3-10 13zM42 68l10-6 8 8z"/></g><g fill="#fbe08a"><path d="M32 42q8 6 14 0 8 6 16 1-2 8-8 6-8 6-14 1-6 0-8-8z"/></g><g fill="#4a2630"><circle cx="35" cy="54" r="2.8"/><circle cx="53" cy="41" r="2.8"/><circle cx="66" cy="57" r="2.8"/><circle cx="48" cy="60" r="2.8"/></g><g fill="#cf3a22"><circle cx="44" cy="39" r="2.6"/><circle cx="60" cy="50" r="2.6"/><circle cx="31" cy="61" r="2.6"/></g><g fill="#4f8f42"><circle cx="65" cy="41" r="2.2"/><circle cx="41" cy="51" r="2.2"/><circle cx="56" cy="65" r="2.2"/></g>'],
  pizza: ['#e2dccb', PLATE + '<circle cx="50" cy="50" r="28" fill="#d99a4e"/><circle cx="50" cy="50" r="23.5" fill="#c9442a"/><path d="M50 28c12-2 22 8 21 20 2 12-8 23-20 23-13 1-23-9-22-21-1-12 8-22 21-22z" fill="#fbe7ad"/><g fill="#c9442a"><circle cx="41" cy="41" r="4.5"/><circle cx="60" cy="43" r="4.5"/><circle cx="45" cy="60" r="4.5"/><circle cx="61" cy="60" r="4"/></g><g fill="#3f7d3a"><path d="M50 49l6-2-2 5zM51 34l5 1-3 4zM35 51l4 1-3 4zM53 66l5-1-3 4z"/></g><path d="M50 22v56M22 50h56" stroke="#a96f2c" stroke-width="1.2" opacity=".6"/>'],
  bowl: ['#d3e0d2', '<ellipse cx="52" cy="54" rx="37" ry="36" fill="#000" opacity=".16"/><circle cx="50" cy="50" r="36" fill="#2f6f73"/><circle cx="50" cy="50" r="31" fill="#fffaf0"/><path d="M50 50L50 19A31 31 0 0 1 79 39z" fill="#4f8f42"/><path d="M50 50L79 39A31 31 0 0 1 67 76z" fill="#8a4b22"/><path d="M50 50L67 76A31 31 0 0 1 32 75z" fill="#ef9a3a"/><g fill="#7fb765"><circle cx="58" cy="30" r="3.4"/><circle cx="67" cy="36" r="3.4"/><circle cx="57" cy="40" r="3"/></g><g fill="#6b3515"><circle cx="69" cy="50" r="3.4"/><circle cx="62" cy="55" r="3"/><circle cx="70" cy="61" r="3"/></g><g stroke="#fbc678" stroke-width="2.4" stroke-linecap="round"><path d="M42 70l4-9M50 74v-11M58 70l-4-8"/></g><g fill="#e4dac4"><ellipse cx="34" cy="38" rx="2" ry="1"/><ellipse cx="41" cy="31" rx="2" ry="1"/><ellipse cx="28" cy="50" rx="2" ry="1"/><ellipse cx="38" cy="49" rx="2" ry="1"/><ellipse cx="31" cy="61" rx="2" ry="1"/></g>'],
  rice: ['#e8ddd0', PLATE + '<circle cx="50" cy="50" r="27" fill="#f7e3b0"/><g fill="#fffaf0"><ellipse cx="36" cy="40" rx="3" ry="1.5"/><ellipse cx="48" cy="33" rx="3" ry="1.5"/><ellipse cx="62" cy="38" rx="3" ry="1.5"/><ellipse cx="42" cy="50" rx="3" ry="1.5"/><ellipse cx="57" cy="49" rx="3" ry="1.5"/><ellipse cx="68" cy="53" rx="3" ry="1.5"/><ellipse cx="35" cy="60" rx="3" ry="1.5"/><ellipse cx="50" cy="60" rx="3" ry="1.5"/><ellipse cx="60" cy="67" rx="3" ry="1.5"/></g><g fill="#4f8f42"><circle cx="42" cy="38" r="2.8"/><circle cx="55" cy="41" r="2.8"/><circle cx="66" cy="46" r="2.8"/><circle cx="35" cy="51" r="2.8"/><circle cx="51" cy="54" r="2.8"/><circle cx="45" cy="67" r="2.8"/><circle cx="64" cy="61" r="2.8"/></g><g fill="#e8792b"><rect x="47" y="43" width="5" height="5" rx="1"/><rect x="57" y="55" width="5" height="5" rx="1"/><rect x="39" y="57" width="5" height="5" rx="1"/><rect x="58" y="30" width="5" height="5" rx="1"/><rect x="30" y="43" width="4.5" height="4.5" rx="1"/></g>'],
  soup: ['#d6dfe6', '<ellipse cx="52" cy="54" rx="37" ry="36" fill="#000" opacity=".16"/><circle cx="50" cy="50" r="36" fill="#fff"/><circle cx="50" cy="50" r="29" fill="#e08a32"/><path d="M27 43a25 25 0 0 1 22-18" stroke="#f3b566" stroke-width="3" stroke-linecap="round" fill="none"/><g fill="#e8622b"><circle cx="40" cy="43" r="4.5"/><circle cx="61" cy="57" r="4.5"/><circle cx="58" cy="35" r="4"/></g><g fill="#f7e3b0"><rect x="45" y="54" width="8" height="7" rx="2"/><rect x="31" y="52" width="8" height="7" rx="2"/><rect x="62" y="43" width="8" height="7" rx="2"/></g><g fill="#3f7d3a"><path d="M49 40l6-1-3 5zM41 66l6-2-2 6zM68 60l5-2-2 5zM35 35l4-1-2 5z"/></g>'],
  salad: ['#e6d6cb', PLATE + '<g fill="#7fb765"><path d="M27 47q4-20 22-18-2 18-22 18zM52 29q19-2 22 17-18 3-22-17zM29 54q17-3 22 16-18 5-22-16zM55 70q1-18 19-17-1 17-19 17z"/><circle cx="50" cy="50" r="13"/></g><g fill="none" stroke="#4f8f42" stroke-width="1.6" stroke-linecap="round"><path d="M31 44q7-9 14-12M56 32q9 4 14 11M33 57q9 3 14 10M59 67q5-8 12-11"/></g><g fill="#cf3a22"><circle cx="43" cy="42" r="4.8"/><circle cx="61" cy="52" r="4.8"/><circle cx="45" cy="60" r="4.2"/></g><g fill="#d6ecc4" stroke="#4f8f42" stroke-width="1.4"><circle cx="54" cy="41" r="4.6"/><circle cx="36" cy="52" r="4.2"/><circle cx="55" cy="62" r="4.2"/></g><g fill="#fffdf4"><rect x="48" y="49" width="5" height="5" rx="1"/><rect x="63" y="42" width="4.5" height="4.5" rx="1"/><rect x="39" y="33" width="4.5" height="4.5" rx="1"/></g>'],
  fish: ['#cfdde4', PLATE + '<g transform="rotate(-18 50 50)"><path d="M23 50c6-15 28-19 43-6l11-8c-2 9-2 19 0 28l-11-8c-15 13-37 9-43-6z" fill="#f08a5d"/><g fill="none" stroke="#fbc2a2" stroke-width="2" stroke-linecap="round"><path d="M38 41q5 9 0 18M47 39q6 11 0 22M56 41q5 9 0 18"/></g><circle cx="31" cy="48" r="1.8" fill="#5b2a18"/></g><g><circle cx="67" cy="68" r="7" fill="#f7cf4b"/><circle cx="67" cy="68" r="5" fill="#fdeea6"/><path d="M67 63v10M62 68h10M63.5 64.500l7 7M70.5 64.500l-7 7" stroke="#f0c23a" stroke-width="1"/></g><g fill="none" stroke="#3f7d3a" stroke-width="2.4" stroke-linecap="round"><path d="M32 30l12-3M34 34l12-4M31 26l10-3"/></g>'],
  cutlet: ['#c9d9d6', PLATE + '<path d="M28 44c2-13 19-17 29-11 9 4 10 15 3 21-7 7-14 4-21 7-8 2-13-8-11-17z" fill="#d08a35"/><path d="M31 44c2-10 16-14 25-8 7 4 7 12 2 16-6 5-13 3-19 6-6 1-10-7-8-14z" fill="#e8ab53"/><g fill="#b9702a"><circle cx="38" cy="42" r="1.6"/><circle cx="46" cy="38" r="1.6"/><circle cx="54" cy="43" r="1.6"/><circle cx="43" cy="49" r="1.6"/><circle cx="50" cy="48" r="1.4"/></g><g stroke="#4f8f42" stroke-width="3.4" stroke-linecap="round"><path d="M44 70l22-11M49 73l22-12M42 65l19-9"/></g><g fill="#cf3a22"><circle cx="70" cy="44" r="4"/><circle cx="72" cy="53" r="3.4"/></g>'],
  chop: ['#e2dccb', PLATE + '<path d="M27 47c0-13 14-19 25-16 10 2 16 10 13 19-3 8-11 7-17 11-9 5-21-1-21-14z" fill="#f3dcc0"/><path d="M31 47c0-10 11-15 20-12 8 2 13 8 10 14-3 6-9 5-15 9-7 3-15-2-15-11z" fill="#9a4e28"/><g stroke="#6b2f14" stroke-width="2.4" stroke-linecap="round"><path d="M37 41l9 12M44 37l9 13M52 37l6 9"/></g><g fill="#f3d27c" stroke="#c98a2b" stroke-width="1"><circle cx="61" cy="65" r="5"/><circle cx="70" cy="58" r="5"/><circle cx="51" cy="70" r="4.5"/></g><g fill="#3f7d3a"><path d="M65 62l5-1-3 4zM56 67l4 0-3 4zM45 45l4-1-2 4z"/></g>'],
  potato: ['#d5dde2', PLATE + '<ellipse cx="50" cy="51" rx="28" ry="19" fill="#a8692f"/><ellipse cx="50" cy="50" rx="23" ry="12" fill="#fbe7ad"/><path d="M33 46q8-7 17-5 11-3 17 5-3 9-9 6-5 8-11 2-9 5-14-8z" fill="#f0a93a"/><path d="M43 43c1-6 11-7 14-2 5 3 1 9-4 8-5 2-11-1-10-6z" fill="#fff"/><g fill="#4f8f42"><circle cx="46" cy="42" r="1.8"/><circle cx="54" cy="44" r="1.8"/><circle cx="50" cy="39" r="1.6"/><circle cx="62" cy="49" r="1.8"/><circle cx="38" cy="49" r="1.8"/></g><g fill="#7d4a1c"><circle cx="30" cy="60" r="1.2"/><circle cx="45" cy="66" r="1.2"/><circle cx="64" cy="63" r="1.2"/></g>'],
  burger: ['#d9e4dc', PLATE + '<path d="M27 47c0-13 10-20 23-20s23 7 23 20z" fill="#d99243"/><g fill="#fdf0cf"><ellipse cx="40" cy="36" rx="2" ry="1.2"/><ellipse cx="50" cy="32" rx="2" ry="1.2"/><ellipse cx="60" cy="36" rx="2" ry="1.2"/><ellipse cx="46" cy="41" rx="2" ry="1.2"/><ellipse cx="56" cy="41" rx="2" ry="1.2"/></g><path d="M25 48q4 5 8 0 4 5 8 0 4 5 9 0 4 5 8 0 4 5 8 0 4 5 9 0v4H25z" fill="#6aa84f"/><rect x="27" y="51" width="46" height="4" rx="2" fill="#cf3a22"/><path d="M27 55h46l-9 6-7-4z" fill="#f7cf4b"/><rect x="26" y="56" width="48" height="9" rx="4.5" fill="#6b3515"/><path d="M27 55h46l-9 5-8-4z" fill="#f7cf4b"/><path d="M27 66h46q0 9-9 9H36q-9 0-9-9z" fill="#d99243"/>'],
  sandwich: ['#e8ddd0', PLATE + '<g stroke-linejoin="round"><path d="M25 64l25-37 25 37z" fill="#c9853a" stroke="#c9853a" stroke-width="5"/><path d="M29 62l21-31 21 31z" fill="#fbe3b0"/><path d="M24 66q5 5 9 0 4 5 9 0 4 5 8 0 4 5 9 0 4 5 8 0 5 5 9 0v5H24z" fill="#6aa84f"/><rect x="25" y="70" width="50" height="4" rx="2" fill="#f7cf4b"/><rect x="25" y="73" width="50" height="5" rx="2.5" fill="#c9853a"/></g><g fill="#ecc985"><circle cx="50" cy="44" r="1.6"/><circle cx="44" cy="54" r="1.6"/><circle cx="55" cy="55" r="1.6"/></g>'],
  eggs: ['#dfe3df', '<rect x="78" y="46" width="22" height="8" rx="4" fill="#3c4448"/><ellipse cx="50" cy="54" rx="35" ry="34" fill="#000" opacity=".16"/><circle cx="48" cy="50" r="34" fill="#3c4448"/><circle cx="48" cy="50" r="29" fill="#565f64"/><path d="M28 43c2-11 16-12 21-5 9 0 10 13 2 16-5 7-15 4-17-1-5-1-7-5-6-10z" fill="#fffdf4"/><circle cx="41" cy="45" r="6.5" fill="#f5b52e"/><path d="M46 63c1-9 13-11 18-5 8 1 8 12 0 13-6 5-18 1-18-8z" fill="#fffdf4"/><circle cx="58" cy="64" r="6" fill="#f5b52e"/><g fill="#4f8f42"><circle cx="60" cy="38" r="2"/><circle cx="66" cy="45" r="2"/><circle cx="33" cy="64" r="2"/><circle cx="39" cy="69" r="2"/></g>'],
  pancakes: ['#cfdde4', PLATE + '<g fill="#c98438"><ellipse cx="50" cy="63" rx="26" ry="10"/><ellipse cx="50" cy="55" rx="26" ry="10"/><ellipse cx="50" cy="47" rx="26" ry="10"/></g><g fill="#edb964"><ellipse cx="50" cy="61" rx="26" ry="9"/><ellipse cx="50" cy="53" rx="26" ry="9"/><ellipse cx="50" cy="45" rx="26" ry="9"/></g><path d="M35 44c6-7 26-7 31 0 2 4-2 5-3 9s-5 4-5 0-6-2-7 3-6 4-6-1-9-5-10-11z" fill="#8a4b1c"/><rect x="45" y="37" width="11" height="8" rx="1.5" fill="#fdf0a8"/>'],
  skillet: ['#d3e0d2', '<rect x="78" y="46" width="22" height="8" rx="4" fill="#3c4448"/><ellipse cx="50" cy="54" rx="35" ry="34" fill="#000" opacity=".16"/><circle cx="48" cy="50" r="34" fill="#3c4448"/><circle cx="48" cy="50" r="28" fill="#a8421f"/><g fill="#6b3515"><circle cx="37" cy="40" r="5"/><circle cx="56" cy="36" r="5"/><circle cx="62" cy="53" r="5"/><circle cx="42" cy="60" r="5"/><circle cx="54" cy="66" r="4.5"/></g><g fill="#7fb765"><rect x="44" y="45" width="8" height="6" rx="2"/><rect x="28" y="50" width="8" height="6" rx="2"/><rect x="65" y="41" width="7" height="6" rx="2"/><rect x="47" y="28" width="7" height="6" rx="2"/></g><g fill="#fbe7ad"><path d="M36 48q6 3 10 9-8 0-10-9zM54 43q7 0 10 6-8 1-10-6zM48 55q6-1 9 4-7 2-9-4z"/></g>'],
  plain: ['#dfe3df', PLATE + '<g fill="none" stroke="#8a9599" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M43 34v32M38 34v8q0 5 5 5t5-5v-8M59 66V34q-6 4-6 14 0 4 6 4"/></g>'],
};
const hasArt = (name         )                 => typeof name === 'string' && Object.hasOwn(ART, name);
function drawArt(name                    , width        , height        )         {
  const [background, drawing] = ART[hasArt(name) ? name : 'plain'];
  const w = (100 * width) / height;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${50 - w / 2} 0 ${w} 100"><rect x="${50 - w / 2}" width="${w}" height="100" fill="${background}"/>${drawing}</svg>`;
}
const SHARE_PAGE = 'https://eaglevisioninnovations.com/r/';
const MOST_SHARED = 50;
const shareLink = (code        ) => `${SHARE_PAGE}?c=${code}`;
const codeIn = (text        )                => /(?:eaglevisioninnovations\.com\/r\/?|shelftosupper:\/\/r\/?)\?c=([2-9a-hj-np-z]{12})(?![a-z0-9])/i.exec(text)?.[1].toLowerCase() ?? null;
function writeShared(state          , recipes          , photos              = new Set())                                    {
  return { v: 1, recipes: recipes.map((r) => ({
    name: r.name, minutes: r.minutes, serves: r.serves, steps: r.steps,
    ...(r.source ? { source: r.source } : {}), ...(r.link ? { link: r.link } : {}), ...(r.art ? { art: r.art } : {}), ...(r.tags?.length ? { tags: r.tags } : {}),
    ...(r.photo && photos.has(r.photo) ? { photo: r.photo } : {}),
    ingredients: r.ingredients.map((i) => ({ name: state.ingredients[i.ingredientId]?.name ?? 'Food', amount: i.amount, unit: i.unit, ...(i.optional ? { optional: true          } : {}), ...(i.note ? { note: i.note } : {}) })),
  })) };
}
const isObject = (x         )                               => !!x && typeof x === 'object' && !Array.isArray(x);
const words = (x         , most        ) => (typeof x === 'string' ? x.replace(/\s+/g, ' ').trim().slice(0, most) : '');
const listOf = (x         , most        )            => (Array.isArray(x) ? x.slice(0, most) : []);
const whole = (x         , min        , max        , other        ) => (typeof x === 'number' && Number.isFinite(x) ? Math.min(max, Math.max(min, Math.round(x))) : other);
function readLine(x         )               {
  if (!isObject(x)) return [];
  const name = words(x.name, 80), note = words(x.note, 200), unit = UNITS.find((u) => u === x.unit);
  if (!name || !unit || typeof x.amount !== 'number' || !(x.amount > 0 && x.amount <= 100000)) return [];
  return [{ name, amount: x.amount, unit, ...(x.optional === true ? { optional: true          } : {}), ...(note ? { note } : {}) }];
}
function readShared(data         )                                       {
  return listOf(isObject(data) ? data.recipes : null, MOST_SHARED).flatMap((x, place) => {
    if (!isObject(x)) return [];
    const name = words(x.name, 80), ingredients = listOf(x.ingredients, 100).flatMap(readLine);
    if (!name || !ingredients.length) return [];
    const source = words(x.source, 60), link = typeof x.link === 'string' && /^https?:\/\/[^\s<>"]{3,2000}$/i.test(x.link) ? x.link : '';
    const tags = listOf(x.tags, 20).map((t) => words(t, 30)).filter(Boolean);
    return [{
      place, name, ingredients, minutes: whole(x.minutes, 1, 720, 30), serves: whole(x.serves, 1, 24, 4),
      steps: listOf(x.steps, 60).map((s) => words(s, 2000)).filter(Boolean),
      ...(source ? { source } : {}), ...(link ? { link } : {}), ...(tags.length ? { tags } : {}), ...(hasArt(x.art) ? { art: x.art } : {}), ...(typeof x.photo === 'string' ? { photo: x.photo } : {}),
    }];
  });
}
const draftOf = ({ place: _, photo: _photo, ingredients, source = '', ...r }                                  )              => ({
  ...r, source, ingredients: ingredients.map(({ name, ...line }) => ({ ...line, food: { name, unit: line.unit } })),
});
const ON_IPHONE = false;
const main = document.getElementById('main') ;
const query = new URLSearchParams(location.search);
const code = (query.get('c') ?? '').toLowerCase();
function el                                       (tag   , set                                                                                                 = {}, ...inside                 ) {
  const made = Object.assign(document.createElement(tag), set);
  made.append(...inside.filter((x) => x !== null));
  return made;
}
const text = (t        , className = '') => el('p', { textContent: t, className });
async function ask   (fn        , args        )             {
  const reply = await fetch(`${SERVER}/rest/v1/rpc/${fn}`, { method: 'POST', body: JSON.stringify(args), headers: { 'Content-Type': 'application/json', apikey: SERVER_KEY } });
  if (!reply.ok) throw new Error(String(reply.status));
  return reply.json();
}
function picture(r                                  ) {
  const img = el('img', { className: 'pic', alt: '' });
  const drawn = () => { img.className = 'pic'; img.src = `data:image/svg+xml,${encodeURIComponent(drawArt(r.art, 640, 267))}`; };
  if (!r.photo) { drawn(); return img; }
  img.className = 'pic photo';
  img.onerror = () => { img.onerror = null; drawn(); };
  ask               ('open_photo', { p_code: code, p_place: r.place })
    .then((data) => { if (data) { img.src = `data:image/jpeg;base64,${data}`; img.alt = `Photo of ${r.name}`; } else drawn(); }, drawn);
  return img;
}
const first = (s        ) => s.charAt(0).toUpperCase() + s.slice(1);
function recipe(r                                  )         {
  const site = r.link && /^https?:\/\/(?:www\.)?([^/:?#]+)/i.exec(r.link)?.[1].toLowerCase();
  return [
    ...(r.source ? [text(`From ${r.source}`, 'from')] : []),
    text(`${r.minutes} minutes, feeds ${r.serves}${r.tags?.length ? `. ${r.tags.join(', ')}` : ''}`, 'about'),
    ...(site ? [el('a', { className: 'orig', href: r.link, rel: 'noopener noreferrer nofollow', textContent: `See the original on ${site}` })] : []),
    el('h2', { textContent: 'Ingredients' }),
    el('ul', { className: 'food' }, ...r.ingredients.map((i) => el('li', {}, el('b', { textContent: first(i.name) }), el('span', { textContent: `${amountAndNote(i.amount, i.unit, i.note)}${i.optional ? ', optional' : ''}` })))),
    ...(r.steps.length ? [el('h2', { textContent: 'Steps' }), el('ol', { className: 'steps' }, ...r.steps.map((s) => el('li', {}, el('span', { textContent: s }))))] : []),
  ];
}
function save(many         ) {
  const phone = /android/i.test(navigator.userAgent) ? 'android' : /iphone|ipod/i.test(navigator.userAgent) ? 'iphone' : null;
  const it = many ? 'them' : 'it', about = el('a', { href: '/#app', textContent: 'See what it does' });
  const box = el('div', { className: 'box' });
  const pitch = text('Shelf to Supper shows you what you can cook with the food you already have. It’s coming to iPhone and Android. ');
  pitch.append(about);
  if (phone === 'android' || (phone === 'iphone' && ON_IPHONE)) {
    if (query.get('app') === 'none') box.append(text('It looks like this phone doesn’t have Shelf to Supper yet. You can still cook from this page.'));
    else {
      const back = encodeURIComponent(`${location.origin}${location.pathname}?c=${code}&app=none`);
      box.append(el('a', { className: 'btn', textContent: 'Add to my recipes', href: phone === 'android' ? `intent://r?c=${code}#Intent;scheme=shelftosupper;S.browser_fallback_url=${back};end` : `shelftosupper://r?c=${code}` }));
    }
  } else if (phone === 'iphone') {
    const copy = el('button', { className: 'btn', type: 'button', textContent: 'Copy the link' });
    copy.onclick = () => navigator.clipboard.writeText(`${location.origin}${location.pathname}?c=${code}`).then(() => { copy.textContent = 'Copied'; }, () => { copy.textContent = 'Copy it from the address bar'; });
    box.append(text(`Have Shelf to Supper? Copy the link, then in the app tap Add recipe and “Paste a link or a recipe” to save ${it}.`), copy);
  } else box.append(text(`Have Shelf to Supper? Open this link on your phone to save ${it}.`));
  box.append(pitch);
  return box;
}
function show(...nodes        ) { main.replaceChildren(...nodes); }
async function open() {
  if (!/^[2-9a-hj-np-z]{12}$/.test(code)) return show(el('h1', { textContent: 'This link isn’t complete' }), text('Part of it may be missing. Ask the person who sent it to send it again.', 'about'));
  show(text('Opening the recipe'));
  let recipes;
  try {
    recipes = readShared(await ask('open_link', { p_code: code }));
  } catch {
    const again = el('button', { className: 'btn', type: 'button', textContent: 'Try again' });
    again.onclick = open;
    return show(el('h1', { textContent: 'The recipe didn’t load' }), text('Check your connection and try again.', 'about'), el('div', { className: 'box' }, again));
  }
  if (!recipes.length) return show(el('h1', { textContent: 'This recipe isn’t shared anymore' }), text('The person who sent it turned the link off. Ask them for a new one.', 'about'));
  const report = document.getElementById('report')                     ;
  report.href += `?subject=${encodeURIComponent('Problem with a shared recipe')}&body=${encodeURIComponent(`Link: ${location.origin}${location.pathname}?c=${code}\n\n`)}`;
  if (recipes.length === 1) {
    const [r] = recipes, [...parts] = recipe(r), at = parts.findIndex((n) => n.nodeName === 'H2');
    document.title = `${r.name} | Shelf to Supper`;
    return show(picture(r), el('h1', { textContent: r.name }), ...parts.slice(0, at), save(false), ...parts.slice(at));
  }
  document.title = `${recipes.length} recipes for you | Shelf to Supper`;
  show(el('h1', { textContent: `${recipes.length} recipes for you` }), save(true), ...recipes.map((r) => {
    const box = el('details', {}, el('summary', { textContent: r.name }));
    box.addEventListener('toggle', () => { if (box.open && box.children.length === 1) box.append(picture(r), ...recipe(r)); });
    return box;
  }));
}
open();
