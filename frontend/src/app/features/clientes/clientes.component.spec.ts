import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';
import { ClientesComponent } from './clientes.component';
import { ClienteDialogComponent } from './cliente-dialog.component';
import { ClienteService } from '../../core/services/cliente.service';
import { NotifyService } from '../../core/services/notify.service';
import { ClienteResponse } from '../../core/models/api.models';

describe('Clientes module', () => {
  const mockCliente: ClienteResponse = {
    idCliente: 2,
    rfcOCurp: 'GARC991006HDF',
    nombre: 'Carlos',
    apellidoPaterno: 'García',
    apellidoMaterno: 'López',
    telefono: '5511223344',
    email: 'carlos.garcia@email.com',
  };

  it('should list clientes and compose full name', async () => {
    const service = { listar: vi.fn(() => of([mockCliente])) };

    await TestBed.configureTestingModule({
      imports: [ClientesComponent],
      providers: [
        provideRouter([]),
        { provide: ClienteService, useValue: service },
        { provide: MatDialog, useValue: { open: vi.fn() } },
        { provide: NotifyService, useValue: { success: vi.fn() } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(ClientesComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance.nombreCompleto(mockCliente)).toBe('Carlos García López');
    expect(fixture.nativeElement.textContent).toContain('GARC991006HDF');
  });

  it('should update an existing cliente in ClienteDialogComponent', async () => {
    const service = { actualizar: vi.fn(() => of(mockCliente)) };
    const closeSpy = vi.fn();

    await TestBed.configureTestingModule({
      imports: [ClienteDialogComponent],
      providers: [
        { provide: ClienteService, useValue: service },
        { provide: MatDialogRef, useValue: { close: closeSpy } },
        { provide: MAT_DIALOG_DATA, useValue: mockCliente },
        { provide: NotifyService, useValue: { success: vi.fn() } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(ClienteDialogComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance.isEdit).toBe(true);
    fixture.componentInstance.guardar();
    expect(service.actualizar).toHaveBeenCalledWith(2, expect.objectContaining({ rfcOCurp: 'GARC991006HDF' }));
    expect(closeSpy).toHaveBeenCalledWith(mockCliente);
  });
});
