import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';
import { ProveedoresComponent } from './proveedores.component';
import { ProveedorDialogComponent } from './proveedor-dialog.component';
import { ProveedorService } from '../../core/services/proveedor.service';
import { NotifyService } from '../../core/services/notify.service';
import { ProveedorResponse } from '../../core/models/api.models';

describe('Proveedores module', () => {
  const mockProv: ProveedorResponse = {
    idProveedor: 1,
    rfc: 'LAL850212AB1',
    razonSocial: 'Lala Distribuidora S.A. de C.V.',
    telefono: '5551234567',
    email: 'contacto@lala.com.mx',
    direccion: 'Calz. Vallejo 120',
  };

  it('should render proveedores and filter by RFC or name', async () => {
    const service = { listar: vi.fn(() => of([mockProv])), eliminar: vi.fn(() => of(void 0)) };
    const dialog = { open: vi.fn(() => ({ afterClosed: () => of(false) })) };

    await TestBed.configureTestingModule({
      imports: [ProveedoresComponent],
      providers: [
        { provide: ProveedorService, useValue: service },
        { provide: MatDialog, useValue: dialog },
        { provide: NotifyService, useValue: { success: vi.fn() } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(ProveedoresComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('LAL850212AB1');
    fixture.componentInstance.busqueda.set('inexistente');
    expect(fixture.componentInstance.filtrados().length).toBe(0);
  });

  it('should enforce RFC length (12-13) and email validation in ProveedorDialogComponent', async () => {
    const service = { crear: vi.fn(() => of(mockProv)) };
    const closeSpy = vi.fn();

    await TestBed.configureTestingModule({
      imports: [ProveedorDialogComponent],
      providers: [
        { provide: ProveedorService, useValue: service },
        { provide: MatDialogRef, useValue: { close: closeSpy } },
        { provide: MAT_DIALOG_DATA, useValue: null },
        { provide: NotifyService, useValue: { success: vi.fn() } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(ProveedorDialogComponent);
    const cmp = fixture.componentInstance;

    cmp.form.setValue({
      rfc: 'SHORT',
      razonSocial: 'Test',
      telefono: '5551112222',
      email: 'bad-email',
      direccion: '',
    });
    cmp.guardar();
    expect(cmp.form.controls.rfc.invalid).toBe(true);
    expect(cmp.form.controls.email.invalid).toBe(true);
    expect(service.crear).not.toHaveBeenCalled();

    cmp.form.setValue({
      rfc: 'lal850212ab1',
      razonSocial: 'Lala Distribuidora S.A. de C.V.',
      telefono: '5551234567',
      email: 'contacto@lala.com.mx',
      direccion: 'Calz. Vallejo 120',
    });
    cmp.guardar();

    expect(service.crear).toHaveBeenCalledWith(
      expect.objectContaining({ rfc: 'LAL850212AB1' })
    );
    expect(closeSpy).toHaveBeenCalledWith(mockProv);
  });
});
