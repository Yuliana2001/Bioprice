import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild, computed, effect, inject, signal } from '@angular/core';
import { CustomChart } from 'echarts/charts';
import { GridComponent, TooltipComponent, LegendComponent } from 'echarts/components';
import type { CustomSeriesRenderItem, TooltipComponentFormatterCallbackParams } from 'echarts';
import { ECharts, EChartsCoreOption, init, use } from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import { DashboardService } from '../../core/dashboard/dashboard.service';

import {
  EQUIPMENT_PRICE_REFERENCES, EquipmentPriceReference, ILLUSTRATIVE_COP_PER_USD, PRICE_FAMILIES,
} from './equipment-price-reference.data';

use([CustomChart, GridComponent, TooltipComponent, LegendComponent, CanvasRenderer]);

type Currency = 'USD' | 'COP';
interface PriceRow extends EquipmentPriceReference {
  period: string;
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function brandsForFamily(family: string): string[] {
  return [...new Set(
    EQUIPMENT_PRICE_REFERENCES.filter((row) => row.family === family && row.sourceType === 'DEMO')
      .map((row) => row.brand),
  )].sort();
}

export function aggregateReferences(
  references: readonly EquipmentPriceReference[],
  currency: Currency,
  allYears: boolean,
  trmRate?: number,
): PriceRow[] {
  const grouped = new Map<string, EquipmentPriceReference[]>();
  for (const reference of references) {
    const key = `${reference.brand}|${reference.sourceType}|${reference.priceType}`;
    grouped.set(key, [...(grouped.get(key) ?? []), reference]);
  }
  return [...grouped.values()].map((group) => {
    const first = group[0];
    const factor = currency === 'COP' ? (trmRate || ILLUSTRATIVE_COP_PER_USD) : 1;
    const minPrice = Math.round(Math.min(...group.map((row) => row.minPrice)) * factor);
    const medianPrice = Math.round(median(group.map((row) => row.medianPrice)) * factor);
    const maxPrice = Math.round(Math.max(...group.map((row) => row.maxPrice)) * factor);
    return {
      ...first, currency, 
      minPrice, medianPrice, maxPrice,
      period: allYears ? 'Todos' : String(first.year),
    };
  }).sort((a, b) => b.medianPrice - a.medianPrice);
}

@Component({
  selector: 'app-equipment-price-reference',
  template: `
    <figure class="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <figcaption class="text-lg font-semibold text-[#0B1736]">Inteligencia de precios por fabricante</figcaption>
      <p class="mt-2 text-sm text-slate-600">Análisis comparativo de precios por fabricante.</p>
      <div class="mt-4 flex flex-wrap gap-3">
        <label class="text-sm text-slate-700">Familia
          <select aria-label="Familia de equipamiento" class="ml-1 rounded border border-slate-300 p-1" [value]="family()" (change)="changeFamily($event)">
            @for (option of families; track option) { <option [value]="option">{{ option }}</option> }
          </select>
        </label>
        <label class="text-sm text-slate-700">Año
          <select aria-label="Año de referencia" class="ml-1 rounded border border-slate-300 p-1" [value]="year()" (change)="year.set(selection($event))">
            <option value="">Todos</option>
            @for (option of years; track option) { <option [value]="option">{{ option }}</option> }
          </select>
        </label>
        <label class="text-sm text-slate-700">Fabricante
          <select aria-label="Fabricante" class="ml-1 rounded border border-slate-300 p-1" [value]="brand()" (change)="brand.set(selection($event))">
            <option value="">Todos</option>
            @if (brands().length === 0) { <option value="">Sin fabricantes</option> }
            @for (option of brands(); track option) { <option [value]="option">{{ option }}</option> }
          </select>
        </label>
        <label class="text-sm text-slate-700">Moneda
          <select aria-label="Moneda" class="ml-1 rounded border border-slate-300 p-1" [value]="currency()" (change)="changeCurrency($event)">
            <option value="USD">USD</option><option value="COP">COP</option>
          </select>
        </label>
      </div>
      <div class="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div class="rounded-xl bg-slate-50 p-3">
          <p class="text-xs text-slate-600">Fabricantes identificados</p>
          <p class="mt-1 text-lg font-semibold">{{ manufacturerCount() }}</p>
        </div>
        <div class="rounded-xl bg-slate-50 p-3">
          <p class="text-xs text-slate-600">Mayor precio</p>
          <p class="mt-1 text-lg font-semibold">{{ maxPrice() }}</p>
          @if (maxBrand()) { <p class="text-xs text-slate-500">{{ maxBrand() }}</p> }
        </div>
        <div class="rounded-xl bg-slate-50 p-3">
          <p class="text-xs text-slate-600">Menor precio</p>
          <p class="mt-1 text-lg font-semibold">{{ minPrice() }}</p>
          @if (minBrand()) { <p class="text-xs text-slate-500">{{ minBrand() }}</p> }
        </div>
        <div class="rounded-xl bg-slate-50 p-3">
          <p class="text-xs text-slate-600">Diferencia</p>
          <p class="mt-1 text-lg font-semibold">{{ percentageDifference() }}</p>
          @if (absoluteDifference()) { <p class="text-xs text-slate-500">{{ absoluteDifference() }}</p> }
        </div>
      </div>
      <div class="mt-4 flex flex-wrap gap-4 text-xs text-slate-600" aria-label="Leyenda">
        <span><span class="mr-1 inline-block h-2 w-6 rounded bg-[#A5C4E3]"></span>Rango de precios</span>
        <span><span class="mr-1 inline-block h-3 w-3 rounded-full bg-[#24558D]"></span>Precio de referencia</span>
      </div>
      @if (rows().length === 0) {
        <p class="mt-4 text-sm text-slate-600" role="status">No hay datos para los filtros seleccionados.</p>
      }
      <div class="mt-3 w-full" [style.height.px]="chartHeight()" [hidden]="rows().length === 0"
        role="img" aria-label="Intervalos de precios por fabricante" #chartElement></div>
      @if (rows().length > 0) {
        <details class="mt-3 text-sm text-slate-700">
          <summary class="cursor-pointer font-semibold text-blue-800">Ver datos de la gráfica</summary>
          <div class="mt-2 max-h-72 overflow-auto" tabindex="0" aria-label="Datos de precios por fabricante">
            <table class="w-full border-collapse text-left" aria-label="Tabla de precios por fabricante">
              <thead>
                <tr class="border-b border-slate-200">
                  <th class="px-2 py-2" scope="col">Fabricante</th>
                  <th class="px-2 py-2" scope="col">Año</th>
                  <th class="px-2 py-2" scope="col">Mínimo</th>
                  <th class="px-2 py-2" scope="col">Referencia</th>
                  <th class="px-2 py-2" scope="col">Máximo</th>
                </tr>
              </thead>
              <tbody>
                @for (row of rows(); track row.brand + row.year) {
                  <tr class="border-b border-slate-100">
                    <td class="px-2 py-2">{{ row.brand }}</td>
                    <td class="px-2 py-2">{{ row.period }}</td>
                    <td class="px-2 py-2">{{ number(row.minPrice) }}</td>
                    <td class="px-2 py-2">{{ number(row.medianPrice) }}</td>
                    <td class="px-2 py-2">{{ number(row.maxPrice) }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </details>
      }
      <p class="mt-3 text-xs text-slate-500">Valores de referencia presupuestal construidos a partir de supuestos de análisis y referencias comerciales disponibles. Los precios pueden variar según el modelo, la configuración tecnológica y las condiciones comerciales.</p>
      @if (currency() === 'COP' && showTrmInfo()) {
        <p class="mt-2 text-xs text-slate-500">Conversión: {{ number(trmRate()) }} COP/USD ({{ trmDate() }})</p>
      }
    </figure>
  `,
})
export class EquipmentPriceReferenceComponent implements AfterViewInit, OnDestroy {
  @ViewChild('chartElement', { static: false }) private chartElement!: ElementRef<HTMLDivElement>;
  private readonly dashboardService = inject(DashboardService);
  protected readonly families = PRICE_FAMILIES;
  protected readonly years = [2021, 2022, 2023, 2024, 2025, 2026];
  protected readonly family = signal<string>(PRICE_FAMILIES[0]);
  protected readonly year = signal('2025');
  protected readonly brand = signal('');
  protected readonly currency = signal<Currency>('USD');
  protected readonly trmRate = signal(ILLUSTRATIVE_COP_PER_USD);
  protected readonly trmDate = signal('');
  protected readonly showTrmInfo = signal(false);
  protected readonly brands = computed(() => brandsForFamily(this.family()));
  protected readonly rows = computed(() => aggregateReferences(
    EQUIPMENT_PRICE_REFERENCES.filter((row) => row.family === this.family()
      && row.sourceType === 'DEMO'
      && (!this.year() || row.year === Number(this.year()))
      && (!this.brand() || row.brand === this.brand())),
    this.currency(), !this.year(), this.currency() === 'COP' ? this.trmRate() : undefined,
  ));
  protected readonly chartHeight = computed(() => Math.max(260, this.rows().length * 42 + 80));
  protected readonly manufacturerCount = computed(() => this.rows().length);
  protected readonly percentageDifference = computed(() => {
    const values = this.rows().map((row) => row.medianPrice);
    if (values.length < 2) return '-';
    const max = Math.max(...values);
    const min = Math.min(...values);
    const diff = ((max - min) / min) * 100;
    return `${diff.toFixed(1)}%`;
  });
  protected readonly absoluteDifference = computed(() => {
    const values = this.rows().map((row) => row.medianPrice);
    if (values.length < 2) return '';
    const max = Math.max(...values);
    const min = Math.min(...values);
    const abs = max - min;
    return `${this.currency()} ${this.number(abs)}`;
  });
  protected readonly maxPrice = computed(() => {
    const values = this.rows().map((row) => row.medianPrice);
    if (values.length === 0) return 'Sin datos';
    const val = Math.max(...values);
    return `${this.currency()} ${this.number(val)}`;
  });
  protected readonly minPrice = computed(() => {
    const values = this.rows().map((row) => row.medianPrice);
    if (values.length === 0) return 'Sin datos';
    const val = Math.min(...values);
    return `${this.currency()} ${this.number(val)}`;
  });
  protected readonly maxBrand = computed(() => {
    const rows = this.rows();
    if (rows.length === 0) return '';
    const maxValue = Math.max(...rows.map((r) => r.medianPrice));
    const index = rows.findIndex((r) => r.medianPrice === maxValue);
    return index >= 0 ? rows[index].brand : '';
  });
  protected readonly minBrand = computed(() => {
    const rows = this.rows();
    if (rows.length === 0) return '';
    const minValue = Math.min(...rows.map((r) => r.medianPrice));
    const index = rows.findIndex((r) => r.medianPrice === minValue);
    return index >= 0 ? rows[index].brand : '';
  });
  private chart: ECharts | null = null;
  private observer: ResizeObserver | null = null;

  constructor() {
    effect(() => { this.render(this.rows(), this.currency()); });
  }

  ngAfterViewInit(): void {
    this.chart = init(this.chartElement.nativeElement);
    this.render(this.rows(), this.currency());
    this.observer = new ResizeObserver(() => this.chart?.resize());
    this.observer.observe(this.chartElement.nativeElement);
    this.loadTrmData();
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    this.chart?.dispose();
  }

  protected selection(event: Event): string { return (event.target as HTMLSelectElement).value; }
  protected changeFamily(event: Event): void {
    const family = this.selection(event);
    this.family.set(family);
    this.brand.set('');
  }
  protected changeCurrency(event: Event): void {
    const value = this.selection(event);
    if (value === 'USD' || value === 'COP') this.currency.set(value as Currency);
  }
  protected number(value: number): string { 
    if (value >= 1_000_000) {
      return new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 }).format(value / 1_000_000) + ' M';
    }
    if (value >= 1000) {
      return new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 }).format(value / 1000) + ' mil';
    }
    return new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 }).format(value); 
  }

  private loadTrmData(): void {
    this.dashboardService.getAnalyticsChart('trm_mensual_2021_2026').subscribe({
      next: (response) => {
        if (response.data && response.data.length > 0) {
          const latest = response.data[response.data.length - 1];
          const rate = Number(latest['TRM_PROMEDIO_COP_USD']);
          if (!isNaN(rate) && rate > 0) {
            this.trmRate.set(rate);
            this.showTrmInfo.set(true);
            const date = new Date(String(latest['PERIODO']));
            this.trmDate.set(date.toLocaleDateString('es-CO', { year: 'numeric', month: 'long' }));
          }
        }
      },
      error: () => {
        this.showTrmInfo.set(false);
      },
    });
  }

  private render(rows: PriceRow[], currency: Currency): void {
    if (!this.chart) return;
    const draw: CustomSeriesRenderItem = (params, api) => {
      const row = rows[params.dataIndex];
      if (!row) return null;
      const start = api.coord([row.minPrice, params.dataIndex]);
      const end = api.coord([row.maxPrice, params.dataIndex]);
      const middle = api.coord([row.medianPrice, params.dataIndex]);
      return {
        type: 'group',
        children: [
          { type: 'rect', shape: { x: start[0], y: start[1] - 5, width: Math.max(1, end[0] - start[0]), height: 10 }, style: { fill: '#A5C4E3' } },
          { type: 'circle', shape: { cx: middle[0], cy: middle[1], r: 6 }, style: { fill: '#24558D' } },
          { type: 'text', style: { x: middle[0] + 8, y: middle[1] - 15, text: this.number(row.medianPrice), fill: '#24558D', font: '12px sans-serif' } },
        ],
      };
    };
    const option: EChartsCoreOption = {
      animationDurationUpdate: 350,
      grid: { top: 20, bottom: 45, left: 165, right: 100 },
      tooltip: {
        trigger: 'item', renderMode: 'richText',
        formatter: (params: TooltipComponentFormatterCallbackParams) => {
          const item = Array.isArray(params) ? params[0] : params;
          const row = rows[item.dataIndex];
          if (!row) return '';
          return [
            row.brand, `Familia: ${row.family}`, `Año: ${row.period}`,
            `Mínimo: ${currency} ${this.number(row.minPrice)}`,
            `Referencia: ${currency} ${this.number(row.medianPrice)}`,
            `Máximo: ${currency} ${this.number(row.maxPrice)}`,
          ].join('\n');
        },
      },
      xAxis: {
        type: 'value', name: currency, min: 0,
        splitLine: { lineStyle: { color: '#e2e8f0' } },
        axisLabel: { formatter: (value: number) => {
          const short = (amount: number) => new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 }).format(amount);
          if (value >= 1_000_000) return `${short(value / 1_000_000)} M`;
          if (value >= 1000) return `${short(value / 1000)} mil`;
          return String(value);
        } },
      },
      yAxis: { type: 'category', inverse: true, data: rows.map((row) => row.brand), axisLabel: { color: '#475569', width: 150, overflow: 'truncate' } },
      series: [{
        type: 'custom', renderItem: draw,
        encode: { x: [1, 2, 3], y: 0 },
        data: rows.map((row, index) => [index, row.minPrice, row.medianPrice, row.maxPrice]),
      }],
    };
    this.chart.setOption(option, true);
  }
}
