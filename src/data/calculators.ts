export type CategorySlug = 'cooling' | 'heating' | 'airflow' | 'costs' | 'converters';

export interface Category {
  slug: CategorySlug;
  name: string;
  /** Short name for the menu bar. */
  menu: string;
  summary: string;
  /** SEO title and meta description for the hub page. */
  title: string;
  description: string;
  /** Hub page intro, shown under the H1. */
  intro: string;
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
  {
    slug: 'cooling',
    name: 'Cooling and AC calculators',
    menu: 'Cooling & AC',
    summary: 'Size a window unit, mini-split, or central air conditioner for a room or a whole house.',
    title: 'Cooling and AC Calculators for U.S. Homes',
    description: 'Free cooling and AC calculators for U.S. homes. Size a window unit or a central air conditioner in BTU and tons, and see the math behind every result.',
    intro: 'Pick the calculator that matches the air conditioner you plan to buy. Each one turns your floor area, climate, and room details into a preliminary cooling estimate in BTU per hour and tons, then shows the nearby equipment sizes to compare.',
    icon: 'snowflake',
  },
  {
    slug: 'heating',
    name: 'Heating and heat pump calculators',
    menu: 'Heating & Heat Pumps',
    summary: 'Furnace and heat pump sizing by climate zone.',
    title: 'Heating and Heat Pump Calculators for U.S. Homes',
    description: 'Free heating and heat pump calculators for U.S. homes, with the formula shown on every page.',
    intro: 'Estimate the heating capacity your home needs for a furnace or a heat pump.',
    icon: 'flame',
  },
  {
    slug: 'airflow',
    name: 'Airflow and duct calculators',
    menu: 'Airflow & Ducts',
    summary: 'CFM per room and duct sizes for a whole house.',
    title: 'Airflow and Duct Calculators for U.S. Homes',
    description: 'Free airflow and duct calculators for U.S. homes, with the formula shown on every page.',
    intro: 'Work out airflow per room and the duct sizes that carry it.',
    icon: 'wind',
  },
  {
    slug: 'costs',
    name: 'HVAC cost calculators',
    menu: 'Costs',
    summary: 'What your system costs to buy and run.',
    title: 'HVAC Cost Calculators for U.S. Homes',
    description: 'Free HVAC cost calculators for U.S. homes, with the formula shown on every page.',
    intro: 'Estimate what heating and cooling equipment costs to buy and to run.',
    icon: 'dollar-sign',
  },
  {
    slug: 'converters',
    name: 'HVAC unit converters',
    menu: 'Converters',
    summary: 'BTU, tons, watts, and kilowatts in one place.',
    title: 'HVAC Unit Converters: BTU, Tons, Watts, and kW',
    description: 'Convert BTU per hour, tons of refrigeration, watts, and kilowatts with free HVAC unit converters that show the conversion factor behind each answer.',
    intro: 'Equipment labels, quotes, and spec sheets list capacity in different units. These converters switch between them instantly and show the conversion factor, so you can compare any two units on equal terms.',
    icon: 'repeat',
  },
]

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
    short: 'BTU, window unit size, and plug type for one room.',
    category: 'cooling',
    live: true,
    popular: true,
    keywords: ['window ac', 'window unit', 'btu', 'room', 'air conditioner', 'through the wall', 'ac size'],
  },
  {
    slug: 'mini-split-size-calculator',
    name: 'Mini Split Size Calculator',
    short: 'BTU and head size for each room, plus the outdoor unit for several zones.',
    category: 'cooling',
    live: true,
    popular: true,
    keywords: ['mini split', 'ductless', 'heat pump', 'multi zone', 'btu', 'head size'],
  },
  {
    slug: 'portable-ac-size-calculator',
    name: 'Portable AC Size Calculator',
    short: 'The SACC rating your room needs, and a check for any unit you find.',
    category: 'cooling',
    live: true,
    popular: true,
    keywords: ['portable', 'sacc', 'ashrae', 'btu', 'dual hose'],
  },
  {
    slug: 'central-ac-size-calculator',
    name: 'Central AC Size Calculator',
    short: "Check your current system's size and size the replacement.",
    category: 'cooling',
    live: true,
    popular: true,
    keywords: ['central air', 'central ac', 'replacement', 'model number', 'cfm', 'tons', 'split system'],
  },
  {
    slug: 'garage-ac-size-calculator',
    name: 'Garage AC Size Calculator',
    short: 'Size an AC for a garage, workshop, or home gym.',
    category: 'cooling',
    live: true,
    popular: true,
    keywords: ['garage', 'workshop', 'uninsulated', '2 car garage', 'btu', 'mini split', 'detached'],
  },
  {
    slug: 'rv-ac-size-calculator',
    name: 'RV AC Size Calculator',
    short: 'Pick a rooftop size, one unit or two, and check your power.',
    category: 'cooling',
    live: true,
    popular: true,
    keywords: ['rv', 'camper', 'travel trailer', 'fifth wheel', 'rooftop', '13500', '15000', '30 amp', 'generator'],
  },
  {
    slug: 'mobile-home-ac-size-calculator',
    name: 'Mobile Home AC Size Calculator',
    short: 'Tons for a single-wide or double-wide, checked against your ducts.',
    category: 'cooling',
    live: true,
    popular: true,
    keywords: ['mobile home', 'manufactured home', 'single wide', 'double wide', '16x80', '14x70', 'tonnage', 'downflow'],
  },
  {
    slug: 'btu-to-tons-converter',
    name: 'BTU to Tons Converter',
    short: 'Switch between BTU per hour, tons, watts, and kilowatts.',
    category: 'cooling',
    live: false,
    popular: true,
    keywords: ['btu to tons', 'tons to btu', 'btu to watts', 'kw', 'convert'],
  },
];

export function hubHref(c: Pick<Category, 'slug'>): string {
  return `/${c.slug}/`;
}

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
