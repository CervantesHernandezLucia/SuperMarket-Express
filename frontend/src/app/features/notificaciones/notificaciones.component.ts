import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { EmailRequest, EmailResponse } from '../../core/models/api.models';
import { NotificacionService } from '../../core/services/notificacion.service';
import { NotifyService } from '../../core/services/notify.service';

@Component({
  selector: 'app-notificaciones',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
  ],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div>
          <h1>
            <mat-icon aria-hidden="true">mail</mat-icon>
            Notificaciones (Gmail SMTP)
          </h1>
          <p class="page-subtitle">
            Envía correos de prueba o comunicados manuales a través del servidor SMTP configurado.
          </p>
        </div>
      </div>

      <div class="mail-layout">
        <mat-card>
          <mat-card-header>
            <mat-card-title>Redactar correo</mat-card-title>
            <mat-card-subtitle>Endpoint: POST /api/notificaciones/correo</mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>
            <form [formGroup]="form" (ngSubmit)="enviar()" class="mail-form" novalidate>
              <mat-form-field appearance="outline">
                <mat-label>Destinatario (correo electrónico)</mat-label>
                <input
                  matInput
                  type="email"
                  autocomplete="email"
                  autocorrect="off"
                  autocapitalize="none"
                  spellcheck="false"
                  formControlName="para"
                  placeholder="cliente@gmail.com"
                  required
                />
                @if (form.controls.para.hasError('required')) {
                  <mat-error>El destinatario es obligatorio.</mat-error>
                } @else if (form.controls.para.hasError('email')) {
                  <mat-error>Ingresa un correo electrónico válido.</mat-error>
                }
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Asunto</mat-label>
                <input
                  matInput
                  formControlName="asunto"
                  placeholder="Comprobante SuperMarket Express"
                  required
                />
                @if (form.controls.asunto.hasError('required')) {
                  <mat-error>El asunto es obligatorio.</mat-error>
                }
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Mensaje</mat-label>
                <textarea
                  matInput
                  formControlName="mensaje"
                  rows="5"
                  placeholder="Escribe el contenido del correo..."
                  required
                ></textarea>
                @if (form.controls.mensaje.hasError('required')) {
                  <mat-error>El mensaje es obligatorio.</mat-error>
                }
              </mat-form-field>

              <div class="form-actions">
                <button mat-stroked-button type="button" (click)="form.reset()">Limpiar</button>
                <button mat-flat-button color="primary" type="submit" [disabled]="sending()">
                  <mat-icon>send</mat-icon>
                  {{ sending() ? 'Enviando...' : 'Enviar correo' }}
                </button>
              </div>
            </form>
          </mat-card-content>
        </mat-card>

        @if (ultimoResultado(); as res) {
          <mat-card class="result-card" role="status" aria-live="polite">
            <mat-card-header>
              <mat-icon mat-card-avatar class="ok-icon">mark_email_read</mat-icon>
              <mat-card-title>Respuesta del servidor SMTP</mat-card-title>
              <mat-card-subtitle>{{ res.destinatario }}</mat-card-subtitle>
            </mat-card-header>
            <mat-card-content>
              <p>{{ res.detalle }}</p>
              <span class="status-badge status-badge--ok">
                <mat-icon aria-hidden="true">check_circle</mat-icon>
                {{ res.enviado ? 'Enviado' : 'No enviado' }}
              </span>
            </mat-card-content>
          </mat-card>
        }
      </div>
    </div>
  `,
  styles: `
    .mail-layout {
      display: grid;
      grid-template-columns: minmax(320px, 680px) minmax(260px, 1fr);
      gap: 20px;
      align-items: start;
    }
    @media (max-width: 900px) {
      .mail-layout {
        grid-template-columns: 1fr;
      }
    }
    .mail-form {
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding-block-start: 10px;
    }
    .form-actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
    }
    .result-card {
      border-inline-start: 4px solid var(--status-ok);
    }
    .ok-icon {
      color: var(--status-ok);
    }
  `,
})
export class NotificacionesComponent {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(NotificacionService);
  private readonly notify = inject(NotifyService);

  readonly sending = signal(false);
  readonly ultimoResultado = signal<EmailResponse | null>(null);

  readonly form = this.fb.nonNullable.group({
    para: ['', [Validators.required, Validators.email]],
    asunto: ['', [Validators.required]],
    mensaje: ['', [Validators.required]],
  });

  enviar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.sending.set(true);
    const raw = this.form.getRawValue();
    const payload: EmailRequest = {
      para: raw.para.trim(),
      asunto: raw.asunto.trim(),
      mensaje: raw.mensaje.trim(),
    };

    this.service.enviarCorreo(payload).subscribe({
      next: (res) => {
        this.ultimoResultado.set(res);
        this.sending.set(false);
        this.notify.success(`Correo enviado a ${res.destinatario}.`);
      },
      error: () => this.sending.set(false),
    });
  }
}
