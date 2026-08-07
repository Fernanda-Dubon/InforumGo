import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-empleados',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './empleados.component.html',
  styleUrls: ['./empleados.component.scss']
})
export class EmpleadosComponent {
  columns = ["Colaborador", "Departamento", "Puesto", "Ingreso", "Estado"];
  rows = [["Carlos Ramírez", "Tecnología", "Desarrollador Senior", "12/03/2022", "Activo"], ["María Torres", "Comercial", "Ejecutiva de Ventas", "04/07/2023", "Activo"], ["Luis Peña", "Operaciones", "Analista Logístico", "19/01/2021", "Incapacidad"], ["Ana Gómez", "Recursos Humanos", "Generalista de RRHH", "30/09/2023", "Vacaciones"]];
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
