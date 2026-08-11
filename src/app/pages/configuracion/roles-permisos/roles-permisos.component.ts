import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { RolesService } from '../../../core/roles.service';
import { Rol } from '../../../core/models/rol.model';

@Component({
  selector: 'app-roles-permisos',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './roles-permisos.component.html',
  styleUrls: ['./roles-permisos.component.scss']
})
export class RolesPermisosComponent implements OnInit {
  roles: Rol[] = [];
  search = '';
  cargando = true;

  constructor(private rolesService: RolesService) {}

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.rolesService.listar().subscribe({
      next: (data) => { this.roles = data; this.cargando = false; },
      error: () => { this.cargando = false; }
    });
  }

  get rolesFiltrados(): Rol[] {
    if (!this.search.trim()) return this.roles;
    const q = this.search.toLowerCase();
    return this.roles.filter(r => r.nombre.toLowerCase().includes(q));
  }

  eliminar(rol: Rol): void {
    const confirmado = confirm(`¿Eliminar el rol "${rol.nombre}"? Esta acción no se puede deshacer.`);
    if (!confirmado) return;

    this.rolesService.eliminar(rol.id).subscribe({
      next: () => this.cargar(),
      error: () => alert('No se pudo eliminar el rol')
    });
  }
}