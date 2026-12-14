import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatRadioModule } from '@angular/material/radio';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import {
  ClienteResponse,
  METODOS_PAGO,
  MetodoPago,
  ProductoResponse,
  VentaCreateRequest,
  VentaResponse,
} from '../../core/models/api.models';
import { ProductoService } from '../../core/services/producto.service';
import { ClienteService } from '../../core/services/cliente.service';
import { VentaService } from '../../core/services/venta.service';
import { NotifyService } from '../../core/services/notify.service';

export interface CartItem {
  producto: ProductoResponse;
  cantidad: number;
}

@Component({
  selector: 'app-pos',
  standalone: true,
  imports: [
    CurrencyPipe,
    DatePipe,
    FormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatRadioModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatDividerModule,
    MatProgressBarModule,
  ],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div>
          <h1>
            <mat-icon aria-hidden="true">point_of_sale</mat-icon>
            Punto de Venta (POS)
          </h1>
          <p class="page-subtitle">
            Escanea códigos de barras, arma el carrito, calcula IVA (16%) y envía el ticket por correo.
          </p>
        </div>
      </div>

      @if (loading()) {
        <mat-progress-bar mode="indeterminate" aria-label="Cargando catálogo y clientes"></mat-progress-bar>
      }

      <div class="pos-grid">
        <!-- Left column: Scanner + Catalog -->
        <div class="pos-catalog">
          <mat-card class="scanner-card">
            <mat-card-content>
              <search>
                <form class="scanner-form" (ngSubmit)="escanearCodigo()">
                  <mat-form-field appearance="outline" subscriptSizing="dynamic" class="scanner-input">
                    <mat-label>Escanear o escribir código de barras</mat-label>
                    <mat-icon matPrefix aria-hidden="true">qr_code_scanner</mat-icon>
                    <input
                      matInput
                      name="barcode"
                      [ngModel]="barcode()"
                      (ngModelChange)="barcode.set($event)"
                      autocorrect="off"
                      spellcheck="false"
                      placeholder="Ej. 7501020512341"
                    />
                  </mat-form-field>
                  <button mat-flat-button color="primary" type="submit">
                    <mat-icon>add_shopping_cart</mat-icon>
                    Agregar
                  </button>
                </form>
              </search>
            </mat-card-content>
          </mat-card>

          <mat-card>
            <mat-card-header>
              <mat-card-title>Catálogo rápido</mat-card-title>
              <mat-card-subtitle>Haz clic en un producto disponible para añadirlo al carrito</mat-card-subtitle>
            </mat-card-header>
            <mat-card-content>
              <mat-form-field appearance="outline" class="full-width" subscriptSizing="dynamic">
                <mat-label>Filtrar productos</mat-label>
                <mat-icon matPrefix aria-hidden="true">search</mat-icon>
                <input
                  matInput
                  type="search"
                  [ngModel]="filtroCatalogo()"
                  (ngModelChange)="filtroCatalogo.set($event)"
                />
              </mat-form-field>

              <div class="product-tiles">
                @for (p of catalogoFiltrado(); track p.idProducto) {
                  <button
                    type="button"
                    class="product-tile"
                    [disabled]="p.stockActual <= 0"
                    (click)="agregarAlCarrito(p)"
                  >
                    <div class="tile-top">
                      <span class="tile-name">{{ p.nombre }}</span>
                      <span class="tile-price">{{ p.precioUnitario | currency: 'MXN' : 'symbol-narrow' }}</span>
                    </div>
                    <div class="tile-bottom">
                      <code>{{ p.codigoBarras }}</code>
                      <span
                        class="status-badge"
                        [class.status-badge--danger]="p.stockActual <= 0 || p.stockBajo"
                        [class.status-badge--ok]="p.stockActual > 0 && !p.stockBajo"
                      >
                        Stock: {{ p.stockActual }}
                      </span>
                    </div>
                  </button>
                }
              </div>
            </mat-card-content>
          </mat-card>
        </div>

        <!-- Right column: Cart + Checkout -->
        <div class="pos-checkout">
          <mat-card>
            <mat-card-header>
              <mat-card-title>Carrito de Venta</mat-card-title>
              <mat-card-subtitle>{{ totalArticulos() }} artículo(s) en la operación</mat-card-subtitle>
            </mat-card-header>

            <mat-card-content>
              <mat-form-field appearance="outline" class="full-width">
                <mat-label>Cliente</mat-label>
                <mat-select [ngModel]="idCliente()" (ngModelChange)="idCliente.set($event)" required>
                  @for (c of clientes(); track c.idCliente) {
                    <mat-option [value]="c.idCliente">
                      {{ c.nombre }} {{ c.apellidoPaterno }} ({{ c.rfcOCurp }})
                    </mat-option>
                  }
                </mat-select>
              </mat-form-field>

              <fieldset class="payment-fieldset">
                <legend>Método de pago</legend>
                <mat-radio-group
                  class="payment-radios"
                  [ngModel]="metodoPago()"
                  (ngModelChange)="metodoPago.set($event)"
                  aria-label="Método de pago"
                >
                  @for (m of metodosPago; track m.value) {
                    <mat-radio-button [value]="m.value" color="primary">
                      {{ m.label }}
                    </mat-radio-button>
                  }
                </mat-radio-group>
              </fieldset>

              @if (cart().length === 0) {
                <div class="empty-state">
                  <mat-icon aria-hidden="true">shopping_cart</mat-icon>
                  <p>Agrega productos desde el escáner o el catálogo rápido.</p>
                </div>
              } @else {
                <div class="cart-list" role="region" aria-label="Partidas en el carrito">
                  @for (item of cart(); track item.producto.idProducto) {
                    <div class="cart-row">
                      <div class="cart-info">
                        <strong>{{ item.producto.nombre }}</strong>
                        <div class="cart-sub">
                          {{ item.producto.precioUnitario | currency: 'MXN' : 'symbol-narrow' }} c/u ·
                          Disp: {{ item.producto.stockActual }}
                        </div>
                      </div>

                      <div class="qty-controls">
                        <button
                          mat-icon-button
                          type="button"
                          (click)="cambiarCantidad(item.producto.idProducto, -1)"
                          [attr.aria-label]="'Disminuir cantidad de ' + item.producto.nombre"
                        >
                          <mat-icon>remove</mat-icon>
                        </button>
                        <span class="qty-num">{{ item.cantidad }}</span>
                        <button
                          mat-icon-button
                          type="button"
                          (click)="cambiarCantidad(item.producto.idProducto, 1)"
                          [disabled]="item.cantidad >= item.producto.stockActual"
                          [attr.aria-label]="'Aumentar cantidad de ' + item.producto.nombre"
                        >
                          <mat-icon>add</mat-icon>
                        </button>
                      </div>

                      <div class="cart-importe">
                        {{ item.producto.precioUnitario * item.cantidad | currency: 'MXN' : 'symbol-narrow' }}
                      </div>

                      <button
                        mat-icon-button
                        type="button"
                        color="warn"
                        (click)="quitarDelCarrito(item.producto.idProducto)"
                        [attr.aria-label]="'Quitar ' + item.producto.nombre"
                      >
                        <mat-icon>close</mat-icon>
                      </button>
                    </div>
                  }
                </div>
              }

              <mat-divider class="totals-divider"></mat-divider>

              <div class="totals-box">
                <div class="total-line">
                  <span>Subtotal</span>
                  <span>{{ subtotal() | currency: 'MXN' : 'symbol-narrow' }}</span>
                </div>
                <div class="total-line">
                  <span>IVA (16%)</span>
                  <span>{{ iva() | currency: 'MXN' : 'symbol-narrow' }}</span>
                </div>
                <div class="total-line total-line--grand">
                  <span>Total</span>
                  <span>{{ total() | currency: 'MXN' : 'symbol-narrow' }}</span>
                </div>
              </div>

              <div class="checkout-actions">
                <button
                  mat-stroked-button
                  type="button"
                  (click)="limpiarCarrito()"
                  [disabled]="cart().length === 0 || submitting()"
                >
                  Vaciar
                </button>
                <button
                  mat-flat-button
                  color="primary"
                  type="button"
                  class="pay-btn"
                  (click)="registrarVenta()"
                  [disabled]="submitting()"
                >
                  <mat-icon>check_circle</mat-icon>
                  {{
                    submitting()
                      ? 'Procesando venta...'
                      : 'Registrar venta — ' + (total() | currency: 'MXN' : 'symbol-narrow')
                  }}
                </button>
              </div>
            </mat-card-content>
          </mat-card>

          @if (ultimaVenta(); as venta) {
            <mat-card class="ticket-card" role="status" aria-live="polite">
              <mat-card-header>
                <mat-icon mat-card-avatar class="ticket-ok-icon">receipt_long</mat-icon>
                <mat-card-title>Venta registrada: {{ venta.folio }}</mat-card-title>
                <mat-card-subtitle>
                  {{ venta.fechaRegistro | date: 'dd/MM/yyyy HH:mm:ss' }} · {{ venta.metodoPago }}
                </mat-card-subtitle>
              </mat-card-header>
              <mat-card-content>
                <p class="ticket-meta">
                  <strong>Cliente:</strong> {{ venta.clienteNombre }}<br />
                  <strong>Total cobrado:</strong>
                  {{ venta.total | currency: 'MXN' : 'symbol-narrow' }}
                </p>
                <span
                  class="status-badge"
                  [class.status-badge--ok]="venta.correoEnviado"
                  [class.status-badge--warn]="!venta.correoEnviado"
                >
                  <mat-icon aria-hidden="true">
                    {{ venta.correoEnviado ? 'mark_email_read' : 'mail_outline' }}
                  </mat-icon>
                  {{
                    venta.correoEnviado
                      ? 'Ticket enviado a ' + venta.clienteEmail
                      : 'Ticket guardado (sin envío de correo)'
                  }}
                </span>
              </mat-card-content>
            </mat-card>
          }
        </div>
      </div>
    </div>
  `,
  styles: `
    .pos-grid {
      display: grid;
      grid-template-columns: minmax(320px, 1.25fr) minmax(320px, 1fr);
      gap: 20px;
      align-items: start;
    }

    @media (max-width: 960px) {
      .pos-grid {
        grid-template-columns: 1fr;
      }
    }

    .pos-catalog,
    .pos-checkout {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .scanner-form {
      display: flex;
      gap: 10px;
      align-items: center;
      flex-wrap: wrap;
    }

    .scanner-input {
      flex: 1 1 240px;
    }

    .full-width {
      width: 100%;
    }

    .product-tiles {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
      gap: 10px;
      margin-block-start: 12px;
      max-height: 460px;
      overflow-y: auto;
      padding: 2px;
    }

    .product-tile {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 12px;
      border-radius: 10px;
      border: 1px solid var(--border-subtle);
      background: #fff;
      text-align: left;
      cursor: pointer;
      font: inherit;
      transition: border-color 0.15s, background-color 0.15s;

      &:hover:not(:disabled) {
        border-color: var(--brand-primary);
        background: #fdf7f9;
      }

      &:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }
    }

    .tile-top {
      display: flex;
      justify-content: space-between;
      gap: 8px;
    }

    .tile-name {
      font-weight: 500;
      font-size: 0.9rem;
    }

    .tile-price {
      font-weight: 600;
      color: var(--brand-primary);
      white-space: nowrap;
    }

    .tile-bottom {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 0.78rem;
      color: #6b5e63;
    }

    .payment-fieldset {
      border: 1px solid var(--border-subtle);
      border-radius: 10px;
      padding: 10px 14px 12px;
      margin: 0 0 14px;

      legend {
        padding: 0 6px;
        font-size: 0.82rem;
        font-weight: 500;
        color: #55484d;
      }
    }

    .payment-radios {
      display: flex;
      flex-wrap: wrap;
      gap: 14px;
    }

    .cart-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      max-height: 300px;
      overflow-y: auto;
    }

    .cart-row {
      display: grid;
      grid-template-columns: 1fr auto auto auto;
      align-items: center;
      gap: 8px;
      padding: 8px 10px;
      background: #faf7f9;
      border-radius: 8px;
    }

    .cart-sub {
      font-size: 0.78rem;
      color: #6b5e63;
    }

    .qty-controls {
      display: inline-flex;
      align-items: center;
      gap: 2px;
    }

    .qty-num {
      min-width: 24px;
      text-align: center;
      font-weight: 600;
    }

    .cart-importe {
      font-weight: 600;
      min-width: 72px;
      text-align: right;
    }

    .totals-divider {
      margin-block: 14px;
    }

    .totals-box {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin-block-end: 16px;
    }

    .total-line {
      display: flex;
      justify-content: space-between;
      font-size: 0.95rem;

      &--grand {
        font-size: 1.2rem;
        font-weight: 700;
        color: var(--brand-primary);
        padding-block-start: 4px;
      }
    }

    .checkout-actions {
      display: flex;
      gap: 10px;
      justify-content: flex-end;
      flex-wrap: wrap;
    }

    .pay-btn {
      flex: 1 1 200px;
    }

    .ticket-card {
      border-inline-start: 4px solid var(--status-ok);
    }

    .ticket-ok-icon {
      color: var(--status-ok);
    }

    .ticket-meta {
      margin: 0 0 10px;
      line-height: 1.6;
    }
  `,
})
export class PosComponent implements OnInit {
  private readonly productoService = inject(ProductoService);
  private readonly clienteService = inject(ClienteService);
  private readonly ventaService = inject(VentaService);
  private readonly notify = inject(NotifyService);

  readonly metodosPago = METODOS_PAGO;
  readonly loading = signal(false);
  readonly submitting = signal(false);

  readonly productos = signal<ProductoResponse[]>([]);
  readonly clientes = signal<ClienteResponse[]>([]);
  readonly cart = signal<CartItem[]>([]);
  readonly ultimaVenta = signal<VentaResponse | null>(null);

  readonly barcode = signal('');
  readonly filtroCatalogo = signal('');
  readonly idCliente = signal<number | null>(null);
  readonly metodoPago = signal<MetodoPago>('EFECTIVO');

  readonly catalogoFiltrado = computed(() => {
    const q = this.filtroCatalogo().trim().toLowerCase();
    if (!q) return this.productos();
    return this.productos().filter(
      (p) => p.nombre.toLowerCase().includes(q) || p.codigoBarras.toLowerCase().includes(q)
    );
  });

  readonly totalArticulos = computed(() =>
    this.cart().reduce((sum, item) => sum + item.cantidad, 0)
  );

  readonly subtotal = computed(() =>
    Number(
      this.cart()
        .reduce((sum, item) => sum + item.producto.precioUnitario * item.cantidad, 0)
        .toFixed(2)
    )
  );

  readonly iva = computed(() => Number((this.subtotal() * 0.16).toFixed(2)));
  readonly total = computed(() => Number((this.subtotal() + this.iva()).toFixed(2)));

  ngOnInit(): void {
    this.cargarDatos();
  }

  cargarDatos(): void {
    this.loading.set(true);
    forkJoin({
      productos: this.productoService.listar(),
      clientes: this.clienteService.listar(),
    }).subscribe({
      next: ({ productos, clientes }) => {
        this.productos.set(productos);
        this.clientes.set(clientes);
        if (this.idCliente() == null && clientes.length > 0) {
          this.idCliente.set(clientes[0].idCliente);
        }
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  escanearCodigo(): void {
    const code = this.barcode().trim();
    if (!code) return;
    this.productoService.buscarPorCodigo(code).subscribe({
      next: (prod) => {
        this.agregarAlCarrito(prod);
        this.barcode.set('');
      },
    });
  }

  agregarAlCarrito(producto: ProductoResponse): void {
    if (producto.stockActual <= 0) {
      this.notify.error(`"${producto.nombre}" no tiene existencias disponibles.`);
      return;
    }
    const items = [...this.cart()];
    const idx = items.findIndex((i) => i.producto.idProducto === producto.idProducto);
    if (idx >= 0) {
      if (items[idx].cantidad >= producto.stockActual) {
        this.notify.error(`Stock máximo disponible alcanzado para "${producto.nombre}".`);
        return;
      }
      items[idx] = { ...items[idx], cantidad: items[idx].cantidad + 1 };
    } else {
      items.push({ producto, cantidad: 1 });
    }
    this.cart.set(items);
  }

  cambiarCantidad(idProducto: number, delta: number): void {
    const items = [...this.cart()];
    const idx = items.findIndex((i) => i.producto.idProducto === idProducto);
    if (idx < 0) return;

    const nuevaCantidad = items[idx].cantidad + delta;
    if (nuevaCantidad <= 0) {
      items.splice(idx, 1);
    } else if (nuevaCantidad <= items[idx].producto.stockActual) {
      items[idx] = { ...items[idx], cantidad: nuevaCantidad };
    }
    this.cart.set(items);
  }

  quitarDelCarrito(idProducto: number): void {
    this.cart.set(this.cart().filter((i) => i.producto.idProducto !== idProducto));
  }

  limpiarCarrito(): void {
    this.cart.set([]);
  }

  registrarVenta(): void {
    if (this.idCliente() == null) {
      this.notify.error('Selecciona un cliente antes de registrar la venta.');
      return;
    }
    if (this.cart().length === 0) {
      this.notify.error('Agrega al menos un producto al carrito.');
      return;
    }

    const payload: VentaCreateRequest = {
      idCliente: this.idCliente()!,
      metodoPago: this.metodoPago(),
      detalles: this.cart().map((i) => ({
        idProducto: i.producto.idProducto,
        cantidad: i.cantidad,
      })),
    };

    this.submitting.set(true);
    this.ventaService.crear(payload).subscribe({
      next: (venta) => {
        this.ultimaVenta.set(venta);
        this.cart.set([]);
        this.submitting.set(false);
        this.notify.success(`Venta ${venta.folio} registrada correctamente.`);
        this.cargarDatos();
      },
      error: () => this.submitting.set(false),
    });
  }
}
