import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DepartamentosService } from '../../../core/departamentos.service';
import { Departamento } from '../../../core/models/empleado.model';

@Component({
  selector: 'app-departamentos',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './departamentos.component.html',
  styleUrls: ['./departamentos.component.scss']
})
export class DepartamentosComponent implements OnInit {
  departamentos: Departamento[] = [];
  search = '';
  cargando = true;
  errorEliminar = '';

  constructor(private departamentosService: DepartamentosService) {}

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.departamentosService.listar().subscribe({
      next: (data) => { this.departamentos = data; this.cargando = false; },
      error: () => { this.cargando = false; }
    });
  }

  get filtrados(): Departamento[] {
    if (!this.search.trim()) return this.departamentos;
    const q = this.search.toLowerCase();
    return this.departamentos.filter(d => d.nombre.toLowerCase().includes(q));
  }

  eliminar(d: Departamento): void {
    const confirmado = confirm(`¿Eliminar el departamento "${d.nombre}"?`);
    if (!confirmado) return;

    this.errorEliminar = '';
    this.departamentosService.eliminar(d.id).subscribe({
      next: () => this.cargar(),
      error: (err) => {
        this.errorEliminar = err?.error?.mensaje || 'No se pudo eliminar el departamento';
      }
    });
  }
}