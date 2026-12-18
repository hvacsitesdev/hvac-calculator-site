export type CategorySlug = 'cooling' | 'heating' | 'airflow' | 'energy-costs' | 'converters';

export interface Category {
  slug: CategorySlug;
  name: string;
  summary: string;
  icon: 'snowflake' | 'flame' | 'wind' | 'dollar-sign' | 'repeat';
}

export interface Calculator {
  slug: string;
  name: string;
  short: string;
  category: CategorySlug;
  live: boolean;
  popular?: boolean;
  keywords: string[];
}

export const categories: Category[] = [
  { slug: 'cooling', name: 'Cooling', summary: 'Size a window unit, mini split or central AC for any room.', icon: 'snowflake' },
  { slug: 'heating', name: 'Heating', summary: 'Furnace and heat pump sizing by climate zone.', icon: 'flame' },
  { slug: 'airflow', name: 'Airflow and ducts', summary: 'CFM per room and duct sizes for a whole house.', icon: 'wind' },
  { slug: 'energy-costs', name: 'Energy costs', summary: 'What your system costs to run, month by month.', icon: 'dollar-sign' },
  { slug: 'converters', name: 'Converters', summary: 'BTU, tons, watts and kilowatts in one place.', icon: 'repeat' },
];

export const calculators: Calculator[] = [
  {
    slug: '',
    name: 'AC Tonnage Calculator',
    short: 'Tons and BTU for a whole home or a single room.',
    category: 'cooling',
    live: true,
    popular: true,
    keywords: ['ac tonnage', 'tons', 'central air', 'whole house', 'square feet', 'btu', 'ac size'],
  },
  {
    slug: 'window-ac-size-calculator',
    name: 'Window AC Size Calculator',
    short: 'BTU, window unit size and plug type for one room.',
    category: 'cooling',
    live: true,
    popular: true,
    keywords: ['window ac', 'window unit', 'btu', 'room', 'air conditioner', 'through the wall', 'ac size'],
  },
  {
    slug: 'btu-to-tons-converter',
    name: 'BTU to Tons Converter',
    short: 'Switch between BTU per hour, tons, watts and kilowatts.',
    category: 'converters',
    live: true,
    popular: true,
    keywords: ['btu to tons', 'tons to btu', 'btu to watts', 'kw', 'convert'],
  },
];

export function toolHref(c: Pick<Calculator, 'slug'>): string {
  return c.slug ? `/${c.slug}/` : '/';
}

export const liveCalculators = calculators.filter((c) => c.live);

export function categoryBySlug(slug: CategorySlug): Category {
  const found = categories.find((c) => c.slug === slug);
  if (!found) throw new Error(`Unknown category ${slug}`);
  return found;
}

export function liveInCategory(slug: CategorySlug): Calculator[] {
  return liveCalculators.filter((c) => c.category === slug);
}

export const categoriesWithTools = categories.filter((c) => liveInCategory(c.slug).length > 0);

export function related(slug: string, limit = 4): Calculator[] {
  const self = calculators.find((c) => c.slug === slug);
  if (!self) return [];
  const same = liveCalculators.filter((c) => c.slug !== slug && c.category === self.category);
  const other = liveCalculators.filter((c) => c.slug !== slug && c.category !== self.category);
  return [...same, ...other].slice(0, limit);
}
