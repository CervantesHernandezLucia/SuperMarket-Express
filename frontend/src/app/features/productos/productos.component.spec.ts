import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';
import { ProductosComponent } from './productos.component';
import { ProductoDialogComponent } from './producto-dialog.component';
import { StockDialogComponent } from './stock-dialog.component';
import { ProductoService } from '../../core/services/producto.service';
import { CategoriaService } from '../../core/services/categoria.service';
import { ProveedorService } from '../../core/services/proveedor.service';
import { NotifyService } from '../../core/services/notify.service';
import { ProductoResponse } from '../../core/models/api.models';

describe('Productos module', () => {
  const mockProd: ProductoResponse = {
    idProducto: 1,
    codigoBarras: '7501020512341',
    nombre: 'Leche Entera 1L',
    precioUnitario: 26.5,
    stockActual: 10,
    stockMinimo: 20,
    stockBajo: true,
    idCategoria: 1,
    categoriaNombre: 'Lácteos',
    idProveedor: 1,
    proveedorRazonSocial: 'Lala',
  };

  it('should list products, apply stockBajo filter, and lookup by exact barcode', async () => {
    const productoService = {
      listar: vi.fn(() => of([mockProd])),
      buscarPorCodigo: vi.fn(() => of(mockProd)),
    };

    await TestBed.configureTestingModule({
      imports: [ProductosComponent],
      providers: [
        provideRouter([]),
        { provide: ProductoService, useValue: productoService },
        { provide: CategoriaService, useValue: { listar: vi.fn(() => of([])) } },
        { provide: ProveedorService, useValue: { listar: vi.fn(() => of([])) } },
        { provide: MatDialog, useValue: { open: vi.fn() } },
        { provide: NotifyService, useValue: { success: vi.fn() } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(ProductosComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Leche Entera 1L');

    fixture.componentInstance.onStockBajoChange(true);
    expect(productoService.listar).toHaveBeenCalledWith(
      expect.objectContaining({ soloStockBajo: true })
    );

    fixture.componentInstance.codigoExacto.set('7501020512341');
    fixture.componentInstance.buscarCodigoExacto();
    expect(productoService.buscarPorCodigo).toHaveBeenCalledWith('7501020512341');
  });

  it('should prevent negative resulting stock and call PATCH /stock in StockDialogComponent', async () => {
    const productoService = {
      ajustarStock: vi.fn(() => of({ ...mockProd, stockActual: 35, stockBajo: false })),
    };
    const closeSpy = vi.fn();

    await TestBed.configureTestingModule({
      imports: [StockDialogComponent],
      providers: [
        { provide: ProductoService, useValue: productoService },
        { provide: MatDialogRef, useValue: { close: closeSpy } },
        { provide: MAT_DIALOG_DATA, useValue: mockProd },
        { provide: NotifyService, useValue: { success: vi.fn() } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(StockDialogComponent);
    const cmp = fixture.componentInstance;

    cmp.setDelta(-15);
    expect(cmp.stockResultante()).toBe(-5);
    cmp.aplicar();
    expect(productoService.ajustarStock).not.toHaveBeenCalled();

    cmp.setDelta(25);
    expect(cmp.stockResultante()).toBe(35);
    cmp.aplicar();
    expect(productoService.ajustarStock).toHaveBeenCalledWith(1, 25);
    expect(closeSpy).toHaveBeenCalled();
  });

  it('should validate and create a product in ProductoDialogComponent', async () => {
    const productoService = { crear: vi.fn(() => of(mockProd)) };
    const closeSpy = vi.fn();

    await TestBed.configureTestingModule({
      imports: [ProductoDialogComponent],
      providers: [
        { provide: ProductoService, useValue: productoService },
        { provide: MatDialogRef, useValue: { close: closeSpy } },
        {
          provide: MAT_DIALOG_DATA,
          useValue: {
            producto: null,
            categorias: [{ idCategoria: 1, nombre: 'Lácteos', descripcion: null, estado: true }],
            proveedores: [
              {
                idProveedor: 1,
                rfc: 'LAL850212AB1',
                razonSocial: 'Lala',
                telefono: '555',
                email: 'a@b.com',
                direccion: null,
              },
            ],
          },
        },
        { provide: NotifyService, useValue: { success: vi.fn() } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(ProductoDialogComponent);
    const cmp = fixture.componentInstance;

    cmp.guardar();
    expect(productoService.crear).not.toHaveBeenCalled();

    cmp.form.setValue({
      codigoBarras: '7501020512341',
      nombre: 'Leche Entera 1L',
      precioUnitario: 26.5,
      stockActual: 10,
      stockMinimo: 20,
      idCategoria: 1,
      idProveedor: 1,
    });
    cmp.guardar();
    expect(productoService.crear).toHaveBeenCalled();
    expect(closeSpy).toHaveBeenCalledWith(mockProd);
  });
});
