import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { PosComponent } from './pos.component';
import { ProductoService } from '../../core/services/producto.service';
import { ClienteService } from '../../core/services/cliente.service';
import { VentaService } from '../../core/services/venta.service';
import { NotifyService } from '../../core/services/notify.service';
import { ClienteResponse, ProductoResponse, VentaResponse } from '../../core/models/api.models';

describe('PosComponent', () => {
  const prod: ProductoResponse = {
    idProducto: 1,
    codigoBarras: '75010001',
    nombre: 'Café Molido 500g',
    precioUnitario: 100,
    stockActual: 2,
    stockMinimo: 1,
    stockBajo: false,
    idCategoria: 1,
    categoriaNombre: 'Abarrotes',
    idProveedor: 1,
    proveedorRazonSocial: 'Prov SA',
  };

  const cliente: ClienteResponse = {
    idCliente: 5,
    rfcOCurp: 'XAXX010101000',
    nombre: 'Ana',
    apellidoPaterno: 'Ruiz',
    apellidoMaterno: null,
    telefono: '5500000000',
    email: 'ana@mail.com',
  };

  const createdSale: VentaResponse = {
    idVenta: 10,
    folio: 'V-2026-0010',
    fechaRegistro: '2026-12-13T18:00:00',
    subtotal: 200,
    iva: 32,
    total: 232,
    metodoPago: 'TARJETA',
    idCliente: 5,
    clienteNombre: 'Ana Ruiz',
    clienteEmail: 'ana@mail.com',
    correoEnviado: true,
    detalles: [
      {
        idDetalle: 1,
        idProducto: 1,
        productoNombre: 'Café Molido 500g',
        cantidad: 2,
        precioUnitario: 100,
        importe: 200,
      },
    ],
  };

  it('should compute subtotal, 16% IVA, enforce max stock, and register sale', async () => {
    const productoService = {
      listar: vi.fn(() => of([prod])),
      buscarPorCodigo: vi.fn(() => of(prod)),
    };
    const clienteService = { listar: vi.fn(() => of([cliente])) };
    const ventaService = { crear: vi.fn(() => of(createdSale)) };
    const notify = { success: vi.fn(), error: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [PosComponent],
      providers: [
        { provide: ProductoService, useValue: productoService },
        { provide: ClienteService, useValue: clienteService },
        { provide: VentaService, useValue: ventaService },
        { provide: NotifyService, useValue: notify },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(PosComponent);
    const cmp = fixture.componentInstance;
    fixture.detectChanges();

    // Scan barcode once and add once more (reaches max stock = 2)
    cmp.barcode.set('75010001');
    cmp.escanearCodigo();
    cmp.agregarAlCarrito(prod);
    // Third add must be blocked because stockActual === 2
    cmp.agregarAlCarrito(prod);

    expect(cmp.totalArticulos()).toBe(2);
    expect(cmp.subtotal()).toBe(200);
    expect(cmp.iva()).toBe(32);
    expect(cmp.total()).toBe(232);
    expect(notify.error).toHaveBeenCalled();

    cmp.metodoPago.set('TARJETA');
    cmp.registrarVenta();

    expect(ventaService.crear).toHaveBeenCalledWith({
      idCliente: 5,
      metodoPago: 'TARJETA',
      detalles: [{ idProducto: 1, cantidad: 2 }],
    });
    expect(cmp.cart().length).toBe(0);
    expect(cmp.ultimaVenta()?.folio).toBe('V-2026-0010');

    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('V-2026-0010');
    expect(fixture.nativeElement.textContent).toContain('Ticket enviado a ana@mail.com');
  });
});
