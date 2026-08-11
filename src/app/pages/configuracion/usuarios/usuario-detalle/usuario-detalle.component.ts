import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { UsuariosService } from '../../../../core/usuarios.service';
import { RolesService } from '../../../../core/roles.service';
import { Usuario } from '../../../../core/models/usuario.model';
import { Permiso } from '../../../../core/models/rol.model';

@Component({
  selector: 'app-usuario-detalle',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './usuario-detalle.component.html',
  styleUrl: './usuario-detalle.component.scss'
})
export class UsuarioDetalleComponent implements OnInit {
  usuario: Usuario | null = null;
  permisos: Permiso[] = [];
  cargando = true;

  constructor(
    private route: ActivatedRoute,
    private usuariosService: UsuariosService,
    private rolesService: RolesService
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    this.usuariosService.obtener(id).subscribe({
      next: (usuario) => {
        this.usuario = usuario;

        if (usuario.rol_id) {
          this.rolesService.obtener(usuario.rol_id).subscribe({
            next: (rol) => { this.permisos = rol.permisos || []; this.cargando = false; },
            error: () => { this.cargando = false; }
          });
        } else {
          this.cargando = false;
        }
      },
      error: () => { this.cargando = false; }
    });
  }
}