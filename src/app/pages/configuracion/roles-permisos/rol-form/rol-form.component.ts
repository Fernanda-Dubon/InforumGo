import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { RolesService } from '../../../../core/roles.service';
import { PermisosService } from '../../../../core/permisos.service';
import { Permiso } from '../../../../core/models/rol.model';
import { obtenerConfigModulo } from '../../../../core/modulo-config';

interface GrupoModulo {
  modulo: string;
  label: string;
  icon: string;
  permisos: Permiso[];
}

@Component({
  selector: 'app-rol-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './rol-form.component.html',
  styleUrl: './rol-form.component.scss'
})
export class RolFormComponent implements OnInit {
  esEdicion = false;
  rolId: number | null = null;

  nombre = '';
  descripcion = '';
  grupos: GrupoModulo[] = [];
  seleccionados = new Set<number>();

  cargando = true;
  guardando = false;
  errorMensaje = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private rolesService: RolesService,
    private permisosService: PermisosService
  ) {}

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    this.esEdicion = !!idParam;
    this.rolId = idParam ? Number(idParam) : null;

    this.permisosService.listarAgrupados().subscribe({
      next: (agrupados) => {
        this.grupos = Object.keys(agrupados).map(modulo => {
          const config = obtenerConfigModulo(modulo);
          return { modulo, label: config.label, icon: config.icon, permisos: agrupados[modulo] };
        });

        if (this.esEdicion && this.rolId) {
          this.cargarRolExistente(this.rolId);
        } else {
          this.cargando = false;
        }
      },
      error: () => { this.cargando = false; this.errorMensaje = 'No se pudieron cargar los permisos'; }
    });
  }

  cargarRolExistente(id: number): void {
    this.rolesService.obtener(id).subscribe({
      next: (rol) => {
        this.nombre = rol.nombre;
        this.descripcion = rol.descripcion || '';
        this.seleccionados = new Set((rol.permisos || []).map(p => p.id));
        this.cargando = false;
      },
      error: () => { this.cargando = false; this.errorMensaje = 'No se pudo cargar el rol'; }
    });
  }

  // ---- Manejo de checkboxes ----

  estaMarcado(permisoId: number): boolean {
    return this.seleccionados.has(permisoId);
  }

  alternarPermiso(permisoId: number): void {
    if (this.seleccionados.has(permisoId)) {
      this.seleccionados.delete(permisoId);
    } else {
      this.seleccionados.add(permisoId);
    }
  }

  moduloCompleto(grupo: GrupoModulo): boolean {
    return grupo.permisos.every(p => this.seleccionados.has(p.id));
  }

  alternarModulo(grupo: GrupoModulo): void {
    const completo = this.moduloCompleto(grupo);
    for (const p of grupo.permisos) {
      if (completo) this.seleccionados.delete(p.id);
      else this.seleccionados.add(p.id);
    }
  }

  seleccionarTodo(): void {
    for (const grupo of this.grupos) {
      for (const p of grupo.permisos) this.seleccionados.add(p.id);
    }
  }

  deseleccionarTodo(): void {
    this.seleccionados.clear();
  }

  // ---- Guardar ----

  guardar(): void {
    this.errorMensaje = '';

    if (!this.nombre.trim()) {
      this.errorMensaje = 'El nombre del rol es obligatorio';
      return;
    }

    this.guardando = true;
    const payload = {
      nombre: this.nombre.trim(),
      descripcion: this.descripcion.trim(),
      permisoIds: Array.from(this.seleccionados)
    };

    const peticion = this.esEdicion && this.rolId
      ? this.rolesService.actualizar(this.rolId, payload)
      : this.rolesService.crear(payload);

    peticion.subscribe({
      next: () => this.router.navigate(['/configuracion/roles-permisos']),
      error: (err) => {
        this.guardando = false;
        this.errorMensaje = err?.error?.mensaje || 'Ocurrió un error al guardar el rol';
      }
    });
  }
}