import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import {
  CategoriaResponse,
  ProductoResponse,
  ProveedorResponse,
} from '../../core/models/api.models';
import { ProductoService } from '../../core/services/producto.service';
import { CategoriaService } from '../../core/services/categoria.service';
import { ProveedorService } from '../../core/services/proveedor.service';
import { NotifyService } from '../../core/services/notify.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { ProductoDialogComponent } from './producto-dialog.component';
import { StockDialogComponent } from './stock-dialog.component';

@Component({
  selector: 'app-productos',
  standalone: true,
  imports: [
    CurrencyPipe,
    FormsModule,
    RouterLink,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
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
            <mat-icon aria-hidden="true">inventory_2</mat-icon>
            Productos e Inventario
          </h1>
          <p class="page-subtitle">
            Catálogo de productos, búsqueda por código de barras y control de existencias.
          </p>
        </div>
        <button mat-flat-button color="primary" type="button" (click)="abrirFormulario()">
          <mat-icon>add</mat-icon>
          Nuevo producto
        </button>
      </div>

      <search class="filter-bar">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>Buscar por nombre o código</mat-label>
          <mat-icon matPrefix aria-hidden="true">search</mat-icon>
          <input
            matInput
            type="search"
            [ngModel]="busqueda()"
            (ngModelChange)="busqueda.set($event)"
            placeholder="Filtrar listado..."
          />
        </mat-form-field>

        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>Categoría</mat-label>
          <mat-select [ngModel]="idCategoria()" (ngModelChange)="onCategoriaChange($event)">
            <mat-option [value]="null">Todas las categorías</mat-option>
            @for (c of categorias(); track c.idCategoria) {
              <mat-option [value]="c.idCategoria">{{ c.nombre }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>Proveedor</mat-label>
          <mat-select [ngModel]="idProveedor()" (ngModelChange)="onProveedorChange($event)">
            <mat-option [value]="null">Todos los proveedores</mat-option>
            @for (p of proveedores(); track p.idProveedor) {
              <mat-option [value]="p.idProveedor">{{ p.razonSocial }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-slide-toggle
          color="warn"
          [ngModel]="soloStockBajo()"
          (ngModelChange)="onStockBajoChange($event)"
        >
          Solo stock bajo
        </mat-slide-toggle>

        <form class="barcode-form" (ngSubmit)="buscarCodigoExacto()">
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>Consulta exacta por código</mat-label>
            <input
              matInput
              name="codigoExacto"
              [ngModel]="codigoExacto()"
              (ngModelChange)="codigoExacto.set($event)"
              autocorrect="off"
              spellcheck="false"
              placeholder="Ej. 7501020512341"
            />
          </mat-form-field>
          <button mat-stroked-button type="submit">
            <mat-icon>qr_code_scanner</mat-icon>
            Buscar
          </button>
        </form>
      </search>

      @if (loading()) {
        <mat-progress-bar mode="indeterminate" aria-label="Cargando productos"></mat-progress-bar>
      }

      <div tabindex="0" role="region" aria-label="Catálogo de productos" class="table-wrapper">
        @if (filtrados().length === 0 && !loading()) {
          <div class="empty-state">
            <mat-icon aria-hidden="true">inventory_2</mat-icon>
            <p>No se encontraron productos con los filtros seleccionados.</p>
          </div>
        } @else {
          <table mat-table [dataSource]="filtrados()">
            <ng-container matColumnDef="codigo">
              <th mat-header-cell *matHeaderCellDef>Código</th>
              <td mat-cell *matCellDef="let p"><code>{{ p.codigoBarras }}</code></td>
            </ng-container>

            <ng-container matColumnDef="nombre">
              <th mat-header-cell *matHeaderCellDef>Producto</th>
              <td mat-cell *matCellDef="let p">
                <strong>{{ p.nombre }}</strong>
                <div class="cell-sub">{{ p.categoriaNombre }} · {{ p.proveedorRazonSocial }}</div>
              </td>
            </ng-container>

            <ng-container matColumnDef="precio">
              <th mat-header-cell *matHeaderCellDef>Precio Unit.</th>
              <td mat-cell *matCellDef="let p">
                <strong>{{ p.precioUnitario | currency: 'MXN' : 'symbol-narrow' }}</strong>
              </td>
            </ng-container>

            <ng-container matColumnDef="stock">
              <th mat-header-cell *matHeaderCellDef>Existencia</th>
              <td mat-cell *matCellDef="let p">
                <span
                  class="status-badge"
                  [class.status-badge--danger]="p.stockBajo"
                  [class.status-badge--ok]="!p.stockBajo"
                >
                  <mat-icon aria-hidden="true">
                    {{ p.stockBajo ? 'warning_amber' : 'check_circle' }}
                  </mat-icon>
                  {{ p.stockActual }} (mín. {{ p.stockMinimo }})
                </span>
              </td>
            </ng-container>

            <ng-container matColumnDef="acciones">
              <th mat-header-cell *matHeaderCellDef>Acciones</th>
              <td mat-cell *matCellDef="let p">
                <button
                  mat-icon-button
                  type="button"
                  (click)="abrirAjusteStock(p)"
                  matTooltip="Ajustar stock (entrada/salida)"
                  [attr.aria-label]="'Ajustar stock de ' + p.nombre"
                >
                  <mat-icon>exposure</mat-icon>
                </button>
                <a
                  mat-icon-button
                  routerLink="/archivos"
                  [queryParams]="{ idProducto: p.idProducto }"
                  matTooltip="Ver o subir archivos del producto"
                  [attr.aria-label]="'Archivos de ' + p.nombre"
                >
                  <mat-icon>attach_file</mat-icon>
                </a>
                <button
                  mat-icon-button
                  type="button"
                  (click)="abrirFormulario(p)"
                  matTooltip="Editar producto"
                  [attr.aria-label]="'Editar producto ' + p.nombre"
                >
                  <mat-icon>edit</mat-icon>
                </button>
                <button
                  mat-icon-button
                  type="button"
                  color="warn"
                  (click)="confirmarEliminar(p)"
                  matTooltip="Eliminar producto"
                  [attr.aria-label]="'Eliminar producto ' + p.nombre"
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
    .barcode-form {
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
export class ProductosComponent implements OnInit {
  private readonly productoService = inject(ProductoService);
  private readonly categoriaService = inject(CategoriaService);
  private readonly proveedorService = inject(ProveedorService);
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(NotifyService);

  readonly loading = signal(false);
  readonly productos = signal<ProductoResponse[]>([]);
  readonly categorias = signal<CategoriaResponse[]>([]);
  readonly proveedores = signal<ProveedorResponse[]>([]);

  readonly busqueda = signal('');
  readonly codigoExacto = signal('');
  readonly idCategoria = signal<number | null>(null);
  readonly idProveedor = signal<number | null>(null);
  readonly soloStockBajo = signal(false);

  readonly displayedColumns = ['codigo', 'nombre', 'precio', 'stock', 'acciones'];

  // Combines server result with any secondary filter + text search
  readonly filtrados = computed(() => {
    const q = this.busqueda().trim().toLowerCase();
    const cat = this.idCategoria();
    const prov = this.idProveedor();
    const low = this.soloStockBajo();

    return this.productos().filter((p) => {
      if (low && !p.stockBajo) return false;
      if (cat != null && p.idCategoria !== cat) return false;
      if (prov != null && p.idProveedor !== prov) return false;
      if (!q) return true;
      return (
        p.nombre.toLowerCase().includes(q) ||
        p.codigoBarras.toLowerCase().includes(q) ||
        p.categoriaNombre.toLowerCase().includes(q)
      );
    });
  });

  ngOnInit(): void {
    this.cargarTodo();
  }

  cargarTodo(): void {
    this.loading.set(true);
    forkJoin({
      productos: this.productoService.listar({
        idCategoria: this.idCategoria(),
        idProveedor: this.idProveedor(),
        soloStockBajo: this.soloStockBajo(),
      }),
      categorias: this.categoriaService.listar(false),
      proveedores: this.proveedorService.listar(),
    }).subscribe({
      next: ({ productos, categorias, proveedores }) => {
        this.productos.set(productos);
        this.categorias.set(categorias);
        this.proveedores.set(proveedores);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  cargarProductos(): void {
    this.loading.set(true);
    this.productoService
      .listar({
        idCategoria: this.idCategoria(),
        idProveedor: this.idProveedor(),
        soloStockBajo: this.soloStockBajo(),
      })
      .subscribe({
        next: (list) => {
          this.productos.set(list);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  onCategoriaChange(id: number | null): void {
    this.idCategoria.set(id);
    this.cargarProductos();
  }

  onProveedorChange(id: number | null): void {
    this.idProveedor.set(id);
    this.cargarProductos();
  }

  onStockBajoChange(valor: boolean): void {
    this.soloStockBajo.set(valor);
    this.cargarProductos();
  }

  buscarCodigoExacto(): void {
    const code = this.codigoExacto().trim();
    if (!code) {
      this.cargarProductos();
      return;
    }
    this.loading.set(true);
    this.productoService.buscarPorCodigo(code).subscribe({
      next: (prod) => {
        this.productos.set([prod]);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  abrirFormulario(producto?: ProductoResponse): void {
    const ref = this.dialog.open(ProductoDialogComponent, {
      data: {
        producto: producto ?? null,
        categorias: this.categorias(),
        proveedores: this.proveedores(),
      },
    });
    ref.afterClosed().subscribe((res) => {
      if (res) this.cargarProductos();
    });
  }

  abrirAjusteStock(producto: ProductoResponse): void {
    const ref = this.dialog.open(StockDialogComponent, {
      data: producto,
    });
    ref.afterClosed().subscribe((res) => {
      if (res) this.cargarProductos();
    });
  }

  confirmarEliminar(producto: ProductoResponse): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Eliminar producto',
        message: `¿Deseas eliminar "${producto.nombre}"? Si figura en ventas históricas, el servidor rechazará la operación (409).`,
        confirmLabel: 'Eliminar',
        warn: true,
      },
    });
    ref.afterClosed().subscribe((ok) => {
      if (!ok) return;
      this.productoService.eliminar(producto.idProducto).subscribe({
        next: () => {
          this.notify.success(`Producto "${producto.nombre}" eliminado.`);
          this.cargarProductos();
        },
      });
    });
  }
}
