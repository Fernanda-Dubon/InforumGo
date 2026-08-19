import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DataTablesModule } from 'angular-datatables';
import { TablaBaseComponent } from '../../../core/tabla-base.component';
import { crearDtOptions } from '../../../core/datatables-config';

@Component({
  selector: 'app-clientes',
  standalone: true,
  imports: [CommonModule, DataTablesModule],
  templateUrl: './clientes.component.html',
  styleUrls: ['./clientes.component.scss']
})
export class ClientesComponent extends TablaBaseComponent implements OnInit {
  columns = ["Empresa", "Rubro", "Contacto", "Teléfono", "Estado"];
  rows = [["Grupo Alta Vista", "Retail", "Sandra López", "+504 9988-1122", "Activo"], ["Distribuidora Norte", "Logística", "Pedro Cruz", "+504 3344-5566", "Activo"], ["Comercial San Rafael", "Alimentos", "Diana Reyes", "+504 9911-2233", "Inactivo"]];

  ngOnInit(): void {
    this.dtOptions = crearDtOptions({ titulo: 'Listado de Clientes' });
    this.renderizarTabla();
  }

  badgeClass(valor: string): string {
    const map: Record<string, string> = {"Activo": "success", "Aprobado": "success", "Interesado": "info", "Reunión agendada": "info", "Pendiente": "warning", "Rechazado": "danger", "Inactivo": "neutral", "Incapacidad": "danger", "Vacaciones": "warning", "Nuevo": "neutral", "—": "neutral"};
    return map[valor] ?? 'neutral';
  }

}
