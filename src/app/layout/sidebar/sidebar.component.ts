import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';

interface NavLink {
  label: string;
  path: string;
  icon: string;
}

interface NavSection {
  title: string;
  links: NavLink[];
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss'
})
export class SidebarComponent {
  readonly sections: NavSection[] = [
    {
      title: 'Recursos Humanos',
      links: [
        { label: 'Empleados', path: '/rrhh/empleados', icon: 'bi-people' },
        { label: 'Departamentos', path: '/rrhh/departamentos', icon: 'bi-diagram-3' },
        { label: 'Puestos', path: '/rrhh/puestos', icon: 'bi-briefcase' },
        { label: 'Permisos', path: '/rrhh/permisos', icon: 'bi-file-earmark-text' },
        { label: 'Incapacidades', path: '/rrhh/incapacidades', icon: 'bi-file-medical' },
        { label: 'Vacaciones', path: '/rrhh/vacaciones', icon: 'bi-sun' },
      ]
    },
    {
      title: 'Comercial',
      links: [
        { label: 'Clientes', path: '/comercial/clientes', icon: 'bi-building' },
        { label: 'Origen', path: '/comercial/origen-canal', icon: 'bi-signpost-split' },
        { label: 'Mensajería', path: '/comercial/mensajeria', icon: 'bi-chat-dots' },
        { label: 'Historial Cliente', path: '/comercial/historial-cliente', icon: 'bi-clock-history' },
      ]
    },
    {
      title: 'Novedades',
      links: [
        { label: 'Anuncios', path: '/novedades/anuncios', icon: 'bi-megaphone' },
        { label: 'Calendario de Ausencias', path: '/novedades/calendario-ausencias', icon: 'bi-calendar3' },
      ]
    },
    {
      title: 'Configuración',
      links: [
        { label: 'Usuarios', path: '/configuracion/usuarios', icon: 'bi-person-gear' },
        { label: 'Roles Y Permisos', path: '/configuracion/roles-permisos', icon: 'bi-shield-lock' },
      ]
    }
  ];

  currentUser = {
    name: 'Fernanda Dubón',
    email: 'fernandndr005@gmail.com'
  };
}
