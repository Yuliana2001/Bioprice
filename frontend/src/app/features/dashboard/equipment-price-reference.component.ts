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
  approximate: boolean;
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
    if (reference.sourceType === 'EXTERNAL_REFERENCE' && reference.currency !== currency) continue;
    const key = `${reference.brand}|${reference.sourceType}|${reference.priceType}`;
    grouped.set(key, [...(grouped.get(key) ?? []), reference]);
  }
  return [...grouped.values()].map((group) => {
    const first = group[0];
    const factor = first.sourceType === 'DEMO' && currency === 'COP' ? (trmRate || ILLUSTRATIVE_COP_PER_USD) : 1;
    const sampleSize = group.reduce((sum, row) => sum + row.sampleSize, 0);
    const approximate = first.sourceType === 'DEMO' && allYears;
    const middle = approximate && first.priceType !== 'ESTIMATED_REFERENCE'
      ? group.reduce((sum, row) => sum + row.medianPrice * row.sampleSize, 0) / sampleSize
      : median(group.map((row) => row.medianPrice));
    return {
      ...first, currency, sampleSize,
      minPrice: Math.round(Math.min(...group.map((row) => row.minPrice)) * factor),
      medianPrice: Math.round(middle * factor),
      maxPrice: Math.round(Math.max(...group.map((row) => row.maxPrice)) * factor),
      period: allYears ? 'Todos' : String(first.year),
      approximate,
    };
  }).sort((a, b) => b.medianPrice - a.medianPrice);
}

@Component({
  selector: 'app-equipment-price-reference',
  template: `
    <figure class="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <figcaption class="text-lg font-semibold text-[#0B1736]">Inteligencia de precios por fabricante</figcaption>
      <p class="mt-2 text-sm text-slate-600">
        @switch (dataSource()) {
          @case ('REAL') { Registros de importación verificados }
          @case ('EXTERNAL') { Referencias externas consultadas }
          @default { Escenarios demostrativos; no son resultados DIAN o DANE }
        }
      </p>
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
            @if (family() === 'Aceleradores lineales') { <option value="">Todos</option> }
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
        <div class="rounded-xl bg-slate-50 p-3"><p class="text-xs text-slate-600">Fabricantes identificados</p><p class="mt-1 text-lg font-semibold">{{ manufacturerCount() }}</p></div>
        <div class="rounded-xl bg-slate-50 p-3"><p class="text-xs text-slate-600">{{ approximate() ? 'Mayor indicador' : 'Mayor precio' }}</p><p class="mt-1 text-lg font-semibold">{{ extreme(true) }}</p></div>
        <div class="rounded-xl bg-slate-50 p-3"><p class="text-xs text-slate-600">{{ approximate() ? 'Menor indicador' : 'Menor precio' }}</p><p class="mt-1 text-lg font-semibold">{{ extreme(false) }}</p></div>
        <div class="rounded-xl bg-slate-50 p-3"><p class="text-xs text-slate-600">Diferencia %</p><p class="mt-1 text-lg font-semibold">{{ percentageDifference() }}</p></div>
      </div>
      <div class="mt-4 flex flex-wrap gap-4 text-xs text-slate-600" aria-label="Leyenda">
        <span><span class="mr-1 inline-block h-2 w-6 rounded bg-[#A5C4E3]"></span>Intervalo mínimo–máximo</span>
        <span><span class="mr-1 inline-block h-3 w-3 rounded-full bg-[#24558D]"></span>{{ centralLabel() }}</span>
      </div>
      @if (rows().length === 0) {
        <p class="mt-4 text-sm text-slate-600" role="status">No hay datos para los filtros seleccionados.</p>
      }
      <div class="overflow-x-auto">
        <div #chartElement class="min-w-[620px]" [style.height.px]="chartHeight()" [hidden]="rows().length === 0"
          role="img" aria-label="Intervalos de precios por fabricante"></div>
      </div>
      @if (rows().length > 0) {
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm text-slate-700" aria-label="Datos de precios por fabricante">
            <thead><tr class="border-b border-slate-200">
              <th class="p-2">Fabricante</th><th class="p-2">Familia</th><th class="p-2">Año</th><th class="p-2">Mínimo</th><th class="p-2">{{ centralLabel() }}</th><th class="p-2">Máximo</th><th class="p-2">Moneda</th><th class="p-2">Tipo</th><th class="p-2">Registros</th>
            </tr></thead>
            <tbody>
              @for (row of rows(); track row.brand + row.sourceType + row.year) {
                <tr class="border-b border-slate-100">
                  <td class="p-2">{{ row.brand }}</td>
                  <td class="p-2">{{ row.family }}</td>
                  <td class="p-2">{{ row.period }}</td>
                  <td class="p-2">{{ number(row.minPrice) }}</td><td class="p-2">{{ number(row.medianPrice) }}</td>
                  <td class="p-2">{{ number(row.maxPrice) }}</td>
                  <td class="p-2">{{ row.currency }}</td>
                  <td class="p-2 text-xs">{{ dataTypeLabel(row.sourceType) }}</td>
                  <td class="p-2">{{ number(row.sampleSize) }}@if (row.sampleSize < 5) { <span class="text-xs text-amber-700">*</span> }</td>
                </tr>
                @if (row.description) {
                  <tr><td colspan="9" class="px-2 pb-2 text-xs text-slate-600">{{ row.description }}
                    @if (row.sourceUrl) { <a class="text-blue-700 underline" [href]="row.sourceUrl" target="_blank" rel="noopener noreferrer">Documento</a> }
                  </td></tr>
                }
              }
            </tbody>
          </table>
        </div>
      }
      <p class="mt-3 text-xs text-slate-600">
        @if (currency() === 'COP' && showTrmInfo()) { 
          Conversión: {{ number(trmRate()) }} COP/USD ({{ trmDate() }})
        }
        @if (currency() === 'COP' && !showTrmInfo()) { 
          Conversión ilustrativa: 4.000 COP/USD; no es TRM oficial.
        }
        @if (hasSmallSamples()) {
          <span class="ml-2">(*) Muestra pequeña: representatividad limitada</span>
        }
      </p>
    </figure>
  `,
})
export class EquipmentPriceReferenceComponent implements AfterViewInit, OnDestroy {
  @ViewChild('chartElement', { static: true }) private chartElement!: ElementRef<HTMLDivElement>;
  private readonly dashboardService = inject(DashboardService);
  protected readonly families = PRICE_FAMILIES;
  protected readonly years = [2021, 2022, 2023, 2024, 2025, 2026];
  protected readonly family = signal<string>(PRICE_FAMILIES[0]);
  protected readonly year = signal('2025');
  protected readonly brand = signal(brandsForFamily(PRICE_FAMILIES[0])[0] ?? '');
  protected readonly currency = signal<Currency>('USD');
  protected readonly trmRate = signal(ILLUSTRATIVE_COP_PER_USD);
  protected readonly trmDate = signal('');
  protected readonly showTrmInfo = signal(false);
  protected readonly dataSource = computed(() => {
    const rows = EQUIPMENT_PRICE_REFERENCES.filter((row) => row.family === this.family()
      && (!this.year() || row.year === Number(this.year()))
      && (!this.brand() || row.brand === this.brand()));
    if (rows.length === 0) return 'DEMO';
    if (rows.some(r => r.sourceType === 'EXTERNAL_REFERENCE')) return 'EXTERNAL';
    return 'REAL';
  });
  protected readonly brands = computed(() => brandsForFamily(this.family()));
  protected readonly rows = computed(() => aggregateReferences(
    EQUIPMENT_PRICE_REFERENCES.filter((row) => row.family === this.family()
      && row.sourceType === 'DEMO'
      && (!this.year() || row.year === Number(this.year()))
      && (!this.brand() || row.brand === this.brand())),
    this.currency(), !this.year(), this.currency() === 'COP' ? this.trmRate() : undefined,
  ));
  protected readonly chartHeight = computed(() => Math.max(180, this.rows().length * 52 + 80));
  protected readonly approximate = computed(() => this.rows().some((row) => row.approximate));
  protected readonly centralLabel = computed(() => !this.approximate() ? 'Mediana'
    : this.family() === PRICE_FAMILIES[4] ? 'Mediana aproximada de medianas anuales'
    : 'Promedio aproximado de medianas');
  protected readonly manufacturerCount = computed(() => this.rows().filter((row) => row.brand !== 'Marca no identificada').length);
  protected readonly hasSmallSamples = computed(() => this.rows().some((row) => row.sampleSize < 5));
  protected readonly percentageDifference = computed(() => {
    const values = this.rows().map((row) => row.medianPrice);
    if (values.length < 2) return 'N/A';
    const max = Math.max(...values);
    const min = Math.min(...values);
    const diff = ((max - min) / min) * 100;
    return `${diff.toFixed(1)}%`;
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
    this.brand.set(family === PRICE_FAMILIES[4] ? '' : brandsForFamily(family)[0] ?? '');
    this.currency.set('USD');
  }
  protected changeCurrency(event: Event): void {
    const value = this.selection(event);
    if (value === 'USD' || value === 'COP') this.currency.set(value as Currency);
  }
  protected number(value: number): string { 
    if (value >= 1_000_000) {
      return new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 }).format(value / 1_000_000) + ' M';
    }
    return new Intl.NumberFormat('es-CO').format(value); 
  }
  protected dataTypeLabel(sourceType: string): string {
    if (sourceType === 'DEMO') return 'Demostrativo';
    if (sourceType === 'EXTERNAL_REFERENCE') return 'Referencia externa';
    return 'Importación';
  }
  protected extreme(max: boolean): string {
    const values = this.rows().map((row) => row.medianPrice);
    if (values.length === 0) return 'Sin datos';
    const val = max ? Math.max(...values) : Math.min(...values);
    return `${this.currency()} ${this.number(val)}`;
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
            `${this.centralLabel()}: ${currency} ${this.number(row.medianPrice)}`,
            `Máximo: ${currency} ${this.number(row.maxPrice)}`,
            `Registros: ${this.number(row.sampleSize)}${row.sampleSize < 5 ? ' · muestra pequeña' : ''}`,
            `Moneda: ${currency}`,
            `Tipo: ${this.dataTypeLabel(row.sourceType)}`,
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
