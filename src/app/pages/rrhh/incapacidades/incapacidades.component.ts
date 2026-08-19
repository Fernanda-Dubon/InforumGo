import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DataTablesModule } from 'angular-datatables';
import { TablaBaseComponent } from '../../../core/tabla-base.component';
import { crearDtOptions } from '../../../core/datatables-config';

@Component({
  selector: 'app-incapacidades',
  standalone: true,
  imports: [CommonModule, DataTablesModule],
  templateUrl: './incapacidades.component.html',
  styleUrls: ['./incapacidades.component.scss']
})
export class IncapacidadesComponent extends TablaBaseComponent implements OnInit {
  columns = ["Colaborador", "Diagnóstico", "Inicio", "Fin", "Estado"];
  rows = [["Luis Peña", "Gripe estacional", "18/07/2026", "22/07/2026", "Aprobado"], ["Ana Gómez", "Cirugía menor", "01/08/2026", "10/08/2026", "Pendiente"]];

  ngOnInit(): void {
    this.dtOptions = crearDtOptions({ titulo: 'Incapacidades' });
    this.renderizarTabla();
  }

  badgeClass(valor: string): string {
    const map: Record<string, string> = {"Activo": "success", "Aprobado": "success", "Interesado": "info", "Reunión agendada": "info", "Pendiente": "warning", "Rechazado": "danger", "Inactivo": "neutral", "Incapacidad": "danger", "Vacaciones": "warning", "Nuevo": "neutral", "—": "neutral"};
    return map[valor] ?? 'neutral';
  }

}
