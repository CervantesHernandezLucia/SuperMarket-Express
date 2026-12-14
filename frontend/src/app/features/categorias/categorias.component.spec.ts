import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';
import { CategoriasComponent } from './categorias.component';
import { CategoriaDialogComponent } from './categoria-dialog.component';
import { CategoriaService } from '../../core/services/categoria.service';
import { NotifyService } from '../../core/services/notify.service';
import { CategoriaResponse } from '../../core/models/api.models';

describe('Categorias module', () => {
  const categorias: CategoriaResponse[] = [
    { idCategoria: 1, nombre: 'Lácteos', descripcion: 'Leche y quesos', estado: true },
    { idCategoria: 2, nombre: 'Panadería', descripcion: 'Pan dulce', estado: false },
  ];

  it('should list, filter by text, and reload when soloActivas toggles', async () => {
    const service = {
      listar: vi.fn(() => of(categorias)),
      eliminar: vi.fn(() => of(void 0)),
    };
    const dialog = { open: vi.fn(() => ({ afterClosed: () => of(true) })) };
    const notify = { success: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [CategoriasComponent],
      providers: [
        { provide: CategoriaService, useValue: service },
        { provide: NotifyService, useValue: notify },
      ],
    })
      .overrideProvider(MatDialog, { useValue: dialog })
      .compileComponents();

    const fixture = TestBed.createComponent(CategoriasComponent);
    fixture.detectChanges();

    expect(service.listar).toHaveBeenCalledWith(false);
    expect(fixture.componentInstance.filtradas().length).toBe(2);

    fixture.componentInstance.busqueda.set('lácteos');
    expect(fixture.componentInstance.filtradas().length).toBe(1);

    fixture.componentInstance.toggleSoloActivas(true);
    expect(service.listar).toHaveBeenCalledWith(true);

    fixture.componentInstance.confirmarEliminar(categorias[0]);
    expect(service.eliminar).toHaveBeenCalledWith(1);
  });

  it('should validate and submit CategoriaDialogComponent', async () => {
    const created: CategoriaResponse = {
      idCategoria: 3,
      nombre: 'Bebidas',
      descripcion: 'Jugos',
      estado: true,
    };
    const service = { crear: vi.fn(() => of(created)) };
    const closeSpy = vi.fn();
    const notify = { success: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [CategoriaDialogComponent],
      providers: [
        { provide: CategoriaService, useValue: service },
        { provide: MatDialogRef, useValue: { close: closeSpy } },
        { provide: MAT_DIALOG_DATA, useValue: null },
        { provide: NotifyService, useValue: notify },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(CategoriaDialogComponent);
    fixture.detectChanges();

    // Empty name should block submission
    fixture.componentInstance.guardar();
    expect(service.crear).not.toHaveBeenCalled();

    fixture.componentInstance.form.setValue({
      nombre: 'Bebidas',
      descripcion: 'Jugos',
      estado: true,
    });
    fixture.componentInstance.guardar();

    expect(service.crear).toHaveBeenCalledWith({
      nombre: 'Bebidas',
      descripcion: 'Jugos',
      estado: true,
    });
    expect(closeSpy).toHaveBeenCalledWith(created);
  });
});
