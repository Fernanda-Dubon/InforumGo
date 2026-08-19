import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DataTablesModule } from 'angular-datatables';
import { TablaBaseComponent } from '../../../core/tabla-base.component';
import { crearDtOptions } from '../../../core/datatables-config';

@Component({
  selector: 'app-vacaciones',
  standalone: true,
  imports: [CommonModule, DataTablesModule],
  templateUrl: './vacaciones.component.html',
  styleUrls: ['./vacaciones.component.scss']
})
export class VacacionesComponent extends TablaBaseComponent implements OnInit {
  columns = ["Colaborador", "Días disponibles", "Solicitados", "Estado"];
  rows = [["Carlos Ramírez", "8", "5", "Aprobado"], ["María Torres", "3", "3", "Pendiente"], ["Ana Gómez", "12", "0", "—"]];

  ngOnInit(): void {
    this.dtOptions = crearDtOptions({ titulo: 'Vacaciones' });
    this.renderizarTabla();
  }

  badgeClass(valor: string): string {
    const map: Record<string, string> = {"Activo": "success", "Aprobado": "success", "Interesado": "info", "Reunión agendada": "info", "Pendiente": "warning", "Rechazado": "danger", "Inactivo": "neutral", "Incapacidad": "danger", "Vacaciones": "warning", "Nuevo": "neutral", "—": "neutral"};
    return map[valor] ?? 'neutral';
  }

}
