import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { AuthService } from '../../core/auth/auth.service';
import {
  BrandModelMatch,
  DashboardService,
} from '../../core/dashboard/dashboard.service';
import { BrandModelChartComponent } from './brand-model-chart.component';
import { AnalyticsChartComponent, AnalyticsChartSpec } from './analytics-chart.component';
import { EquipmentPriceReferenceComponent } from './equipment-price-reference.component';
import { LoginHeader } from '../../shared/login-header/login-header';

interface ChartGroup {
  category: string;
  rows: BrandModelMatch[];
}

@Component({
  selector: 'app-dashboard-page',
  imports: [RouterLink, AnalyticsChartComponent, EquipmentPriceReferenceComponent, LoginHeader],
  template: `
    <app-login-header />
    <div class="mx-auto flex min-h-[calc(100vh-4rem)] max-w-7xl flex-col bg-[#f8fafc] md:flex-row">
      <aside class="border-b border-slate-200 bg-white p-5 md:w-56 md:border-b-0 md:border-r">
        <nav aria-label="Navegación de la plataforma" class="flex flex-wrap gap-2 md:flex-col">
          <a routerLink="/app/dashboard" aria-current="page" class="rounded-xl bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-800">
            Dashboard
          </a>
          @for (section of sections; track section.id) {
            <a [routerLink]="[]" [fragment]="section.id" (click)="openSection(section.id)"
              class="rounded-xl px-4 py-2 text-sm font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-800">
              {{ section.label }}
            </a>
          }
          @if (auth.currentUser()?.role === 'ADMIN') {
            <a routerLink="/app/administracion/usuarios" class="rounded-xl px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50">
              Administración de usuarios
            </a>
          }
        </nav>
      </aside>
      <main id="contenido" class="min-w-0 flex-1 p-5 sm:p-8">
        <p class="text-sm font-medium text-slate-600">Bienvenido/a, {{ auth.currentUser()?.name }}</p>
        <h1 class="mt-2 text-3xl font-semibold tracking-tight text-[#0B1736]">Importaciones de equipos biomédicos</h1>
        <p class="mt-2 text-sm text-slate-600">Consulta valores declarados, compara orígenes e importadores y revisa la evidencia disponible para cada familia.</p>
        <section class="mt-8" aria-label="Tendencia de la TRM">
          <app-analytics-chart [spec]="trmChart" />
        </section>
        <section class="mt-8" aria-labelledby="general-title">
          <h2 id="general-title" class="mb-4 text-xl font-semibold text-[#0B1736]">Cobertura de equipos clasificados</h2>
          <app-analytics-chart [spec]="distributionChart" />
        </section>

        <section class="mt-8" aria-labelledby="chart-title">
         
        </section>
        <section class="mt-8 scroll-mt-6" id="costos" tabindex="-1" aria-labelledby="prices-title">
          <div class="grid gap-4 xl:grid-cols-2">
            @for (spec of priceCharts; track spec.title; let index = $index) {
              <app-analytics-chart [spec]="spec" />
              @if (index === 0) { <app-equipment-price-reference class="min-w-0 xl:col-span-2" /> }
            }
          </div>
        </section>
        <section class="mt-8 scroll-mt-6" id="origen" tabindex="-1" aria-labelledby="country-title">
          <h2 id="country-title" class="mb-4 text-xl font-semibold text-[#0B1736]">Comparación por país de origen</h2>
          <app-analytics-chart [spec]="countryChart" />
        </section>
        <section class="mt-8 scroll-mt-6" id="importadores" tabindex="-1" aria-labelledby="importers-title">
          <h2 id="importers-title" class="mb-4 text-xl font-semibold text-[#0B1736]">Importadores y concentración del mercado</h2>
          <div class="grid grid-cols-1 gap-4 xl:grid-cols-2">
            @for (spec of importerCharts; track spec.id) {
              <app-analytics-chart [spec]="spec" [class.min-w-0]="spec.id === 'cuotas_importadores'" />
            }
          </div>
          <p class="mt-3 text-sm text-slate-600">El perfil de importadores de Streamlit aún no está exportado.</p>
        </section>
        <section class="mt-8 scroll-mt-6" id="secop" tabindex="-1" aria-labelledby="secop-title">
          <h2 id="secop-title" class="mb-4 text-xl font-semibold text-[#0B1736]">Contratación pública SECOP II</h2>
          <app-analytics-chart [spec]="secopChart" />
          <p class="mt-3 text-sm text-slate-600">La gráfica de valor adjudicado de Streamlit aún no está exportada.</p>
        </section>
        <section class="mt-8 scroll-mt-6" id="calidad" tabindex="-1" aria-labelledby="quality-title">
          <h2 id="quality-title" class="text-xl font-semibold text-[#0B1736]">Calidad y ML</h2>
          <p class="mt-3 text-sm text-slate-600">La gráfica de confianza de Streamlit aún no está exportada.</p>
        </section>
      </main>
    </div>
  `,
})
export class DashboardPage implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly dashboard = inject(DashboardService);
  private readonly router = inject(Router);
  protected readonly sections = [
    { id: 'costos', label: 'Valores y TRM' },
    { id: 'origen', label: 'Países de origen' },
    { id: 'importadores', label: 'Importadores' },
    { id: 'evidencia', label: 'Fichas e INVIMA' },
    { id: 'secop', label: 'SECOP II' },
    { id: 'calidad', label: 'Calidad de datos' },
  ];

  protected openSection(id: string): void {
    const section = document.getElementById(id);
    section?.focus({ preventScroll: true });
    section?.scrollIntoView();
  }

  protected readonly distributionChart: AnalyticsChartSpec = {
    id: 'distribucion_equipos', title: 'Distribución de equipos biomédicos',
    x: 'EQUIPO_CLASIFICADO', y: 'CANTIDAD', unit: 'registros', type: 'bar', horizontal: true,
    family: 'EQUIPO_CLASIFICADO',
  };
  protected readonly invimaChart: AnalyticsChartSpec = {
    id: 'registros_invima', title: 'Registros sanitarios INVIMA por equipo biomédico',
    x: 'EQUIPOS_RELACIONADOS', y: 'CANTIDAD', unit: 'registros sanitarios', type: 'bar',
    group: 'ESTADO_REGISTRO', family: 'EQUIPOS_RELACIONADOS',
  };
  protected readonly priceCharts: AnalyticsChartSpec[] = [
    

  ];
  protected readonly trmChart: AnalyticsChartSpec = {
    id: 'trm_mensual_2021_2026', title: 'Tendencia mensual de la TRM',
    x: 'PERIODO', y: 'TRM_PROMEDIO_COP_USD', unit: 'COP/USD', type: 'line',
    year: 'ANIO', monthlyPeriod: true,
    note: 'La gráfica muestra promedios mensuales; el mes actual incluye los días transcurridos. El eje vertical se ajusta a los datos visibles.',
  };
  protected readonly countryChart: AnalyticsChartSpec = {
    id: 'precio_pais', title: 'Precio mediano por país de origen',
    x: 'PAIS_ORIGEN', y: 'mediana', unit: 'USD', type: 'bar',
    family: 'EQUIPO_CLASIFICADO', selectFamily: true, country: 'PAIS_ORIGEN',
    colorBy: 'PRIMA_PCT_VS_FAMILIA', details: ['n', 'PRIMA_PCT_VS_FAMILIA', 'CUOTA_UNIDADES_PCT', 'MUESTRA_PEQUENA'],
    note: 'El color representa la prima porcentual frente a la mediana de la familia.',
  };

  protected readonly importerCharts: AnalyticsChartSpec[] = [
    {
      id: 'concentracion_mercado', title: 'Concentración del mercado (HHI, 0–10.000)',
      x: 'ANIO', y: 'HHI', unit: 'HHI', type: 'line', group: 'EQUIPO_CLASIFICADO',
      family: 'EQUIPO_CLASIFICADO', year: 'ANIO', details: ['TOP5_PCT', 'n_importadores'],
    },
    {
      id: 'cuotas_importadores', title: 'Evolución de cuota de valor FOB',
      x: 'ANIO', y: 'CUOTA_PCT', unit: '%', type: 'line', group: 'NOMBRE',
      family: 'FAMILIA', selectFamily: true, year: 'ANIO', importer: 'NOMBRE',
      note: 'Registros sin anomalías de precio. Top 10 por FOB acumulado en todo el período exportado; OTROS agrupa los restantes. Ausencias de importador en un año con datos se muestran como cero; años sin datos quedan vacíos. Los filtros no modifican el total de la familia.',
    },
  ];
  protected readonly secopChart: AnalyticsChartSpec = {
    id: 'contratos_secop', title: 'Valor de contratos de equipos principales (COP)',
    x: 'ANIO', y: 'sum', unit: 'COP', type: 'bar', group: 'FAMILIA_NOMBRE',
    family: 'FAMILIA_NOMBRE', year: 'ANIO', details: ['count', 'median'],
    note: 'Valor estimado del proceso o contrato; no es un precio unitario.',
  };

  protected readonly state = signal<'loading' | 'ready' | 'missing' | 'error'>('loading');
  protected readonly groups = signal<ChartGroup[]>([]);
  protected readonly generatedAt = signal<string | null>(null);
  protected readonly periodStart = signal<string | null>(null);
  protected readonly periodEnd = signal<string | null>(null);

  ngOnInit(): void {
    this.loadData();
  }

  protected loadData(): void {
    this.state.set('loading');
    this.dashboard.getBrandModelMatches().subscribe({
      next: (response) => {
        const grouped = new Map<string, BrandModelMatch[]>();
        for (const row of response.data) {
          const rows = grouped.get(row.CATEGORIA) ?? [];
          rows.push(row);
          grouped.set(row.CATEGORIA, rows);
        }
        this.groups.set(
          Array.from(grouped, ([category, rows]) => ({ category, rows })),
        );
        this.generatedAt.set(response.generated_at);
        this.periodStart.set(response.period_start);
        this.periodEnd.set(response.period_end);
        this.state.set('ready');
      },
      error: (error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 401) {
          void this.router.navigateByUrl('/ingresar');
        } else {
          this.state.set(error instanceof HttpErrorResponse && error.status === 404 ? 'missing' : 'error');
        }
      },
    });
  }

}
