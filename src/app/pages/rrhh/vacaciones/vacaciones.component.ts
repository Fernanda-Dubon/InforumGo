import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-vacaciones',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './vacaciones.component.html',
  styleUrls: ['./vacaciones.component.scss']
})
export class VacacionesComponent {
  columns = ["Colaborador", "Días disponibles", "Solicitados", "Estado"];
  rows = [["Carlos Ramírez", "8", "5", "Aprobado"], ["María Torres", "3", "3", "Pendiente"], ["Ana Gómez", "12", "0", "—"]];
  search = '';

  badgeClass(valor: string): string {
    const map: Record<string, string> = {"Activo": "success", "Aprobado": "success", "Interesado": "info", "Reunión agendada": "info", "Pendiente": "warning", "Rechazado": "danger", "Inactivo": "neutral", "Incapacidad": "danger", "Vacaciones": "warning", "Nuevo": "neutral", "—": "neutral"};
    return map[valor] ?? 'neutral';
  }

  get filteredRows() {
    if (!this.search.trim()) return this.rows;
    const q = this.search.toLowerCase();
    return this.rows.filter(r => r.some(cell => String(cell).toLowerCase().includes(q)));
  }
}
