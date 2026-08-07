import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-roles-permisos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './roles-permisos.component.html',
  styleUrls: ['./roles-permisos.component.scss']
})
export class RolesPermisosComponent {
  columns = ["Rol", "Descripción", "Usuarios asignados"];
  rows = [["Administrador", "Control total del sistema", "1"], ["Jefe de Área", "Gestiona únicamente a su equipo", "6"], ["Empleado", "Solicitudes y consultas propias", "79"], ["Comercial", "Módulo de clientes y dashboard", "4"]];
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
