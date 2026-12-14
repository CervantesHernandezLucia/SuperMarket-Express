import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { NotificacionesComponent } from './notificaciones.component';
import { NotificacionService } from '../../core/services/notificacion.service';
import { NotifyService } from '../../core/services/notify.service';

describe('NotificacionesComponent', () => {
  it('should validate email form and display SMTP confirmation on send', async () => {
    const service = {
      enviarCorreo: vi.fn(() =>
        of({
          enviado: true,
          destinatario: 'cliente@gmail.com',
          detalle: 'Correo enviado exitosamente vía Gmail SMTP',
        })
      ),
    };
    const notify = { success: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [NotificacionesComponent],
      providers: [
        { provide: NotificacionService, useValue: service },
        { provide: NotifyService, useValue: notify },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(NotificacionesComponent);
    const cmp = fixture.componentInstance;
    fixture.detectChanges();

    // Invalid form should not call backend
    cmp.enviar();
    expect(service.enviarCorreo).not.toHaveBeenCalled();

    cmp.form.setValue({
      para: 'cliente@gmail.com',
      asunto: 'Prueba',
      mensaje: 'Hola desde SuperMarket Express',
    });
    cmp.enviar();

    expect(service.enviarCorreo).toHaveBeenCalledWith({
      para: 'cliente@gmail.com',
      asunto: 'Prueba',
      mensaje: 'Hola desde SuperMarket Express',
    });

    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Correo enviado exitosamente');
  });
});
