import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-departamentos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './departamentos.component.html',
  styleUrls: ['./departamentos.component.scss']
})
export class DepartamentosComponent {
  columns = ["Departamento", "Jefe de área", "Colaboradores", "Estado"];
  rows = [["Tecnología", "Jorge Alvarado", "14", "Activo"], ["Comercial", "Fernanda Dubón", "9", "Activo"], ["Operaciones", "Rosa Mejía", "21", "Activo"], ["Recursos Humanos", "Ana Gómez", "5", "Activo"]];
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
