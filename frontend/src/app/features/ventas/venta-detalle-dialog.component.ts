import { Component, inject } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatDividerModule } from '@angular/material/divider';
import { VentaResponse } from '../../core/models/api.models';
import { PdfGeneratorService } from '../../core/services/pdf-generator.service';

@Component({
  selector: 'app-venta-detalle-dialog',
  standalone: true,
  imports: [
    CurrencyPipe,
    DatePipe,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatDividerModule,
  ],
  template: `
    <h2 mat-dialog-title class="ticket-title">
      <mat-icon aria-hidden="true">receipt_long</mat-icon>
      <span>Ticket {{ venta.folio }}</span>
    </h2>
    <mat-dialog-content>
      <div class="meta-grid">
        <div><strong>Fecha:</strong> {{ venta.fechaRegistro | date: 'dd/MM/yyyy HH:mm:ss' }}</div>
        <div><strong>Método de pago:</strong> {{ venta.metodoPago }}</div>
        <div><strong>Cliente:</strong> {{ venta.clienteNombre }}</div>
        <div><strong>Correo:</strong> {{ venta.clienteEmail || 'No registrado' }}</div>
      </div>

      <div tabindex="0" role="region" aria-label="Partidas de la venta" class="table-wrapper">
        <table mat-table [dataSource]="venta.detalles">
          <ng-container matColumnDef="producto">
            <th mat-header-cell *matHeaderCellDef>Producto</th>
            <td mat-cell *matCellDef="let d">{{ d.productoNombre }}</td>
          </ng-container>

          <ng-container matColumnDef="cantidad">
            <th mat-header-cell *matHeaderCellDef>Cant.</th>
            <td mat-cell *matCellDef="let d">{{ d.cantidad }}</td>
          </ng-container>

          <ng-container matColumnDef="precioUnitario">
            <th mat-header-cell *matHeaderCellDef>P. Unit.</th>
            <td mat-cell *matCellDef="let d">
              {{ d.precioUnitario | currency: 'MXN' : 'symbol-narrow' }}
            </td>
          </ng-container>

          <ng-container matColumnDef="importe">
            <th mat-header-cell *matHeaderCellDef>Importe</th>
            <td mat-cell *matCellDef="let d">
              <strong>{{ d.importe | currency: 'MXN' : 'symbol-narrow' }}</strong>
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="cols"></tr>
          <tr mat-row *matRowDef="let row; columns: cols"></tr>
        </table>
      </div>

      <mat-divider class="divider"></mat-divider>

      <div class="totals">
        <div>Subtotal: <strong>{{ venta.subtotal | currency: 'MXN' : 'symbol-narrow' }}</strong></div>
        <div>IVA (16%): <strong>{{ venta.iva | currency: 'MXN' : 'symbol-narrow' }}</strong></div>
        <div class="grand-total">
          Total: <strong>{{ venta.total | currency: 'MXN' : 'symbol-narrow' }}</strong>
        </div>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-stroked-button type="button" (click)="descargarPdf()">
        <mat-icon>picture_as_pdf</mat-icon>
        Descargar PDF
      </button>
      <button mat-stroked-button type="button" (click)="imprimir()">
        <mat-icon>print</mat-icon>
        Imprimir
      </button>
      <button mat-flat-button color="primary" type="button" (click)="dialogRef.close()">
        Cerrar
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .ticket-title {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .meta-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 6px 16px;
      margin-block-end: 14px;
      font-size: 0.9rem;
    }
    .table-wrapper table {
      min-width: 440px;
    }
    .divider {
      margin-block: 14px;
    }
    .totals {
      text-align: right;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .grand-total {
      font-size: 1.15rem;
      color: var(--brand-primary);
    }
  `,
})
export class VentaDetalleDialogComponent {
  readonly venta = inject<VentaResponse>(MAT_DIALOG_DATA);
  readonly dialogRef = inject(MatDialogRef<VentaDetalleDialogComponent>);
  private readonly pdf = inject(PdfGeneratorService);
  readonly cols = ['producto', 'cantidad', 'precioUnitario', 'importe'];

  descargarPdf(): void {
    this.pdf.descargarTicketVenta(this.venta);
  }

  imprimir(): void {
    window.print();
  }
}
