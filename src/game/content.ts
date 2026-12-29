import type {
  Customer,
  DecorItem,
  Palette,
  PostcardInfo,
  Tag,
  TownTemplate,
  WardrobeItem,
} from './types';

export const TAG_META: Record<Tag, { label: string; color: string; bg: string }> = {
  blue: { label: 'Blue', color: '#2B5B8C', bg: '#E5EFF9' },
  gold: { label: 'Gold', color: '#8F5B08', bg: '#FDF1D2' },
  cozy: { label: 'Cozy', color: '#6A4158', bg: '#F7E9EE' },
  floral: { label: 'Floral', color: '#29695B', bg: '#E3F3EE' },
  playful: { label: 'Playful', color: '#9E3D55', bg: '#FCE8EC' },
  star: { label: 'Star', color: '#412C55', bg: '#EDE7F6' },
};

const STANDARD_BLUE_PALETTE = (id: string, name = 'Lake', primary = '#5385B8', accent = '#EFE9D4'): Palette => ({
  id,
  name,
  primary,
  accent,
  tags: ['blue'],
});

const STANDARD_GOLD_PALETTE = (id: string, name = 'Sun', primary = '#F5C76B', accent = '#FFF8EC'): Palette => ({
  id,
  name,
  primary,
  accent,
  tags: ['gold'],
});

const makePalettes = (
  blue: [string, string, string, string],
  gold: [string, string, string, string],
  third: [string, string, string, string],
  fourth: [string, string, string, string],
): Palette[] => [
  STANDARD_BLUE_PALETTE(blue[0], blue[1], blue[2], blue[3]),
  STANDARD_GOLD_PALETTE(gold[0], gold[1], gold[2], gold[3]),
  { id: third[0], name: third[1], primary: third[2], accent: third[3], tags: [] },
  { id: fourth[0], name: fourth[1], primary: fourth[2], accent: fourth[3], tags: [] },
];

export const CUSTOMERS: Customer[] = [
  {
    id: 'mira',
    name: 'Mira',
    role: 'Garden explorer',
    skinTone: '#A96948',
    baseExpression: 'smile',
    defaultHairId: 'hair-bob',
    requests: [
      {
        id: 'mira-1',
        chapter: 1,
        line: 'I am visiting the lantern garden. Can you make a cozy blue look?',
        requiredTags: ['blue', 'cozy'],
        baseCoins: 50,
      },
      {
        id: 'mira-2',
        chapter: 2,
        line: 'Help me choose something floral for the garden fair.',
        requiredTags: ['floral', 'playful'],
        baseCoins: 50,
      },
      {
        id: 'mira-3',
        chapter: 3,
        line: "The garden is glowing tonight. Let's celebrate with gold, stars and flowers.",
        requiredTags: ['gold', 'star', 'floral'],
        baseCoins: 100,
      },
    ],
  },
  {
    id: 'pip',
    name: 'Pip',
    role: 'Star cartographer',
    skinTone: '#F0C6A8',
    baseExpression: 'curious',
    defaultHairId: 'hair-curls',
    requests: [
      {
        id: 'pip-1',
        chapter: 1,
        line: "I am mapping the moon path. Let's make a blue, starry look.",
        requiredTags: ['blue', 'star'],
        baseCoins: 50,
      },
      {
        id: 'pip-2',
        chapter: 2,
        line: 'I need a cozy outfit for my golden telescope trip.',
        requiredTags: ['cozy', 'gold'],
        baseCoins: 50,
      },
      {
        id: 'pip-3',
        chapter: 3,
        line: 'Tonight is our sky festival. I want blue, gold and stars.',
        requiredTags: ['blue', 'gold', 'star'],
        baseCoins: 100,
      },
    ],
  },
  {
    id: 'nia',
    name: 'Nia',
    role: 'Puppet maker',
    skinTone: '#7A4935',
    baseExpression: 'delighted',
    defaultHairId: 'hair-braids',
    requests: [
      {
        id: 'nia-1',
        chapter: 1,
        line: 'I am preparing a playful flower puppet for the show.',
        requiredTags: ['playful', 'floral'],
        baseCoins: 50,
      },
      {
        id: 'nia-2',
        chapter: 2,
        line: 'Help me make a cozy look with blue colors for my rehearsal.',
        requiredTags: ['cozy', 'blue'],
        baseCoins: 50,
      },
      {
        id: 'nia-3',
        chapter: 3,
        line: 'Our final performance is full of stars, flowers and playful patterns!',
        requiredTags: ['star', 'floral', 'playful'],
        baseCoins: 100,
      },
    ],
  },
];

export const WARDROBE_ITEMS: WardrobeItem[] = [
  // 5 Starter Clothes (0 coins)
  {
    id: 'dress-lantern',
    category: 'clothes',
    name: 'Lantern Dress',
    price: 0,
    tags: ['cozy'],
    svgKey: 'dress-lantern',
    palettes: makePalettes(
      ['lake', 'Lake', '#5385B8', '#EFE9D4'],
      ['sun', 'Sun', '#F5C76B', '#FFF8EC'],
      ['rose', 'Rose', '#D76F85', '#FFF8EC'],
      ['forest', 'Forest', '#397F79', '#FFF8EC'],
    ),
  },
  {
    id: 'dress-garden',
    category: 'clothes',
    name: 'Garden Pinafore',
    price: 0,
    tags: ['floral'],
    svgKey: 'dress-garden',
    palettes: makePalettes(
      ['stream', 'Stream', '#4C7DAE', '#F5EFE0'],
      ['buttercup', 'Buttercup', '#F0BC58', '#FFF8EC'],
      ['meadow', 'Meadow', '#397F79', '#F6E8B1'],
      ['blossom', 'Blossom', '#D76F85', '#FFF5EB'],
    ),
  },
  {
    id: 'outfit-kite',
    category: 'clothes',
    name: 'Kite Festival',
    price: 0,
    tags: ['playful'],
    svgKey: 'outfit-kite',
    palettes: makePalettes(
      ['sky', 'Sky', '#4A82B5', '#F7E7CE'],
      ['amber', 'Amber', '#F2B84B', '#412C55'],
      ['berry', 'Berry', '#D76F85', '#F6E8C8'],
      ['sage', 'Sage', '#397F79', '#F5C76B'],
    ),
  },
  {
    id: 'dress-moon',
    category: 'clothes',
    name: 'Moon Map Dress',
    price: 0,
    tags: ['star'],
    svgKey: 'dress-moon',
    palettes: makePalettes(
      ['indigo', 'Indigo', '#3E6B9C', '#F5E4B8'],
      ['starlight', 'Starlight', '#EBB954', '#412C55'],
      ['plum', 'Plum', '#62477A', '#F5C76B'],
      ['teal', 'Teal', '#397F79', '#FFF8EC'],
    ),
  },
  {
    id: 'outfit-raincoat',
    category: 'clothes',
    name: 'Cloud Raincoat',
    price: 0,
    tags: ['cozy'],
    svgKey: 'outfit-raincoat',
    palettes: makePalettes(
      ['drizzle', 'Drizzle', '#4F84B8', '#FFF8EC'],
      ['sunbeam', 'Sunbeam', '#F5C76B', '#412C55'],
      ['petal', 'Petal', '#D76F85', '#FFF8EC'],
      ['moss', 'Moss', '#397F79', '#F2E5C6'],
    ),
  },

  // 10 Shop Clothes
  {
    id: 'dress-flower',
    category: 'clothes',
    name: 'Flower Fair Dress',
    price: 300,
    tags: ['floral'],
    svgKey: 'dress-flower',
    palettes: makePalettes(
      ['bellflower', 'Bellflower', '#5A89BD', '#FFF8EC'],
      ['marigold', 'Marigold', '#F4BE52', '#FFF8EC'],
      ['camellia', 'Camellia', '#D76F85', '#EFE7D2'],
      ['clover', 'Clover', '#397F79', '#F9E6C4'],
    ),
  },
  {
    id: 'outfit-patchwork',
    category: 'clothes',
    name: 'Patchwork Tunic',
    price: 300,
    tags: ['playful', 'cozy'],
    svgKey: 'outfit-patchwork',
    palettes: makePalettes(
      ['denim', 'Denim', '#4B7AA8', '#F5C76B'],
      ['honey', 'Honey', '#EFC05B', '#D76F85'],
      ['rosewood', 'Rosewood', '#D76F85', '#397F79'],
      ['pine', 'Pine', '#397F79', '#F3DFB4'],
    ),
  },
  {
    id: 'outfit-lantern-coat',
    category: 'clothes',
    name: 'Lantern Coat',
    price: 300,
    tags: ['cozy'],
    svgKey: 'outfit-lantern-coat',
    palettes: makePalettes(
      ['harbor', 'Harbor', '#4574A3', '#F5DEC0'],
      ['ochre', 'Ochre', '#EBB954', '#412C55'],
      ['mulberry', 'Mulberry', '#704B7E', '#F5C76B'],
      ['cedar', 'Cedar', '#397F79', '#FFF2DA'],
    ),
  },
  {
    id: 'dress-constellation',
    category: 'clothes',
    name: 'Constellation Dress',
    price: 400,
    tags: ['star'],
    svgKey: 'dress-constellation',
    palettes: makePalettes(
      ['midnight', 'Midnight', '#376193', '#F5C76B'],
      ['comet', 'Comet', '#F5C76B', '#412C55'],
      ['twilight', 'Twilight', '#5D4478', '#F9E8C8'],
      ['aurora', 'Aurora', '#397F79', '#F5C76B'],
    ),
  },
  {
    id: 'outfit-library',
    category: 'clothes',
    name: 'Library Cardigan',
    price: 300,
    tags: ['cozy'],
    svgKey: 'outfit-library',
    palettes: makePalettes(
      ['slate-blue', 'Slate Blue', '#517BA6', '#F9EFDC'],
      ['mustard', 'Mustard', '#E8B54F', '#FFF8EC'],
      ['tea-rose', 'Tea Rose', '#D76F85', '#F8EED9'],
      ['fern', 'Fern', '#397F79', '#F6EAD2'],
    ),
  },
  {
    id: 'dress-petal',
    category: 'clothes',
    name: 'Petal Tier Dress',
    price: 400,
    tags: ['floral'],
    svgKey: 'dress-petal',
    palettes: makePalettes(
      ['periwinkle', 'Periwinkle', '#5A85BB', '#FFF8EC'],
      ['daffodil', 'Daffodil', '#F5C76B', '#FFF8EC'],
      ['peony', 'Peony', '#D76F85', '#FFF2E2'],
      ['willow', 'Willow', '#397F79', '#FFF8EC'],
    ),
  },
  {
    id: 'outfit-stage',
    category: 'clothes',
    name: 'Stage Waistcoat',
    price: 300,
    tags: ['playful'],
    svgKey: 'outfit-stage',
    palettes: makePalettes(
      ['cobalt', 'Cobalt', '#4373A5', '#F5C76B'],
      ['spotlight', 'Spotlight', '#F2BE54', '#412C55'],
      ['velvet', 'Velvet', '#D76F85', '#412C55'],
      ['emerald', 'Emerald', '#397F79', '#F5C76B'],
    ),
  },
  {
    id: 'dress-kite',
    category: 'clothes',
    name: 'Kite Ribbon Dress',
    price: 300,
    tags: ['playful'],
    svgKey: 'dress-kite',
    palettes: makePalettes(
      ['breeze', 'Breeze', '#4D84B8', '#F5C76B'],
      ['sunlit', 'Sunlit', '#F5C76B', '#D76F85'],
      ['coral', 'Coral', '#D76F85', '#FFF8EC'],
      ['lagoon', 'Lagoon', '#397F79', '#F5E4B8'],
    ),
  },
  {
    id: 'outfit-moon',
    category: 'clothes',
    name: 'Moonwalker Jacket',
    price: 400,
    tags: ['star'],
    svgKey: 'outfit-moon',
    palettes: makePalettes(
      ['nebula', 'Nebula', '#3E6B9E', '#F5C76B'],
      ['solstice', 'Solstice', '#EEBD56', '#412C55'],
      ['amethyst', 'Amethyst', '#6A4C86', '#FFF8EC'],
      ['deep-teal', 'Deep Teal', '#397F79', '#F5C76B'],
    ),
  },
  {
    id: 'dress-parade',
    category: 'clothes',
    name: 'Town Parade Dress',
    price: 400,
    tags: ['star', 'playful'],
    svgKey: 'dress-parade',
    palettes: makePalettes(
      ['festive-blue', 'Festive Blue', '#477AB0', '#F5C76B'],
      ['lantern-gold', 'Lantern Gold', '#F5C76B', '#412C55'],
      ['confetti', 'Confetti', '#D76F85', '#F5C76B'],
      ['garland', 'Garland', '#397F79', '#F5C76B'],
    ),
  },

  // 6 Hairstyles (3 free, 3 shop; no gameplay tags)
  { id: 'hair-bob', category: 'hair', name: 'Storybook Bob', price: 0, tags: [], svgKey: 'hair-bob' },
  { id: 'hair-curls', category: 'hair', name: 'Fluffy Curls', price: 0, tags: [], svgKey: 'hair-curls' },
  { id: 'hair-braids', category: 'hair', name: 'Twin Braids', price: 0, tags: [], svgKey: 'hair-braids' },
  { id: 'hair-waves', category: 'hair', name: 'Long Waves', price: 200, tags: [], svgKey: 'hair-waves' },
  { id: 'hair-bun', category: 'hair', name: 'Ribbon Bun', price: 200, tags: [], svgKey: 'hair-bun' },
  { id: 'hair-shorthawk', category: 'hair', name: 'Breezy Crop', price: 200, tags: [], svgKey: 'hair-shorthawk' },

  // 10 Accessories (3 free, 7 shop)
  { id: 'acc-cloud-pin', category: 'accessory', name: 'Cloud Pin', price: 0, tags: ['cozy'], svgKey: 'acc-cloud-pin' },
  { id: 'acc-leaf-clip', category: 'accessory', name: 'Leaf Clip', price: 0, tags: ['floral'], svgKey: 'acc-leaf-clip' },
  { id: 'acc-star-brooch', category: 'accessory', name: 'Star Brooch', price: 0, tags: ['star'], svgKey: 'acc-star-brooch' },
  { id: 'acc-ribbon', category: 'accessory', name: 'Festive Ribbon', price: 200, tags: ['playful'], svgKey: 'acc-ribbon' },
  { id: 'acc-lantern-bag', category: 'accessory', name: 'Lantern Bag', price: 200, tags: ['gold'], svgKey: 'acc-lantern-bag' },
  { id: 'acc-blue-scarf', category: 'accessory', name: 'Blue Scarf', price: 200, tags: ['blue'], svgKey: 'acc-blue-scarf' },
  { id: 'acc-flower-crown', category: 'accessory', name: 'Flower Crown', price: 200, tags: ['floral'], svgKey: 'acc-flower-crown' },
  { id: 'acc-moon-pin', category: 'accessory', name: 'Crescent Pin', price: 200, tags: ['star'], svgKey: 'acc-moon-pin' },
  { id: 'acc-knit-hat', category: 'accessory', name: 'Knit Beret', price: 200, tags: ['cozy'], svgKey: 'acc-knit-hat' },
  { id: 'acc-kite-pouch', category: 'accessory', name: 'Kite Pouch', price: 200, tags: ['playful'], svgKey: 'acc-kite-pouch' },

  // 4 Fantasy Face Paints (2 free, 2 shop)
  { id: 'paint-gold-dots', category: 'paint', name: 'Gold Dots', price: 0, tags: ['gold'], svgKey: 'paint-gold-dots' },
  { id: 'paint-petal-confetti', category: 'paint', name: 'Petal Confetti', price: 0, tags: ['floral', 'playful'], svgKey: 'paint-petal-confetti' },
  { id: 'paint-star-motif', category: 'paint', name: 'Star Motifs', price: 200, tags: ['star'], svgKey: 'paint-star-motif' },
  { id: 'paint-blue-swirls', category: 'paint', name: 'Blue Swirls', price: 200, tags: ['blue'], svgKey: 'paint-blue-swirls' },
];

export const DECOR_ITEMS: DecorItem[] = [
  { id: 'decor-window-lantern', name: 'Paper Window Lantern', slot: 'window', price: 150, svgKey: 'decor-window-lantern' },
  { id: 'decor-patchwork-rug', name: 'Patchwork Rug', slot: 'floor', price: 150, svgKey: 'decor-patchwork-rug' },
  { id: 'decor-floral-pot', name: 'Blossom Planter', slot: 'shelf', price: 150, svgKey: 'decor-floral-pot' },
  { id: 'decor-star-print', name: 'Starlight Tapestry', slot: 'wall', price: 150, svgKey: 'decor-star-print' },
];

export const TOWN_TEMPLATES: TownTemplate[] = [
  {
    key: 'rainy-market',
    title: 'Rainy Market',
    line: 'A misty drizzle rolled into town! Could you style something cozy in blue?',
    requiredTags: ['blue', 'cozy'],
  },
  {
    key: 'lantern-picnic',
    title: 'Lantern Picnic',
    line: 'We are laying out blankets by the flower beds. Let us wear gold and florals!',
    requiredTags: ['gold', 'floral'],
  },
  {
    key: 'kite-parade',
    title: 'Kite Parade',
    line: 'Banners are fluttering down Main Street! I want a playful blue outfit.',
    requiredTags: ['playful', 'blue'],
  },
  {
    key: 'moon-map',
    title: 'Moon Map',
    line: 'I am sketching the evening sky from the hill. A cozy starry look would be lovely.',
    requiredTags: ['star', 'cozy'],
  },
  {
    key: 'flower-fair',
    title: 'Flower Fair',
    line: 'The town square blooms today! Let us celebrate with floral and playful touches.',
    requiredTags: ['floral', 'playful'],
  },
  {
    key: 'golden-stage',
    title: 'Golden Stage',
    line: 'The evening curtain rises soon! Help me shine with gold and stars.',
    requiredTags: ['gold', 'star'],
  },
];

export const POSTCARDS: PostcardInfo[] = [
  {
    customerId: 'mira',
    title: 'Lantern Garden',
    subtitle: 'Mira · Garden Explorer',
    message: 'The paper lanterns glowed softly over the flower beds. Thank you for every garden look!',
    accentColor: '#397F79',
  },
  {
    customerId: 'pip',
    title: 'Observatory Hill',
    subtitle: 'Pip · Star Cartographer',
    message: 'Every constellation on the moon path looked brighter from the telescope hill.',
    accentColor: '#5385B8',
  },
  {
    customerId: 'nia',
    title: 'Puppet Theater',
    subtitle: 'Nia · Puppet Maker',
    message: 'The whole town cheered when the star and flower puppets took their final bow!',
    accentColor: '#D76F85',
  },
];

export const STARTER_ITEM_IDS = WARDROBE_ITEMS.filter((i) => i.price === 0).map((i) => i.id);

export const WARDROBE_BY_ID: Record<string, WardrobeItem> = Object.fromEntries(
  WARDROBE_ITEMS.map((item) => [item.id, item]),
);

export const DECOR_BY_ID: Record<string, DecorItem> = Object.fromEntries(
  DECOR_ITEMS.map((item) => [item.id, item]),
);

export const CUSTOMERS_BY_ID: Record<string, Customer> = Object.fromEntries(
  CUSTOMERS.map((c) => [c.id, c]),
);
