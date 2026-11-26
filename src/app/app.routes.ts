import { Routes } from '@angular/router';
import { MainComponent } from './layout/main/main.component';
import { LoginComponent } from './pages/login/login.component';
import { OlvidePasswordComponent } from './pages/olvide-password/olvide-password.component';
import { RestablecerPasswordComponent } from './pages/restablecer-password/restablecer-password.component';
import { CambiarPasswordComponent } from './pages/cambiar-password/cambiar-password.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { EmpleadosComponent } from './pages/rrhh/empleados/empleados.component';
import { DepartamentosComponent } from './pages/rrhh/departamentos/departamentos.component';
import { PuestosComponent } from './pages/rrhh/puestos/puestos.component';
import { PermisosComponent } from './pages/rrhh/permisos/permisos.component';
import { IncapacidadesComponent } from './pages/rrhh/incapacidades/incapacidades.component';
import { VacacionesComponent } from './pages/rrhh/vacaciones/vacaciones.component';
import { ClientesComponent } from './pages/comercial/clientes/clientes.component';
import { AnunciosComponent } from './pages/novedades/anuncios/anuncios.component';
import { CalendarioAusenciasComponent } from './pages/novedades/calendario-ausencias/calendario-ausencias.component';
import { UsuariosComponent } from './pages/configuracion/usuarios/usuarios.component';
import { RolesPermisosComponent } from './pages/configuracion/roles-permisos/roles-permisos.component';
import { authGuard } from './core/auth.guard';
import { RolFormComponent } from './pages/configuracion/roles-permisos/rol-form/rol-form.component';
import { RolDetalleComponent } from './pages/configuracion/roles-permisos/rol-detalle/rol-detalle.component';
import { UsuarioFormComponent } from './pages/configuracion/usuarios/usuario-form/usuario-form.component';
import { UsuarioDetalleComponent } from './pages/configuracion/usuarios/usuario-detalle/usuario-detalle.component';
import { permisoGuard } from './core/permiso.guard';
import { EmpleadoFormComponent } from './pages/rrhh/empleados/empleado-form/empleado-form.component';
import { EmpleadoDetalleComponent } from './pages/rrhh/empleados/empleado-detalle/empleado-detalle.component';
import { DepartamentoFormComponent } from './pages/rrhh/departamentos/departamento-form/departamento-form.component';
import { PuestoFormComponent } from './pages/rrhh/puestos/puesto-form/puesto-form.component';
import { PermisoFormComponent } from './pages/rrhh/permisos/permiso-form/permiso-form.component';
import { PermisoDetalleComponent } from './pages/rrhh/permisos/permiso-detalle/permiso-detalle.component';
import { IncapacidadFormComponent } from './pages/rrhh/incapacidades/incapacidad-form/incapacidad-form.component';
import { IncapacidadDetalleComponent } from './pages/rrhh/incapacidades/incapacidad-detalle/incapacidad-detalle.component';
import { PerfilComponent } from './pages/perfil/perfil.component';
import { VacacionFormComponent } from './pages/rrhh/vacaciones/vacaciones-form/vacaciones-form.component';
import { VacacionDetalleComponent } from './pages/rrhh/vacaciones/vacaciones-detalle/vacaciones-detalle.component';
import { FeriadosComponent } from './pages/configuracion/feriados/feriados.component';
import { DestinatariosSolicitudesComponent } from './pages/configuracion/destinatarios-solicitudes/destinatarios-solicitudes.component';
import { AnuncioFormComponent } from './pages/novedades/anuncios/anuncio-form/anuncio-form.component';
import { AnuncioDetalleComponent } from './pages/novedades/anuncios/anuncio-detalle/anuncio-detalle.component';
import { ClienteFormComponent } from './pages/comercial/clientes/cliente-form/cliente-form.component';
import { ClienteDetalleComponent } from './pages/comercial/clientes/cliente-detalle/cliente-detalle.component';
import { DiasCompensatoriosComponent } from './pages/rrhh/dias-compensatorios/dias-compensatorios.component';
import { SectoresComponent } from './pages/comercial/sectores/sectores.component';
import { AgendaSeguimientosComponent } from './pages/comercial/agenda-seguimientos/agenda-seguimientos.component';
import { ConfiguracionComercialComponent } from './pages/comercial/configuracion-comercial/configuracion-comercial.component';
import { PlantillasComponent } from './pages/comercial/plantillas/plantillas.component';
import { PlantillaFormComponent } from './pages/comercial/plantillas/plantilla-form/plantilla-form.component';
import { PlantillaDetalleComponent } from './pages/comercial/plantillas/plantilla-detalle/plantilla-detalle.component';
import { EnviosComponent } from './pages/comercial/envios/envios.component';
import { EnvioNuevoComponent } from './pages/comercial/envios/envio-nuevo/envio-nuevo.component';
import { CuentaVacacionesComponent } from './pages/rrhh/cuenta-vacaciones/cuenta-vacaciones.component';
import { PermisoAsignarComponent } from './pages/rrhh/permisos/permiso-asignar/permiso-asignar.component';
import { IncapacidadAsignarComponent } from './pages/rrhh/incapacidades/incapacidad-asignar/incapacidad-asignar.component';
import { VacacionesEquipoComponent } from './pages/rrhh/vacaciones-equipo/vacaciones-equipo.component';
import { VacacionesAsignarComponent } from './pages/rrhh/vacaciones/vacaciones-asignar/vacaciones-asignar.component';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: 'olvide-password', component: OlvidePasswordComponent },
  { path: 'restablecer-password', component: RestablecerPasswordComponent },
  // Primer ingreso con contraseña temporal: elegir la contraseña nueva (requiere sesión)
  { path: 'cambiar-password', component: CambiarPasswordComponent, canActivate: [authGuard] },
  
  {
    path: '',
    component: MainComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: DashboardComponent },

      { path: 'rrhh/vacaciones', component: VacacionesComponent, canActivate: [permisoGuard], data: { permiso: 'vacaciones.ver' } },
      // Vacaciones del equipo: lista de solo lectura con los días disponibles de los empleados a cargo del jefe.
      { path: 'rrhh/vacaciones-equipo', component: VacacionesEquipoComponent, canActivate: [permisoGuard], data: { permiso: 'vacaciones.ver_equipo' } },
      // Cuenta de vacaciones: rebajar días disponibles de los empleados (con registro). Solo quien tenga el permiso.
      { path: 'rrhh/cuenta-vacaciones', component: CuentaVacacionesComponent, canActivate: [permisoGuard], data: { permiso: 'cuenta_vacaciones.gestionar' } },
      { path: 'rrhh/dias-compensatorios', component: DiasCompensatoriosComponent, canActivate: [permisoGuard], data: { permiso: 'compensatorios.ver' } },
      { path: 'rrhh/vacaciones/nuevo', component: VacacionFormComponent, canActivate: [permisoGuard], data: { permiso: 'vacaciones.crear' } },
      // Asignar vacaciones a un empleado (jefes o quien tenga el permiso). Va ANTES de 'rrhh/vacaciones/:id'.
      { path: 'rrhh/vacaciones/asignar', component: VacacionesAsignarComponent, canActivate: [permisoGuard], data: { permiso: 'vacaciones.asignar' } },
      // Sin permiso exigido en la ruta: quien fue copiado en la solicitud puede abrirla aunque su rol no tenga "vacaciones.ver". El backend decide si puede verla.
      { path: 'rrhh/vacaciones/:id', component: VacacionDetalleComponent },
      { path: 'rrhh/vacaciones/:id/editar', component: VacacionFormComponent, canActivate: [permisoGuard], data: { permiso: 'vacaciones.editar' } },

      { path: 'comercial/clientes', component: ClientesComponent, canActivate: [permisoGuard], data: { permiso: 'clientes.ver' } },
      { path: 'comercial/clientes/nuevo', component: ClienteFormComponent, canActivate: [permisoGuard], data: { permiso: 'clientes.crear' } },
      { path: 'comercial/clientes/:id', component: ClienteDetalleComponent, canActivate: [permisoGuard], data: { permiso: 'clientes.ver' } },
      { path: 'comercial/clientes/:id/editar', component: ClienteFormComponent, canActivate: [permisoGuard], data: { permiso: 'clientes.editar' } },
      { path: 'comercial/sectores', component: SectoresComponent, canActivate: [permisoGuard], data: { permiso: 'sectores.ver' } },
      { path: 'comercial/agenda', component: AgendaSeguimientosComponent, canActivate: [permisoGuard], data: { permiso: 'seguimientos.ver' } },
      { path: 'comercial/configuracion', component: ConfiguracionComercialComponent, canActivate: [permisoGuard], data: { permiso: 'configuracion_comercial.editar' } },

      { path: 'novedades/anuncios', component: AnunciosComponent, canActivate: [permisoGuard], data: { permiso: 'anuncios.ver' } },
      { path: 'novedades/anuncios/nuevo', component: AnuncioFormComponent, canActivate: [permisoGuard], data: { permiso: 'anuncios.crear' } },
      { path: 'novedades/anuncios/:id', component: AnuncioDetalleComponent, canActivate: [permisoGuard], data: { permiso: 'anuncios.ver' } },
      { path: 'novedades/anuncios/:id/editar', component: AnuncioFormComponent, canActivate: [permisoGuard], data: { permiso: 'anuncios.editar' } },
      { path: 'novedades/calendario-ausencias', component: CalendarioAusenciasComponent, canActivate: [permisoGuard], data: { permiso: 'calendario.ver' } },

      { path: 'configuracion/usuarios', component: UsuariosComponent, canActivate: [permisoGuard], data: { permiso: 'usuarios.ver' } },
      // Quiénes reciben siempre los correos de solicitudes (además del jefe). Solo quien tenga el permiso.
      { path: 'configuracion/destinatarios-solicitudes', component: DestinatariosSolicitudesComponent, canActivate: [permisoGuard], data: { permiso: 'destinatarios_solicitudes.editar' } },
      { path: 'configuracion/usuarios/nuevo', component: UsuarioFormComponent, canActivate: [permisoGuard], data: { permiso: 'usuarios.crear' } },
      { path: 'configuracion/usuarios/:id', component: UsuarioDetalleComponent, canActivate: [permisoGuard], data: { permiso: 'usuarios.ver' } },
      { path: 'configuracion/usuarios/:id/editar', component: UsuarioFormComponent, canActivate: [permisoGuard], data: { permiso: 'usuarios.editar' } },

      { path: 'configuracion/roles-permisos', component: RolesPermisosComponent, canActivate: [permisoGuard], data: { permiso: 'roles.ver' } },
      { path: 'configuracion/roles-permisos/nuevo', component: RolFormComponent, canActivate: [permisoGuard], data: { permiso: 'roles.crear' } },
      { path: 'configuracion/roles-permisos/:id', component: RolDetalleComponent, canActivate: [permisoGuard], data: { permiso: 'roles.ver' } },
      { path: 'configuracion/roles-permisos/:id/editar', component: RolFormComponent, canActivate: [permisoGuard], data: { permiso: 'roles.editar' } },

      { path: 'rrhh/empleados', component: EmpleadosComponent, canActivate: [permisoGuard], data: { permiso: 'empleados.ver' } },
      { path: 'rrhh/empleados/nuevo', component: EmpleadoFormComponent, canActivate: [permisoGuard], data: { permiso: 'empleados.crear' } },
      { path: 'rrhh/empleados/:id', component: EmpleadoDetalleComponent, canActivate: [permisoGuard], data: { permiso: 'empleados.ver' } },
      { path: 'rrhh/empleados/:id/editar', component: EmpleadoFormComponent, canActivate: [permisoGuard], data: { permiso: 'empleados.editar' } },
      
      { path: 'rrhh/departamentos', component: DepartamentosComponent, canActivate: [permisoGuard], data: { permiso: 'departamentos.ver' } },
      { path: 'rrhh/departamentos/nuevo', component: DepartamentoFormComponent, canActivate: [permisoGuard], data: { permiso: 'departamentos.crear' } },
      { path: 'rrhh/departamentos/:id/editar', component: DepartamentoFormComponent, canActivate: [permisoGuard], data: { permiso: 'departamentos.editar' } },

      { path: 'rrhh/puestos', component: PuestosComponent, canActivate: [permisoGuard], data: { permiso: 'puestos.ver' } },
      { path: 'rrhh/puestos/nuevo', component: PuestoFormComponent, canActivate: [permisoGuard], data: { permiso: 'puestos.crear' } },
      { path: 'rrhh/puestos/:id/editar', component: PuestoFormComponent, canActivate: [permisoGuard], data: { permiso: 'puestos.editar' } },

      { path: 'rrhh/permisos', component: PermisosComponent, canActivate: [permisoGuard], data: { permiso: 'permisos.ver' } },
      { path: 'rrhh/permisos/nuevo', component: PermisoFormComponent, canActivate: [permisoGuard], data: { permiso: 'permisos.crear' } },
      // Asignar un permiso a un empleado (jefes o quien tenga el permiso). Va ANTES de 'rrhh/permisos/:id'.
      { path: 'rrhh/permisos/asignar', component: PermisoAsignarComponent, canActivate: [permisoGuard], data: { permiso: 'permisos.asignar' } },
      // Sin permiso exigido en la ruta: quien fue copiado en la solicitud puede abrirla aunque su rol no tenga "permisos.ver". El backend decide si puede verla.
      { path: 'rrhh/permisos/:id', component: PermisoDetalleComponent },
      { path: 'rrhh/permisos/:id/editar', component: PermisoFormComponent, canActivate: [permisoGuard], data: { permiso: 'permisos.editar' } },

      { path: 'rrhh/incapacidades', component: IncapacidadesComponent, canActivate: [permisoGuard], data: { permiso: 'incapacidades.ver' } },
      { path: 'rrhh/incapacidades/nuevo', component: IncapacidadFormComponent, canActivate: [permisoGuard], data: { permiso: 'incapacidades.crear' } },
      // Asignar una incapacidad a un empleado (jefes o quien tenga el permiso). Va ANTES de 'rrhh/incapacidades/:id'.
      { path: 'rrhh/incapacidades/asignar', component: IncapacidadAsignarComponent, canActivate: [permisoGuard], data: { permiso: 'incapacidades.asignar' } },
      // Sin permiso exigido en la ruta: quien fue copiado en la solicitud puede abrirla aunque su rol no tenga "incapacidades.ver". El backend decide si puede verla.
      { path: 'rrhh/incapacidades/:id', component: IncapacidadDetalleComponent },
      { path: 'rrhh/incapacidades/:id/editar', component: IncapacidadFormComponent, canActivate: [permisoGuard], data: { permiso: 'incapacidades.editar' } },

      { path: 'configuracion/feriados', component: FeriadosComponent },
      
      { path: 'perfil', component: PerfilComponent },

      { path: 'comercial/plantillas', component: PlantillasComponent, canActivate: [permisoGuard], data: { permiso: 'plantillas.ver' } },
      { path: 'comercial/plantillas/nueva', component: PlantillaFormComponent, canActivate: [permisoGuard], data: { permiso: 'plantillas.crear' } },
      { path: 'comercial/plantillas/:id', component: PlantillaDetalleComponent, canActivate: [permisoGuard], data: { permiso: 'plantillas.ver' } },
      { path: 'comercial/plantillas/:id/editar', component: PlantillaFormComponent, canActivate: [permisoGuard], data: { permiso: 'plantillas.editar' } },
      { path: 'comercial/envios', component: EnviosComponent, canActivate: [permisoGuard], data: { permiso: 'envios.ver' } },
      { path: 'comercial/envios/nuevo', component: EnvioNuevoComponent, canActivate: [permisoGuard], data: { permiso: 'envios.crear' } },
       
    ]
  },
  { path: '**', redirectTo: 'dashboard' }
];
