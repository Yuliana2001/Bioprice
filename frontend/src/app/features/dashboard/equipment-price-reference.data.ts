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
  { family: PRICE_FAMILIES[0], factors: [0.82, 0.89, 0.96, 1.04, 1, 0.97], rows: [
    ['GE Healthcare', 12000, 24500, 38000, 48], ['Philips', 10000, 22000, 34000, 35],
    ['Siemens Healthineers', 9000, 19800, 32000, 28], ['Canon Medical', 8000, 16500, 28000, 19],
    ['Samsung Medison', 6500, 14500, 24000, 22], ['Mindray', 4000, 9800, 18000, 62],
    ['SonoScape', 3000, 7200, 14000, 24], ['Chison', 1800, 4800, 9500, 17],
  ] },
  { family: PRICE_FAMILIES[1], factors: [1.08, 1.03, 0.95, 0.98, 1, 0.94], rows: [
    ['Dräger', 8000, 18000, 30000, 24], ['Hamilton Medical', 7000, 15500, 24000, 18],
    ['Getinge', 6500, 14200, 23000, 12], ['Medtronic', 5500, 12500, 21000, 16],
    ['Mindray', 3500, 8500, 15000, 30], ['Air Liquide Medical', 3000, 7200, 12500, 9],
    ['Aeonmed', 2000, 5200, 9800, 14],
  ] },
  { family: PRICE_FAMILIES[2], factors: [0.86, 0.91, 0.95, 0.97, 1, 1.03], rows: [
    ['Getinge', 5000, 14000, 24000, 16], ['STERIS', 4000, 12000, 22000, 12],
    ['Trumpf Medical', 4500, 11500, 21000, 10], ['Mizuho', 3500, 9500, 18000, 8],
    ['Mindray', 2000, 6000, 12000, 21], ['Mediland', 1800, 5200, 9500, 14],
    ['Heal Force', 1200, 3800, 7500, 11],
  ] },
  { family: PRICE_FAMILIES[3], factors: [0.91, 0.95, 1.04, 0.98, 1, 1.02], rows: [
    ['Siemens Healthineers', 18000, 38000, 65000, 15], ['Philips', 15000, 34000, 58000, 12],
    ['GE Healthcare', 12000, 29000, 50000, 18], ['Canon Medical', 10000, 26500, 46000, 10],
    ['Shimadzu', 8500, 22000, 40000, 14], ['Carestream', 7000, 18500, 32000, 16],
    ['United Imaging', 6000, 16000, 29000, 11], ['Wandong Medical', 4000, 10500, 22000, 19],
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
    [2021, 'Varian', 1450000, 2180000, 3100000, 5],
    [2021, 'Elekta', 1380000, 2050000, 2950000, 4],
    [2022, 'Varian', 1520000, 2250000, 3280000, 6],
    [2022, 'Elekta', 1430000, 2140000, 3080000, 5],
    [2023, 'Varian', 1610000, 2380000, 3400000, 7],
    [2023, 'Elekta', 1500000, 2250000, 3200000, 5],
    [2024, 'Varian', 1680000, 2450000, 3580000, 6],
    [2024, 'Elekta', 1580000, 2350000, 3350000, 6],
    [2025, 'Varian', 1750000, 2580000, 3720000, 8],
    [2025, 'Elekta', 1650000, 2480000, 3500000, 7],
    [2026, 'Varian', 1820000, 2650000, 3800000, 4],
    [2026, 'Elekta', 1700000, 2520000, 3600000, 3],
  ] as const
).map(([year, brand, minPrice, medianPrice, maxPrice, sampleSize]) => ({
  family: PRICE_FAMILIES[4], country: 'Colombia', brand, year, minPrice, medianPrice,
  maxPrice, sampleSize, currency: 'USD', sourceType: 'DEMO',
  priceType: 'ESTIMATED_REFERENCE', verificationStatus: 'DEMONSTRATIVE',
}));

const external: EquipmentPriceReference[] = [
  ...([[2025, 3190000], [2026, 2699000], [2026, 2725000]] as const).map(([year, value]) => ({
    family: PRICE_FAMILIES[4], brand: 'Varian Medical Systems', year,
    minPrice: value, medianPrice: value, maxPrice: value, sampleSize: 1,
    currency: 'EUR' as const, sourceType: 'EXTERNAL_REFERENCE' as const,
    priceType: 'ACQUISITION' as const, verificationStatus: 'PENDING' as const,
    description: 'Referencia contractual española preliminar; documento original pendiente.',
  })),
  {
    family: PRICE_FAMILIES[4], brand: 'Marca no identificada', year: 2022,
    minPrice: 10040837772, medianPrice: 10040837772, maxPrice: 10040837772, sampleSize: 1,
    currency: 'COP', sourceType: 'EXTERNAL_REFERENCE', priceType: 'ACQUISITION',
    verificationStatus: 'PENDING',
    sourceUrl: 'https://hospitalneiva.gov.co/wp-content/uploads/2023/04/Informe-de-gestion-Impreso-2022.pdf',
    description: 'Proveedor: J. Restrepo Equipos S.A.S. Hospital Universitario Hernando Moncaleano Perdomo; acelerador y sistemas complementarios. Alcance y documento pendientes de validación.',
  },
];

export const EQUIPMENT_PRICE_REFERENCES: readonly EquipmentPriceReference[] = [
  ...demo, ...acceleratorScenarios, ...external,
];
