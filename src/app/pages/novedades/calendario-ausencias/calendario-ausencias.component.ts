import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

interface DiaCalendario {
  numero: number | null;
  ausencias: { nombre: string; tipo: 'Vacaciones' | 'Permiso' | 'Incapacidad' }[];
}

@Component({
  selector: 'app-calendario-ausencias',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './calendario-ausencias.component.html',
  styleUrl: './calendario-ausencias.component.scss'
})
export class CalendarioAusenciasComponent {
  mesActual = 'Agosto 2026';
  diasSemana = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

  leyenda = [
    { tipo: 'Vacaciones', clase: 'warning' },
    { tipo: 'Permiso', clase: 'info' },
    { tipo: 'Incapacidad', clase: 'danger' },
  ];

  semanas: DiaCalendario[][] = [
    [
      { numero: null, ausencias: [] },
      { numero: null, ausencias: [] },
      { numero: null, ausencias: [] },
      { numero: null, ausencias: [] },
      { numero: null, ausencias: [] },
      { numero: 1, ausencias: [] },
      { numero: 2, ausencias: [] },
    ],
    [
      { numero: 3, ausencias: [{ nombre: 'Carlos R.', tipo: 'Vacaciones' }] },
      { numero: 4, ausencias: [{ nombre: 'Carlos R.', tipo: 'Vacaciones' }] },
      { numero: 5, ausencias: [] },
      { numero: 6, ausencias: [{ nombre: 'Luis P.', tipo: 'Incapacidad' }] },
      { numero: 7, ausencias: [{ nombre: 'Luis P.', tipo: 'Incapacidad' }] },
      { numero: 8, ausencias: [] },
      { numero: 9, ausencias: [] },
    ],
    [
      { numero: 10, ausencias: [{ nombre: 'María T.', tipo: 'Permiso' }] },
      { numero: 11, ausencias: [] },
      { numero: 12, ausencias: [] },
      { numero: 13, ausencias: [] },
      { numero: 14, ausencias: [{ nombre: 'Ana G.', tipo: 'Vacaciones' }] },
      { numero: 15, ausencias: [{ nombre: 'Ana G.', tipo: 'Vacaciones' }] },
      { numero: 16, ausencias: [] },
    ],
    [
      { numero: 17, ausencias: [] },
      { numero: 18, ausencias: [] },
      { numero: 19, ausencias: [{ nombre: 'Jorge A.', tipo: 'Permiso' }] },
      { numero: 20, ausencias: [] },
      { numero: 21, ausencias: [] },
      { numero: 22, ausencias: [] },
      { numero: 23, ausencias: [] },
    ],
    [
      { numero: 24, ausencias: [] },
      { numero: 25, ausencias: [] },
      { numero: 26, ausencias: [] },
      { numero: 27, ausencias: [] },
      { numero: 28, ausencias: [] },
      { numero: 29, ausencias: [] },
      { numero: 30, ausencias: [] },
    ],
    [
      { numero: 31, ausencias: [] },
      { numero: null, ausencias: [] },
      { numero: null, ausencias: [] },
      { numero: null, ausencias: [] },
      { numero: null, ausencias: [] },
      { numero: null, ausencias: [] },
      { numero: null, ausencias: [] },
    ],
  ];

  claseTipo(tipo: string): string {
    if (tipo === 'Vacaciones') return 'warning';
    if (tipo === 'Permiso') return 'info';
    return 'danger';
  }
}
