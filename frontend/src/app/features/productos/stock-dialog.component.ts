import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { ProductoResponse } from '../../core/models/api.models';
import { ProductoService } from '../../core/services/producto.service';
import { NotifyService } from '../../core/services/notify.service';

@Component({
  selector: 'app-stock-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatChipsModule,
  ],
  template: `
    <h2 mat-dialog-title>Ajustar stock</h2>
    <form [formGroup]="form" (ngSubmit)="aplicar()" novalidate>
      <mat-dialog-content class="dialog-form">
        <p class="stock-summary">
          <strong>{{ producto.nombre }}</strong><br />
          Existencia actual: <strong>{{ producto.stockActual }}</strong> · Mínimo: {{ producto.stockMinimo }}
        </p>

        <div class="quick-deltas" aria-label="Ajustes rápidos">
          @for (val of quickValues; track val) {
            <button mat-stroked-button type="button" (click)="setDelta(val)">
              {{ val > 0 ? '+' + val : val }}
            </button>
          }
        </div>

        <mat-form-field appearance="outline">
          <mat-label>Cantidad a sumar (+) o restar (-)</mat-label>
          <input matInput type="number" formControlName="delta" required />
          <mat-hint>
            Stock resultante estimado: <strong>{{ stockResultante() }}</strong>
          </mat-hint>
          @if (form.controls.delta.hasError('required')) {
            <mat-error>Ingresa una cantidad de ajuste.</mat-error>
          }
        </mat-form-field>

        @if (stockResultante() < 0) {
          <p class="negative-warning" role="alert">
            El stock resultante no puede ser negativo.
          </p>
        }
      </mat-dialog-content>

      <mat-dialog-actions align="end">
        <button mat-button type="button" (click)="dialogRef.close(false)">Cancelar</button>
        <button
          mat-flat-button
          color="primary"
          type="submit"
          [disabled]="saving() || stockResultante() < 0"
        >
          {{ saving() ? 'Aplicando...' : 'Aplicar ajuste' }}
        </button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `
    .stock-summary {
      margin: 0 0 8px;
      line-height: 1.5;
    }
    .quick-deltas {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-block-end: 8px;
    }
    .negative-warning {
      margin: 0;
      color: var(--status-danger);
      font-size: 0.85rem;
      font-weight: 500;
    }
  `,
})
export class StockDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(ProductoService);
  private readonly notify = inject(NotifyService);
  readonly dialogRef = inject(MatDialogRef<StockDialogComponent>);
  readonly producto = inject<ProductoResponse>(MAT_DIALOG_DATA);

  readonly quickValues = [-5, -1, 10, 25, 50];
  readonly saving = signal(false);
  readonly deltaValue = signal(10);

  readonly form = this.fb.nonNullable.group({
    delta: [10, [Validators.required]],
  });

  readonly stockResultante = computed(
    () => this.producto.stockActual + Number(this.deltaValue() || 0)
  );

  constructor() {
    this.form.controls.delta.valueChanges.subscribe((v) => this.deltaValue.set(Number(v || 0)));
  }

  setDelta(val: number): void {
    this.form.controls.delta.setValue(val);
    this.deltaValue.set(val);
  }

  aplicar(): void {
    if (this.form.invalid || this.stockResultante() < 0) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    const delta = Number(this.form.controls.delta.value);
    this.service.ajustarStock(this.producto.idProducto, delta).subscribe({
      next: (res) => {
        this.notify.success(
          `Stock de "${res.nombre}" actualizado a ${res.stockActual} unidades.`
        );
        this.dialogRef.close(res);
      },
      error: () => this.saving.set(false),
    });
  }
}
