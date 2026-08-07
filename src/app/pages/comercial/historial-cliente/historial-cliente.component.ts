import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-historial-cliente',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './historial-cliente.component.html',
  styleUrls: ['./historial-cliente.component.scss']
})
export class HistorialClienteComponent {
  columns = ["Cliente", "Fecha", "Canal", "Estado resultante", "Responsable"];
  rows = [["Grupo Alta Vista", "20/07/2026", "Llamada", "Interesado", "F. Dubón"], ["Grupo Alta Vista", "25/07/2026", "Reunión", "Reunión agendada", "F. Dubón"], ["Distribuidora Norte", "18/07/2026", "Correo", "Nuevo", "J. Alvarado"]];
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
