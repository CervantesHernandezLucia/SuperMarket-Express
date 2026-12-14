import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ClienteResponse } from '../../core/models/api.models';
import { ClienteService } from '../../core/services/cliente.service';
import { NotifyService } from '../../core/services/notify.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { ClienteDialogComponent } from './cliente-dialog.component';

@Component({
  selector: 'app-clientes',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatDialogModule,
    MatProgressBarModule,
    MatTooltipModule,
  ],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div>
          <h1>
            <mat-icon aria-hidden="true">groups</mat-icon>
            Clientes
          </h1>
          <p class="page-subtitle">Padrón de clientes y envío de tickets digitales.</p>
        </div>
        <button mat-flat-button color="primary" type="button" (click)="abrirFormulario()">
          <mat-icon>person_add</mat-icon>
          Nuevo cliente
        </button>
      </div>

      <search class="filter-bar">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>Buscar cliente</mat-label>
          <mat-icon matPrefix aria-hidden="true">search</mat-icon>
          <input
            matInput
            type="search"
            [ngModel]="busqueda()"
            (ngModelChange)="busqueda.set($event)"
            placeholder="RFC/CURP, nombre o correo..."
          />
        </mat-form-field>

        <button mat-stroked-button type="button" (click)="cargar()">
          <mat-icon>refresh</mat-icon>
          Recargar
        </button>
      </search>

      @if (loading()) {
        <mat-progress-bar mode="indeterminate" aria-label="Cargando clientes"></mat-progress-bar>
      }

      <div tabindex="0" role="region" aria-label="Listado de clientes" class="table-wrapper">
        @if (filtrados().length === 0 && !loading()) {
          <div class="empty-state">
            <mat-icon aria-hidden="true">groups</mat-icon>
            <p>No se encontraron clientes registrados.</p>
          </div>
        } @else {
          <table mat-table [dataSource]="filtrados()">
            <ng-container matColumnDef="rfcOCurp">
              <th mat-header-cell *matHeaderCellDef>RFC / CURP</th>
              <td mat-cell *matCellDef="let c"><code>{{ c.rfcOCurp }}</code></td>
            </ng-container>

            <ng-container matColumnDef="nombre">
              <th mat-header-cell *matHeaderCellDef>Nombre completo</th>
              <td mat-cell *matCellDef="let c">
                <strong>{{ nombreCompleto(c) }}</strong>
              </td>
            </ng-container>

            <ng-container matColumnDef="telefono">
              <th mat-header-cell *matHeaderCellDef>Teléfono</th>
              <td mat-cell *matCellDef="let c">{{ c.telefono || '—' }}</td>
            </ng-container>

            <ng-container matColumnDef="email">
              <th mat-header-cell *matHeaderCellDef>Correo electrónico</th>
              <td mat-cell *matCellDef="let c">{{ c.email || '—' }}</td>
            </ng-container>

            <ng-container matColumnDef="acciones">
              <th mat-header-cell *matHeaderCellDef>Acciones</th>
              <td mat-cell *matCellDef="let c">
                <a
                  mat-icon-button
                  routerLink="/ventas"
                  [queryParams]="{ idCliente: c.idCliente }"
                  matTooltip="Ver historial de compras"
                  [attr.aria-label]="'Ver ventas de ' + nombreCompleto(c)"
                >
                  <mat-icon>receipt_long</mat-icon>
                </a>
                <button
                  mat-icon-button
                  type="button"
                  (click)="abrirFormulario(c)"
                  matTooltip="Editar cliente"
                  [attr.aria-label]="'Editar cliente ' + nombreCompleto(c)"
                >
                  <mat-icon>edit</mat-icon>
                </button>
                <button
                  mat-icon-button
                  type="button"
                  color="warn"
                  (click)="confirmarEliminar(c)"
                  matTooltip="Eliminar cliente"
                  [attr.aria-label]="'Eliminar cliente ' + nombreCompleto(c)"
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
})
export class ClientesComponent implements OnInit {
  private readonly service = inject(ClienteService);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(NotifyService);

  readonly loading = signal(false);
  readonly busqueda = signal('');
  readonly clientes = signal<ClienteResponse[]>([]);
  readonly displayedColumns = ['rfcOCurp', 'nombre', 'telefono', 'email', 'acciones'];

  readonly filtrados = computed(() => {
    const q = this.busqueda().trim().toLowerCase();
    if (!q) return this.clientes();
    return this.clientes().filter(
      (c) =>
        c.rfcOCurp.toLowerCase().includes(q) ||
        this.nombreCompleto(c).toLowerCase().includes(q) ||
        (c.email ?? '').toLowerCase().includes(q)
    );
  });

  ngOnInit(): void {
    this.cargar();
  }

  nombreCompleto(c: ClienteResponse): string {
    return [c.nombre, c.apellidoPaterno, c.apellidoMaterno].filter(Boolean).join(' ');
  }

  cargar(): void {
    this.loading.set(true);
    this.service.listar().subscribe({
      next: (list) => {
        this.clientes.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  abrirFormulario(cliente?: ClienteResponse): void {
    const ref = this.dialog.open(ClienteDialogComponent, {
      data: cliente ?? null,
    });
    ref.afterClosed().subscribe((result) => {
      if (result) this.cargar();
    });
  }

  confirmarEliminar(cliente: ClienteResponse): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Eliminar cliente',
        message: `¿Deseas eliminar a "${this.nombreCompleto(cliente)}"? Si tiene ventas registradas, la eliminación será rechazada.`,
        confirmLabel: 'Eliminar',
        warn: true,
      },
    });
    ref.afterClosed().subscribe((ok) => {
      if (!ok) return;
      this.service.eliminar(cliente.idCliente).subscribe({
        next: () => {
          this.notify.success(`Cliente "${this.nombreCompleto(cliente)}" eliminado.`);
          this.cargar();
        },
      });
    });
  }
}
