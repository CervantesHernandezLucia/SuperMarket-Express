import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ClienteResponse, VentaResponse } from '../../core/models/api.models';
import { VentaService } from '../../core/services/venta.service';
import { ClienteService } from '../../core/services/cliente.service';
import { NotifyService } from '../../core/services/notify.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { VentaDetalleDialogComponent } from './venta-detalle-dialog.component';

@Component({
  selector: 'app-ventas',
  standalone: true,
  imports: [
    CurrencyPipe,
    DatePipe,
    FormsModule,
    RouterLink,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDialogModule,
    MatProgressBarModule,
    MatTooltipModule,
  ],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div>
          <h1>
            <mat-icon aria-hidden="true">receipt_long</mat-icon>
            Historial de Ventas
          </h1>
          <p class="page-subtitle">Consulta de tickets por cliente o folio y detalle de partidas.</p>
        </div>
        <a mat-flat-button color="primary" routerLink="/pos">
          <mat-icon>point_of_sale</mat-icon>
          Nueva venta
        </a>
      </div>

      <search class="filter-bar">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>Filtrar por cliente</mat-label>
          <mat-select [ngModel]="idCliente()" (ngModelChange)="onClienteChange($event)">
            <mat-option [value]="null">Todos los clientes</mat-option>
            @for (c of clientes(); track c.idCliente) {
              <mat-option [value]="c.idCliente">
                {{ c.nombre }} {{ c.apellidoPaterno }} ({{ c.rfcOCurp }})
              </mat-option>
            }
          </mat-select>
        </mat-form-field>

        <form class="folio-form" (ngSubmit)="buscarPorFolio()">
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>Buscar por folio exacto</mat-label>
            <input
              matInput
              name="folio"
              [ngModel]="folioBusqueda()"
              (ngModelChange)="folioBusqueda.set($event)"
              autocorrect="off"
              spellcheck="false"
              placeholder="Ej. V-2026-0001"
            />
          </mat-form-field>
          <button mat-stroked-button type="submit">
            <mat-icon>search</mat-icon>
            Buscar folio
          </button>
        </form>

        <button mat-stroked-button type="button" (click)="limpiarFiltros()">
          <mat-icon>refresh</mat-icon>
          Ver todas
        </button>
      </search>

      @if (loading()) {
        <mat-progress-bar mode="indeterminate" aria-label="Cargando ventas"></mat-progress-bar>
      }

      <div tabindex="0" role="region" aria-label="Historial de ventas" class="table-wrapper">
        @if (ventas().length === 0 && !loading()) {
          <div class="empty-state">
            <mat-icon aria-hidden="true">receipt_long</mat-icon>
            <p>No se encontraron ventas registradas.</p>
          </div>
        } @else {
          <table mat-table [dataSource]="ventas()">
            <ng-container matColumnDef="folio">
              <th mat-header-cell *matHeaderCellDef>Folio</th>
              <td mat-cell *matCellDef="let v"><strong>{{ v.folio }}</strong></td>
            </ng-container>

            <ng-container matColumnDef="fecha">
              <th mat-header-cell *matHeaderCellDef>Fecha</th>
              <td mat-cell *matCellDef="let v">
                {{ v.fechaRegistro | date: 'dd/MM/yyyy HH:mm' }}
              </td>
            </ng-container>

            <ng-container matColumnDef="cliente">
              <th mat-header-cell *matHeaderCellDef>Cliente</th>
              <td mat-cell *matCellDef="let v">
                <div>{{ v.clienteNombre }}</div>
                <div class="cell-sub">{{ v.clienteEmail || 'Sin correo' }}</div>
              </td>
            </ng-container>

            <ng-container matColumnDef="metodoPago">
              <th mat-header-cell *matHeaderCellDef>Pago</th>
              <td mat-cell *matCellDef="let v">
                <span class="status-badge status-badge--ok">{{ v.metodoPago }}</span>
              </td>
            </ng-container>

            <ng-container matColumnDef="partidas">
              <th mat-header-cell *matHeaderCellDef>Partidas</th>
              <td mat-cell *matCellDef="let v">{{ v.detalles.length }}</td>
            </ng-container>

            <ng-container matColumnDef="total">
              <th mat-header-cell *matHeaderCellDef>Total</th>
              <td mat-cell *matCellDef="let v">
                <strong>{{ v.total | currency: 'MXN' : 'symbol-narrow' }}</strong>
              </td>
            </ng-container>

            <ng-container matColumnDef="acciones">
              <th mat-header-cell *matHeaderCellDef>Acciones</th>
              <td mat-cell *matCellDef="let v">
                <button
                  mat-icon-button
                  type="button"
                  (click)="verDetalle(v)"
                  matTooltip="Ver detalle / ticket"
                  [attr.aria-label]="'Ver detalle de venta ' + v.folio"
                >
                  <mat-icon>visibility</mat-icon>
                </button>
                <button
                  mat-icon-button
                  type="button"
                  color="warn"
                  (click)="confirmarEliminar(v)"
                  matTooltip="Eliminar venta"
                  [attr.aria-label]="'Eliminar venta ' + v.folio"
                >
                  <mat-icon>delete</mat-icon>
                </button>
              </td>
            </ng-container>

            <tr mat-header-row *matHeaderRowDef="displayedColumns; sticky: true"></tr>
            <tr mat-row *matRowDef="let row; columns: displayedColumns"></tr>
          </table>
        }
      </div>
    </div>
  `,
  styles: `
    .folio-form {
      display: flex;
      align-items: center;
      gap: 8px;
      flex: 1 1 280px;
    }
    .cell-sub {
      font-size: 0.78rem;
      color: #6b5e63;
    }
  `,
})
export class VentasComponent implements OnInit {
  private readonly ventaService = inject(VentaService);
  private readonly clienteService = inject(ClienteService);
  private readonly route = inject(ActivatedRoute);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(NotifyService);

  readonly loading = signal(false);
  readonly ventas = signal<VentaResponse[]>([]);
  readonly clientes = signal<ClienteResponse[]>([]);
  readonly idCliente = signal<number | null>(null);
  readonly folioBusqueda = signal('');

  readonly displayedColumns = [
    'folio',
    'fecha',
    'cliente',
    'metodoPago',
    'partidas',
    'total',
    'acciones',
  ];

  ngOnInit(): void {
    const paramCliente = this.route.snapshot.queryParamMap.get('idCliente');
    if (paramCliente && !Number.isNaN(Number(paramCliente))) {
      this.idCliente.set(Number(paramCliente));
    }

    this.loading.set(true);
    forkJoin({
      ventas: this.ventaService.listar(this.idCliente()),
      clientes: this.clienteService.listar(),
    }).subscribe({
      next: ({ ventas, clientes }) => {
        this.ventas.set(ventas);
        this.clientes.set(clientes);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  cargarVentas(): void {
    this.loading.set(true);
    this.ventaService.listar(this.idCliente()).subscribe({
      next: (list) => {
        this.ventas.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  onClienteChange(id: number | null): void {
    this.idCliente.set(id);
    this.folioBusqueda.set('');
    this.cargarVentas();
  }

  buscarPorFolio(): void {
    const folio = this.folioBusqueda().trim();
    if (!folio) {
      this.cargarVentas();
      return;
    }
    this.loading.set(true);
    this.ventaService.buscarPorFolio(folio).subscribe({
      next: (venta) => {
        this.ventas.set([venta]);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  limpiarFiltros(): void {
    this.idCliente.set(null);
    this.folioBusqueda.set('');
    this.cargarVentas();
  }

  verDetalle(venta: VentaResponse): void {
    this.ventaService.obtenerPorId(venta.idVenta).subscribe({
      next: (completa) => {
        this.dialog.open(VentaDetalleDialogComponent, {
          data: completa,
          width: '640px',
          maxWidth: '94vw',
        });
      },
    });
  }

  confirmarEliminar(venta: VentaResponse): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: `Eliminar venta ${venta.folio}`,
        message:
          'Se eliminarán la venta y todas sus partidas en cascada. Atención: el backend no revierte automáticamente el stock descontado.',
        confirmLabel: 'Eliminar venta',
        warn: true,
      },
    });
    ref.afterClosed().subscribe((ok) => {
      if (!ok) return;
      this.ventaService.eliminar(venta.idVenta).subscribe({
        next: () => {
          this.notify.success(`Venta ${venta.folio} eliminada.`);
          this.cargarVentas();
        },
      });
    });
  }
}
