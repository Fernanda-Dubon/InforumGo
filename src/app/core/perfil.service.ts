import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { MiPerfil } from './models/perfil.model';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class PerfilService {
  private apiUrl = `${environment.apiUrl}/perfil`;

  constructor(private http: HttpClient) {}

  obtener(): Observable<MiPerfil> {
    return this.http.get<MiPerfil>(this.apiUrl);
  }

  actualizarNombre(nombre: string): Observable<{ mensaje: string }> {
    return this.http.put<{ mensaje: string }>(this.apiUrl, { nombre });
  }

  cambiarPassword(passwordActual: string, passwordNuevo: string): Observable<{ mensaje: string }> {
    return this.http.put<{ mensaje: string }>(`${this.apiUrl}/password`, { passwordActual, passwordNuevo });
  }

  subirFoto(archivo: File): Observable<{ mensaje: string; fotoPerfil: string }> {
    const formData = new FormData();
    formData.append('foto', archivo);
    return this.http.post<{ mensaje: string; fotoPerfil: string }>(`${this.apiUrl}/foto`, formData);
  }

  // Ahora foto_perfil YA es la URL completa de Cloudinary, no hace falta armarla.
  urlFoto(fotoPerfil: string | null): string | null {
    return fotoPerfil || null;
  }
}