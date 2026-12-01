/**
 * Manufacturer Price Intelligence Data
 * 
 * This file contains illustrative economic scenarios for biomedical equipment pricing
 * in Colombia (2025 reference year). These are demonstrative scenarios, not actual 
 * import data from DIAN or verified external sources.
 * 
 * Equipment families:
 * - Ecógrafos (Non-portable ultrasound equipment)
 * - Ventiladores mecánicos (Mechanical ventilators)
 * - Mesas quirúrgicas (Surgical tables)
 * - Equipos de rayos X (X-ray equipment)
 * - Aceleradores lineales (Linear accelerators)
 */

export interface ManufacturerPriceData {
  family: string;
  manufacturer: string;
  year: number;
  minPrice: number;
  centralPrice: number;
  maxPrice: number;
  currency: 'USD' | 'COP';
  dataType: 'REAL' | 'EXTERNAL_REFERENCE' | 'DEMONSTRATIVE';
  observations?: number;
  description?: string;
  sourceUrl?: string;
}

export const EQUIPMENT_FAMILIES = [
  'Ecógrafos',
  'Ventiladores mecánicos',
  'Mesas quirúrgicas',
  'Equipos de rayos X',
  'Aceleradores lineales',
] as const;

/**
 * Base demonstrative data for 2025 reference year (USD)
 * Synthetic economic scenarios for hospital budget planning
 */
const DEMONSTRATIVE_2025_BASE: ManufacturerPriceData[] = [
  // Ecógrafos (Non-portable ultrasound equipment)
  {
    family: 'Ecógrafos',
    manufacturer: 'GE Healthcare',
    year: 2025,
    minPrice: 12000,
    centralPrice: 24500,
    maxPrice: 42000,
    currency: 'USD',
    dataType: 'DEMONSTRATIVE',
  },
  {
    family: 'Ecógrafos',
    manufacturer: 'Philips',
    year: 2025,
    minPrice: 11000,
    centralPrice: 22000,
    maxPrice: 39000,
    currency: 'USD',
    dataType: 'DEMONSTRATIVE',
  },
  {
    family: 'Ecógrafos',
    manufacturer: 'Siemens Healthineers',
    year: 2025,
    minPrice: 10000,
    centralPrice: 19800,
    maxPrice: 35000,
    currency: 'USD',
    dataType: 'DEMONSTRATIVE',
  },
  {
    family: 'Ecógrafos',
    manufacturer: 'Canon Medical',
    year: 2025,
    minPrice: 8500,
    centralPrice: 16500,
    maxPrice: 28000,
    currency: 'USD',
    dataType: 'DEMONSTRATIVE',
  },
  {
    family: 'Ecógrafos',
    manufacturer: 'Samsung Medison',
    year: 2025,
    minPrice: 7000,
    centralPrice: 14200,
    maxPrice: 25000,
    currency: 'USD',
    dataType: 'DEMONSTRATIVE',
  },
  {
    family: 'Ecógrafos',
    manufacturer: 'Mindray',
    year: 2025,
    minPrice: 4500,
    centralPrice: 9800,
    maxPrice: 19000,
    currency: 'USD',
    dataType: 'DEMONSTRATIVE',
  },

  // Ventiladores mecánicos (Mechanical ventilators)
  {
    family: 'Ventiladores mecánicos',
    manufacturer: 'Dräger',
    year: 2025,
    minPrice: 12000,
    centralPrice: 22000,
    maxPrice: 35000,
    currency: 'USD',
    dataType: 'DEMONSTRATIVE',
  },
  {
    family: 'Ventiladores mecánicos',
    manufacturer: 'Hamilton Medical',
    year: 2025,
    minPrice: 11000,
    centralPrice: 19500,
    maxPrice: 32000,
    currency: 'USD',
    dataType: 'DEMONSTRATIVE',
  },
  {
    family: 'Ventiladores mecánicos',
    manufacturer: 'Getinge',
    year: 2025,
    minPrice: 9000,
    centralPrice: 18000,
    maxPrice: 28000,
    currency: 'USD',
    dataType: 'DEMONSTRATIVE',
  },
  {
    family: 'Ventiladores mecánicos',
    manufacturer: 'Medtronic',
    year: 2025,
    minPrice: 8000,
    centralPrice: 15000,
    maxPrice: 24000,
    currency: 'USD',
    dataType: 'DEMONSTRATIVE',
  },
  {
    family: 'Ventiladores mecánicos',
    manufacturer: 'Löwenstein Medical',
    year: 2025,
    minPrice: 6500,
    centralPrice: 12000,
    maxPrice: 21000,
    currency: 'USD',
    dataType: 'DEMONSTRATIVE',
  },
  {
    family: 'Ventiladores mecánicos',
    manufacturer: 'Mindray',
    year: 2025,
    minPrice: 4500,
    centralPrice: 8500,
    maxPrice: 15000,
    currency: 'USD',
    dataType: 'DEMONSTRATIVE',
  },

  // Mesas quirúrgicas (Surgical tables)
  {
    family: 'Mesas quirúrgicas',
    manufacturer: 'Getinge',
    year: 2025,
    minPrice: 12000,
    centralPrice: 24000,
    maxPrice: 40000,
    currency: 'USD',
    dataType: 'DEMONSTRATIVE',
  },
  {
    family: 'Mesas quirúrgicas',
    manufacturer: 'STERIS',
    year: 2025,
    minPrice: 10000,
    centralPrice: 21000,
    maxPrice: 35000,
    currency: 'USD',
    dataType: 'DEMONSTRATIVE',
  },
  {
    family: 'Mesas quirúrgicas',
    manufacturer: 'Hillrom',
    year: 2025,
    minPrice: 8000,
    centralPrice: 17000,
    maxPrice: 29000,
    currency: 'USD',
    dataType: 'DEMONSTRATIVE',
  },
  {
    family: 'Mesas quirúrgicas',
    manufacturer: 'Mizuho',
    year: 2025,
    minPrice: 7500,
    centralPrice: 15500,
    maxPrice: 26000,
    currency: 'USD',
    dataType: 'DEMONSTRATIVE',
  },
  {
    family: 'Mesas quirúrgicas',
    manufacturer: 'SCHMITZ',
    year: 2025,
    minPrice: 6000,
    centralPrice: 12000,
    maxPrice: 22000,
    currency: 'USD',
    dataType: 'DEMONSTRATIVE',
  },
  {
    family: 'Mesas quirúrgicas',
    manufacturer: 'Mindray',
    year: 2025,
    minPrice: 4000,
    centralPrice: 8500,
    maxPrice: 15000,
    currency: 'USD',
    dataType: 'DEMONSTRATIVE',
  },

  // Equipos de rayos X (X-ray equipment)
  {
    family: 'Equipos de rayos X',
    manufacturer: 'Siemens Healthineers',
    year: 2025,
    minPrice: 25000,
    centralPrice: 65000,
    maxPrice: 110000,
    currency: 'USD',
    dataType: 'DEMONSTRATIVE',
  },
  {
    family: 'Equipos de rayos X',
    manufacturer: 'GE Healthcare',
    year: 2025,
    minPrice: 22000,
    centralPrice: 58000,
    maxPrice: 100000,
    currency: 'USD',
    dataType: 'DEMONSTRATIVE',
  },
  {
    family: 'Equipos de rayos X',
    manufacturer: 'Philips',
    year: 2025,
    minPrice: 20000,
    centralPrice: 52000,
    maxPrice: 95000,
    currency: 'USD',
    dataType: 'DEMONSTRATIVE',
  },
  {
    family: 'Equipos de rayos X',
    manufacturer: 'Canon Medical',
    year: 2025,
    minPrice: 18000,
    centralPrice: 45000,
    maxPrice: 85000,
    currency: 'USD',
    dataType: 'DEMONSTRATIVE',
  },
  {
    family: 'Equipos de rayos X',
    manufacturer: 'Shimadzu',
    year: 2025,
    minPrice: 15000,
    centralPrice: 38000,
    maxPrice: 75000,
    currency: 'USD',
    dataType: 'DEMONSTRATIVE',
  },
  {
    family: 'Equipos de rayos X',
    manufacturer: 'Samsung',
    year: 2025,
    minPrice: 12000,
    centralPrice: 29000,
    maxPrice: 60000,
    currency: 'USD',
    dataType: 'DEMONSTRATIVE',
  },

  // Aceleradores lineales (Linear accelerators)
  // Note: Limited commercial volume; only reference points provided
  {
    family: 'Aceleradores lineales',
    manufacturer: 'Varian Medical Systems',
    year: 2025,
    minPrice: 2580000,
    centralPrice: 2580000,
    maxPrice: 2580000,
    currency: 'USD',
    dataType: 'DEMONSTRATIVE',
    description: 'Valor central de referencia; volumen comercial reducido sin intervalos suficientemente respaldados.',
  },
  {
    family: 'Aceleradores lineales',
    manufacturer: 'Elekta',
    year: 2025,
    minPrice: 2480000,
    centralPrice: 2480000,
    maxPrice: 2480000,
    currency: 'USD',
    dataType: 'DEMONSTRATIVE',
    description: 'Valor central de referencia; volumen comercial reducido sin intervalos suficientemente respaldados.',
  },
];

/**
 * Generate temporal variations for demonstrative scenarios (2021-2026)
 * These are illustrative adjustments, not observed historical trends
 * 
 * Adjustment factors per year:
 * 2021: 0.88 (pre-pandemic baseline)
 * 2022: 0.92 (recovery)
 * 2023: 0.96 (stabilization)
 * 2024: 1.02 (slight increase)
 * 2025: 1.00 (reference year)
 * 2026: 0.97 (forecast, partial year through August)
 */
const YEAR_ADJUSTMENT_FACTORS: Record<number, number> = {
  2021: 0.88,
  2022: 0.92,
  2023: 0.96,
  2024: 1.02,
  2025: 1.00,
  2026: 0.97,
};

function generateTemporalVariations(): ManufacturerPriceData[] {
  const data: ManufacturerPriceData[] = [];

  for (const baseEntry of DEMONSTRATIVE_2025_BASE) {
    // Add 2025 baseline
    data.push(baseEntry);

    // Generate other years with adjustment factors
    for (const [year, factor] of Object.entries(YEAR_ADJUSTMENT_FACTORS)) {
      const yearNum = parseInt(year, 10);
      if (yearNum === 2025) continue; // Already added

      data.push({
        ...baseEntry,
        year: yearNum,
        minPrice: Math.round(baseEntry.minPrice * factor),
        centralPrice: Math.round(baseEntry.centralPrice * factor),
        maxPrice: Math.round(baseEntry.maxPrice * factor),
        description:
          baseEntry.description || (
            baseEntry.family === 'Aceleradores lineales'
              ? `Valor central de referencia (${yearNum}); escenario ilustrativo.`
              : `Escenario demostrativo ajustado para ${yearNum}.`
          ),
      });
    }
  }

  return data;
}

/**
 * Complete manufacturer price intelligence dataset
 * Includes demonstrative scenarios across 2021-2026
 */
export const MANUFACTURER_PRICE_INTELLIGENCE: readonly ManufacturerPriceData[] =
  Object.freeze(generateTemporalVariations());

/**
 * Get manufacturers for a specific equipment family
 */
export function getManufacturersForFamily(family: string): string[] {
  return [
    ...new Set(
      MANUFACTURER_PRICE_INTELLIGENCE.filter((row) => row.family === family).map(
        (row) => row.manufacturer,
      ),
    ),
  ].sort();
}

/**
 * Filter price data by family and optional year/manufacturer
 */
export function filterPriceData(
  family: string,
  year?: number,
  manufacturer?: string,
): ManufacturerPriceData[] {
  return MANUFACTURER_PRICE_INTELLIGENCE.filter(
    (row) =>
      row.family === family &&
      (!year || row.year === year) &&
      (!manufacturer || row.manufacturer === manufacturer),
  );
}
