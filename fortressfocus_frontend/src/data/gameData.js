// Static game data: navigation, categories and cost labels. Buildings, costs and the castle layout come from the backend (GET /api/castle).

/** Header navigation entries. `id` matches a key in the PAGES map in App.jsx. */
export const NAV_ITEMS = [
  { id: 'castle', label: 'Castle' },
  { id: 'timer', label: 'Study Timer' },
  { id: 'brewery', label: 'Brewery' },
  { id: 'defense', label: 'Defense' },
  { id: 'levels', label: 'Levels' },
];

/** Buildable categories: used by the build menu sections and the category dropdown. */
export const CATEGORIES = [
  {
    id: 'defense',
    label: 'Defense',
    description: 'Defense Buildings are your primary defense against looters while you are away.',
  },
  {
    id: 'resource',
    label: 'Resource',
    description: 'Resource Buildings gather the stone and wood your castle needs to grow.',
  },
  {
    id: 'special',
    label: 'Special',
    description: 'Special Buildings boost your studying and keep your fortress running.',
  },
];

/** Display order and labels for building costs (zero or missing costs are hidden). */
export const COST_LABELS = {
  coins: 'Coins',
  knowledge: 'Knowledge',
  stones: 'Stones',
  woods: 'Woods',
};

export const INITIAL_KNOWLEDGE = 128;
