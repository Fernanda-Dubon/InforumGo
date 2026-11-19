import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';

interface UsuarioSesion {
  id: number;
  nombre: string;
  email: string;
  rolId: number;
  rolNombre: string;
  fotoPerfil: string | null;
  permisos: string[];
  departamentosLiderados: number[];
  /** true = entró con una contraseña temporal y debe elegir una nueva antes de usar la aplicación. */
  debeCambiarPassword?: boolean;
}

interface LoginResponse {
  token: string;
  usuario: UsuarioSesion;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private apiUrl = `${environment.apiUrl}/auth`;

  constructor(private http: HttpClient, private router: Router) {}

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/login`, { email, password }).pipe(
      tap(res => this.guardarSesion(res))
    );
  }

  // La sesión vive en sessionStorage: se borra al cerrar la pestaña/navegador.
  // ("Recuérdame" del login solo recuerda el usuario y la contraseña; no alarga la sesión.)
  private guardarSesion(res: LoginResponse): void {
    sessionStorage.setItem('token', res.token);
    sessionStorage.setItem('usuario', JSON.stringify(res.usuario));
  }

  /** ¿Entró con una contraseña temporal y todavía debe cambiarla? */
  debeCambiarPassword(): boolean {
    return !!this.getUsuario()?.debeCambiarPassword;
  }

  /** Primer ingreso: elige la contraseña nueva (confirmada) y recibe una sesión nueva, ya sin la marca de cambio obligatorio. */
  cambiarPasswordInicial(passwordNueva: string, confirmarPassword: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/cambiar-password-inicial`, { passwordNueva, confirmarPassword }).pipe(
      tap(res => this.guardarSesion(res))
    );
  }

  logout(): void {
    this.limpiarSesion();
    this.router.navigate(['/login']);
  }

  /** Cierre automático por inactividad: igual que logout, pero el login avisa el motivo. */
  cerrarPorInactividad(): void {
    this.limpiarSesion();
    this.router.navigate(['/login'], { queryParams: { motivo: 'inactividad' } });
  }

  getToken(): string | null {
    return localStorage.getItem('token') || sessionStorage.getItem('token');
  }

  estaAutenticado(): boolean {
    return !!this.getToken();
  }

  /** ¿El token guardado ya venció? (lee su fecha de expiración; sin token o ilegible = no se considera vencido). */
  tokenVencido(): boolean {
    const token = this.getToken();
    if (!token) return false;
    try {
      const carga = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      return typeof carga.exp === 'number' && carga.exp * 1000 <= Date.now();
    } catch {
      return false;
    }
  }

  /** Borra la sesión guardada sin navegar (la usa la guardia cuando el token ya venció). */
  limpiarSesion(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    localStorage.removeItem('ultimaActividad');
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('usuario');
  }

  getUsuario(): UsuarioSesion | null {
    const data = localStorage.getItem('usuario') || sessionStorage.getItem('usuario');
    return data ? JSON.parse(data) : null;
  }

  // Devuelve el storage donde vive la sesión actual, para que las funciones
  // de abajo actualicen el lugar correcto (sin asumir siempre localStorage).
  private storageActual(): Storage {
    return localStorage.getItem('token') ? localStorage : sessionStorage;
  }

  // Actualiza el nombre guardado en la sesión (ej. al editarlo desde Mi Perfil)
  // sin necesidad de volver a iniciar sesión para que se refleje en el sidebar.
  actualizarNombreEnSesion(nombre: string): void {
    const usuario = this.getUsuario();
    if (!usuario) return;
    usuario.nombre = nombre;
    this.storageActual().setItem('usuario', JSON.stringify(usuario));
  }

  // Igual que arriba, pero para la foto de perfil (al subir una nueva desde Mi Perfil).
  actualizarFotoEnSesion(fotoPerfil: string | null): void {
    const usuario = this.getUsuario();
    if (!usuario) return;
    usuario.fotoPerfil = fotoPerfil;
    this.storageActual().setItem('usuario', JSON.stringify(usuario));
  }

  // ----helpers de permisos ----

  getPermisos(): string[] {
    return this.getUsuario()?.permisos || [];
  }

  // Departamentos que este usuario lidera (jefe_usuario_id), embebidos en la
  // sesión al iniciar sesión — igual que los permisos, no se refrescan hasta
  // volver a iniciar sesión.
  getDepartamentosLiderados(): number[] {
    return this.getUsuario()?.departamentosLiderados || [];
  }

  lideraDepartamento(departamentoId: number | null | undefined): boolean {
    return !!departamentoId && this.getDepartamentosLiderados().includes(departamentoId);
  }

  /** ¿Lidera TODOS los departamentos indicados? (lista vacía = "Todos": no aplica). */
  lideraTodosLosDepartamentos(departamentoIds: number[] | null | undefined): boolean {
    return !!departamentoIds && departamentoIds.length > 0
      && departamentoIds.every(id => this.getDepartamentosLiderados().includes(id));
  }

  /** ¿El usuario tiene el permiso?*/
  tienePermiso(codigo: string): boolean {
    return this.getPermisos().includes(codigo);
  }

  /** ¿El usuario tiene AL MENOS UNO de estos permisos? */
  tieneAlgunPermiso(codigos: string[]): boolean {
    const propios = this.getPermisos();
    return codigos.some(c => propios.includes(c));
  }

    // ---- Recuperación de contraseña ----

  olvidePassword(email: string): Observable<{ mensaje: string }> {
    return this.http.post<{ mensaje: string }>(`${this.apiUrl}/olvide-password`, { email });
  }

  verificarTokenReset(token: string): Observable<{ valido: boolean }> {
    return this.http.get<{ valido: boolean }>(`${this.apiUrl}/verificar-token-reset/${token}`);
  }

  restablecerPassword(token: string, passwordNueva: string): Observable<{ mensaje: string }> {
    return this.http.post<{ mensaje: string }>(`${this.apiUrl}/restablecer-password`, { token, passwordNueva });
  }
}