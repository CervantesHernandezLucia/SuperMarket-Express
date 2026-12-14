import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ProveedorResponse } from '../../core/models/api.models';
import { ProveedorService } from '../../core/services/proveedor.service';
import { NotifyService } from '../../core/services/notify.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { ProveedorDialogComponent } from './proveedor-dialog.component';

@Component({
  selector: 'app-proveedores',
  standalone: true,
  imports: [
    FormsModule,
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
            <mat-icon aria-hidden="true">local_shipping</mat-icon>
            Proveedores
          </h1>
          <p class="page-subtitle">Administración de proveedores mayoristas y datos fiscales.</p>
        </div>
        <button mat-flat-button color="primary" type="button" (click)="abrirFormulario()">
          <mat-icon>add</mat-icon>
          Nuevo proveedor
        </button>
      </div>

      <search class="filter-bar">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>Buscar proveedor</mat-label>
          <mat-icon matPrefix aria-hidden="true">search</mat-icon>
          <input
            matInput
            type="search"
            [ngModel]="busqueda()"
            (ngModelChange)="busqueda.set($event)"
            placeholder="RFC, razón social o correo..."
          />
        </mat-form-field>

        <button mat-stroked-button type="button" (click)="cargar()">
          <mat-icon>refresh</mat-icon>
          Recargar
        </button>
      </search>

      @if (loading()) {
        <mat-progress-bar mode="indeterminate" aria-label="Cargando proveedores"></mat-progress-bar>
      }

      <div tabindex="0" role="region" aria-label="Listado de proveedores" class="table-wrapper">
        @if (filtrados().length === 0 && !loading()) {
          <div class="empty-state">
            <mat-icon aria-hidden="true">local_shipping</mat-icon>
            <p>No se encontraron proveedores registrados.</p>
          </div>
        } @else {
          <table mat-table [dataSource]="filtrados()">
            <ng-container matColumnDef="rfc">
              <th mat-header-cell *matHeaderCellDef>RFC</th>
              <td mat-cell *matCellDef="let p"><code>{{ p.rfc }}</code></td>
            </ng-container>

            <ng-container matColumnDef="razonSocial">
              <th mat-header-cell *matHeaderCellDef>Razón Social</th>
              <td mat-cell *matCellDef="let p"><strong>{{ p.razonSocial }}</strong></td>
            </ng-container>

            <ng-container matColumnDef="contacto">
              <th mat-header-cell *matHeaderCellDef>Contacto</th>
              <td mat-cell *matCellDef="let p">
                <div>{{ p.telefono }}</div>
                <div class="sub-text">{{ p.email }}</div>
              </td>
            </ng-container>

            <ng-container matColumnDef="direccion">
              <th mat-header-cell *matHeaderCellDef>Dirección</th>
              <td mat-cell *matCellDef="let p">{{ p.direccion || '—' }}</td>
            </ng-container>

            <ng-container matColumnDef="acciones">
              <th mat-header-cell *matHeaderCellDef>Acciones</th>
              <td mat-cell *matCellDef="let p">
                <button
                  mat-icon-button
                  type="button"
                  (click)="abrirFormulario(p)"
                  matTooltip="Editar proveedor"
                  [attr.aria-label]="'Editar proveedor ' + p.razonSocial"
                >
                  <mat-icon>edit</mat-icon>
                </button>
                <button
                  mat-icon-button
                  type="button"
                  color="warn"
                  (click)="confirmarEliminar(p)"
                  matTooltip="Eliminar proveedor"
                  [attr.aria-label]="'Eliminar proveedor ' + p.razonSocial"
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
    .sub-text {
      font-size: 0.8rem;
      color: #6b5e63;
    }
  `,
})
export class ProveedoresComponent implements OnInit {
  private readonly service = inject(ProveedorService);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(NotifyService);

  readonly loading = signal(false);
  readonly busqueda = signal('');
  readonly proveedores = signal<ProveedorResponse[]>([]);
  readonly displayedColumns = ['rfc', 'razonSocial', 'contacto', 'direccion', 'acciones'];

  readonly filtrados = computed(() => {
    const q = this.busqueda().trim().toLowerCase();
    if (!q) return this.proveedores();
    return this.proveedores().filter(
      (p) =>
        p.rfc.toLowerCase().includes(q) ||
        p.razonSocial.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q)
    );
  });

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.loading.set(true);
    this.service.listar().subscribe({
      next: (list) => {
        this.proveedores.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  abrirFormulario(proveedor?: ProveedorResponse): void {
    const ref = this.dialog.open(ProveedorDialogComponent, {
      data: proveedor ?? null,
    });
    ref.afterClosed().subscribe((result) => {
      if (result) this.cargar();
    });
  }

  confirmarEliminar(proveedor: ProveedorResponse): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Eliminar proveedor',
        message: `¿Deseas eliminar a "${proveedor.razonSocial}"? Si tiene productos asociados, el servidor devolverá un conflicto (409).`,
        confirmLabel: 'Eliminar',
        warn: true,
      },
    });
    ref.afterClosed().subscribe((ok) => {
      if (!ok) return;
      this.service.eliminar(proveedor.idProveedor).subscribe({
        next: () => {
          this.notify.success(`Proveedor "${proveedor.razonSocial}" eliminado.`);
          this.cargar();
        },
      });
    });
  }
}
