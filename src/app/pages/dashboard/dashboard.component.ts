import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/auth.service'

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent {
  constructor(private auth: AuthService) {}

  get puedeVerRrhh(): boolean {
    return this.auth.tienePermiso('dashboard.ver_rrhh');
  }

  get puedeVerComercial(): boolean {
    return this.auth.tienePermiso('dashboard.ver_comercial');
  }

  kpisRrhh = [
    { label: 'Solicitudes pendientes', value: '12', icon: 'bi-hourglass-split', trend: '+3 hoy' },
    { label: 'Colaboradores activos', value: '86', icon: 'bi-people', trend: '+2 este mes' },
    { label: 'Incapacidades activas', value: '4', icon: 'bi-file-medical', trend: '-1 esta semana' },
    { label: 'Vacaciones por vencer', value: '7', icon: 'bi-sun', trend: 'próx. 30 días' },
  ];

  kpisComercial = [
    { label: 'Clientes contactados (mes)', value: '58', icon: 'bi-telephone-outbound' },
    { label: 'Reuniones agendadas', value: '15', icon: 'bi-calendar-check' },
    { label: 'Clientes interesados', value: '23', icon: 'bi-graph-up-arrow' },
    { label: 'Seguimientos pendientes', value: '9', icon: 'bi-clock-history' },
  ];

  ausenciasHoy = [
    { nombre: 'Carlos Ramírez', area: 'Tecnología', tipo: 'Vacaciones', estado: 'Aprobado' },
    { nombre: 'María Torres', area: 'Comercial', tipo: 'Permiso', estado: 'Pendiente' },
    { nombre: 'Luis Peña', area: 'Operaciones', tipo: 'Incapacidad', estado: 'Aprobado' },
  ];

  actividadComercial = [
    { cliente: 'Grupo Alta Vista', canal: 'Llamada', estado: 'Interesado', responsable: 'F. Dubón' },
    { cliente: 'Distribuidora Norte', canal: 'Correo', estado: 'Nuevo', responsable: 'J. Alvarado' },
    { cliente: 'Comercial San Rafael', canal: 'WhatsApp', estado: 'Reunión agendada', responsable: 'F. Dubón' },
  ];

  estadoBadge(estado: string): string {
    switch (estado) {
      case 'Aprobado': return 'success';
      case 'Pendiente': return 'warning';
      case 'Interesado':
      case 'Reunión agendada': return 'info';
      case 'Nuevo': return 'neutral';
      default: return 'neutral';
    }
  }
}
