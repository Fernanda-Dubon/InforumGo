import { Routes } from '@angular/router';
import { MainComponent } from './layout/main/main.component';
import { LoginComponent } from './pages/login/login.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { EmpleadosComponent } from './pages/rrhh/empleados/empleados.component';
import { DepartamentosComponent } from './pages/rrhh/departamentos/departamentos.component';
import { PuestosComponent } from './pages/rrhh/puestos/puestos.component';
import { PermisosComponent } from './pages/rrhh/permisos/permisos.component';
import { IncapacidadesComponent } from './pages/rrhh/incapacidades/incapacidades.component';
import { VacacionesComponent } from './pages/rrhh/vacaciones/vacaciones.component';
import { ClientesComponent } from './pages/comercial/clientes/clientes.component';
import { OrigenCanalComponent } from './pages/comercial/origen-canal/origen-canal.component';
import { MensajeriaComponent } from './pages/comercial/mensajeria/mensajeria.component';
import { HistorialClienteComponent } from './pages/comercial/historial-cliente/historial-cliente.component';
import { AnunciosComponent } from './pages/novedades/anuncios/anuncios.component';
import { CalendarioAusenciasComponent } from './pages/novedades/calendario-ausencias/calendario-ausencias.component';
import { UsuariosComponent } from './pages/configuracion/usuarios/usuarios.component';
import { RolesPermisosComponent } from './pages/configuracion/roles-permisos/roles-permisos.component';
import { authGuard } from './core/auth.guard';
import { RolFormComponent } from './pages/configuracion/roles-permisos/rol-form/rol-form.component';
import { RolDetalleComponent } from './pages/configuracion/roles-permisos/rol-detalle/rol-detalle.component';
import { UsuarioFormComponent } from './pages/configuracion/usuarios/usuario-form/usuario-form.component';
import { UsuarioDetalleComponent } from './pages/configuracion/usuarios/usuario-detalle/usuario-detalle.component';


export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  {
    path: '',
    component: MainComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: DashboardComponent },

      { path: 'rrhh/empleados', component: EmpleadosComponent },
      { path: 'rrhh/departamentos', component: DepartamentosComponent },
      { path: 'rrhh/puestos', component: PuestosComponent },
      { path: 'rrhh/permisos', component: PermisosComponent },
      { path: 'rrhh/incapacidades', component: IncapacidadesComponent },
      { path: 'rrhh/vacaciones', component: VacacionesComponent },

      { path: 'comercial/clientes', component: ClientesComponent },
      { path: 'comercial/origen-canal', component: OrigenCanalComponent },
      { path: 'comercial/mensajeria', component: MensajeriaComponent },
      { path: 'comercial/historial-cliente', component: HistorialClienteComponent },

      { path: 'novedades/anuncios', component: AnunciosComponent },
      { path: 'novedades/calendario-ausencias', component: CalendarioAusenciasComponent },

      { path: 'configuracion/usuarios', component: UsuariosComponent },
      { path: 'configuracion/roles-permisos', component: RolesPermisosComponent },

      { path: 'configuracion/roles-permisos', component: RolesPermisosComponent },
      { path: 'configuracion/roles-permisos/nuevo', component: RolFormComponent },
      { path: 'configuracion/roles-permisos/:id', component: RolDetalleComponent },
      { path: 'configuracion/roles-permisos/:id/editar', component: RolFormComponent },

      { path: 'configuracion/usuarios', component: UsuariosComponent },
      { path: 'configuracion/usuarios/nuevo', component: UsuarioFormComponent },
      { path: 'configuracion/usuarios/:id/editar', component: UsuarioFormComponent },

      { path: 'configuracion/usuarios', component: UsuariosComponent },
      { path: 'configuracion/usuarios/nuevo', component: UsuarioFormComponent },
      { path: 'configuracion/usuarios/:id', component: UsuarioDetalleComponent },
      { path: 'configuracion/usuarios/:id/editar', component: UsuarioFormComponent },
    ]
  },
  { path: '**', redirectTo: 'dashboard' }
];
