import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { ClienteRequest, ClienteResponse } from '../../core/models/api.models';
import { ClienteService } from '../../core/services/cliente.service';
import { NotifyService } from '../../core/services/notify.service';

@Component({
  selector: 'app-cliente-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ isEdit ? 'Editar cliente' : 'Registrar cliente' }}</h2>
    <form [formGroup]="form" (ngSubmit)="guardar()" novalidate>
      <mat-dialog-content class="dialog-form">
        <mat-form-field appearance="outline">
          <mat-label>RFC o CURP</mat-label>
          <input
            matInput
            formControlName="rfcOCurp"
            maxlength="18"
            autocorrect="off"
            autocapitalize="characters"
            spellcheck="false"
            required
          />
          <mat-hint align="end">{{ form.controls.rfcOCurp.value.length }}/18</mat-hint>
          @if (form.controls.rfcOCurp.hasError('required')) {
            <mat-error>El RFC o CURP es obligatorio.</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Nombre(s)</mat-label>
          <input matInput formControlName="nombre" autocomplete="given-name" maxlength="60" required />
          @if (form.controls.nombre.hasError('required')) {
            <mat-error>El nombre es obligatorio.</mat-error>
          }
        </mat-form-field>

        <div class="form-row">
          <mat-form-field appearance="outline">
            <mat-label>Apellido paterno</mat-label>
            <input
              matInput
              formControlName="apellidoPaterno"
              autocomplete="family-name"
              maxlength="60"
              required
            />
            @if (form.controls.apellidoPaterno.hasError('required')) {
              <mat-error>El apellido paterno es obligatorio.</mat-error>
            }
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Apellido materno (opcional)</mat-label>
            <input matInput formControlName="apellidoMaterno" maxlength="60" />
          </mat-form-field>
        </div>

        <div class="form-row">
          <mat-form-field appearance="outline">
            <mat-label>Teléfono</mat-label>
            <input
              matInput
              type="tel"
              autocomplete="tel"
              inputmode="tel"
              formControlName="telefono"
              maxlength="15"
            />
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Correo electrónico (tickets)</mat-label>
            <input
              matInput
              type="email"
              autocomplete="email"
              autocorrect="off"
              autocapitalize="none"
              spellcheck="false"
              formControlName="email"
              maxlength="100"
            />
            @if (form.controls.email.hasError('email')) {
              <mat-error>Formato de correo electrónico inválido.</mat-error>
            }
          </mat-form-field>
        </div>
      </mat-dialog-content>

      <mat-dialog-actions align="end">
        <button mat-button type="button" (click)="dialogRef.close(false)">Cancelar</button>
        <button mat-flat-button color="primary" type="submit" [disabled]="saving()">
          {{ saving() ? 'Guardando...' : isEdit ? 'Guardar cambios' : 'Registrar cliente' }}
        </button>
      </mat-dialog-actions>
    </form>
  `,
})
export class ClienteDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(ClienteService);
  private readonly notify = inject(NotifyService);
  readonly dialogRef = inject(MatDialogRef<ClienteDialogComponent>);
  readonly data = inject<ClienteResponse | null>(MAT_DIALOG_DATA, { optional: true });

  readonly isEdit = !!this.data;
  readonly saving = signal(false);

  readonly form = this.fb.nonNullable.group({
    rfcOCurp: [this.data?.rfcOCurp ?? '', [Validators.required, Validators.maxLength(18)]],
    nombre: [this.data?.nombre ?? '', [Validators.required, Validators.maxLength(60)]],
    apellidoPaterno: [
      this.data?.apellidoPaterno ?? '',
      [Validators.required, Validators.maxLength(60)],
    ],
    apellidoMaterno: [this.data?.apellidoMaterno ?? '', [Validators.maxLength(60)]],
    telefono: [this.data?.telefono ?? '', [Validators.maxLength(15)]],
    email: [this.data?.email ?? '', [Validators.email, Validators.maxLength(100)]],
  });

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    const raw = this.form.getRawValue();
    const payload: ClienteRequest = {
      rfcOCurp: raw.rfcOCurp.trim().toUpperCase(),
      nombre: raw.nombre.trim(),
      apellidoPaterno: raw.apellidoPaterno.trim(),
      apellidoMaterno: raw.apellidoMaterno.trim() || null,
      telefono: raw.telefono.trim() || null,
      email: raw.email.trim() || null,
    };

    const req$ = this.isEdit
      ? this.service.actualizar(this.data!.idCliente, payload)
      : this.service.crear(payload);

    req$.subscribe({
      next: (res) => {
        this.notify.success(
          this.isEdit ? `Cliente "${res.nombre}" actualizado.` : `Cliente "${res.nombre}" registrado.`
        );
        this.dialogRef.close(res);
      },
      error: () => this.saving.set(false),
    });
  }
}
