import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { getInstanceByDom } from 'echarts/core';

import { aggregateReferences, EquipmentPriceReferenceComponent } from './equipment-price-reference.component';
import { EQUIPMENT_PRICE_REFERENCES } from './equipment-price-reference.data';

describe('Referencias de precios por fabricante', () => {
  it('calcula escenarios reproducibles y medianas contractuales sin mezclar monedas', () => {
    const ge2021 = EQUIPMENT_PRICE_REFERENCES.find((row) =>
      row.family === 'Ecógrafos' && row.brand === 'GE Healthcare' && row.year === 2021,
    )!;
    expect([ge2021.minPrice, ge2021.medianPrice, ge2021.maxPrice, ge2021.sampleSize])
      .toEqual([9840, 20090, 31160, 35]);
    const accelerators = EQUIPMENT_PRICE_REFERENCES.filter((row) =>
      row.family === 'Aceleradores lineales' && row.sourceType === 'DEMO',
    );
    const all = aggregateReferences(accelerators, 'USD', true, undefined);
    expect(all.map((row) => [row.brand, row.minPrice, row.medianPrice, row.maxPrice, row.sampleSize]))
      .toEqual([['Varian', 1450000, 2415000, 3800000, 36], ['Elekta', 1380000, 2300000, 3600000, 30]]);
    expect(all.every((row) => row.approximate)).toBeTrue();
    const demo = EQUIPMENT_PRICE_REFERENCES.filter((row) => row.brand === 'GE Healthcare' && row.family === 'Ecógrafos');
    const historic = aggregateReferences(demo, 'USD', true, undefined)[0];
    expect(historic.approximate).toBeTrue();
    expect(historic.sampleSize).toBe(250);
  });

  it('filtra las cinco familias y distingue datos demostrativos de contratos', () => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
    });
    const fixture = TestBed.createComponent(EquipmentPriceReferenceComponent);
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const select = (label: string, value: string) => {
      const element = page.querySelector(`select[aria-label="${label}"]`) as HTMLSelectElement;
      element.value = value;
      element.dispatchEvent(new Event('change'));
      fixture.detectChanges();
    };
    const content = () => page.textContent ?? '';
    expect(page.querySelector('select[aria-label="Fuente de información"]')).toBeNull();
    expect(page.querySelector('select[aria-label="Moneda"] option[value="EUR"]')).toBeNull();

    const manufacturer = page.querySelector('select[aria-label="Fabricante"]') as HTMLSelectElement;
    expect(manufacturer.querySelector('option[value=""]')).toBeNull();
    expect(manufacturer.value).toBe('Canon Medical');
    expect(page.querySelector('tbody')?.textContent).toContain('Canon Medical');
    expect(page.querySelector('tbody')?.textContent).not.toContain('GE Healthcare');
    select('Fabricante', 'GE Healthcare');
    expect(content()).toContain('24.500');
    expect(content()).toContain('48');
    for (const [family, brand, price] of [
      ['Ventiladores mecánicos', 'Dräger', '18.000'],
      ['Mesas quirúrgicas', 'STERIS', '12.000'],
      ['Equipos de rayos X', 'Shimadzu', '22.000'],
    ]) {
      select('Familia de equipamiento', family);
      expect(manufacturer.value).toBe(manufacturer.options[0].value);
      select('Fabricante', brand);
      expect(content()).toContain(brand);
      expect(content()).toContain(price);
    }

    select('Familia de equipamiento', 'Aceleradores lineales');
    expect(manufacturer.value).toBe('');
    expect([...manufacturer.options].map((option) => option.value)).toEqual(['', 'Elekta', 'Varian']);
    const expected = [
      [2021, [1450000, 2180000, 3100000, 5], [1380000, 2050000, 2950000, 4]],
      [2022, [1520000, 2250000, 3280000, 6], [1430000, 2140000, 3080000, 5]],
      [2023, [1610000, 2380000, 3400000, 7], [1500000, 2250000, 3200000, 5]],
      [2024, [1680000, 2450000, 3580000, 6], [1580000, 2350000, 3350000, 6]],
      [2025, [1750000, 2580000, 3720000, 8], [1650000, 2480000, 3500000, 7]],
      [2026, [1820000, 2650000, 3800000, 4], [1700000, 2520000, 3600000, 3]],
    ] as const;
    const formatNum = (value: number) => {
      if (value >= 1_000_000) {
        return new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 }).format(value / 1_000_000) + ' M';
      }
      return new Intl.NumberFormat('es-CO').format(value);
    };
    for (const [year, varian, elekta] of expected) {
      select('Año de referencia', String(year));
      for (const [currency, factor] of [['USD', 1], ['COP', 4000]] as const) {
        select('Moneda', currency);
        const rows = [...page.querySelectorAll<HTMLTableRowElement>('tbody tr')];
        expect(rows.length).toBeGreaterThan(0);
        for (const [brand, values] of [['Varian', varian], ['Elekta', elekta]] as const) {
          const row = rows.find((element) => element.cells[0]?.textContent?.includes(brand));
          expect(row).toBeDefined();
        }
      }
    }
    expect(content()).toContain('no es TRM oficial');
    select('Moneda', 'USD');
    select('Año de referencia', '');
    expect(content()).toContain('2 M');
    select('Fabricante', 'Varian');
    expect(page.querySelector('tbody')?.textContent).not.toContain('Elekta');
    expect(page.querySelector('tbody')?.textContent).toContain('Varian');

    select('Familia de equipamiento', 'Ecógrafos');
    select('Año de referencia', '2025');
    select('Fabricante', 'Mindray');
    select('Moneda', 'COP');
    expect(page.querySelector('tbody')?.textContent).toContain('39 M');
    expect(content()).toContain('no es TRM oficial');
    expect(page.querySelector('tbody')?.textContent).not.toContain('GE Healthcare');
    select('Año de referencia', '');
    expect(content()).toContain('Promedio aproximado de medianas');

    const chart = getInstanceByDom(page.querySelector('[aria-label="Intervalos de precios por fabricante"]') as HTMLDivElement);
    expect(chart).toBeTruthy();
    const option = chart?.getOption() as { series: { type: string }[] };
    expect(option.series[0].type).toBe('custom');
    fixture.destroy();
    expect(chart?.isDisposed()).toBeTrue();
  });
});
