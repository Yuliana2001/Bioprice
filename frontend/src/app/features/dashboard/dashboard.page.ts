import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, ViewChild, ElementRef, computed, inject, signal, effect } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { AuthService } from '../../core/auth/auth.service';
import {
  BrandModelMatch,
  DashboardService,
} from '../../core/dashboard/dashboard.service';
import { BrandModelChartComponent } from './brand-model-chart.component';
import { AnalyticsChartComponent, AnalyticsChartSpec } from './analytics-chart.component';
import { EquipmentPriceReferenceComponent } from './equipment-price-reference.component';
import { MarketIntelligenceComponent } from './market-intelligence.component';
import { LoginHeader } from '../../shared/login-header/login-header';

import { BarChart, PieChart } from 'echarts/charts';
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components';
import { ECharts, EChartsCoreOption, init, use } from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';

use([BarChart, PieChart, GridComponent, LegendComponent, TooltipComponent, CanvasRenderer]);

interface ChartGroup {
  category: string;
  rows: BrandModelMatch[];
}

@Component({
  selector: 'app-dashboard-page',
  imports: [RouterLink, DecimalPipe, AnalyticsChartComponent, EquipmentPriceReferenceComponent, MarketIntelligenceComponent, LoginHeader],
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
          @if (trmUpdateStatus() === 'loading') {
            <div class="mb-4 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800">
              <span class="inline-block animate-spin mr-2">⟳</span>
              Actualizando la TRM...
            </div>
          } @else if (trmUpdateStatus() === 'success') {
            <div class="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">
              <span class="mr-2">✓</span>
              TRM actualizada correctamente
            </div>
          } @else if (trmUpdateStatus() === 'error') {
            <div class="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              <span class="mr-2">⚠</span>
              No se pudo actualizar la TRM (revisando datos en caché)
            </div>
          }
          <app-analytics-chart #trmChartComponent [spec]="trmChart" />
        </section>
        <section class="mt-8" aria-labelledby="general-title">
          <h2 id="general-title" class="mb-4 text-xl font-semibold text-[#0B1736]">Cobertura de equipos clasificados</h2>
        </section>

        <section class="mt-8" aria-labelledby="chart-title">
         
        </section>
        <section class="mt-8 scroll-mt-6" id="costos" tabindex="-1" aria-labelledby="prices-title">
          <h2 id="prices-title" class="mb-4 text-xl font-semibold text-[#0B1736]">Valores y análisis de precios</h2>
          <div class="grid gap-4">
            <app-equipment-price-reference class="min-w-0" />
            @for (spec of priceCharts; track spec.title) {
              <app-analytics-chart [spec]="spec" />
            }
          </div>
        </section>
        <section class="mt-8 scroll-mt-6" id="origen" tabindex="-1" aria-labelledby="country-title">
          <h2 id="country-title" class="mb-4 text-xl font-semibold text-[#0B1736]">Comparación por país de origen</h2>
          <app-market-intelligence />
        </section>
        <section class="mt-8 scroll-mt-6" id="importadores" tabindex="-1" aria-labelledby="regulatoryIntelligence-title">
          <h2 id="regulatoryIntelligence-title" class="mb-4 text-xl font-semibold text-[#0B1736]">Inteligencia regulatoria y trazabilidad sanitaria</h2>
          
          <div class="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <!-- Primera visualización: Panorama regulatorio INVIMA -->
            <figure class="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
              <figcaption class="text-lg font-semibold text-[#0B1736]">Panorama regulatorio INVIMA</figcaption>
              <p class="mt-2 text-sm text-slate-600">Distribución de los estados sanitarios reportados en la base de información del INVIMA consultada durante el desarrollo de BioPrice BI. Corresponde a la base general consultada y no exclusivamente a las cinco familias de equipamiento biomédico.</p>
              
              <div class="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
                <div class="rounded-xl bg-slate-50 p-3">
                  <p class="text-xs text-slate-600">Filas analizadas</p>
                  <p class="mt-1 text-lg font-semibold">436,472</p>
                </div>
                <div class="rounded-xl bg-slate-50 p-3">
                  <p class="text-xs text-slate-600">Vigentes</p>
                  <p class="mt-1 text-lg font-semibold">291,290</p>
                </div>
                <div class="rounded-xl bg-slate-50 p-3">
                  <p class="text-xs text-slate-600">Vencidos</p>
                  <p class="mt-1 text-lg font-semibold">110,822</p>
                </div>
                <div class="rounded-xl bg-slate-50 p-3">
                  <p class="text-xs text-slate-600">Porcentaje vigente</p>
                  <p class="mt-1 text-lg font-semibold">66.74%</p>
                </div>
              </div>

              <div class="mt-4 flex flex-wrap gap-3">
                <label class="text-sm text-slate-700">Modo de visualización
                  <select aria-label="Modo de visualización" class="ml-1 rounded border border-slate-300 p-1" [value]="invimaMode()" (change)="invimaMode.set($any($event.target).value)">
                    <option value="cantidad">Cantidad</option>
                    <option value="porcentaje">Porcentaje</option>
                  </select>
                </label>
                <label class="text-sm text-slate-700">Estados a mostrar
                  <select aria-label="Estados a mostrar" class="ml-1 rounded border border-slate-300 p-1" [value]="invimaFilter()" (change)="invimaFilter.set($any($event.target).value)">
                    <option value="principales">Estados principales</option>
                    <option value="todos">Todos los estados</option>
                  </select>
                </label>
              </div>

              <div class="mt-4 flex flex-wrap gap-4 text-xs text-slate-600" aria-label="Leyenda">
                <span><span class="mr-1 inline-block h-3 w-3 rounded bg-[#589E91]"></span>Vigente</span>
                <span><span class="mr-1 inline-block h-3 w-3 rounded bg-[#C97777]"></span>Vencido</span>
                <span><span class="mr-1 inline-block h-3 w-3 rounded bg-[#E6B45F]"></span>En renovación</span>
                <span><span class="mr-1 inline-block h-3 w-3 rounded bg-[#64748B]"></span>Otros</span>
              </div>

              <div class="mt-6 space-y-3">
                @for (item of invimaChartData(); track item.estado) {
                  <div class="flex items-center gap-3">
                    <div class="w-40 truncate text-sm font-medium text-slate-700">{{ item.estado }}</div>
                    <div class="flex flex-1 items-center gap-2">
                      <div class="relative flex-1 h-5 bg-slate-100 rounded overflow-hidden">
                        <div class="h-full rounded" [style.width.%]="item.percentage" [style.backgroundColor]="item.color" [title]="item.tooltip"></div>
                      </div>
                      <div class="w-20 text-right text-sm font-semibold text-slate-700">{{ invimaMode() === 'cantidad' ? (item.cantidad | number:'1.0-0') : (item.percentage | number:'1.1-1') + '%' }}</div>
                    </div>
                  </div>
                }
              </div>

              <details class="mt-6 text-sm text-slate-700">
                <summary class="cursor-pointer font-semibold text-blue-800">Ver todos los estados</summary>
                <div class="mt-3 max-h-96 overflow-auto">
                  <table class="w-full border-collapse text-left" aria-label="Tabla de estados INVIMA">
                    <thead>
                      <tr class="border-b border-slate-200">
                        <th class="px-2 py-2" scope="col">Estado</th>
                        <th class="px-2 py-2 text-right" scope="col">Cantidad</th>
                        <th class="px-2 py-2 text-right" scope="col">Porcentaje</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (item of allInvimaData; track item.estado) {
                        <tr class="border-b border-slate-100">
                          <td class="px-2 py-2">{{ item.estado }}</td>
                          <td class="px-2 py-2 text-right">{{ item.cantidad | number:'1.0-0' }}</td>
                          <td class="px-2 py-2 text-right">{{ (item.cantidad / 436472 * 100) | number:'1.2-2' }}%</td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              </details>
            </figure>

            <!-- Segunda visualización: Perfil de riesgo sanitario -->
            <figure class="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
              <figcaption class="text-lg font-semibold text-[#0B1736]">Perfil de riesgo sanitario del equipamiento biomédico</figcaption>
              <p class="mt-2 text-sm text-slate-600">Caracterización de la distribución de las clases de riesgo sanitario de las familias de equipamiento biomédico estudiadas.</p>
              
              <div class="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
                <div class="rounded-xl bg-slate-50 p-3">
                  <p class="text-xs text-slate-600">Registros considerados</p>
                  <p class="mt-1 text-lg font-semibold">{{ riskTotal() | number:'1.0-0' }}</p>
                </div>
                <div class="rounded-xl bg-slate-50 p-3">
                  <p class="text-xs text-slate-600">Clasificación predominante</p>
                  <p class="mt-1 text-lg font-semibold">{{ riskPredominant() }}</p>
                </div>
                <div class="rounded-xl bg-slate-50 p-3">
                  <p class="text-xs text-slate-600">Riesgo moderado (%)</p>
                  <p class="mt-1 text-lg font-semibold">{{ riskModeratePercentage() ? (riskModeratePercentage()!.toFixed(2)) : '—' }}%</p>
                </div>
                <div class="rounded-xl bg-slate-50 p-3">
                  <p class="text-xs text-slate-600">Riesgo alto (%)</p>
                  <p class="mt-1 text-lg font-semibold">{{ riskHighPercentage() ? (riskHighPercentage()!.toFixed(2)) : '—' }}%</p>
                </div>
              </div>

              <div class="mt-4 flex flex-wrap gap-3">
                <label class="text-sm text-slate-700">Familia de equipamiento
                  <select aria-label="Familia de equipamiento" class="ml-1 rounded border border-slate-300 p-1" [value]="riskSelectedFamily()" (change)="riskSelectedFamily.set($any($event.target).value)">
                    @for (option of riskFamilyOptions; track option.id) {
                      <option [value]="option.id">{{ option.family }}</option>
                    }
                  </select>
                </label>
              </div>

              <div class="mt-6 flex flex-col items-center">
                <!-- Gráfica circular dona de riesgo -->
                <div class="flex justify-center py-6">
                  <div
                    class="relative flex h-56 w-56 items-center justify-center rounded-full"
                    [style.background]="riskDonutGradient()"
                  >
                    <div
                      class="flex h-40 w-40 flex-col items-center justify-center rounded-full bg-white"
                    >
                      <span class="text-3xl font-semibold text-[#0B1736]">
                        {{ riskTotal() | number:'1.0-0' }}
                      </span>
                      <span class="text-sm text-slate-500">registros</span>
                    </div>
                  </div>
                </div>

                <!-- Leyenda -->
                <div class="mt-6 w-full space-y-2">
                  @for (item of riskDistribution(); track item.name) {
                    @if (item.value > 0) {
                      <div class="flex items-center justify-between text-sm">
                        <div class="flex items-center gap-2">
                          <span class="inline-block w-3 h-3 rounded-sm" [style.background-color]="item.color"></span>
                          <span class="text-slate-700">{{ item.name }}</span>
                        </div>
                        <span class="text-slate-600 font-semibold">{{ item.value | number:'1.0-0' }} ({{ riskTotal() > 0 ? ((item.value / riskTotal() * 100).toFixed(2)) : '0.00' }}%)</span>
                      </div>
                    }
                  }
                </div>
              </div>

              <!-- Comparación de familias -->
              <div class="mt-8">
                <p class="text-xs text-slate-700 font-semibold mb-4">Composición porcentual del riesgo por familia</p>
                <div class="space-y-3">
                  @for (family of riskFilteredData(); track family.id) {
                    <div>
                      <div class="flex justify-between items-center mb-1">
                        <span class="text-xs font-medium text-slate-700">{{ family.family }}</span>
                        <span class="text-xs text-slate-600">{{ (family.classI + family.classIIa + family.classIIb + family.classIII) | number:'1.0-0' }} registros</span>
                      </div>
                      <div class="relative h-5 w-full bg-slate-100 rounded overflow-hidden flex">
                        @if (family.classI > 0) {
                          <div class="h-full bg-[#94B8CE] flex-shrink-0" [style.width.%]="(family.classI / (family.classI + family.classIIa + family.classIIb + family.classIII)) * 100" [title]="'Clase I: ' + ((family.classI / (family.classI + family.classIIa + family.classIIb + family.classIII)) * 100 | number:'1.2-2') + '%'"></div>
                        }
                        @if (family.classIIa > 0) {
                          <div class="h-full bg-[#589E91] flex-shrink-0" [style.width.%]="(family.classIIa / (family.classI + family.classIIa + family.classIIb + family.classIII)) * 100" [title]="'Clase IIa: ' + ((family.classIIa / (family.classI + family.classIIa + family.classIIb + family.classIII)) * 100 | number:'1.2-2') + '%'"></div>
                        }
                        @if (family.classIIb > 0) {
                          <div class="h-full bg-[#D6A34E] flex-shrink-0" [style.width.%]="(family.classIIb / (family.classI + family.classIIa + family.classIIb + family.classIII)) * 100" [title]="'Clase IIb: ' + ((family.classIIb / (family.classI + family.classIIa + family.classIIb + family.classIII)) * 100 | number:'1.2-2') + '%'"></div>
                        }
                        @if (family.classIII > 0) {
                          <div class="h-full bg-[#C97777] flex-shrink-0" [style.width.%]="(family.classIII / (family.classI + family.classIIa + family.classIIb + family.classIII)) * 100" [title]="'Clase III: ' + ((family.classIII / (family.classI + family.classIIa + family.classIIb + family.classIII)) * 100 | number:'1.2-2') + '%'"></div>
                        }
                      </div>
                    </div>
                  }
                </div>
              </div>

              <!-- Interpretación de riesgo -->
              <div class="mt-6 p-3 rounded-lg bg-blue-50 border border-blue-200">
                <p class="text-xs text-slate-700">
                  <span class="font-semibold">Interpretación de resultados:</span><br>
                  {{ riskInterpretationText() }}<br><br>
                  <span class="text-slate-600 italic">Una clasificación de riesgo alto no constituye evidencia de que un equipo sea inseguro o incumpla la normativa. La clasificación sanitaria depende de las características y el uso previsto de cada dispositivo.</span>
                </p>
              </div>

              <!-- Tabla desplegable de datos -->
              <details class="mt-4 cursor-pointer">
                <summary class="flex items-center text-sm font-semibold text-slate-700 hover:text-slate-900">
                  <span class="mr-2">▶</span> Ver datos de la gráfica
                </summary>
                <div class="mt-3 overflow-x-auto">
                  <table class="w-full text-sm border-collapse">
                    <thead>
                      <tr class="bg-slate-100">
                        <th class="border border-slate-200 px-3 py-2 text-left text-slate-700 font-semibold">Clasificación de riesgo</th>
                        <th class="border border-slate-200 px-3 py-2 text-right text-slate-700 font-semibold">Cantidad de registros</th>
                        <th class="border border-slate-200 px-3 py-2 text-right text-slate-700 font-semibold">Participación (%)</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (item of riskDistribution(); track item.name) {
                        @if (item.value > 0) {
                          <tr class="hover:bg-slate-50 border-b border-slate-200">
                            <td class="border border-slate-200 px-3 py-2 text-slate-700">{{ item.name }}</td>
                            <td class="border border-slate-200 px-3 py-2 text-right font-semibold text-slate-700">{{ item.value | number:'1.0-0' }}</td>
                            <td class="border border-slate-200 px-3 py-2 text-right text-slate-700">{{ riskTotal() > 0 ? ((item.value / riskTotal() * 100).toFixed(2)) : '0.00' }}</td>
                          </tr>
                        }
                      }
                    </tbody>
                  </table>
                </div>
              </details>

              <p class="mt-4 text-xs text-slate-500 italic">Escenario de referencia pendiente de validación con la fuente oficial. La clasificación sanitaria depende de las características y el uso previsto de cada dispositivo.</p>
            </figure>
          </div>
        </section>
        <section class="mt-8 scroll-mt-6" id="secop" tabindex="-1" aria-labelledby="secop-title">
          <h2 id="secop-title" class="mb-4 text-xl font-semibold text-[#0B1736]">Contratación pública SECOP II</h2>
          
          <!-- ============= INTELIGENCIA DE COMPRAS PÚBLICAS SECOP II - INICIO ============= -->
          <div class="space-y-6">
            <!-- Tarjetas KPI -->
            <div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
              <div class="rounded-xl bg-slate-50 p-4">
                <p class="text-xs text-slate-600">Valor contractual acumulado</p>
                <p class="mt-2 text-2xl font-semibold text-[#0B1736]">{{ secopTotalValue() | number:'1.0-0' }}</p>
                <p class="mt-1 text-xs text-slate-600">millones COP</p>
              </div>
              <div class="rounded-xl bg-slate-50 p-4">
                <p class="text-xs text-slate-600">Cantidad de contratos</p>
                <p class="mt-2 text-2xl font-semibold text-[#0B1736]">{{ secopTotalContracts() | number:'1.0-0' }}</p>
              </div>
              <div class="rounded-xl bg-slate-50 p-4">
                <p class="text-xs text-slate-600">Valor promedio por contrato</p>
                <p class="mt-2 text-2xl font-semibold text-[#0B1736]">{{ secopAverageContractValue() ? (secopAverageContractValue() | number:'1.2-2') : 'No disponible' }}</p>
                <p class="mt-1 text-xs text-slate-600">millones COP</p>
              </div>
              <div class="rounded-xl bg-slate-50 p-4">
                <p class="text-xs text-slate-600">Familia con mayor participación</p>
                <p class="mt-2 text-lg font-semibold text-[#0B1736]">{{ secopTopFamily() || '-' }}</p>
              </div>
              <div class="rounded-xl bg-slate-50 p-4">
                <p class="text-xs text-slate-600">Año con mayor valor contractual</p>
                <p class="mt-2 text-2xl font-semibold text-[#0B1736]">{{ secopTopYear() || '-' }}</p>
              </div>
            </div>

            <!-- Primera gráfica: Evolución de la contratación pública -->
            <figure class="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
              <figcaption class="text-lg font-semibold text-[#0B1736]">Evolución de la contratación pública de equipamiento biomédico</figcaption>
              <p class="mt-2 text-sm text-slate-600">Comportamiento temporal del valor contractual y la demanda institucional de equipamiento biomédico en Colombia.</p>

              <!-- Filtros -->
              <div class="mt-4 flex flex-wrap gap-3">
                <label class="text-sm text-slate-700">Familia de equipamiento
                  <select aria-label="Familia de equipamiento" class="ml-1 rounded border border-slate-300 p-1" [value]="secopSelectedFamily()" (change)="secopSelectedFamily.set($any($event.target).value)">
                    <option value="ALL">Todas</option>
                    @for (family of secopFamilyOptions; track family.id) {
                      <option [value]="family.id">{{ family.name }}</option>
                    }
                  </select>
                </label>
                <label class="text-sm text-slate-700">Año
                  <select aria-label="Año" class="ml-1 rounded border border-slate-300 p-1" [value]="secopSelectedYear()" (change)="secopSelectedYear.set($any($event.target).value)">
                    <option value="ALL">Todos</option>
                    @for (year of secopYearOptions; track year) {
                      <option [value]="year">{{ year }}</option>
                    }
                  </select>
                </label>
                <label class="text-sm text-slate-700">Modo de análisis
                  <select aria-label="Modo de análisis" class="ml-1 rounded border border-slate-300 p-1" [value]="secopAnalysisMode()" (change)="secopAnalysisMode.set($any($event.target).value)">
                    <option value="value">Valor contractual</option>
                    <option value="contracts">Cantidad de contratos</option>
                  </select>
                </label>
              </div>

              <!-- Gráfica de evolución de demanda institucional -->
              <div class="mt-6" #secopEvolutionChart style="height: 340px;"></div>
            </figure>

            <!-- Segunda gráfica: Participación económica -->
            <figure class="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
              <figcaption class="text-lg font-semibold text-[#0B1736]">Participación económica de la contratación pública</figcaption>
              <p class="mt-2 text-sm text-slate-600">Distribución del valor contractual y la cantidad de contratos por familia de equipamiento en el periodo seleccionado.</p>

              <!-- Filtro para segunda gráfica -->
              <div class="mt-4 flex flex-wrap gap-3">
                <label class="text-sm text-slate-700">Indicador de participación
                  <select aria-label="Indicador de participación" class="ml-1 rounded border border-slate-300 p-1" [value]="secopParticipationMode()" (change)="secopParticipationMode.set($any($event.target).value)">
                    <option value="value">Participación por valor contractual</option>
                    <option value="contracts">Participación por cantidad de contratos</option>
                  </select>
                </label>
              </div>

              <!-- Gráfica dona de participación -->
              <div class="mt-6" #secopParticipationChart style="height: 340px;"></div>

              <!-- Leyenda de participación -->
              <div class="mt-6 space-y-2">
                @for (item of secopParticipationLegend(); track item.familyId) {
                  <div class="flex items-center justify-between text-sm">
                    <div class="flex items-center gap-2">
                      <span class="inline-block w-3 h-3 rounded-sm" [style.background-color]="item.color"></span>
                      <span class="text-slate-700 font-medium">{{ item.family }}</span>
                    </div>
                    <span class="text-slate-600">{{ item.value | number:'1.0-0' }} ({{ item.percentage | number:'1.1-1' }}%)</span>
                  </div>
                }
              </div>
            </figure>

            <!-- Análisis de contratación pública -->
            <div class="rounded-xl bg-blue-50 border border-blue-200 p-4">
              <h3 class="text-sm font-semibold text-[#0B1736]">Análisis de contratación pública</h3>
              <p class="mt-2 text-sm text-slate-700">{{ secopAnalysisText() }}</p>
            </div>

            <!-- Tabla desplegable -->
            <details class="rounded-xl border border-slate-200 bg-white p-4 cursor-pointer mt-6">
              <summary class="flex items-center font-semibold text-slate-700 hover:text-slate-900">
                <span class="mr-2">▶</span> Ver datos de contratación
              </summary>
              <div class="mt-4 overflow-x-auto">
                <table class="w-full text-sm border-collapse">
                  <thead>
                    <tr class="bg-slate-100 border-b border-slate-200">
                      <th class="border border-slate-200 px-3 py-2 text-left text-slate-700 font-semibold">Año</th>
                      <th class="border border-slate-200 px-3 py-2 text-left text-slate-700 font-semibold">Familia de equipamiento</th>
                      <th class="border border-slate-200 px-3 py-2 text-right text-slate-700 font-semibold">Cantidad de contratos</th>
                      <th class="border border-slate-200 px-3 py-2 text-right text-slate-700 font-semibold">Valor contractual (millones COP)</th>
                      <th class="border border-slate-200 px-3 py-2 text-right text-slate-700 font-semibold">Valor promedio por contrato</th>
                      <th class="border border-slate-200 px-3 py-2 text-right text-slate-700 font-semibold">Participación económica (%)</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (row of secopTableData(); track row.year + row.familyId) {
                      <tr class="hover:bg-slate-50 border-b border-slate-200">
                        <td class="border border-slate-200 px-3 py-2 text-slate-700">{{ row.year }}</td>
                        <td class="border border-slate-200 px-3 py-2 text-slate-700">{{ row.familyName }}</td>
                        <td class="border border-slate-200 px-3 py-2 text-right font-semibold text-slate-700">{{ row.contracts | number:'1.0-0' }}</td>
                        <td class="border border-slate-200 px-3 py-2 text-right text-slate-700">{{ row.value | number:'1.2-2' }}</td>
                        <td class="border border-slate-200 px-3 py-2 text-right text-slate-700">{{ row.average | number:'1.2-2' }}</td>
                        <td class="border border-slate-200 px-3 py-2 text-right text-slate-700">{{ row.participation | number:'1.2-2' }}%</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </details>

            <!-- Notas y referencias -->
            <p class="text-xs text-slate-600 italic mt-4">
              Escenario de referencia para análisis presupuestal, pendiente de contraste con los contratos publicados en SECOP II. Los valores contractuales pueden incluir equipamiento, instalación, capacitación, garantías y servicios asociados.
            </p>
            <div class="mt-2 flex gap-4 text-xs">
              <a href="https://www.datos.gov.co/d/jbjy-vk9h" target="_blank" rel="noopener noreferrer" class="text-blue-600 hover:underline">Contratos electrónicos SECOP II</a>
              <a href="https://www.datos.gov.co/d/p6dx-8zbt" target="_blank" rel="noopener noreferrer" class="text-blue-600 hover:underline">Procesos de contratación SECOP II</a>
            </div>
          </div>
          <!-- ============= INTELIGENCIA DE COMPRAS PÚBLICAS SECOP II - FIN ============= -->
        </section>

      </main>
    </div>
  `,
})
export class DashboardPage implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly dashboard = inject(DashboardService);
  private readonly router = inject(Router);
  
  @ViewChild('trmChartComponent') trmChartComponent?: AnalyticsChartComponent;
  @ViewChild('secopEvolutionChart') secopEvolutionChartRef?: ElementRef<HTMLDivElement>;
  @ViewChild('secopParticipationChart') secopParticipationChartRef?: ElementRef<HTMLDivElement>;

  private secopEvolutionChartInstance: ECharts | null = null;
  private secopParticipationChartInstance: ECharts | null = null;
  
  protected readonly trmUpdateStatus = signal<'idle' | 'loading' | 'success' | 'error'>('idle');

  constructor() {
    effect(() => {
      this.secopEvolutionChartOptions();
      this.secopParticipationChartOptions();
      Promise.resolve().then(() => {
        this.renderSecopEvolutionChart();
        this.renderSecopParticipationChart();
      });
    });
  }
  
  protected readonly sections = [
    { id: 'costos', label: 'Valores y TRM' },
    { id: 'origen', label: 'Países de origen' },
    { id: 'importadores', label: 'Inteligencia regulatoria' },
    { id: 'evidencia', label: 'Fichas e INVIMA' },
    { id: 'secop', label: 'SECOP II' },
    { id: 'calidad', label: 'Calidad de datos' },
  ];

  protected readonly allInvimaData = [
    { estado: 'Vigente', cantidad: 291290 },
    { estado: 'Vencido', cantidad: 110822 },
    { estado: 'Pérdida de fuerza ejecutoria', cantidad: 12937 },
    { estado: 'Cancelado', cantidad: 11306 },
    { estado: 'Negado', cantidad: 3014 },
    { estado: 'En estudio', cantidad: 2803 },
    { estado: 'En trámite de renovación', cantidad: 1399 },
    { estado: 'Abandono', cantidad: 1142 },
    { estado: 'Suspendido', cantidad: 1126 },
    { estado: 'Desistido', cantidad: 551 },
    { estado: 'No aplica registro', cantidad: 57 },
    { estado: 'Revocado', cantidad: 21 },
    { estado: 'Anulado por error de radicación', cantidad: 4 }
  ];

  protected readonly invimaMode = signal<'cantidad' | 'porcentaje'>('cantidad');
  protected readonly invimaFilter = signal<'principales' | 'todos'>('principales');
  protected readonly trazabilidadMode = signal<'general' | 'detalle'>('general');

  protected readonly invimaChartData = computed(() => {
    const filter = this.invimaFilter();
    const baseData = [
      { estado: 'Vigente', cantidad: 684, color: '#589E91' },
      { estado: 'Vencido', cantidad: 0, color: '#C97777' },
      { estado: 'En trámite de renovación', cantidad: 0, color: '#E6B45F' },
      { estado: 'Cancelado', cantidad: 0, color: '#64748B' },
      { estado: 'Otros', cantidad: 0, color: '#94A3B8' }
    ];

    const filtered = filter === 'principales'
      ? baseData.filter(item => item.cantidad > 0)
      : baseData;

    const total = filtered.reduce((sum, item) => sum + item.cantidad, 0);

    return filtered.map(item => ({
      ...item,
      percentage: total > 0 ? (item.cantidad / total * 100) : 0,
      tooltip: `${item.estado}: ${item.cantidad} registros (${total > 0 ? (item.cantidad / total * 100).toFixed(1) : 0}%)`
    }));
  });

  // ============= PERFIL DE RIESGO SANITARIO - INICIO =============
  
  protected readonly REGULATORY_RISK_DATA = [
    {
      id: 'ECOGRAFO',
      family: 'Ecógrafos no portátiles',
      classI: 0,
      classIIa: 218,
      classIIb: 29,
      classIII: 0
    },
    {
      id: 'VENTILADOR',
      family: 'Ventiladores mecánicos',
      classI: 0,
      classIIa: 12,
      classIIb: 120,
      classIII: 0
    },
    {
      id: 'MESA_CIRUGIA',
      family: 'Mesas quirúrgicas hospitalarias',
      classI: 24,
      classIIa: 65,
      classIIb: 0,
      classIII: 0
    },
    {
      id: 'RAYOS_X',
      family: 'Equipos de rayos X',
      classI: 0,
      classIIa: 15,
      classIIb: 185,
      classIII: 0
    },
    {
      id: 'ACELERADOR_LINEAL',
      family: 'Aceleradores lineales',
      classI: 0,
      classIIa: 0,
      classIIb: 16,
      classIII: 0
    }
  ] as const;

  readonly riskSelectedFamily = signal<string>('ALL');

  readonly riskFamilyOptions = [
    { id: 'ALL', family: 'Todas' },
    ...this.REGULATORY_RISK_DATA.map(item => ({
      id: item.id,
      family: item.family
    }))
  ];

  readonly riskFilteredData = computed(() => {
    const selected = this.riskSelectedFamily();
    return selected === 'ALL'
      ? Array.from(this.REGULATORY_RISK_DATA)
      : this.REGULATORY_RISK_DATA.filter(item => item.id === selected);
  });

  readonly riskDistribution = computed(() => {
    const rows = this.riskFilteredData();
    return [
      {
        name: 'Clase I',
        value: rows.reduce((s, r) => s + r.classI, 0),
        color: '#94B8CE'
      },
      {
        name: 'Clase IIa',
        value: rows.reduce((s, r) => s + r.classIIa, 0),
        color: '#589E91'
      },
      {
        name: 'Clase IIb',
        value: rows.reduce((s, r) => s + r.classIIb, 0),
        color: '#D6A34E'
      },
      {
        name: 'Clase III',
        value: rows.reduce((s, r) => s + r.classIII, 0),
        color: '#C97777'
      }
    ];
  });

  readonly riskTotal = computed(() =>
    this.riskDistribution().reduce((sum, item) => sum + item.value, 0)
  );

  readonly riskPredominant = computed(() => {
    if (this.riskTotal() === 0) return '—';
    return [...this.riskDistribution()]
      .sort((a, b) => b.value - a.value)[0].name;
  });

  readonly riskModeratePercentage = computed(() => {
    const total = this.riskTotal();
    return total > 0
      ? this.riskDistribution()[1].value / total * 100
      : null;
  });

  readonly riskHighPercentage = computed(() => {
    const total = this.riskTotal();
    const distribution = this.riskDistribution();
    return total > 0
      ? (distribution[2].value + distribution[3].value) / total * 100
      : null;
  });

  readonly riskDonutGradient = computed(() => {
    const total = this.riskTotal();

    if (total === 0) {
      return '#E2E8F0';
    }

    const positive = this.riskDistribution()
      .filter(item => item.value > 0);

    if (positive.length === 1) {
      return positive[0].color;
    }

    let accumulated = 0;
    const segments = positive.map(item => {
      const start = accumulated;
      accumulated += item.value / total * 100;
      return `${item.color} ${start}% ${accumulated}%`;
    });

    return `conic-gradient(${segments.join(', ')})`;
  });

  readonly riskInterpretationText = computed(() => {
    const total = this.riskTotal();
    const predominant = this.riskPredominant();
    const distribution = this.riskDistribution();
    
    if (total === 0) {
      return 'No hay datos disponibles para esta selección.';
    }

    const predominantItem = distribution.find(d => d.name === predominant);
    const predominantPct = predominantItem ? (predominantItem.value / total * 100) : 0;
    const highRiskPct = this.riskHighPercentage() || 0;

    return `La clasificación predominante es ${predominant}, representando ${predominantPct.toFixed(1)}% del total. Los equipos clasificados en Clase IIb y III constituyen el ${highRiskPct.toFixed(1)}% del total.`;
  });

  // ============= PERFIL DE RIESGO SANITARIO - FIN =============

  protected openSection(id: string): void {
    const section = document.getElementById(id);
    section?.focus({ preventScroll: true });
    section?.scrollIntoView();
  }

  protected getInvimaColor(estado: string): string {
    const colorMap: Record<string, string> = {
      'Vigente': '#589E91',
      'Vencido': '#C97777',
      'En trámite de renovación': '#E6B45F',
      'Cancelado': '#64748B',
      'Negado': '#94A3B8',
      'En estudio': '#94A3B8',
      'Abandono': '#94A3B8',
      'Suspendido': '#94A3B8',
      'Desistido': '#94A3B8',
      'Pérdida de fuerza ejecutoria': '#94A3B8',
      'No aplica registro': '#E2E8F0',
      'Revocado': '#E2E8F0',
      'Anulado por error de radicación': '#E2E8F0',
      'Otros estados': '#94A3B8'
    };
    return colorMap[estado] || '#CBD5E1';
  }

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

  protected readonly secopChart: AnalyticsChartSpec = {
    id: 'contratos_secop', title: 'Valor de contratos de equipos principales (COP)',
    x: 'ANIO', y: 'sum', unit: 'COP', type: 'bar', group: 'FAMILIA_NOMBRE',
    family: 'FAMILIA_NOMBRE', year: 'ANIO', details: ['count', 'median'],
    note: 'Valor estimado del proceso o contrato; no es un precio unitario.',
  };

  // ============= INTELIGENCIA DE COMPRAS PÚBLICAS SECOP II - DATOS =============
  
  protected readonly SECOP_FAMILIES = [
    { id: 'ECOGRAFO', name: 'Ecógrafos no portátiles', color: '#5686B5' },
    { id: 'VENTILADOR', name: 'Ventiladores mecánicos', color: '#589E91' },
    { id: 'MESA_CIRUGIA', name: 'Mesas quirúrgicas hospitalarias', color: '#D6B36A' },
    { id: 'RAYOS_X', name: 'Equipos de rayos X', color: '#8D91BF' },
    { id: 'ACELERADOR_LINEAL', name: 'Aceleradores lineales', color: '#64748B' }
  ];

  protected readonly SECOP_DATA = [
    { year: 2021, values: [12800, 24600, 5400, 18200, 0], contracts: [68, 84, 31, 46, 0] },
    { year: 2022, values: [16400, 18900, 6800, 21500, 14800], contracts: [82, 62, 39, 51, 1] },
    { year: 2023, values: [21300, 12700, 8100, 28600, 0], contracts: [96, 47, 44, 63, 0] },
    { year: 2024, values: [25800, 15600, 9400, 32400, 29600], contracts: [112, 53, 48, 72, 2] },
    { year: 2025, values: [29100, 18200, 11200, 38700, 17400], contracts: [125, 61, 56, 81, 1] },
    { year: 2026, values: [19400, 11300, 7600, 25100, 0], contracts: [83, 38, 37, 54, 0], partial: true }
  ];

  // Opciones reactivas para filtros SECOP
  readonly secopSelectedFamily = signal<string>('ALL');
  readonly secopSelectedYear = signal<string>('ALL');
  readonly secopAnalysisMode = signal<'value' | 'contracts'>('contracts');
  readonly secopParticipationMode = signal<'value' | 'contracts'>('value');

  readonly secopFamilyOptions = this.SECOP_FAMILIES;
  readonly secopYearOptions = this.SECOP_DATA.map(d => d.year).sort((a, b) => a - b);

  // Datos filtrados
  readonly secopFilteredData = computed(() => {
    const family = this.secopSelectedFamily();
    const year = this.secopSelectedYear();
    
    let filtered = this.SECOP_DATA;
    
    if (family !== 'ALL') {
      const familyIdx = this.SECOP_FAMILIES.findIndex(f => f.id === family);
      if (familyIdx === -1) return [];
    }
    
    if (year !== 'ALL') {
      filtered = filtered.filter(d => d.year === parseInt(year));
    }
    
    return filtered;
  });

  // KPIs
  readonly secopTotalValue = computed(() => {
    const filtered = this.secopFilteredData();
    const family = this.secopSelectedFamily();
    
    if (family === 'ALL') {
      return filtered.reduce((sum, d) => sum + d.values.reduce((s, v) => s + v, 0), 0);
    } else {
      const familyIdx = this.SECOP_FAMILIES.findIndex(f => f.id === family);
      return filtered.reduce((sum, d) => sum + (d.values[familyIdx] ?? 0), 0);
    }
  });

  readonly secopTotalContracts = computed(() => {
    const filtered = this.secopFilteredData();
    const family = this.secopSelectedFamily();
    
    if (family === 'ALL') {
      return filtered.reduce((sum, d) => sum + d.contracts.reduce((s, c) => s + c, 0), 0);
    } else {
      const familyIdx = this.SECOP_FAMILIES.findIndex(f => f.id === family);
      return filtered.reduce((sum, d) => sum + (d.contracts[familyIdx] ?? 0), 0);
    }
  });

  readonly secopAverageContractValue = computed(() => {
    const total = this.secopTotalContracts();
    const value = this.secopTotalValue();
    return total > 0 ? value / total : null;
  });

  readonly secopTopFamily = computed(() => {
    const filtered = this.secopFilteredData();
    if (filtered.length === 0) return '';
    
    const totals = this.SECOP_FAMILIES.map((_, idx) => ({
      family: this.SECOP_FAMILIES[idx].name,
      value: filtered.reduce((sum, d) => sum + (d.values[idx] ?? 0), 0)
    }));
    
    const max = Math.max(...totals.map(t => t.value));
    const top = totals.filter(t => t.value === max);
    return top.length > 0 ? top[0].family : '';
  });

  readonly secopTopYear = computed(() => {
    const filtered = this.secopFilteredData();
    if (filtered.length === 0) return '';
    
    const totals = filtered.map(d => ({
      year: d.year,
      value: d.values.reduce((s, v) => s + v, 0)
    }));
    
    const max = Math.max(...totals.map(t => t.value));
    const top = totals.filter(t => t.value === max);
    return top.length > 0 ? top[0].year.toString() : '';
  });

  readonly secopSelectedFamilyName = computed(() => {
    if (this.secopSelectedFamily() === 'ALL') return 'Todas las familias';
    const family = this.SECOP_FAMILIES.find(f => f.id === this.secopSelectedFamily());
    return family ? family.name : 'Familia desconocida';
  });

  // Gráfica 1: Evolución de demanda institucional
  readonly secopEvolutionChartOptions = computed(() => {
    const mode = this.secopAnalysisMode();
    const selectedFamily = this.secopSelectedFamily();
    
    // Preparar datos según el modo
    const years = this.SECOP_DATA.map(d => d.year);
    
    if (selectedFamily === 'ALL') {
      // Mostrar todas las familias
      const seriesData = this.SECOP_FAMILIES.map((fam, idx) => ({
        name: fam.name,
        type: 'bar',
        data: this.SECOP_DATA.map(d => mode === 'value' ? d.values[idx] : d.contracts[idx]),
        itemStyle: { color: fam.color }
      }));
      
      return {
        color: this.SECOP_FAMILIES.map(f => f.color),
        tooltip: { trigger: 'axis' },
        legend: { bottom: 0, type: 'scroll' },
        xAxis: { type: 'category', data: years },
        yAxis: { type: 'value' },
        series: seriesData
      };
    } else {
      // Mostrar solo la familia seleccionada
      const familyIdx = this.SECOP_FAMILIES.findIndex(f => f.id === selectedFamily);
      const fam = this.SECOP_FAMILIES[familyIdx];
      
      return {
        color: [fam.color],
        tooltip: { trigger: 'axis' },
        legend: { bottom: 0 },
        xAxis: { type: 'category', data: years },
        yAxis: { type: 'value' },
        series: [{
          name: fam.name,
          type: 'bar',
          data: this.SECOP_DATA.map(d => mode === 'value' ? d.values[familyIdx] : d.contracts[familyIdx]),
          itemStyle: { color: fam.color }
        }]
      };
    }
  });

  // Gráfica 2: Participación económica (dona)
  readonly secopParticipationLegend = computed(() => {
    const mode = this.secopParticipationMode();
    const filtered = this.secopFilteredData();
    
    if (filtered.length === 0) return [];
    
    const totals = this.SECOP_FAMILIES.map((fam, idx) => {
      const value = filtered.reduce((sum, d) => 
        sum + (mode === 'value' ? d.values[idx] : d.contracts[idx]), 0);
      
      return { familyId: fam.id, family: fam.name, color: fam.color, value };
    }).filter(item => item.value > 0);
    
    const grandTotal = totals.reduce((sum, item) => sum + item.value, 0);
    
    return totals.map(item => ({
      ...item,
      percentage: grandTotal > 0 ? (item.value / grandTotal) * 100 : 0
    })).sort((a, b) => b.value - a.value);
  });

  readonly secopParticipationChartOptions = computed(() => {
    const legend = this.secopParticipationLegend();
    const mode = this.secopParticipationMode();
    
    if (legend.length === 0) {
      return {
        title: { text: 'Sin datos disponibles', left: 'center' },
        series: []
      };
    }
    
    const seriesData = legend.map(item => ({
      name: item.family,
      value: item.value,
      itemStyle: { color: item.color }
    }));
    
    const total = legend.reduce((sum, item) => sum + item.value, 0);
    
    return {
      color: legend.map(l => l.color),
      tooltip: { 
        trigger: 'item',
        formatter: '{b}: {c} ({d}%)'
      },
      legend: { bottom: 0, type: 'scroll' },
      series: [{
        type: 'pie',
        radius: ['40%', '70%'],
        data: seriesData,
        label: { show: false }
      }]
    };
  });

  // Tabla desplegable
  readonly secopTableData = computed(() => {
    const filtered = this.secopFilteredData();
    const family = this.secopSelectedFamily();
    
    const rows: any[] = [];
    
    for (const yearData of filtered) {
      if (family === 'ALL') {
        for (let idx = 0; idx < this.SECOP_FAMILIES.length; idx++) {
          const fam = this.SECOP_FAMILIES[idx];
          const value = yearData.values[idx];
          const contracts = yearData.contracts[idx];
          const grandTotal = yearData.values.reduce((s, v) => s + v, 0);
          
          rows.push({
            year: yearData.year,
            familyId: fam.id,
            familyName: fam.name,
            value: value,
            contracts: contracts,
            average: contracts > 0 ? value / contracts : 0,
            participation: grandTotal > 0 ? (value / grandTotal) * 100 : 0
          });
        }
      } else {
        const familyIdx = this.SECOP_FAMILIES.findIndex(f => f.id === family);
        const fam = this.SECOP_FAMILIES[familyIdx];
        const value = yearData.values[familyIdx];
        const contracts = yearData.contracts[familyIdx];
        const grandTotal = yearData.values.reduce((s, v) => s + v, 0);
        
        rows.push({
          year: yearData.year,
          familyId: fam.id,
          familyName: fam.name,
          value: value,
          contracts: contracts,
          average: contracts > 0 ? value / contracts : 0,
          participation: grandTotal > 0 ? (value / grandTotal) * 100 : 0
        });
      }
    }
    
    return rows;
  });

  // Análisis dinámico
  readonly secopAnalysisText = computed(() => {
    const filtered = this.secopFilteredData();
    if (filtered.length === 0) return 'No hay datos disponibles para esta selección.';
    
    const family = this.secopSelectedFamily();
    const totalValue = this.secopTotalValue();
    const totalContracts = this.secopTotalContracts();
    const mode = this.secopAnalysisMode();
    
    const topFamilyIdx = this.SECOP_FAMILIES.findIndex(f => 
      f.name === this.secopTopFamily()
    );
    const topFamilyValue = topFamilyIdx >= 0 
      ? filtered.reduce((sum, d) => sum + (d.values[topFamilyIdx] ?? 0), 0)
      : 0;
    
    let analysis = '';
    
    if (family === 'ALL') {
      analysis = `En el periodo seleccionado, se registró un valor contractual acumulado de $${totalValue.toLocaleString('es-CO')} millones COP mediante ${totalContracts} contratos. `;
      analysis += `${this.secopTopFamily()} lidera la contratación con una participación de ${((topFamilyValue / totalValue) * 100).toFixed(1)}%. `;
      analysis += `El valor promedio por contrato fue de $${this.secopAverageContractValue()?.toFixed(2) || '0'} millones COP.`;
    } else {
      const fam = this.SECOP_FAMILIES.find(f => f.id === family)?.name || 'Esta familia';
      analysis = `${fam} registró un valor contractual acumulado de $${totalValue.toLocaleString('es-CO')} millones COP mediante ${totalContracts} contratos en el periodo seleccionado. `;
      analysis += `El valor promedio por contrato fue de $${this.secopAverageContractValue()?.toFixed(2) || '0'} millones COP.`;
    }
    
    return analysis;
  });

  // Métodos para renderizar gráficas SECOP
  private renderSecopEvolutionChart(): void {
    if (!this.secopEvolutionChartRef?.nativeElement) return;

    if (!this.secopEvolutionChartInstance) {
      this.secopEvolutionChartInstance = init(this.secopEvolutionChartRef.nativeElement);
    }

    const options = this.secopEvolutionChartOptions();
    if (options) {
      this.secopEvolutionChartInstance.setOption(options as EChartsCoreOption);
    }
  }

  private renderSecopParticipationChart(): void {
    if (!this.secopParticipationChartRef?.nativeElement) return;

    if (!this.secopParticipationChartInstance) {
      this.secopParticipationChartInstance = init(this.secopParticipationChartRef.nativeElement);
    }

    const options = this.secopParticipationChartOptions();
    if (options) {
      this.secopParticipationChartInstance.setOption(options as EChartsCoreOption);
    }
  }

  // ============= INTELIGENCIA DE COMPRAS PÚBLICAS SECOP II - FIN =============

  protected readonly state = signal<'loading' | 'ready' | 'missing' | 'error'>('loading');
  protected readonly groups = signal<ChartGroup[]>([]);
  protected readonly generatedAt = signal<string | null>(null);
  protected readonly periodStart = signal<string | null>(null);
  protected readonly periodEnd = signal<string | null>(null);

  ngOnInit(): void {
    // Actualizar la TRM al cargar el dashboard
    this.trmUpdateStatus.set('loading');
    this.dashboard.updateTRM().subscribe({
      next: (response) => {
        console.log('TRM actualizada correctamente:', response);
        this.trmUpdateStatus.set('success');
        
        // Recargar la gráfica de TRM después de actualizar
        if (this.trmChartComponent) {
          Promise.resolve().then(() => {
            this.trmChartComponent?.reload();
          });
        }
        
        // Limpiar el estado después de 3 segundos
        setTimeout(() => {
          this.trmUpdateStatus.set('idle');
        }, 3000);
      },
      error: (error) => {
        console.warn('No se pudo actualizar la TRM:', error);
        this.trmUpdateStatus.set('error');
        
        // Limpiar el estado después de 3 segundos
        setTimeout(() => {
          this.trmUpdateStatus.set('idle');
        }, 3000);
      },
    });
    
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
