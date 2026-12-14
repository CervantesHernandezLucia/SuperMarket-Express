import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { ConfirmDialogComponent } from './confirm-dialog.component';

describe('ConfirmDialogComponent', () => {
  it('should render title/message and close with true on confirm', async () => {
    const closeSpy = vi.fn();
    await TestBed.configureTestingModule({
      imports: [ConfirmDialogComponent],
      providers: [
        { provide: MatDialogRef, useValue: { close: closeSpy } },
        {
          provide: MAT_DIALOG_DATA,
          useValue: { title: 'Eliminar', message: '¿Confirmas?', confirmLabel: 'Sí', warn: true },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(ConfirmDialogComponent);
    fixture.detectChanges();

    const buttons = fixture.nativeElement.querySelectorAll('button');
    expect(fixture.nativeElement.textContent).toContain('Eliminar');
    expect(fixture.nativeElement.textContent).toContain('¿Confirmas?');
    (buttons[1] as HTMLButtonElement).click();
    expect(closeSpy).toHaveBeenCalledWith(true);
  });
});
