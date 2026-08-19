import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DataTablesModule } from 'angular-datatables';
import { TablaBaseComponent } from '../../../core/tabla-base.component';
import { crearDtOptions } from '../../../core/datatables-config';

@Component({
  selector: 'app-origen-canal',
  standalone: true,
  imports: [CommonModule, DataTablesModule],
  templateUrl: './origen-canal.component.html',
  styleUrls: ['./origen-canal.component.scss']
})
export class OrigenCanalComponent extends TablaBaseComponent implements OnInit {
  columns = ["Cliente", "Canal", "Origen", "Fecha"];
  rows = [["Grupo Alta Vista", "Llamada", "Referido", "20/07/2026"], ["Distribuidora Norte", "Correo", "Sitio web", "18/07/2026"], ["Comercial San Rafael", "WhatsApp", "Feria comercial", "12/07/2026"]];

  ngOnInit(): void {
    this.dtOptions = crearDtOptions({ titulo: 'Origen y Canal de Contacto' });
    this.renderizarTabla();
  }

  badgeClass(valor: string): string {
    const map: Record<string, string> = {"Activo": "success", "Aprobado": "success", "Interesado": "info", "Reunión agendada": "info", "Pendiente": "warning", "Rechazado": "danger", "Inactivo": "neutral", "Incapacidad": "danger", "Vacaciones": "warning", "Nuevo": "neutral", "—": "neutral"};
    return map[valor] ?? 'neutral';
  }

}
