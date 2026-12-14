import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ArchivoResponse, ProductoResponse } from '../../core/models/api.models';
import { ArchivoService } from '../../core/services/archivo.service';
import { ProductoService } from '../../core/services/producto.service';
import { NotifyService } from '../../core/services/notify.service';
import { FileSizePipe } from '../../shared/pipes/file-size.pipe';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';

const MAX_FILE_BYTES = 5 * 1024 * 1024;

@Component({
  selector: 'app-archivos',
  standalone: true,
  imports: [
    DatePipe,
    FormsModule,
    FileSizePipe,
    MatCardModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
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
            <mat-icon aria-hidden="true">folder_open</mat-icon>
            Gestión de Archivos
          </h1>
          <p class="page-subtitle">
            Subida y descarga persistente en PostgreSQL (imágenes de productos, PDFs y comprobantes hasta 5 MB).
          </p>
        </div>
      </div>

      <mat-card class="upload-card">
        <mat-card-content>
          <div class="upload-controls">
            <mat-form-field appearance="outline" subscriptSizing="dynamic" class="product-select">
              <mat-label>Asociar a producto (opcional)</mat-label>
              <mat-select
                [ngModel]="idProductoSubida()"
                (ngModelChange)="idProductoSubida.set($event)"
              >
                <mat-option [value]="null">Sin producto asociado</mat-option>
                @for (p of productos(); track p.idProducto) {
                  <mat-option [value]="p.idProducto">
                    #{{ p.idProducto }} — {{ p.nombre }}
                  </mat-option>
                }
              </mat-select>
            </mat-form-field>

            <label class="file-picker-btn">
              <input
                type="file"
                class="visually-hidden"
                (change)="onFileSelected($event)"
                aria-label="Seleccionar archivo para subir"
              />
              <span mat-stroked-button class="picker-visual">
                <mat-icon aria-hidden="true">attach_file</mat-icon>
                {{ archivoSeleccionado()?.name || 'Seleccionar archivo (máx. 5 MB)' }}
              </span>
            </label>

            <button
              mat-flat-button
              color="primary"
              type="button"
              (click)="subirArchivo()"
              [disabled]="!archivoSeleccionado() || uploading()"
            >
              <mat-icon>cloud_upload</mat-icon>
              {{ uploading() ? 'Subiendo...' : 'Subir archivo' }}
            </button>
          </div>
        </mat-card-content>
      </mat-card>

      <search class="filter-bar">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>Filtrar archivos por producto</mat-label>
          <mat-select [ngModel]="idProductoFiltro()" (ngModelChange)="onFiltroChange($event)">
            <mat-option [value]="null">Todos los archivos</mat-option>
            @for (p of productos(); track p.idProducto) {
              <mat-option [value]="p.idProducto">#{{ p.idProducto }} — {{ p.nombre }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <button mat-stroked-button type="button" (click)="cargarArchivos()">
          <mat-icon>refresh</mat-icon>
          Recargar
        </button>
      </search>

      @if (loading() || uploading()) {
        <mat-progress-bar mode="indeterminate" aria-label="Procesando archivos"></mat-progress-bar>
      }

      <div tabindex="0" role="region" aria-label="Listado de archivos" class="table-wrapper">
        @if (archivos().length === 0 && !loading()) {
          <div class="empty-state">
            <mat-icon aria-hidden="true">folder_open</mat-icon>
            <p>No hay archivos registrados con este filtro.</p>
          </div>
        } @else {
          <table mat-table [dataSource]="archivos()">
            <ng-container matColumnDef="nombre">
              <th mat-header-cell *matHeaderCellDef>Archivo</th>
              <td mat-cell *matCellDef="let a">
                <strong>{{ a.nombreOriginal }}</strong>
                <div class="cell-sub">{{ a.tipoContenido }}</div>
              </td>
            </ng-container>

            <ng-container matColumnDef="tamano">
              <th mat-header-cell *matHeaderCellDef>Tamaño</th>
              <td mat-cell *matCellDef="let a">{{ a.tamanoBytes | fileSize }}</td>
            </ng-container>

            <ng-container matColumnDef="producto">
              <th mat-header-cell *matHeaderCellDef>Producto</th>
              <td mat-cell *matCellDef="let a">
                {{ nombreProducto(a.idProducto) }}
              </td>
            </ng-container>

            <ng-container matColumnDef="fecha">
              <th mat-header-cell *matHeaderCellDef>Subido</th>
              <td mat-cell *matCellDef="let a">
                {{ a.fechaSubida | date: 'dd/MM/yyyy HH:mm' }}
              </td>
            </ng-container>

            <ng-container matColumnDef="acciones">
              <th mat-header-cell *matHeaderCellDef>Acciones</th>
              <td mat-cell *matCellDef="let a">
                <a
                  mat-icon-button
                  [href]="getUrl(a.idArchivo, false)"
                  target="_blank"
                  rel="noopener"
                  matTooltip="Vista previa inline"
                  [attr.aria-label]="'Ver ' + a.nombreOriginal"
                >
                  <mat-icon>open_in_new</mat-icon>
                </a>
                <a
                  mat-icon-button
                  [href]="getUrl(a.idArchivo, true)"
                  matTooltip="Descargar archivo"
                  [attr.aria-label]="'Descargar ' + a.nombreOriginal"
                >
                  <mat-icon>download</mat-icon>
                </a>
                <button
                  mat-icon-button
                  type="button"
                  color="warn"
                  (click)="confirmarEliminar(a)"
                  matTooltip="Eliminar archivo"
                  [attr.aria-label]="'Eliminar ' + a.nombreOriginal"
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
    .upload-card {
      margin-block-end: 16px;
    }
    .upload-controls {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px;
    }
    .product-select {
      min-width: 240px;
      flex: 1 1 240px;
    }
    .file-picker-btn {
      cursor: pointer;
    }
    .picker-visual {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 8px 14px;
      border: 1px dashed var(--brand-primary);
      border-radius: 8px;
      color: var(--brand-primary);
      font-weight: 500;
      min-height: 44px;
    }
    .cell-sub {
      font-size: 0.78rem;
      color: #6b5e63;
    }
  `,
})
export class ArchivosComponent implements OnInit {
  private readonly archivoService = inject(ArchivoService);
  private readonly productoService = inject(ProductoService);
  private readonly route = inject(ActivatedRoute);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(NotifyService);

  readonly loading = signal(false);
  readonly uploading = signal(false);
  readonly archivos = signal<ArchivoResponse[]>([]);
  readonly productos = signal<ProductoResponse[]>([]);
  readonly idProductoFiltro = signal<number | null>(null);
  readonly idProductoSubida = signal<number | null>(null);
  readonly archivoSeleccionado = signal<File | null>(null);

  readonly displayedColumns = ['nombre', 'tamano', 'producto', 'fecha', 'acciones'];

  ngOnInit(): void {
    const paramProd = this.route.snapshot.queryParamMap.get('idProducto');
    if (paramProd && !Number.isNaN(Number(paramProd))) {
      const id = Number(paramProd);
      this.idProductoFiltro.set(id);
      this.idProductoSubida.set(id);
    }

    this.loading.set(true);
    forkJoin({
      archivos: this.archivoService.listar(this.idProductoFiltro()),
      productos: this.productoService.listar(),
    }).subscribe({
      next: ({ archivos, productos }) => {
        this.archivos.set(archivos);
        this.productos.set(productos);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  cargarArchivos(): void {
    this.loading.set(true);
    this.archivoService.listar(this.idProductoFiltro()).subscribe({
      next: (list) => {
        this.archivos.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  onFiltroChange(id: number | null): void {
    this.idProductoFiltro.set(id);
    this.cargarArchivos();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    if (!file) {
      this.archivoSeleccionado.set(null);
      return;
    }
    if (file.size === 0) {
      this.notify.error('El archivo seleccionado está vacío.');
      this.archivoSeleccionado.set(null);
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      this.notify.error('El archivo excede el límite máximo de 5 MB.');
      this.archivoSeleccionado.set(null);
      return;
    }
    this.archivoSeleccionado.set(file);
  }

  subirArchivo(): void {
    const file = this.archivoSeleccionado();
    if (!file) return;
    this.uploading.set(true);
    this.archivoService.subir(file, this.idProductoSubida()).subscribe({
      next: (res) => {
        this.notify.success(`Archivo "${res.nombreOriginal}" almacenado correctamente.`);
        this.archivoSeleccionado.set(null);
        this.uploading.set(false);
        this.cargarArchivos();
      },
      error: () => this.uploading.set(false),
    });
  }

  getUrl(id: number, attachment: boolean): string {
    return this.archivoService.getDownloadUrl(id, attachment);
  }

  nombreProducto(idProducto: number | null): string {
    if (idProducto == null) return 'General';
    const match = this.productos().find((p) => p.idProducto === idProducto);
    return match ? `#${match.idProducto} · ${match.nombre}` : `Producto #${idProducto}`;
  }

  confirmarEliminar(archivo: ArchivoResponse): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Eliminar archivo',
        message: `¿Deseas eliminar permanentemente "${archivo.nombreOriginal}"?`,
        confirmLabel: 'Eliminar',
        warn: true,
      },
    });
    ref.afterClosed().subscribe((ok) => {
      if (!ok) return;
      this.archivoService.eliminar(archivo.idArchivo).subscribe({
        next: () => {
          this.notify.success(`Archivo "${archivo.nombreOriginal}" eliminado.`);
          this.cargarArchivos();
        },
      });
    });
  }
}
