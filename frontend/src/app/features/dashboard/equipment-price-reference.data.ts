export interface EquipmentPriceReference {
  family: string;
  brand: string;
  year: number;
  country?: string;
  minPrice: number;
  medianPrice: number;
  maxPrice: number;
  sampleSize: number;
  currency: 'USD' | 'COP' | 'EUR';
  sourceType: 'DEMO' | 'EXTERNAL_REFERENCE';
  priceType: 'FOB_REFERENCE' | 'ESTIMATED_REFERENCE' | 'ACQUISITION';
  sourceUrl?: string;
  verificationStatus: 'DEMONSTRATIVE' | 'PENDING' | 'VERIFIED';
  description?: string;
}

export const PRICE_FAMILIES = [
  'Ecógrafos',
  'Ventiladores mecánicos',
  'Mesas quirúrgicas',
  'Equipos de rayos X',
  'Aceleradores lineales',
] as const;

export const ILLUSTRATIVE_COP_PER_USD = 4000;
const YEARS = [2021, 2022, 2023, 2024, 2025, 2026];
const VOLUME_FACTORS = [0.72, 0.85, 0.94, 1.08, 1, 0.61];
type BaseRow = readonly [string, number, number, number, number];
const BASE: { family: string; factors: number[]; rows: BaseRow[] }[] = [
  { family: PRICE_FAMILIES[0], factors: [0.88, 0.92, 0.96, 1.02, 1, 0.97], rows: [
    ['GE Healthcare', 12000, 24500, 42000, 1], ['Philips', 11000, 22000, 39000, 1],
    ['Siemens Healthineers', 10000, 19800, 35000, 1], ['Canon Medical', 8500, 16500, 28000, 1],
    ['Samsung Medison', 7000, 14200, 25000, 1], ['Mindray', 4500, 9800, 19000, 1],
  ] },
  { family: PRICE_FAMILIES[1], factors: [0.88, 0.92, 0.96, 1.02, 1, 0.97], rows: [
    ['Dräger', 12000, 22000, 35000, 1], ['Hamilton Medical', 11000, 19500, 32000, 1],
    ['Getinge', 9000, 18000, 28000, 1], ['Medtronic', 8000, 15000, 24000, 1],
    ['Löwenstein Medical', 6500, 12000, 21000, 1], ['Mindray', 4500, 8500, 15000, 1],
  ] },
  { family: PRICE_FAMILIES[2], factors: [0.88, 0.92, 0.96, 1.02, 1, 0.97], rows: [
    ['Getinge', 12000, 24000, 40000, 1], ['STERIS', 10000, 21000, 35000, 1],
    ['Hillrom', 8000, 17000, 29000, 1], ['Mizuho', 7500, 15500, 26000, 1],
    ['SCHMITZ', 6000, 12000, 22000, 1], ['Mindray', 4000, 8500, 15000, 1],
  ] },
  { family: PRICE_FAMILIES[3], factors: [0.88, 0.92, 0.96, 1.02, 1, 0.97], rows: [
    ['Siemens Healthineers', 25000, 65000, 110000, 1], ['GE Healthcare', 22000, 58000, 100000, 1],
    ['Philips', 20000, 52000, 95000, 1], ['Canon Medical', 18000, 45000, 85000, 1],
    ['Shimadzu', 15000, 38000, 75000, 1], ['Samsung', 12000, 29000, 60000, 1],
  ] },
];

const demo: EquipmentPriceReference[] = BASE.flatMap(({ family, factors, rows }) =>
  YEARS.flatMap((year, index) => rows.map(([brand, min, median, max, size]) => ({
    family, brand, year,
    minPrice: Math.round(min * factors[index]),
    medianPrice: Math.round(median * factors[index]),
    maxPrice: Math.round(max * factors[index]),
    sampleSize: Math.round(size * VOLUME_FACTORS[index]),
    currency: 'USD' as const,
    sourceType: 'DEMO' as const,
    priceType: 'FOB_REFERENCE' as const,
    verificationStatus: 'DEMONSTRATIVE' as const,
  }))),
);

const acceleratorScenarios: EquipmentPriceReference[] = (
  [
    [2021, 'Varian Medical Systems', 850000, 1250000, 1650000, 4],
    [2021, 'Elekta', 1150000, 1450000, 1750000, 2],
    [2022, 'Varian Medical Systems', 880000, 1300000, 1800000, 5],
    [2022, 'Elekta', 1200000, 1550000, 1900000, 3],
    [2023, 'Varian Medical Systems', 900000, 1350000, 1850000, 4],
    [2023, 'Elekta', 1300000, 1650000, 2000000, 2],
    [2024, 'Varian Medical Systems', 914622, 1400000, 1950000, 4],
    [2024, 'Elekta', 1450000, 1891493, 2100000, 3],
    [2025, 'Varian Medical Systems', 950000, 1480000, 2050000, 3],
    [2025, 'Elekta', 1500000, 1950000, 2200000, 2],
    [2026, 'Varian Medical Systems', 980000, 1550000, 2150000, 3],
  ] as const
).map(([year, brand, minPrice, medianPrice, maxPrice, sampleSize]) => ({
  family: PRICE_FAMILIES[4], country: 'Colombia', brand, year, minPrice, medianPrice,
  maxPrice, sampleSize, currency: 'USD', sourceType: 'DEMO',
  priceType: 'ESTIMATED_REFERENCE', verificationStatus: 'DEMONSTRATIVE',
  description: 'Supuesto presupuestal construido a partir de referencias comerciales identificadas en Colombia durante 2024. No presentes las cantidades supuestas como unidades importadas.',
}));

const externalReferences: EquipmentPriceReference[] = [
  {
    family: PRICE_FAMILIES[4], country: 'Colombia', brand: 'Varian Medical Systems',
    year: 2024, minPrice: 1426394.57, medianPrice: 1426394.57, maxPrice: 1426394.57,
    sampleSize: 1, currency: 'USD', sourceType: 'EXTERNAL_REFERENCE',
    priceType: 'FOB_REFERENCE', verificationStatus: 'VERIFIED',
    description: 'Varian TrueBeam 3.0, febrero de 2024.',
    sourceUrl: 'https://www.veritradecorp.com/es/colombia/importaciones-y-exportaciones-j-restrepo-equiphos--s-a-s/nit-860090324',
  },
  {
    family: PRICE_FAMILIES[4], country: 'Colombia', brand: 'Varian Medical Systems',
    year: 2024, minPrice: 914621.76, medianPrice: 914621.76, maxPrice: 914621.76,
    sampleSize: 1, currency: 'USD', sourceType: 'EXTERNAL_REFERENCE',
    priceType: 'FOB_REFERENCE', verificationStatus: 'VERIFIED',
    description: 'Varian Halcyon V4.0, noviembre de 2024.',
    sourceUrl: 'https://www.veritradecorp.com/es/colombia/importaciones-y-exportaciones-centro-oncologico-de-antioquia-sa/nit-900236850',
  },
  {
    family: PRICE_FAMILIES[4], country: 'Colombia', brand: 'Elekta',
    year: 2024, minPrice: 1891492.56, medianPrice: 1891492.56, maxPrice: 1891492.56,
    sampleSize: 1, currency: 'USD', sourceType: 'EXTERNAL_REFERENCE',
    priceType: 'FOB_REFERENCE', verificationStatus: 'PENDING',
    description: 'Elekta Solutions AB, octubre de 2024. Modelo pendiente de confirmación.',
    sourceUrl: 'https://www.veritradecorp.com/es/colombia/importaciones-y-exportaciones-centro-oncologico-de-antioquia-sa/nit-900236850',
  },
];

const external: EquipmentPriceReference[] = externalReferences;

export const EQUIPMENT_PRICE_REFERENCES: readonly EquipmentPriceReference[] = [
  ...demo, ...acceleratorScenarios, ...external,
];
