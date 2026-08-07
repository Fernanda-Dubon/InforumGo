import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-permisos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './permisos.component.html',
  styleUrls: ['./permisos.component.scss']
})
export class PermisosComponent {
  columns = ["Colaborador", "Tipo", "Fecha", "Estado"];
  rows = [["María Torres", "Permiso con goce", "28/07/2026", "Pendiente"], ["Luis Peña", "Permiso sin goce", "22/07/2026", "Aprobado"], ["Carlos Ramírez", "Permiso médico", "15/07/2026", "Rechazado"]];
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
