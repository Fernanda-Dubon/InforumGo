import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { EmpleadosService } from '../../../core/empleados.service';
import { Empleado } from '../../../core/models/empleado.model';

@Component({
  selector: 'app-empleados',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './empleados.component.html',
  styleUrls: ['./empleados.component.scss']
})
export class EmpleadosComponent implements OnInit {
  empleados: Empleado[] = [];
  search = '';
  vistaActual: 'activos' | 'inactivos' = 'activos';
  cargando = true;

  constructor(private empleadosService: EmpleadosService) {}

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.empleadosService.listar().subscribe({
      next: (data) => { this.empleados = data; this.cargando = false; },
      error: () => { this.cargando = false; }
    });
  }

  get empleadosFiltrados(): Empleado[] {
    const activoEsperado = this.vistaActual === 'activos' ? 1 : 0;
    let lista = this.empleados.filter(e => e.activo === activoEsperado);

    if (this.search.trim()) {
      const q = this.search.toLowerCase();
      lista = lista.filter(e =>
        e.nombre_completo.toLowerCase().includes(q) ||
        e.codigo.toLowerCase().includes(q) ||
        e.identidad.toLowerCase().includes(q)
      );
    }

    return lista;
  }

  get totalActivos(): number {
    return this.empleados.filter(e => e.activo === 1).length;
  }

  get totalInactivos(): number {
    return this.empleados.filter(e => e.activo === 0).length;
  }

  iniciales(nombre: string): string {
    return nombre.split(' ').slice(0, 2).map(p => p.charAt(0)).join('').toUpperCase();
  }

  eliminar(empleado: Empleado): void {
    const confirmado = confirm(`¿Eliminar a "${empleado.nombre_completo}"? Esta acción no se puede deshacer.`);
    if (!confirmado) return;

    this.empleadosService.eliminar(empleado.id).subscribe({
      next: () => this.cargar(),
      error: () => alert('No se pudo eliminar el empleado')
    });
  }
}