// Breedtes van Roboto Condensed Bold (per 1000 em, tekens 32-126), uit fonts/.
// ♯ en ♭ komen uit Noto Music: advance 325 / 299, linkerruimte 50.
const W = [230,261,321,528,505,638,579,162,323,324,454,476,245,361,291,332,505,505,505,505,505,505,505,505,505,505,273,253,447,503,454,447,766,597,561,570,565,491,476,585,614,270,490,553,479,758,612,604,568,604,553,540,542,571,578,750,560,542,530,264,381,264,391,400,331,471,495,460,496,479,328,503,492,252,245,478,252,742,492,498,495,497,331,454,307,492,449,633,452,445,452,298,253,298,558];
export const SHARP = { adv: 0.325, lsb: 0.05, top: 0.509, bot: -0.247 };
export const FLAT = { adv: 0.299, lsb: 0.05, top: 0.615, bot: -0.055 };
export const CAP = 0.711;  // hoofdletterhoogte Roboto Condensed (em)
// Breedte in em van tekst in Roboto Condensed Bold (zonder letterafstand).
export function rcWidth(t) {
  let w = 0;
  for (const ch of t) { const c = ch.codePointAt(0); w += (c >= 32 && c <= 126 ? W[c - 32] : 600) / 1000; }
  return w;
}
