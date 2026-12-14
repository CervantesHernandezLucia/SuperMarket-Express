import { TestBed } from '@angular/core/testing';
import { HttpClient, HttpErrorResponse, HttpHeaders, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { apiErrorInterceptor, extractApiErrorMessage } from './api-error.interceptor';
import { NotifyService } from '../services/notify.service';

describe('apiErrorInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let notifySpy: { error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    notifySpy = { error: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
        { provide: NotifyService, useValue: notifySpy },
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('should format validation fieldErrors from ApiError responses', () => {
    const err = new HttpErrorResponse({
      status: 400,
      error: {
        message: 'Error de validación',
        fieldErrors: { rfc: 'El RFC debe tener entre 12 y 13 caracteres' },
      },
    });
    expect(extractApiErrorMessage(err)).toContain('rfc: El RFC debe tener entre 12 y 13 caracteres');
  });

  it('should notify on 409 Conflict responses', () => {
    http.delete('/api/categorias/1').subscribe({ error: () => undefined });
    const req = httpMock.expectOne('/api/categorias/1');
    req.flush(
      { status: 409, message: 'No se puede eliminar porque tiene productos asociados' },
      { status: 409, statusText: 'Conflict' }
    );
    expect(notifySpy.error).toHaveBeenCalledWith(
      'No se puede eliminar porque tiene productos asociados'
    );
  });

  it('should suppress notification when X-Silent-Error header is present', () => {
    http
      .get('/api/health', { headers: new HttpHeaders({ 'X-Silent-Error': 'true' }) })
      .subscribe({ error: () => undefined });
    const req = httpMock.expectOne('/api/health');
    req.flush({}, { status: 500, statusText: 'Error' });
    expect(notifySpy.error).not.toHaveBeenCalled();
  });
});
