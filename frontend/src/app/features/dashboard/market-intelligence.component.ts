import { Component, computed, inject, signal } from '@angular/core';
import { DashboardService } from '../../core/dashboard/dashboard.service';

type ViewMode = 'countries' | 'manufacturers' | 'models';

interface BrandCatalog {
  family: string;
  brand: string;
  models: string[];
  country: string;
}

const BRANDS_CATALOG: BrandCatalog[] = [
  { family: 'Ventiladores mecánicos', brand: 'Dräger', models: ['Evita V300', 'Evita V500', 'Evita V600'], country: 'Alemania' },
  { family: 'Ventiladores mecánicos', brand: 'Hamilton Medical', models: ['HAMILTON-C3', 'HAMILTON-C6', 'HAMILTON-G5'], country: 'Suiza' },
  { family: 'Ventiladores mecánicos', brand: 'Getinge', models: ['Servo-i', 'Servo-u', 'Servo-n'], country: 'Suecia' },
  { family: 'Ventiladores mecánicos', brand: 'Mindray', models: ['SV300', 'SV600', 'SV800'], country: 'China' },
  { family: 'Ventiladores mecánicos', brand: 'Medtronic', models: ['Puritan Bennett 840', 'Puritan Bennett 980'], country: 'Estados Unidos' },
  { family: 'Ventiladores mecánicos', brand: 'Löwenstein Medical', models: ['Elisa 600', 'Elisa 800'], country: 'Alemania' },
  { family: 'Ecógrafos no portátiles', brand: 'GE Healthcare', models: ['LOGIQ E10', 'Voluson E8', 'Voluson E10'], country: 'Estados Unidos' },
  { family: 'Ecógrafos no portátiles', brand: 'Philips', models: ['Affiniti 50', 'Affiniti 70', 'EPIQ 7'], country: 'Países Bajos' },
  { family: 'Ecógrafos no portátiles', brand: 'Mindray', models: ['DC-70', 'DC-80', 'Resona 7'], country: 'China' },
  { family: 'Ecógrafos no portátiles', brand: 'Samsung Medison', models: ['HS40', 'HS60', 'RS85'], country: 'Corea del Sur' },
  { family: 'Ecógrafos no portátiles', brand: 'Canon Medical', models: ['Aplio i700', 'Aplio i800'], country: 'Japón' },
  { family: 'Ecógrafos no portátiles', brand: 'Siemens Healthineers', models: ['ACUSON Juniper', 'ACUSON Sequoia'], country: 'Alemania' },
  { family: 'Mesas quirúrgicas hospitalarias', brand: 'Getinge', models: ['MEERA', 'MAGNUS'], country: 'Suecia' },
  { family: 'Mesas quirúrgicas hospitalarias', brand: 'STERIS', models: ['4085', '5085', '5095'], country: 'Estados Unidos' },
  { family: 'Mesas quirúrgicas hospitalarias', brand: 'Hillrom', models: ['TruSystem 7000'], country: 'Estados Unidos' },
  { family: 'Mesas quirúrgicas hospitalarias', brand: 'Mindray', models: ['HyBase 6100', 'HyBase 8300'], country: 'China' },
  { family: 'Mesas quirúrgicas hospitalarias', brand: 'SCHMITZ', models: ['OPX mobilis', 'DIAMOND'], country: 'Alemania' },
  { family: 'Mesas quirúrgicas hospitalarias', brand: 'Mizuho', models: ['MOT-5602'], country: 'Japón' },
  { family: 'Equipos de rayos X', brand: 'Siemens Healthineers', models: ['MULTIX Impact', 'Ysio Max'], country: 'Alemania' },
  { family: 'Equipos de rayos X', brand: 'GE Healthcare', models: ['Definium 646 HD', 'Optima XR646'], country: 'Estados Unidos' },
  { family: 'Equipos de rayos X', brand: 'Philips', models: ['DigitalDiagnost C90'], country: 'Países Bajos' },
  { family: 'Equipos de rayos X', brand: 'Shimadzu', models: ['RADspeed Pro'], country: 'Japón' },
  { family: 'Equipos de rayos X', brand: 'Samsung', models: ['GC85A', 'GC70'], country: 'Corea del Sur' },
  { family: 'Equipos de rayos X', brand: 'Canon Medical', models: ['Radrex'], country: 'Japón' },
  { family: 'Aceleradores lineales', brand: 'Varian Medical Systems', models: ['TrueBeam', 'Halcyon', 'VitalBeam', 'Clinac iX'], country: 'Estados Unidos' },
  { family: 'Aceleradores lineales', brand: 'Elekta', models: ['Versa HD', 'Synergy', 'Infinity'], country: 'Suecia' },
];

@Component({
  selector: 'app-market-intelligence',
  template: `
    <figure class="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <figcaption class="text-lg font-semibold text-[#0B1736]">Inteligencia de mercado por fabricante, modelo y país de origen</figcaption>
      <p class="mt-2 text-sm text-slate-600">Caracterización del mercado colombiano de equipamiento biomédico.</p>
      
      <div class="mt-4 flex flex-wrap gap-3">
        <label class="text-sm text-slate-700">Familia
          <select aria-label="Familia de equipamiento" class="ml-1 rounded border border-slate-300 p-1" [value]="family()" (change)="changeFamily($event)">
            @for (option of families; track option) { <option [value]="option">{{ option }}</option> }
          </select>
        </label>
        <label class="text-sm text-slate-700">Fabricante
          <select aria-label="Fabricante" class="ml-1 rounded border border-slate-300 p-1" [value]="manufacturer()" (change)="manufacturer.set(selection($event))">
            <option value="">Todos</option>
            @for (option of manufacturers(); track option) { <option [value]="option">{{ option }}</option> }
          </select>
        </label>
      </div>

      <div class="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div class="rounded-xl bg-slate-50 p-3">
          <p class="text-xs text-slate-600">Países asociados</p>
          <p class="mt-1 text-lg font-semibold">{{ countriesCount() }}</p>
        </div>
        <div class="rounded-xl bg-slate-50 p-3">
          <p class="text-xs text-slate-600">Fabricantes identificados</p>
          <p class="mt-1 text-lg font-semibold">{{ manufacturersCount() }}</p>
        </div>
        <div class="rounded-xl bg-slate-50 p-3">
          <p class="text-xs text-slate-600">Modelos identificados</p>
          <p class="mt-1 text-lg font-semibold">{{ modelsCount() }}</p>
        </div>
        <div class="rounded-xl bg-slate-50 p-3">
          <p class="text-xs text-slate-600">País con más modelos</p>
          <p class="mt-1 text-lg font-semibold">{{ topCountry() || '-' }}</p>
        </div>
      </div>

      <div class="mt-4 flex flex-wrap gap-3">
        <label class="text-sm text-slate-700">Modo de análisis
          <select aria-label="Modo de análisis" class="ml-1 rounded border border-slate-300 p-1" [value]="viewMode()" (change)="changeViewMode($event)">
            <option value="countries">Países asociados a los fabricantes</option>
            <option value="manufacturers">Fabricantes</option>
            <option value="models">Modelos</option>
          </select>
        </label>
      </div>

      @if (viewMode() === 'countries' || viewMode() === 'manufacturers') {
        <div class="mt-4 flex flex-wrap gap-4 text-xs text-slate-600" aria-label="Leyenda">
          <span><span class="mr-1 inline-block h-2 w-6 rounded bg-[#A5C4E3]"></span>Cantidad</span>
        </div>

        <div class="mt-6 space-y-4">
          @if (viewMode() === 'countries') {
            @for (item of countriesChartData(); track item.country) {
              <div class="flex items-center gap-3">
                <div class="w-32 truncate text-sm font-medium text-slate-700">{{ item.country }}</div>
                <div class="flex flex-1 items-center gap-2">
                  <div class="relative flex-1 h-6 bg-slate-100 rounded overflow-hidden">
                    <div class="h-full bg-[#A5C4E3] rounded" [style.width.%]="item.percentage" [title]="item.tooltip"></div>
                  </div>
                  <div class="w-12 text-right text-sm font-semibold text-slate-700">{{ item.models }}</div>
                </div>
              </div>
            }
          } @else if (viewMode() === 'manufacturers') {
            @for (item of manufacturersChartData(); track item.brand) {
              <div class="flex items-center gap-3">
                <div class="w-32 truncate text-sm font-medium text-slate-700">{{ item.brand }}</div>
                <div class="flex flex-1 items-center gap-2">
                  <div class="relative flex-1 h-6 bg-slate-100 rounded overflow-hidden">
                    <div class="h-full bg-[#A5C4E3] rounded" [style.width.%]="item.percentage" [title]="item.tooltip"></div>
                  </div>
                  <div class="w-12 text-right text-sm font-semibold text-slate-700">{{ item.models }}</div>
                </div>
              </div>
            }
          }
        </div>

        <details class="mt-6 text-sm text-slate-700">
          <summary class="cursor-pointer font-semibold text-blue-800">Ver datos de la gráfica</summary>
          <div class="mt-3 max-h-96 overflow-auto">
            <table class="w-full border-collapse text-left" aria-label="Tabla de datos">
              <thead>
                <tr class="border-b border-slate-200">
                  @if (viewMode() === 'countries') {
                    <th class="px-2 py-2" scope="col">País</th>
                    <th class="px-2 py-2" scope="col">Fabricantes</th>
                    <th class="px-2 py-2" scope="col">Modelos</th>
                  } @else {
                    <th class="px-2 py-2" scope="col">Fabricante</th>
                    <th class="px-2 py-2" scope="col">País</th>
                    <th class="px-2 py-2" scope="col">Modelos</th>
                  }
                </tr>
              </thead>
              <tbody>
                @if (viewMode() === 'countries') {
                  @for (item of countriesChartData(); track item.country) {
                    <tr class="border-b border-slate-100">
                      <td class="px-2 py-2">{{ item.country }}</td>
                      <td class="px-2 py-2">{{ item.manufacturers }}</td>
                      <td class="px-2 py-2">{{ item.models }}</td>
                    </tr>
                  }
                } @else {
                  @for (item of manufacturersChartData(); track item.brand) {
                    <tr class="border-b border-slate-100">
                      <td class="px-2 py-2">{{ item.brand }}</td>
                      <td class="px-2 py-2">{{ item.country }}</td>
                      <td class="px-2 py-2">{{ item.models }}</td>
                    </tr>
                  }
                }
              </tbody>
            </table>
          </div>
        </details>
      } @else if (viewMode() === 'models') {
        <div class="mt-6 max-h-96 overflow-auto rounded border border-slate-200 bg-slate-50">
          <table class="w-full border-collapse text-left" aria-label="Catálogo de modelos comerciales">
            <thead>
              <tr class="border-b border-slate-200 bg-slate-100">
                <th class="px-2 py-2 text-sm font-semibold" scope="col">Fabricante</th>
                <th class="px-2 py-2 text-sm font-semibold" scope="col">Modelo</th>
                <th class="px-2 py-2 text-sm font-semibold" scope="col">País marca</th>
              </tr>
            </thead>
            <tbody>
              @for (item of modelList(); track item.brand + item.model) {
                <tr class="border-b border-slate-100 text-sm">
                  <td class="px-2 py-2">{{ item.brand }}</td>
                  <td class="px-2 py-2">{{ item.model }}</td>
                  <td class="px-2 py-2">{{ item.country }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }

    </figure>
  `,
})
export class MarketIntelligenceComponent {
  private readonly dashboardService = inject(DashboardService);

  protected readonly family = signal('Ventiladores mecánicos');
  protected readonly manufacturer = signal('');
  protected readonly viewMode = signal<ViewMode>('countries');

  protected readonly families = Array.from(new Set(BRANDS_CATALOG.map(b => b.family))).sort();

  protected readonly manufacturers = computed(() => {
    const fam = this.family();
    return Array.from(new Set(BRANDS_CATALOG.filter(b => b.family === fam).map(b => b.brand))).sort();
  });

  protected readonly catalogData = computed(() => {
    const fam = this.family();
    const mfr = this.manufacturer();
    let result = BRANDS_CATALOG.filter(b => b.family === fam);
    if (mfr) result = result.filter(b => b.brand === mfr);
    return result;
  });

  protected readonly countriesData = computed(() => {
    const data = new Map<string, { manufacturers: Set<string>; models: Set<string> }>();
    for (const item of this.catalogData()) {
      if (!data.has(item.country)) {
        data.set(item.country, { manufacturers: new Set(), models: new Set() });
      }
      const entry = data.get(item.country)!;
      entry.manufacturers.add(item.brand);
      item.models.forEach(m => entry.models.add(m));
    }
    return Array.from(data.entries()).map(([country, data]) => ({
      country,
      manufacturers: data.manufacturers.size,
      models: data.models.size,
    })).sort((a, b) => b.models - a.models);
  });

  protected readonly manufacturersData = computed(() => {
    return this.catalogData().map(item => ({
      brand: item.brand,
      country: item.country,
      models: item.models.length,
    })).sort((a, b) => b.models - a.models);
  });

  protected readonly modelList = computed(() => {
    const fam = this.family();
    const mfr = this.manufacturer();
    const result = [];
    for (const item of BRANDS_CATALOG.filter(b => b.family === fam && (!mfr || b.brand === mfr))) {
      for (const model of item.models) {
        result.push({ brand: item.brand, model, country: item.country });
      }
    }
    return result;
  });

  protected readonly countriesCount = computed(() => new Set(this.catalogData().map(d => d.country)).size);
  protected readonly manufacturersCount = computed(() => this.manufacturers().length);
  protected readonly modelsCount = computed(() => this.catalogData().reduce((sum, item) => sum + item.models.length, 0));
  
  protected readonly topCountry = computed(() => {
    const data = this.countriesData();
    if (data.length === 0) return '';
    const max = Math.max(...data.map(d => d.models));
    const topCountries = data.filter(d => d.models === max).map(d => d.country);
    return topCountries.length === 1 ? topCountries[0] : topCountries.join(', ');
  });

  protected readonly countriesChartData = computed(() => {
    const data = this.countriesData();
    const max = Math.max(...data.map(d => d.models), 1);
    return data.map(d => ({
      country: d.country,
      manufacturers: d.manufacturers,
      models: d.models,
      percentage: (d.models / max) * 100,
      tooltip: `${d.country}: ${d.models} modelos`,
    }));
  });

  protected readonly manufacturersChartData = computed(() => {
    const data = this.manufacturersData();
    const max = Math.max(...data.map(d => d.models), 1);
    return data.map(d => ({
      brand: d.brand,
      country: d.country,
      models: d.models,
      percentage: (d.models / max) * 100,
      tooltip: `${d.brand}: ${d.models} modelos`,
    }));
  });

  protected selection(event: Event): string { 
    return (event.target as HTMLSelectElement).value; 
  }

  protected changeFamily(event: Event): void {
    const family = this.selection(event);
    this.family.set(family);
    this.manufacturer.set('');
  }

  protected changeViewMode(event: Event): void {
    const value = this.selection(event);
    if (value === 'countries' || value === 'manufacturers' || value === 'models') {
      this.viewMode.set(value as ViewMode);
    }
  }
}
