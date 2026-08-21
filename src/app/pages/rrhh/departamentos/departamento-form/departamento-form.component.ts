import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DepartamentosService } from '../../../../core/departamentos.service';

@Component({
  selector: 'app-departamento-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './departamento-form.component.html',
  styleUrl: './departamento-form.component.scss'
})
export class DepartamentoFormComponent implements OnInit {
  esEdicion = false;
  id: number | null = null;
  nombre = '';
  descripcion = '';
  jefeUsuarioId: number | null = null;

  jefesDisponibles: { id: number; nombre: string; rol_nombre: string }[] = [];

  cargando = false;
  guardando = false;
  errorMensaje = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private departamentosService: DepartamentosService
  ) {}

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    this.esEdicion = !!idParam;
    this.id = idParam ? Number(idParam) : null;

    this.departamentosService.listarJefesDisponibles().subscribe({
      next: (data) => { this.jefesDisponibles = data; }
    });

    if (this.esEdicion && this.id) {
      this.cargando = true;
      this.departamentosService.obtener(this.id).subscribe({
        next: (d: any) => {
          this.nombre = d.nombre;
          this.descripcion = d.descripcion || '';
          this.jefeUsuarioId = d.jefe_usuario_id;
          this.cargando = false;
        },
        error: () => { this.cargando = false; this.errorMensaje = 'No se pudo cargar el departamento'; }
      });
    }
  }

  guardar(): void {
    this.errorMensaje = '';
    if (!this.nombre.trim()) {
      this.errorMensaje = 'El nombre es obligatorio';
      return;
    }

    this.guardando = true;
    const payload = {
      nombre: this.nombre.trim(),
      descripcion: this.descripcion.trim() || undefined,
      jefeUsuarioId: this.jefeUsuarioId
    };

    const peticion = this.esEdicion && this.id
      ? this.departamentosService.actualizar(this.id, payload as any)
      : this.departamentosService.crear(payload as any);

    peticion.subscribe({
      next: () => this.router.navigate(['/rrhh/departamentos']),
      error: (err) => {
        this.guardando = false;
        this.errorMensaje = err?.error?.mensaje || 'Ocurrió un error al guardar';
      }
    });
  }
}