import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AlertDialogService } from '../../core/alert-dialog.service';

@Component({
  selector: 'app-alert-dialog',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './alert-dialog.component.html',
  styleUrl: './alert-dialog.component.scss'
})
export class AlertDialogComponent {
  constructor(public dialog: AlertDialogService) {}

  get icono(): string {
    switch (this.dialog.opciones().variante) {
      case 'exito': return 'bi-check-lg';
      case 'info': return 'bi-info-lg';
      default: return 'bi-exclamation-lg';
    }
  }
}