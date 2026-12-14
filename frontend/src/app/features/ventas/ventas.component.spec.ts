import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';
import { VentasComponent } from './ventas.component';
import { VentaDetalleDialogComponent } from './venta-detalle-dialog.component';
import { VentaService } from '../../core/services/venta.service';
import { ClienteService } from '../../core/services/cliente.service';
import { NotifyService } from '../../core/services/notify.service';
import { VentaResponse } from '../../core/models/api.models';

describe('VentasComponent', () => {
  const venta: VentaResponse = {
    idVenta: 4,
    folio: 'V-2026-0004',
    fechaRegistro: '2026-12-13T12:00:00',
    subtotal: 50,
    iva: 8,
    total: 58,
    metodoPago: 'TRANSFERENCIA',
    idCliente: 2,
    clienteNombre: 'Carlos García',
    clienteEmail: 'carlos@mail.com',
    correoEnviado: false,
    detalles: [],
  };

  it('should read idCliente query param, search by folio, and delete sale', async () => {
    const ventaService = {
      listar: vi.fn(() => of([venta])),
      buscarPorFolio: vi.fn(() => of(venta)),
      obtenerPorId: vi.fn(() => of(venta)),
      eliminar: vi.fn(() => of(void 0)),
    };
    const dialog = { open: vi.fn(() => ({ afterClosed: () => of(true) })) };
    const notify = { success: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [VentasComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap({ idCliente: '2' }) } },
        },
        { provide: VentaService, useValue: ventaService },
        { provide: ClienteService, useValue: { listar: vi.fn(() => of([])) } },
        { provide: NotifyService, useValue: notify },
      ],
    })
      .overrideProvider(MatDialog, { useValue: dialog })
      .compileComponents();

    const fixture = TestBed.createComponent(VentasComponent);
    const cmp = fixture.componentInstance;
    fixture.detectChanges();

    expect(ventaService.listar).toHaveBeenCalledWith(2);
    expect(fixture.nativeElement.textContent).toContain('V-2026-0004');

    cmp.folioBusqueda.set('V-2026-0004');
    cmp.buscarPorFolio();
    expect(ventaService.buscarPorFolio).toHaveBeenCalledWith('V-2026-0004');

    cmp.verDetalle(venta);
    expect(ventaService.obtenerPorId).toHaveBeenCalledWith(4);

    cmp.confirmarEliminar(venta);
    expect(ventaService.eliminar).toHaveBeenCalledWith(4);
  });

  it('should render ticket lines and totals in VentaDetalleDialogComponent', async () => {
    const closeSpy = vi.fn();
    await TestBed.configureTestingModule({
      imports: [VentaDetalleDialogComponent],
      providers: [
        { provide: MatDialogRef, useValue: { close: closeSpy } },
        {
          provide: MAT_DIALOG_DATA,
          useValue: {
            ...venta,
            detalles: [
              {
                idDetalle: 1,
                idProducto: 1,
                productoNombre: 'Pan Blanco',
                cantidad: 2,
                precioUnitario: 25,
                importe: 50,
              },
            ],
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(VentaDetalleDialogComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('V-2026-0004');
    expect(fixture.nativeElement.textContent).toContain('Pan Blanco');
  });
});
