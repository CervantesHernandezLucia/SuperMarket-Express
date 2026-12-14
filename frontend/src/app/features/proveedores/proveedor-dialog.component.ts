import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { ProveedorRequest, ProveedorResponse } from '../../core/models/api.models';
import { ProveedorService } from '../../core/services/proveedor.service';
import { NotifyService } from '../../core/services/notify.service';

@Component({
  selector: 'app-proveedor-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ isEdit ? 'Editar proveedor' : 'Registrar proveedor' }}</h2>
    <form [formGroup]="form" (ngSubmit)="guardar()" novalidate>
      <mat-dialog-content class="dialog-form">
        <div class="form-row">
          <mat-form-field appearance="outline">
            <mat-label>RFC (12 a 13 caracteres)</mat-label>
            <input
              matInput
              formControlName="rfc"
              minlength="12"
              maxlength="13"
              autocorrect="off"
              autocapitalize="characters"
              spellcheck="false"
              required
            />
            <mat-hint align="end">{{ form.controls.rfc.value.length }}/13</mat-hint>
            @if (form.controls.rfc.hasError('required')) {
              <mat-error>El RFC es obligatorio.</mat-error>
            } @else if (form.controls.rfc.hasError('minlength') || form.controls.rfc.hasError('maxlength')) {
              <mat-error>Debe tener entre 12 y 13 caracteres.</mat-error>
            }
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Teléfono</mat-label>
            <input
              matInput
              type="tel"
              autocomplete="tel"
              inputmode="tel"
              formControlName="telefono"
              maxlength="15"
              required
            />
            @if (form.controls.telefono.hasError('required')) {
              <mat-error>El teléfono es obligatorio.</mat-error>
            }
          </mat-form-field>
        </div>

        <mat-form-field appearance="outline">
          <mat-label>Razón social</mat-label>
          <input matInput formControlName="razonSocial" maxlength="100" required />
          @if (form.controls.razonSocial.hasError('required')) {
            <mat-error>La razón social es obligatoria.</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Correo corporativo</mat-label>
          <input
            matInput
            type="email"
            autocomplete="email"
            autocorrect="off"
            autocapitalize="none"
            spellcheck="false"
            formControlName="email"
            maxlength="100"
            required
          />
          @if (form.controls.email.hasError('required')) {
            <mat-error>El correo electrónico es obligatorio.</mat-error>
          } @else if (form.controls.email.hasError('email')) {
            <mat-error>Ingresa un correo válido.</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Dirección fiscal o de distribución</mat-label>
          <textarea
            matInput
            formControlName="direccion"
            autocomplete="street-address"
            rows="2"
            maxlength="200"
          ></textarea>
        </mat-form-field>
      </mat-dialog-content>

      <mat-dialog-actions align="end">
        <button mat-button type="button" (click)="dialogRef.close(false)">Cancelar</button>
        <button mat-flat-button color="primary" type="submit" [disabled]="saving()">
          {{ saving() ? 'Guardando...' : isEdit ? 'Guardar cambios' : 'Registrar proveedor' }}
        </button>
      </mat-dialog-actions>
    </form>
  `,
})
export class ProveedorDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(ProveedorService);
  private readonly notify = inject(NotifyService);
  readonly dialogRef = inject(MatDialogRef<ProveedorDialogComponent>);
  readonly data = inject<ProveedorResponse | null>(MAT_DIALOG_DATA, { optional: true });

  readonly isEdit = !!this.data;
  readonly saving = signal(false);

  readonly form = this.fb.nonNullable.group({
    rfc: [
      this.data?.rfc ?? '',
      [Validators.required, Validators.minLength(12), Validators.maxLength(13)],
    ],
    razonSocial: [this.data?.razonSocial ?? '', [Validators.required, Validators.maxLength(100)]],
    telefono: [this.data?.telefono ?? '', [Validators.required, Validators.maxLength(15)]],
    email: [
      this.data?.email ?? '',
      [Validators.required, Validators.email, Validators.maxLength(100)],
    ],
    direccion: [this.data?.direccion ?? '', [Validators.maxLength(200)]],
  });

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    const raw = this.form.getRawValue();
    const payload: ProveedorRequest = {
      rfc: raw.rfc.trim().toUpperCase(),
      razonSocial: raw.razonSocial.trim(),
      telefono: raw.telefono.trim(),
      email: raw.email.trim(),
      direccion: raw.direccion.trim() || null,
    };

    const req$ = this.isEdit
      ? this.service.actualizar(this.data!.idProveedor, payload)
      : this.service.crear(payload);

    req$.subscribe({
      next: (res) => {
        this.notify.success(
          this.isEdit
            ? `Proveedor "${res.razonSocial}" actualizado.`
            : `Proveedor "${res.razonSocial}" registrado.`
        );
        this.dialogRef.close(res);
      },
      error: () => this.saving.set(false),
    });
  }
}
