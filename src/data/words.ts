// Curated bank of vivid, concrete, easy-to-spell single English nouns.
// Chosen to minimize homophones, abstract overlap, and spelling ambiguity.
export const WORD_BANK: readonly string[] = [
  'anchor', 'apple', 'apron', 'arch', 'arrow', 'attic', 'autumn', 'awning',
  'badge', 'bakery', 'balloon', 'bamboo', 'banana', 'banner', 'barrel', 'basket',
  'beacon', 'beaver', 'bellow', 'bench', 'bicycle', 'blanket', 'blossom', 'bonfire',
  'bonnet', 'bottle', 'boulder', 'branch', 'brass', 'breeze', 'bridge', 'bronze',
  'broom', 'brush', 'bucket', 'buckle', 'buffalo', 'bugle', 'butter', 'button',
  'cabin', 'cactus', 'camera', 'canopy', 'canyon', 'canvas', 'carpet', 'carriage',
  'carrot', 'castle', 'cedar', 'cellar', 'chalk', 'cherry', 'chimney', 'chisel',
  'cider', 'cinnamon', 'circus', 'cistern', 'clamp', 'clarinet', 'clover', 'cobalt',
  'compass', 'copper', 'coral', 'cork', 'cottage', 'cotton', 'cougar', 'cradle',
  'crayon', 'cricket', 'crown', 'crystal', 'curtain', 'cushion', 'cypress', 'dagger',
  'daisy', 'desert', 'diamond', 'domino', 'donkey', 'drawer', 'drum', 'eagle',
  'easel', 'echo', 'elm', 'ember', 'emerald', 'engine', 'envelope', 'falcon',
  'feather', 'fennel', 'ferry', 'fiddle', 'fig', 'fin', 'flannel', 'flask',
  'flint', 'flute', 'forest', 'fossil', 'fountain', 'funnel', 'furnace', 'garden',
  'garnet', 'gazebo', 'geyser', 'glacier', 'globe', 'goblet', 'granite', 'gravel',
  'guitar', 'hammer', 'harbor', 'harp', 'harvest', 'hazel', 'helmet', 'hemlock',
  'heron', 'hinge', 'hollow', 'honey', 'horizon', 'horn', 'hourglass', 'iceberg',
  'igloo', 'indigo', 'inkwell', 'island', 'ivory', 'jacket', 'jasper', 'jigsaw',
  'journal', 'juniper', 'kayak', 'kettle', 'keyhole', 'kiosk', 'kitchen', 'kite',
  'ladder', 'ladle', 'lagoon', 'lantern', 'larch', 'lariat', 'latch', 'laurel',
  'leather', 'lemon', 'leopard', 'lichen', 'locket', 'lumber', 'magnet', 'magpie',
  'mallet', 'mango', 'mantel', 'maple', 'marble', 'meadow', 'melon', 'mitten',
  'mortar', 'moss', 'muffin', 'mulberry', 'mustard', 'napkin', 'needle', 'nectar',
  'nickel', 'nutmeg', 'oar', 'oasis', 'oatmeal', 'ocean', 'olive', 'onion',
  'opal', 'orange', 'orchard', 'orchid', 'organ', 'osprey', 'otter', 'owl',
  'paddle', 'padlock', 'palace', 'panther', 'papaya', 'parcel', 'parchment', 'parrot',
  'pebble', 'pedal', 'pelican', 'pencil', 'pendulum', 'pepper', 'pewter', 'picnic',
  'pigeon', 'pillow', 'pinecone', 'piston', 'planet', 'plaza', 'plum', 'pocket',
  'pollen', 'pond', 'poplar', 'porch', 'portal', 'pottery', 'prairie', 'pretzel',
  'prism', 'pulley', 'pumpkin', 'quartz', 'quilt', 'quiver', 'rabbit', 'radish',
  'raft', 'raisin', 'ranch', 'raven', 'ribbon', 'ridge', 'ripple', 'river',
  'robin', 'rocket', 'rudder', 'saddle', 'saffron', 'sail', 'salmon', 'sandal',
  'satchel', 'scarf', 'schooner', 'scroll', 'shingle', 'shovel', 'shutter', 'silver',
  'siren', 'sketch', 'slate', 'sledge', 'sleeve', 'snail', 'socket', 'sparrow',
  'spindle', 'sponge', 'spool', 'spoon', 'spruce', 'stable', 'steeple', 'stencil',
  'stirrup', 'stream', 'stucco', 'summit', 'sundial', 'sunset', 'swallow', 'tablet',
  'tackle', 'tamarack', 'tartan', 'teapot', 'temple', 'thimble', 'thistle', 'thrush',
  'ticket', 'timber', 'tinsel', 'toast', 'toggle', 'tomato', 'tower', 'tractor',
  'trellis', 'trolley', 'trowel', 'trumpet', 'tulip', 'tunnel', 'turban', 'turtle',
  'umbrella', 'urchin', 'valley', 'velvet', 'veranda', 'vessel', 'violin', 'visor',
  'voyage', 'waffle', 'wagon', 'walnut', 'walrus', 'watch', 'wattle', 'wheel',
  'whistle', 'willow', 'window', 'winter', 'wizard', 'wren', 'yacht', 'zebra',
];

/**
 * Generates a unique random list of words, prioritizing words not used in the previous round.
 */
export function pickRandomWords(count: number, excludeWords: string[] = []): string[] {
  const excluded = new Set(excludeWords.map((w) => w.toLowerCase()));
  const freshPool = WORD_BANK.filter((w) => !excluded.has(w));
  const source = freshPool.length >= count ? [...freshPool] : [...WORD_BANK];

  // Fisher-Yates shuffle
  for (let i = source.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [source[i], source[j]] = [source[j], source[i]];
  }

  return source.slice(0, count);
}
