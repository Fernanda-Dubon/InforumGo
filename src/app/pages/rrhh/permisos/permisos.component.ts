import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DataTablesModule } from 'angular-datatables';
import { TablaBaseComponent } from '../../../core/tabla-base.component';
import { crearDtOptions } from '../../../core/datatables-config';

@Component({
  selector: 'app-permisos',
  standalone: true,
  imports: [CommonModule, DataTablesModule],
  templateUrl: './permisos.component.html',
  styleUrls: ['./permisos.component.scss']
})
export class PermisosComponent extends TablaBaseComponent implements OnInit {
  columns = ["Colaborador", "Tipo", "Fecha", "Estado"];
  rows = [["María Torres", "Permiso con goce", "28/07/2026", "Pendiente"], ["Luis Peña", "Permiso sin goce", "22/07/2026", "Aprobado"], ["Carlos Ramírez", "Permiso médico", "15/07/2026", "Rechazado"]];

  ngOnInit(): void {
    this.dtOptions = crearDtOptions({ titulo: 'Solicitudes de Permisos' });
    this.renderizarTabla();
  }

  badgeClass(valor: string): string {
    const map: Record<string, string> = {"Activo": "success", "Aprobado": "success", "Interesado": "info", "Reunión agendada": "info", "Pendiente": "warning", "Rechazado": "danger", "Inactivo": "neutral", "Incapacidad": "danger", "Vacaciones": "warning", "Nuevo": "neutral", "—": "neutral"};
    return map[valor] ?? 'neutral';
  }

}
