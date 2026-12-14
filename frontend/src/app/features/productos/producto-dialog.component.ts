import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import {
  CategoriaResponse,
  ProductoRequest,
  ProductoResponse,
  ProveedorResponse,
} from '../../core/models/api.models';
import { ProductoService } from '../../core/services/producto.service';
import { NotifyService } from '../../core/services/notify.service';

export interface ProductoDialogData {
  producto: ProductoResponse | null;
  categorias: CategoriaResponse[];
  proveedores: ProveedorResponse[];
}

@Component({
  selector: 'app-producto-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ isEdit ? 'Editar producto' : 'Registrar producto' }}</h2>
    <form [formGroup]="form" (ngSubmit)="guardar()" novalidate>
      <mat-dialog-content class="dialog-form">
        <div class="form-row">
          <mat-form-field appearance="outline">
            <mat-label>Código de barras (EAN/UPC)</mat-label>
            <input
              matInput
              formControlName="codigoBarras"
              maxlength="30"
              inputmode="numeric"
              autocorrect="off"
              autocapitalize="none"
              spellcheck="false"
              required
            />
            @if (form.controls.codigoBarras.hasError('required')) {
              <mat-error>El código de barras es obligatorio.</mat-error>
            }
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Precio unitario (MXN)</mat-label>
            <span matTextPrefix>$&nbsp;</span>
            <input
              matInput
              type="number"
              step="0.01"
              min="0.01"
              formControlName="precioUnitario"
              required
            />
            @if (form.controls.precioUnitario.hasError('required')) {
              <mat-error>El precio es obligatorio.</mat-error>
            } @else if (form.controls.precioUnitario.hasError('min')) {
              <mat-error>Debe ser mayor a $0.00.</mat-error>
            }
          </mat-form-field>
        </div>

        <mat-form-field appearance="outline">
          <mat-label>Nombre comercial del producto</mat-label>
          <input matInput formControlName="nombre" maxlength="100" required />
          @if (form.controls.nombre.hasError('required')) {
            <mat-error>El nombre del producto es obligatorio.</mat-error>
          }
        </mat-form-field>

        <div class="form-row">
          <mat-form-field appearance="outline">
            <mat-label>Stock actual</mat-label>
            <input matInput type="number" min="0" formControlName="stockActual" required />
            @if (form.controls.stockActual.hasError('min')) {
              <mat-error>No puede ser negativo.</mat-error>
            }
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Stock mínimo de alerta</mat-label>
            <input matInput type="number" min="0" formControlName="stockMinimo" />
            @if (form.controls.stockMinimo.hasError('min')) {
              <mat-error>No puede ser negativo.</mat-error>
            }
          </mat-form-field>
        </div>

        <div class="form-row">
          <mat-form-field appearance="outline">
            <mat-label>Categoría</mat-label>
            <mat-select formControlName="idCategoria" required>
              @for (cat of data.categorias; track cat.idCategoria) {
                <mat-option [value]="cat.idCategoria">{{ cat.nombre }}</mat-option>
              }
            </mat-select>
            @if (form.controls.idCategoria.hasError('required')) {
              <mat-error>Selecciona una categoría.</mat-error>
            }
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Proveedor</mat-label>
            <mat-select formControlName="idProveedor" required>
              @for (prov of data.proveedores; track prov.idProveedor) {
                <mat-option [value]="prov.idProveedor">{{ prov.razonSocial }}</mat-option>
              }
            </mat-select>
            @if (form.controls.idProveedor.hasError('required')) {
              <mat-error>Selecciona un proveedor.</mat-error>
            }
          </mat-form-field>
        </div>
      </mat-dialog-content>

      <mat-dialog-actions align="end">
        <button mat-button type="button" (click)="dialogRef.close(false)">Cancelar</button>
        <button mat-flat-button color="primary" type="submit" [disabled]="saving()">
          {{ saving() ? 'Guardando...' : isEdit ? 'Guardar cambios' : 'Registrar producto' }}
        </button>
      </mat-dialog-actions>
    </form>
  `,
})
export class ProductoDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(ProductoService);
  private readonly notify = inject(NotifyService);
  readonly dialogRef = inject(MatDialogRef<ProductoDialogComponent>);
  readonly data = inject<ProductoDialogData>(MAT_DIALOG_DATA);

  readonly isEdit = !!this.data.producto;
  readonly saving = signal(false);

  readonly form = this.fb.group({
    codigoBarras: this.fb.nonNullable.control(this.data.producto?.codigoBarras ?? '', [
      Validators.required,
      Validators.maxLength(30),
    ]),
    nombre: this.fb.nonNullable.control(this.data.producto?.nombre ?? '', [
      Validators.required,
      Validators.maxLength(100),
    ]),
    precioUnitario: this.fb.control<number | null>(
      this.data.producto?.precioUnitario ?? null,
      [Validators.required, Validators.min(0.01)]
    ),
    stockActual: this.fb.nonNullable.control(this.data.producto?.stockActual ?? 0, [
      Validators.required,
      Validators.min(0),
    ]),
    stockMinimo: this.fb.nonNullable.control(this.data.producto?.stockMinimo ?? 5, [
      Validators.min(0),
    ]),
    idCategoria: this.fb.control<number | null>(
      this.data.producto?.idCategoria ?? null,
      [Validators.required]
    ),
    idProveedor: this.fb.control<number | null>(
      this.data.producto?.idProveedor ?? null,
      [Validators.required]
    ),
  });

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    const raw = this.form.getRawValue();
    const payload: ProductoRequest = {
      codigoBarras: raw.codigoBarras.trim(),
      nombre: raw.nombre.trim(),
      precioUnitario: Number(raw.precioUnitario),
      stockActual: Number(raw.stockActual),
      stockMinimo: Number(raw.stockMinimo),
      idCategoria: raw.idCategoria!,
      idProveedor: raw.idProveedor!,
    };

    const req$ = this.isEdit
      ? this.service.actualizar(this.data.producto!.idProducto, payload)
      : this.service.crear(payload);

    req$.subscribe({
      next: (res) => {
        this.notify.success(
          this.isEdit
            ? `Producto "${res.nombre}" actualizado.`
            : `Producto "${res.nombre}" registrado.`
        );
        this.dialogRef.close(res);
      },
      error: () => this.saving.set(false),
    });
  }
}
