import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatButtonModule } from '@angular/material/button';
import { CategoriaRequest, CategoriaResponse } from '../../core/models/api.models';
import { CategoriaService } from '../../core/services/categoria.service';
import { NotifyService } from '../../core/services/notify.service';

@Component({
  selector: 'app-categoria-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSlideToggleModule,
    MatButtonModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ isEdit ? 'Editar categoría' : 'Nueva categoría' }}</h2>
    <form [formGroup]="form" (ngSubmit)="guardar()" novalidate>
      <mat-dialog-content class="dialog-form">
        <mat-form-field appearance="outline">
          <mat-label>Nombre</mat-label>
          <input matInput formControlName="nombre" maxlength="50" required />
          <mat-hint align="end">{{ form.controls.nombre.value.length }}/50</mat-hint>
          @if (form.controls.nombre.hasError('required')) {
            <mat-error>El nombre de la categoría es obligatorio.</mat-error>
          }
          @if (form.controls.nombre.hasError('maxlength')) {
            <mat-error>Máximo 50 caracteres.</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Descripción</mat-label>
          <textarea matInput formControlName="descripcion" rows="3" maxlength="255"></textarea>
          <mat-hint align="end">{{ (form.controls.descripcion.value || '').length }}/255</mat-hint>
        </mat-form-field>

        <mat-slide-toggle formControlName="estado" color="primary">
          Categoría activa
        </mat-slide-toggle>
      </mat-dialog-content>

      <mat-dialog-actions align="end">
        <button mat-button type="button" (click)="dialogRef.close(false)">Cancelar</button>
        <button mat-flat-button color="primary" type="submit" [disabled]="saving()">
          {{ saving() ? 'Guardando...' : isEdit ? 'Guardar cambios' : 'Crear categoría' }}
        </button>
      </mat-dialog-actions>
    </form>
  `,
})
export class CategoriaDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(CategoriaService);
  private readonly notify = inject(NotifyService);
  readonly dialogRef = inject(MatDialogRef<CategoriaDialogComponent>);
  readonly data = inject<CategoriaResponse | null>(MAT_DIALOG_DATA, { optional: true });

  readonly isEdit = !!this.data;
  readonly saving = signal(false);

  readonly form = this.fb.nonNullable.group({
    nombre: [this.data?.nombre ?? '', [Validators.required, Validators.maxLength(50)]],
    descripcion: [this.data?.descripcion ?? '', [Validators.maxLength(255)]],
    estado: [this.data?.estado ?? true],
  });

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    const raw = this.form.getRawValue();
    const payload: CategoriaRequest = {
      nombre: raw.nombre.trim(),
      descripcion: raw.descripcion.trim() || null,
      estado: raw.estado,
    };

    const req$ = this.isEdit
      ? this.service.actualizar(this.data!.idCategoria, payload)
      : this.service.crear(payload);

    req$.subscribe({
      next: (res) => {
        this.notify.success(
          this.isEdit ? `Categoría "${res.nombre}" actualizada.` : `Categoría "${res.nombre}" creada.`
        );
        this.dialogRef.close(res);
      },
      error: () => this.saving.set(false),
    });
  }
}
