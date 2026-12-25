// Text colors per FIO material category, matching the in-game material groups.
const CATEGORY_COLORS: Record<string, string> = {
  'agricultural products': '#6bff7a',
  alloys: '#ffb347',
  chemicals: '#ff6fb5',
  'construction materials': '#5ab0ff',
  'construction parts': '#8fb4e8',
  'construction prefabs': '#7f8cff',
  'consumable bundles': '#ff7078',
  'consumables (basic)': '#ff6f7d',
  'consumables (luxury)': '#ff9a5c',
  drones: '#b97fff',
  'electronic devices': '#9f85ff',
  'electronic parts': '#c28aff',
  'electronic pieces': '#c79ae8',
  'electronic systems': '#8f85f0',
  elements: '#d9b98f',
  'energy systems': '#5cf59a',
  fuels: '#4df0e0',
  gases: '#5cdcf5',
  liquids: '#5aa8ff',
  'medical equipment': '#6bf58a',
  metals: '#c4cad4',
  minerals: '#e8b87a',
  ores: '#d9a066',
  plastics: '#e870ff',
  'ship engines': '#ff9f4d',
  'ship kits': '#ffb84d',
  'ship parts': '#f0a870',
  'ship shields': '#ffcf4d',
  'software components': '#d4f04d',
  'software systems': '#b8f04d',
  'software tools': '#f0f04d',
  textiles: '#4df0c0',
  'unit prefabs': '#d9a8a8',
  utility: '#c4cad4',
}

// Dark tinted background with a bright foreground and border, like the in-game material tiles.
export function categoryColor(category?: string): { bg: string; fg: string } {
  const fg = CATEGORY_COLORS[category ?? ''] ?? '#b8bdc8'
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(fg.slice(i, i + 2), 16))
  const mix = (c: number) => Math.round(c * 0.28 + 14 * 0.72)
  return { fg, bg: `rgb(${mix(r)},${mix(g)},${mix(b)})` }
}
