import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-origen-canal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './origen-canal.component.html',
  styleUrls: ['./origen-canal.component.scss']
})
export class OrigenCanalComponent {
  columns = ["Cliente", "Canal", "Origen", "Fecha"];
  rows = [["Grupo Alta Vista", "Llamada", "Referido", "20/07/2026"], ["Distribuidora Norte", "Correo", "Sitio web", "18/07/2026"], ["Comercial San Rafael", "WhatsApp", "Feria comercial", "12/07/2026"]];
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
