import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DataTablesModule } from 'angular-datatables';
import { TablaBaseComponent } from '../../../core/tabla-base.component';
import { crearDtOptions } from '../../../core/datatables-config';

@Component({
  selector: 'app-anuncios',
  standalone: true,
  imports: [CommonModule, DataTablesModule],
  templateUrl: './anuncios.component.html',
  styleUrls: ['./anuncios.component.scss']
})
export class AnunciosComponent extends TablaBaseComponent implements OnInit {
  columns = ["Título", "Área", "Autor", "Fecha"];
  rows = [["Actualización de horario", "Operaciones", "Rosa Mejía", "01/08/2026"], ["Capacitación de bienvenida", "Recursos Humanos", "Ana Gómez", "29/07/2026"], ["Meta comercial de agosto", "Comercial", "Fernanda Dubón", "28/07/2026"]];

  ngOnInit(): void {
    this.dtOptions = crearDtOptions({ titulo: 'Anuncios' });
    this.renderizarTabla();
  }

  badgeClass(valor: string): string {
    const map: Record<string, string> = {"Activo": "success", "Aprobado": "success", "Interesado": "info", "Reunión agendada": "info", "Pendiente": "warning", "Rechazado": "danger", "Inactivo": "neutral", "Incapacidad": "danger", "Vacaciones": "warning", "Nuevo": "neutral", "—": "neutral"};
    return map[valor] ?? 'neutral';
  }

}
