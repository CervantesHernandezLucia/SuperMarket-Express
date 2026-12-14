import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { CategoriaResponse } from '../../core/models/api.models';
import { CategoriaService } from '../../core/services/categoria.service';
import { NotifyService } from '../../core/services/notify.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { CategoriaDialogComponent } from './categoria-dialog.component';

@Component({
  selector: 'app-categorias',
  standalone: true,
  imports: [
    FormsModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSlideToggleModule,
    MatDialogModule,
    MatProgressBarModule,
    MatTooltipModule,
  ],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div>
          <h1>
            <mat-icon aria-hidden="true">category</mat-icon>
            Categorías
          </h1>
          <p class="page-subtitle">Administración del catálogo de categorías de productos.</p>
        </div>
        <button mat-flat-button color="primary" type="button" (click)="abrirFormulario()">
          <mat-icon>add</mat-icon>
          Nueva categoría
        </button>
      </div>

      <search class="filter-bar">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>Buscar categoría</mat-label>
          <mat-icon matPrefix aria-hidden="true">search</mat-icon>
          <input
            matInput
            type="search"
            [ngModel]="busqueda()"
            (ngModelChange)="busqueda.set($event)"
            placeholder="Nombre o descripción..."
          />
        </mat-form-field>

        <mat-slide-toggle
          color="primary"
          [ngModel]="soloActivas()"
          (ngModelChange)="toggleSoloActivas($event)"
        >
          Solo categorías activas
        </mat-slide-toggle>

        <button mat-stroked-button type="button" (click)="cargar()">
          <mat-icon>refresh</mat-icon>
          Recargar
        </button>
      </search>

      @if (loading()) {
        <mat-progress-bar mode="indeterminate" aria-label="Cargando categorías"></mat-progress-bar>
      }

      <div tabindex="0" role="region" aria-label="Listado de categorías" class="table-wrapper">
        @if (filtradas().length === 0 && !loading()) {
          <div class="empty-state">
            <mat-icon aria-hidden="true">category</mat-icon>
            <p>No se encontraron categorías con los criterios actuales.</p>
          </div>
        } @else {
          <table mat-table [dataSource]="filtradas()">
            <ng-container matColumnDef="id">
              <th mat-header-cell *matHeaderCellDef>ID</th>
              <td mat-cell *matCellDef="let c">#{{ c.idCategoria }}</td>
            </ng-container>

            <ng-container matColumnDef="nombre">
              <th mat-header-cell *matHeaderCellDef>Nombre</th>
              <td mat-cell *matCellDef="let c"><strong>{{ c.nombre }}</strong></td>
            </ng-container>

            <ng-container matColumnDef="descripcion">
              <th mat-header-cell *matHeaderCellDef>Descripción</th>
              <td mat-cell *matCellDef="let c">{{ c.descripcion || '—' }}</td>
            </ng-container>

            <ng-container matColumnDef="estado">
              <th mat-header-cell *matHeaderCellDef>Estado</th>
              <td mat-cell *matCellDef="let c">
                <span
                  class="status-badge"
                  [class.status-badge--ok]="c.estado"
                  [class.status-badge--warn]="!c.estado"
                >
                  <mat-icon aria-hidden="true">{{ c.estado ? 'check_circle' : 'pause_circle' }}</mat-icon>
                  {{ c.estado ? 'Activa' : 'Inactiva' }}
                </span>
              </td>
            </ng-container>

            <ng-container matColumnDef="acciones">
              <th mat-header-cell *matHeaderCellDef>Acciones</th>
              <td mat-cell *matCellDef="let c">
                <button
                  mat-icon-button
                  type="button"
                  (click)="abrirFormulario(c)"
                  matTooltip="Editar categoría"
                  [attr.aria-label]="'Editar categoría ' + c.nombre"
                >
                  <mat-icon>edit</mat-icon>
                </button>
                <button
                  mat-icon-button
                  type="button"
                  color="warn"
                  (click)="confirmarEliminar(c)"
                  matTooltip="Eliminar categoría"
                  [attr.aria-label]="'Eliminar categoría ' + c.nombre"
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
export class CategoriasComponent implements OnInit {
  private readonly service = inject(CategoriaService);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(NotifyService);

  readonly loading = signal(false);
  readonly soloActivas = signal(false);
  readonly busqueda = signal('');
  readonly categorias = signal<CategoriaResponse[]>([]);
  readonly displayedColumns = ['id', 'nombre', 'descripcion', 'estado', 'acciones'];

  readonly filtradas = computed(() => {
    const q = this.busqueda().trim().toLowerCase();
    if (!q) return this.categorias();
    return this.categorias().filter(
      (c) =>
        c.nombre.toLowerCase().includes(q) ||
        (c.descripcion ?? '').toLowerCase().includes(q)
    );
  });

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.loading.set(true);
    this.service.listar(this.soloActivas()).subscribe({
      next: (list) => {
        this.categorias.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  toggleSoloActivas(valor: boolean): void {
    this.soloActivas.set(valor);
    this.cargar();
  }

  abrirFormulario(categoria?: CategoriaResponse): void {
    const ref = this.dialog.open(CategoriaDialogComponent, {
      data: categoria ?? null,
    });
    ref.afterClosed().subscribe((result) => {
      if (result) this.cargar();
    });
  }

  confirmarEliminar(categoria: CategoriaResponse): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Eliminar categoría',
        message: `¿Deseas eliminar la categoría "${categoria.nombre}"? Si tiene productos asociados, la operación será rechazada por integridad referencial.`,
        confirmLabel: 'Eliminar',
        warn: true,
      },
    });
    ref.afterClosed().subscribe((ok) => {
      if (!ok) return;
      this.service.eliminar(categoria.idCategoria).subscribe({
        next: () => {
          this.notify.success(`Categoría "${categoria.nombre}" eliminada.`);
          this.cargar();
        },
      });
    });
  }
}
