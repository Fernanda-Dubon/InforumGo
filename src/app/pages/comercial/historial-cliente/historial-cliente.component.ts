import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DataTablesModule } from 'angular-datatables';
import { TablaBaseComponent } from '../../../core/tabla-base.component';
import { crearDtOptions } from '../../../core/datatables-config';

@Component({
  selector: 'app-historial-cliente',
  standalone: true,
  imports: [CommonModule, DataTablesModule],
  templateUrl: './historial-cliente.component.html',
  styleUrls: ['./historial-cliente.component.scss']
})
export class HistorialClienteComponent extends TablaBaseComponent implements OnInit {
  columns = ["Cliente", "Fecha", "Canal", "Estado resultante", "Responsable"];
  rows = [["Grupo Alta Vista", "20/07/2026", "Llamada", "Interesado", "F. Dubón"], ["Grupo Alta Vista", "25/07/2026", "Reunión", "Reunión agendada", "F. Dubón"], ["Distribuidora Norte", "18/07/2026", "Correo", "Nuevo", "J. Alvarado"]];

  ngOnInit(): void {
    this.dtOptions = crearDtOptions({ titulo: 'Historial de Clientes' });
    this.renderizarTabla();
  }

  badgeClass(valor: string): string {
    const map: Record<string, string> = {"Activo": "success", "Aprobado": "success", "Interesado": "info", "Reunión agendada": "info", "Pendiente": "warning", "Rechazado": "danger", "Inactivo": "neutral", "Incapacidad": "danger", "Vacaciones": "warning", "Nuevo": "neutral", "—": "neutral"};
    return map[valor] ?? 'neutral';
  }

}
