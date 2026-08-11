import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { UsuariosService } from '../../../core/usuarios.service';
import { Usuario } from '../../../core/models/usuario.model';

@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './usuarios.component.html',
  styleUrls: ['./usuarios.component.scss']
})
export class UsuariosComponent implements OnInit {
  usuarios: Usuario[] = [];
  search = '';
  cargando = true;

  constructor(private usuariosService: UsuariosService) {}

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.usuariosService.listar().subscribe({
      next: (data) => { this.usuarios = data; this.cargando = false; },
      error: () => { this.cargando = false; }
    });
  }

  get usuariosFiltrados(): Usuario[] {
    if (!this.search.trim()) return this.usuarios;
    const q = this.search.toLowerCase();
    return this.usuarios.filter(u =>
      u.nombre.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
    );
  }

  alternarEstado(usuario: Usuario): void {
    const nuevoEstado = !usuario.activo;
    this.usuariosService.actualizarEstado(usuario.id, nuevoEstado).subscribe({
      next: () => this.cargar(),
      error: () => alert('No se pudo cambiar el estado del usuario')
    });
  }

  eliminar(usuario: Usuario): void {
    const confirmado = confirm(`¿Eliminar al usuario "${usuario.nombre}"? Esta acción no se puede deshacer.`);
    if (!confirmado) return;

    this.usuariosService.eliminar(usuario.id).subscribe({
      next: () => this.cargar(),
      error: () => alert('No se pudo eliminar el usuario')
    });
  }
}