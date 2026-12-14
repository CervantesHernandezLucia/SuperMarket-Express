import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { of } from 'rxjs';
import { ArchivosComponent } from './archivos.component';
import { ArchivoService } from '../../core/services/archivo.service';
import { ProductoService } from '../../core/services/producto.service';
import { NotifyService } from '../../core/services/notify.service';
import { ArchivoResponse } from '../../core/models/api.models';

describe('ArchivosComponent', () => {
  const mockArchivo: ArchivoResponse = {
    idArchivo: 7,
    nombreOriginal: 'leche.png',
    tipoContenido: 'image/png',
    tamanoBytes: 20480,
    fechaSubida: '2026-12-13T11:00:00',
    idProducto: 1,
    urlDescarga: '/api/archivos/7/descargar',
  };

  it('should list files, reject files larger than 5MB, and upload valid file', async () => {
    const archivoService = {
      listar: vi.fn(() => of([mockArchivo])),
      subir: vi.fn(() => of(mockArchivo)),
      getDownloadUrl: vi.fn((id: number, att: boolean) => `/api/archivos/${id}/descargar?attachment=${att}`),
      eliminar: vi.fn(() => of(void 0)),
    };
    const notify = { success: vi.fn(), error: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [ArchivosComponent],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap({}) } },
        },
        { provide: ArchivoService, useValue: archivoService },
        { provide: ProductoService, useValue: { listar: vi.fn(() => of([])) } },
        { provide: MatDialog, useValue: { open: vi.fn() } },
        { provide: NotifyService, useValue: notify },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(ArchivosComponent);
    const cmp = fixture.componentInstance;
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('leche.png');

    // Reject file > 5 MB
    const bigFile = new File([new Uint8Array(6 * 1024 * 1024)], 'grande.pdf', {
      type: 'application/pdf',
    });
    cmp.onFileSelected({ target: { files: [bigFile] } } as unknown as Event);
    expect(cmp.archivoSeleccionado()).toBeNull();
    expect(notify.error).toHaveBeenCalled();

    // Accept valid file and upload
    const smallFile = new File(['ok'], 'ticket.txt', { type: 'text/plain' });
    cmp.onFileSelected({ target: { files: [smallFile] } } as unknown as Event);
    expect(cmp.archivoSeleccionado()?.name).toBe('ticket.txt');

    cmp.subirArchivo();
    expect(archivoService.subir).toHaveBeenCalledWith(smallFile, null);
    expect(notify.success).toHaveBeenCalled();
  });
});
