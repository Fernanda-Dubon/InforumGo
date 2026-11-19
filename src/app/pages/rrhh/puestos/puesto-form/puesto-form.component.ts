import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { PuestosService } from '../../../../core/puestos.service';
import { DepartamentosService } from '../../../../core/departamentos.service';
import { Departamento } from '../../../../core/models/empleado.model';

@Component({
  selector: 'app-puesto-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './puesto-form.component.html',
  styleUrl: './puesto-form.component.scss'
})
export class PuestoFormComponent implements OnInit {
  esEdicion = false;
  id: number | null = null;
  nombre = '';
  descripcion = '';
  perfil = '';   // perfil del puesto: funciones, requisitos, etc.
  readonly PERFIL_MAX = 5000;
  departamentoId: number | null = null;

  departamentos: Departamento[] = [];
  cargando = true;
  guardando = false;
  errorMensaje = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private puestosService: PuestosService,
    private departamentosService: DepartamentosService
  ) {}

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    this.esEdicion = !!idParam;
    this.id = idParam ? Number(idParam) : null;

    this.departamentosService.listar().subscribe({
      next: (data) => {
        this.departamentos = data;
        if (this.esEdicion && this.id) {
          this.cargarPuestoExistente(this.id);
        } else {
          this.cargando = false;
        }
      },
      error: () => { this.cargando = false; this.errorMensaje = 'No se pudieron cargar los departamentos'; }
    });
  }

  cargarPuestoExistente(id: number): void {
    this.puestosService.obtener(id).subscribe({
      next: (p) => {
        this.nombre = p.nombre;
        this.descripcion = p.descripcion || '';
        this.perfil = p.perfil || '';
        this.departamentoId = p.departamento_id;
        this.cargando = false;
      },
      error: () => { this.cargando = false; this.errorMensaje = 'No se pudo cargar el puesto'; }
    });
  }

  guardar(): void {
    this.errorMensaje = '';
    if (!this.nombre.trim() || !this.departamentoId) {
      this.errorMensaje = 'Nombre y departamento son obligatorios';
      return;
    }

    this.guardando = true;
    const payload = {
      nombre: this.nombre.trim(),
      descripcion: this.descripcion.trim() || undefined,
      // En edición se envía vacío para poder borrar el perfil; el backend lo guarda como nulo
      perfil: this.perfil.trim() || (this.esEdicion ? '' : undefined),
      departamentoId: this.departamentoId
    };

    const peticion = this.esEdicion && this.id
      ? this.puestosService.actualizar(this.id, payload)
      : this.puestosService.crear(payload);

    peticion.subscribe({
      next: () => this.router.navigate(['/rrhh/puestos']),
      error: (err) => {
        this.guardando = false;
        this.errorMensaje = err?.error?.mensaje || 'Ocurrió un error al guardar';
      }
    });
  }
}