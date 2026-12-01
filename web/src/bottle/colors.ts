/* Couleur d'une note dans le flacon, d'après son nom. Purement illustratif. */
const PALETTE: [RegExp, string][] = [
  [
    /citron|bergamote|pamplemousse|orange|agrume|yuzu|mandarine|ananas|mangue|passion/,
    '#D8BE3F',
  ],
  [/iris|violette|lavande|lilas|figue|cassis|mure|myrtille/, '#8E7CC9'],
  [
    /rose|pivoine|fraise|framboise|cerise|fleur|jasmin|neroli|hibiscus/,
    '#D98BB0',
  ],
  [/sel|marin|algue|ozone|menthe|aquatique|eucalyptus|concombre/, '#6FA3A0'],
  [/the|herbe|basilic|sauge|vert|feuille|matcha|thym|romarin/, '#8FA66B'],
  [/vanille|creme|lait|lacte|miel|amande|coco|biscuit|beurre/, '#D9B36A'],
  [
    /caramel|ambre|cannelle|epice|gingembre|poivre|safran|tonka|praline/,
    '#C2702F',
  ],
  [
    /cedre|santal|bois|vetiver|patchouli|noisette|cafe|cacao|chocolat|torrefi|cuir|tabac|fume|encens/,
    '#8A6240',
  ],
];

function toHsl(hex: string): [number, number, number] {
  const [red, green, blue] = [1, 3, 5].map(
    (at) => parseInt(hex.slice(at, at + 2), 16) / 255,
  );
  const most = Math.max(red, green, blue);
  const spread = most - Math.min(red, green, blue);
  const lightness = most - spread / 2;
  if (!spread) return [0, 0, lightness];
  const sixth =
    most === red
      ? ((green - blue) / spread) % 6
      : most === green
        ? (blue - red) / spread + 2
        : (red - green) / spread + 4;
  return [
    (sixth * 60 + 360) % 360,
    spread / (1 - Math.abs(2 * lightness - 1)),
    lightness,
  ];
}

function toHex(hue: number, saturation: number, lightness: number) {
  const reach = saturation * Math.min(lightness, 1 - lightness);
  const channel = (shift: number) => {
    const turn = (shift + hue / 30) % 12;
    const value =
      lightness - reach * Math.max(-1, Math.min(turn - 3, 9 - turn, 1));
    return Math.round(value * 255)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
}

const FOUND = new Map<string, string>();

/* La couleur de sa famille, que le nom de la note décale un peu : dans un même kit, le sel marin,
   l'algue et la menthe aquatique restent de la même eau sans être trois fois la même fiole. */
export function noteColor(label: string) {
  const known = FOUND.get(label);
  if (known) return known;
  const plain = label.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const family =
    PALETTE.find(([pattern]) => pattern.test(plain))?.[1] ?? '#B9AEBF';
  let drawn = 0;
  for (const letter of plain)
    drawn = (drawn * 31 + letter.charCodeAt(0)) % 9973;
  const [hue, saturation, lightness] = toHsl(family);
  const color = toHex(
    (hue + (drawn % 17) - 8 + 360) % 360,
    saturation,
    Math.min(0.8, Math.max(0.3, lightness + ((drawn % 11) - 5) / 100)),
  );
  FOUND.set(label, color);
  return color;
}
