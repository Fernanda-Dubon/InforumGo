import { Component, HostListener, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { PerfilService } from '../../core/perfil.service';
import { ConfirmDialogService } from '../../core/confirm-dialog.service';
import { LayoutService } from '../../core/layout.service';
import { ThemeToggleComponent } from '../theme-toggle/theme-toggle.component';

interface NavLink { label: string; path: string; icon: string; permiso?: string; }
interface NavSection { title: string; links: NavLink[]; }

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, ThemeToggleComponent],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss'
})
export class SidebarComponent implements OnInit {
  private readonly todasLasSecciones: NavSection[] = [
    {
      title: 'Recursos Humanos',
      links: [
        { label: 'Empleados', path: '/rrhh/empleados', icon: 'bi-people', permiso: 'empleados.ver' },
        { label: 'Departamentos', path: '/rrhh/departamentos', icon: 'bi-diagram-3', permiso: 'departamentos.ver' },
        { label: 'Puestos', path: '/rrhh/puestos', icon: 'bi-briefcase', permiso: 'puestos.ver' },
        { label: 'Permisos', path: '/rrhh/permisos', icon: 'bi-file-earmark-text', permiso: 'permisos.ver' },
        { label: 'Incapacidades', path: '/rrhh/incapacidades', icon: 'bi-file-medical', permiso: 'incapacidades.ver' },
        { label: 'Vacaciones', path: '/rrhh/vacaciones', icon: 'bi-sun', permiso: 'vacaciones.ver' },
        { label: 'Vacaciones del Equipo', path: '/rrhh/vacaciones-equipo', icon: 'bi-people-fill', permiso: 'vacaciones.ver_equipo' },
        { label: 'Cuenta de Vacaciones', path: '/rrhh/cuenta-vacaciones', icon: 'bi-wallet2', permiso: 'cuenta_vacaciones.gestionar' },
        { label: 'Días Compensatorios', path: '/rrhh/dias-compensatorios', icon: 'bi-calendar2-check', permiso: 'compensatorios.ver' },
      ]
    },
    {
      title: 'Comercial',
      links: [
        { label: 'Clientes', path: '/comercial/clientes', icon: 'bi-building', permiso: 'clientes.ver' },
        { label: 'Sectores', path: '/comercial/sectores', icon: 'bi-tags', permiso: 'sectores.ver' },
        { label: 'Agenda de Seguimientos', path: '/comercial/agenda', icon: 'bi-calendar-check', permiso: 'seguimientos.ver' },
        { label: 'Configuración Comercial', path: '/comercial/configuracion', icon: 'bi-gear', permiso: 'configuracion_comercial.editar' },
        { label: 'Plantillas de Correo', path: '/comercial/plantillas', icon: 'bi-file-earmark-text', permiso: 'plantillas.ver' },
        { label: 'Envíos de Correo', path: '/comercial/envios', icon: 'bi-send', permiso: 'envios.ver' },
      ]
    },
    {
      title: 'Novedades',
      links: [
        { label: 'Anuncios', path: '/novedades/anuncios', icon: 'bi-megaphone', permiso: 'anuncios.ver' },
        { label: 'Calendario de Ausencias', path: '/novedades/calendario-ausencias', icon: 'bi-calendar3', permiso: 'calendario.ver' },
      ]
    },
    {
      title: 'Configuración',
      links: [
        { label: 'Usuarios', path: '/configuracion/usuarios', icon: 'bi-person-gear', permiso: 'usuarios.ver' },
        { label: 'Roles Y Permisos', path: '/configuracion/roles-permisos', icon: 'bi-shield-lock', permiso: 'roles.ver' },
        { label: 'Feriados', path: '/configuracion/feriados', icon: 'bi-calendar-event' },
        { label: 'Destinatarios de Solicitudes', path: '/configuracion/destinatarios-solicitudes', icon: 'bi-envelope-check', permiso: 'destinatarios_solicitudes.editar' },
      ]
    }
  ];

  sections: NavSection[] = [];
  currentUser = { name: '', email: '', rol: '' };
  fotoUrl: string | null = null;
  anio = new Date().getFullYear(); // año del copyright

  constructor(
    private auth: AuthService,
    private perfilService: PerfilService,
    private confirmDialog: ConfirmDialogService,
    public layout: LayoutService
  ) {}

  ngOnInit(): void {
    this.sections = this.todasLasSecciones
      .map(seccion => ({
        ...seccion,
        links: seccion.links.filter(link => !link.permiso || this.auth.tienePermiso(link.permiso))
      }))
      .filter(seccion => seccion.links.length > 0);

    const usuario = this.auth.getUsuario();
    this.currentUser = {
      name: usuario?.nombre || '',
      email: usuario?.email || '',
      rol: usuario?.rolNombre || ''
    };
    this.fotoUrl = this.perfilService.urlFoto(usuario?.fotoPerfil || null);
  }

  // Cierra el menú móvil al navegar a cualquier link (para no dejarlo
  // tapando la pantalla después de elegir una opción).
  onLinkClick(): void {
    this.layout.cerrarSidebar();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.layout.cerrarSidebar();
  }

  async cerrarSesion(): Promise<void> {
    const confirmado = await this.confirmDialog.confirmar({
      titulo: 'Cerrar sesión',
      mensaje: '¿Estás seguro que deseas cerrar tu sesión?',
      textoConfirmar: 'Cerrar sesión',
      variante: 'peligro'
    });
    if (confirmado) this.auth.logout();
  }
}