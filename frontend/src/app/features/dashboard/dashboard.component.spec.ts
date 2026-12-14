import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { DashboardComponent } from './dashboard.component';
import { ProductoService } from '../../core/services/producto.service';
import { VentaService } from '../../core/services/venta.service';
import { ClienteService } from '../../core/services/cliente.service';
import { NotifyService } from '../../core/services/notify.service';
import { ProductoResponse, VentaResponse } from '../../core/models/api.models';

describe('DashboardComponent', () => {
  const mockProdLow: ProductoResponse = {
    idProducto: 1,
    codigoBarras: '7501020512341',
    nombre: 'Leche Entera 1L',
    precioUnitario: 26.5,
    stockActual: 5,
    stockMinimo: 20,
    stockBajo: true,
    idCategoria: 1,
    categoriaNombre: 'Lácteos',
    idProveedor: 1,
    proveedorRazonSocial: 'Lala',
  };

  const mockVenta: VentaResponse = {
    idVenta: 1,
    folio: 'V-2026-0001',
    fechaRegistro: '2026-12-13T10:00:00',
    subtotal: 100,
    iva: 16,
    total: 116,
    metodoPago: 'EFECTIVO',
    idCliente: 1,
    clienteNombre: 'Público General',
    clienteEmail: 'ventas@supermarket.com',
    correoEnviado: false,
    detalles: [],
  };

  it('should render KPIs and allow quick stock entry', async () => {
    const productoService = {
      listar: vi.fn((f?: { soloStockBajo?: boolean }) =>
        of(f?.soloStockBajo ? [mockProdLow] : [mockProdLow])
      ),
      ajustarStock: vi.fn(() => of({ ...mockProdLow, stockActual: 15, stockBajo: true })),
    };
    const ventaService = { listar: vi.fn(() => of([mockVenta])) };
    const clienteService = { listar: vi.fn(() => of([{ idCliente: 1 } as never])) };
    const notify = { success: vi.fn(), error: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        provideRouter([]),
        { provide: ProductoService, useValue: productoService },
        { provide: VentaService, useValue: ventaService },
        { provide: ClienteService, useValue: clienteService },
        { provide: NotifyService, useValue: notify },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance.totalIngresos()).toBe(116);
    expect(fixture.nativeElement.textContent).toContain('Leche Entera 1L');
    expect(fixture.nativeElement.textContent).toContain('V-2026-0001');

    fixture.componentInstance.entradaRapida(mockProdLow, 10);
    expect(productoService.ajustarStock).toHaveBeenCalledWith(1, 10);
    expect(notify.success).toHaveBeenCalled();
  });
});
