import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PuestosService } from '../../../core/puestos.service';
import { Puesto } from '../../../core/models/empleado.model';

@Component({
  selector: 'app-puestos',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './puestos.component.html',
  styleUrls: ['./puestos.component.scss']
})
export class PuestosComponent implements OnInit {
  puestos: Puesto[] = [];
  search = '';
  cargando = true;
  errorEliminar = '';

  constructor(private puestosService: PuestosService) {}

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.puestosService.listar().subscribe({
      next: (data) => { this.puestos = data; this.cargando = false; },
      error: () => { this.cargando = false; }
    });
  }

  get filtrados(): Puesto[] {
    if (!this.search.trim()) return this.puestos;
    const q = this.search.toLowerCase();
    return this.puestos.filter(p =>
      p.nombre.toLowerCase().includes(q) || (p.departamento_nombre || '').toLowerCase().includes(q)
    );
  }

  eliminar(p: Puesto): void {
    const confirmado = confirm(`¿Eliminar el puesto "${p.nombre}"?`);
    if (!confirmado) return;

    this.errorEliminar = '';
    this.puestosService.eliminar(p.id).subscribe({
      next: () => this.cargar(),
      error: (err) => {
        this.errorEliminar = err?.error?.mensaje || 'No se pudo eliminar el puesto';
      }
    });
  }
}