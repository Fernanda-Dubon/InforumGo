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
      tap(res => {
        localStorage.setItem('token', res.token);
        localStorage.setItem('usuario', JSON.stringify(res.usuario));
      })
    );
  }

  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  estaAutenticado(): boolean {
    return !!this.getToken();
  }

  getUsuario(): UsuarioSesion | null {
    const data = localStorage.getItem('usuario');
    return data ? JSON.parse(data) : null;
  }

  // Actualiza el nombre guardado en la sesión (ej. al editarlo desde Mi Perfil)
  // sin necesidad de volver a iniciar sesión para que se refleje en el sidebar.
  actualizarNombreEnSesion(nombre: string): void {
    const usuario = this.getUsuario();
    if (!usuario) return;
    usuario.nombre = nombre;
    localStorage.setItem('usuario', JSON.stringify(usuario));
  }

  // Igual que arriba, pero para la foto de perfil (al subir una nueva desde Mi Perfil).
  actualizarFotoEnSesion(fotoPerfil: string | null): void {
    const usuario = this.getUsuario();
    if (!usuario) return;
    usuario.fotoPerfil = fotoPerfil;
    localStorage.setItem('usuario', JSON.stringify(usuario));
  }

  // ----helpers de permisos ----

  getPermisos(): string[] {
    return this.getUsuario()?.permisos || [];
  }

  // Útil para pantallas que solo se gestionan desde Admin/RRHH y que no tienen
  // sus propios códigos de permiso (ej. Feriados).
  esAdminORRHH(): boolean {
    const rol = this.getUsuario()?.rolNombre;
    return rol === 'Admin' || rol === 'RRHH';
  }

  // Solo Admin (a diferencia de esAdminORRHH). Se usa donde ni siquiera RRHH
  // debe tener un privilegio total (ej. editar anuncios de otra persona).
  esAdmin(): boolean {
    return this.getUsuario()?.rolNombre === 'Admin';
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
}