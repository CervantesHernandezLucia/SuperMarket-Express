import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ProductoService } from '../../core/services/producto.service';
import { VentaService } from '../../core/services/venta.service';
import { ClienteService } from '../../core/services/cliente.service';
import { NotifyService } from '../../core/services/notify.service';
import { ClienteResponse, ProductoResponse, VentaResponse } from '../../core/models/api.models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CurrencyPipe,
    DatePipe,
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatProgressBarModule,
    MatTooltipModule,
  ],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div>
          <h1>
            <mat-icon aria-hidden="true">dashboard</mat-icon>
            Resumen General
          </h1>
          <p class="page-subtitle">
            Estado del inventario, alertas de stock mínimo y ventas recientes de SuperMarket Express.
          </p>
        </div>
        <div class="header-actions">
          <button mat-stroked-button type="button" (click)="cargarDatos()" [disabled]="loading()">
            <mat-icon>refresh</mat-icon>
            Actualizar
          </button>
          <a mat-flat-button color="primary" routerLink="/pos">
            <mat-icon>point_of_sale</mat-icon>
            Nueva Venta
          </a>
        </div>
      </div>

      @if (loading()) {
        <mat-progress-bar mode="indeterminate" aria-label="Cargando indicadores"></mat-progress-bar>
      }

      <section class="kpi-grid" aria-label="Indicadores clave">
        <mat-card class="kpi-card">
          <mat-card-content>
            <div class="kpi-icon kpi-icon--primary">
              <mat-icon aria-hidden="true">inventory_2</mat-icon>
            </div>
            <div>
              <div class="kpi-label">Productos registrados</div>
              <div class="kpi-value">{{ productos().length }}</div>
            </div>
          </mat-card-content>
        </mat-card>

        <mat-card class="kpi-card">
          <mat-card-content>
            <div class="kpi-icon kpi-icon--warn">
              <mat-icon aria-hidden="true">warning_amber</mat-icon>
            </div>
            <div>
              <div class="kpi-label">Alertas de stock bajo</div>
              <div class="kpi-value">{{ stockBajo().length }}</div>
            </div>
          </mat-card-content>
        </mat-card>

        <mat-card class="kpi-card">
          <mat-card-content>
            <div class="kpi-icon kpi-icon--ok">
              <mat-icon aria-hidden="true">payments</mat-icon>
            </div>
            <div>
              <div class="kpi-label">Ingresos acumulados ({{ ventas().length }} ventas)</div>
              <div class="kpi-value">{{ totalIngresos() | currency: 'MXN' : 'symbol-narrow' }}</div>
            </div>
          </mat-card-content>
        </mat-card>

        <mat-card class="kpi-card">
          <mat-card-content>
            <div class="kpi-icon kpi-icon--accent">
              <mat-icon aria-hidden="true">groups</mat-icon>
            </div>
            <div>
              <div class="kpi-label">Clientes en padrón</div>
              <div class="kpi-value">{{ clientes().length }}</div>
            </div>
          </mat-card-content>
        </mat-card>
      </section>

      <div class="dashboard-panels">
        <mat-card class="panel-card">
          <mat-card-header>
            <mat-card-title>Alertas de Reabastecimiento</mat-card-title>
            <mat-card-subtitle>Productos con stock actual igual o inferior al mínimo</mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>
            @if (stockBajo().length === 0) {
              <div class="empty-state">
                <mat-icon aria-hidden="true">check_circle</mat-icon>
                <p>Todo el inventario se encuentra por encima del stock mínimo.</p>
              </div>
            } @else {
              <div tabindex="0" role="region" aria-label="Tabla de productos con stock bajo" class="table-wrapper">
                <table mat-table [dataSource]="stockBajo()">
                  <ng-container matColumnDef="nombre">
                    <th mat-header-cell *matHeaderCellDef>Producto</th>
                    <td mat-cell *matCellDef="let p">
                      <strong>{{ p.nombre }}</strong>
                      <div class="cell-sub">{{ p.codigoBarras }} · {{ p.categoriaNombre }}</div>
                    </td>
                  </ng-container>

                  <ng-container matColumnDef="stock">
                    <th mat-header-cell *matHeaderCellDef>Stock</th>
                    <td mat-cell *matCellDef="let p">
                      <span class="status-badge status-badge--danger">
                        <mat-icon aria-hidden="true">priority_high</mat-icon>
                        {{ p.stockActual }} / mín. {{ p.stockMinimo }}
                      </span>
                    </td>
                  </ng-container>

                  <ng-container matColumnDef="acciones">
                    <th mat-header-cell *matHeaderCellDef>Entrada rápida</th>
                    <td mat-cell *matCellDef="let p">
                      <button
                        mat-stroked-button
                        type="button"
                        (click)="entradaRapida(p, 10)"
                        matTooltip="Sumar 10 unidades al inventario"
                      >
                        +10 u.
                      </button>
                    </td>
                  </ng-container>

                  <tr mat-header-row *matHeaderRowDef="lowStockCols; sticky: true"></tr>
                  <tr mat-row *matRowDef="let row; columns: lowStockCols"></tr>
                </table>
              </div>
            }
          </mat-card-content>
        </mat-card>

        <mat-card class="panel-card">
          <mat-card-header>
            <mat-card-title>Últimas Ventas</mat-card-title>
            <mat-card-subtitle>Las 6 operaciones más recientes registradas</mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>
            @if (ultimasVentas().length === 0) {
              <div class="empty-state">
                <mat-icon aria-hidden="true">receipt_long</mat-icon>
                <p>Aún no hay ventas registradas.</p>
              </div>
            } @else {
              <div tabindex="0" role="region" aria-label="Tabla de últimas ventas" class="table-wrapper">
                <table mat-table [dataSource]="ultimasVentas()">
                  <ng-container matColumnDef="folio">
                    <th mat-header-cell *matHeaderCellDef>Folio</th>
                    <td mat-cell *matCellDef="let v">
                      <strong>{{ v.folio }}</strong>
                      <div class="cell-sub">{{ v.fechaRegistro | date: 'dd/MM/yyyy HH:mm' }}</div>
                    </td>
                  </ng-container>

                  <ng-container matColumnDef="cliente">
                    <th mat-header-cell *matHeaderCellDef>Cliente</th>
                    <td mat-cell *matCellDef="let v">{{ v.clienteNombre }}</td>
                  </ng-container>

                  <ng-container matColumnDef="total">
                    <th mat-header-cell *matHeaderCellDef>Total</th>
                    <td mat-cell *matCellDef="let v">
                      <strong>{{ v.total | currency: 'MXN' : 'symbol-narrow' }}</strong>
                    </td>
                  </ng-container>

                  <tr mat-header-row *matHeaderRowDef="recentSalesCols; sticky: true"></tr>
                  <tr mat-row *matRowDef="let row; columns: recentSalesCols"></tr>
                </table>
              </div>
            }
          </mat-card-content>
        </mat-card>
      </div>
    </div>
  `,
  styles: `
    .header-actions {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
    }

    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 16px;
      margin-block: 16px 24px;
    }

    .kpi-card mat-card-content {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 18px !important;
    }

    .kpi-icon {
      width: 48px;
      height: 48px;
      border-radius: 12px;
      display: grid;
      place-items: center;
      flex-shrink: 0;

      &--primary {
        background: rgba(128, 0, 33, 0.12);
        color: var(--brand-primary);
      }
      &--warn {
        background: var(--status-warn-bg);
        color: var(--status-warn);
      }
      &--ok {
        background: var(--status-ok-bg);
        color: var(--status-ok);
      }
      &--accent {
        background: rgba(0, 128, 255, 0.12);
        color: var(--brand-accent);
      }
    }

    .kpi-label {
      font-size: 0.82rem;
      color: #63575c;
    }

    .kpi-value {
      font-size: 1.5rem;
      font-weight: 600;
      color: #21181b;
    }

    .dashboard-panels {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(380px, 1fr));
      gap: 20px;
    }

    .panel-card {
      padding-block-end: 8px;
    }

    .panel-card .table-wrapper {
      margin-block-start: 12px;
      table {
        min-width: 340px;
      }
    }

    .cell-sub {
      font-size: 0.78rem;
      color: #6e6166;
    }
  `,
})
export class DashboardComponent implements OnInit {
  private readonly productoService = inject(ProductoService);
  private readonly ventaService = inject(VentaService);
  private readonly clienteService = inject(ClienteService);
  private readonly notify = inject(NotifyService);

  readonly loading = signal(false);
  readonly productos = signal<ProductoResponse[]>([]);
  readonly stockBajo = signal<ProductoResponse[]>([]);
  readonly ventas = signal<VentaResponse[]>([]);
  readonly clientes = signal<ClienteResponse[]>([]);

  readonly totalIngresos = computed(() =>
    this.ventas().reduce((acc, v) => acc + Number(v.total || 0), 0)
  );
  readonly ultimasVentas = computed(() => this.ventas().slice(0, 6));

  readonly lowStockCols = ['nombre', 'stock', 'acciones'];
  readonly recentSalesCols = ['folio', 'cliente', 'total'];

  ngOnInit(): void {
    this.cargarDatos();
  }

  cargarDatos(): void {
    this.loading.set(true);
    forkJoin({
      productos: this.productoService.listar(),
      stockBajo: this.productoService.listar({ soloStockBajo: true }),
      ventas: this.ventaService.listar(),
      clientes: this.clienteService.listar(),
    }).subscribe({
      next: ({ productos, stockBajo, ventas, clientes }) => {
        this.productos.set(productos);
        this.stockBajo.set(stockBajo);
        this.ventas.set(ventas);
        this.clientes.set(clientes);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  entradaRapida(producto: ProductoResponse, delta: number): void {
    this.productoService.ajustarStock(producto.idProducto, delta).subscribe({
      next: (actualizado) => {
        this.notify.success(
          `Stock de "${actualizado.nombre}" actualizado a ${actualizado.stockActual} unidades.`
        );
        this.cargarDatos();
      },
    });
  }
}
