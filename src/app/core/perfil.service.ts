import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { MiPerfil } from './models/perfil.model';

@Injectable({ providedIn: 'root' })
export class PerfilService {
  private apiUrl = 'http://localhost:3000/api/perfil';
  readonly avataresUrl = 'http://localhost:3000/uploads/avatares';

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

  urlFoto(fotoPerfil: string | null): string | null {
    return fotoPerfil ? `${this.avataresUrl}/${fotoPerfil}` : null;
  }
}