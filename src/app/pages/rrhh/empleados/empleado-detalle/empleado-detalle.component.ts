import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { EmpleadosService } from '../../../../core/empleados.service';
import { Empleado } from '../../../../core/models/empleado.model';

@Component({
  selector: 'app-empleado-detalle',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './empleado-detalle.component.html',
  styleUrl: './empleado-detalle.component.scss'
})
export class EmpleadoDetalleComponent implements OnInit {
  empleado: Empleado | null = null;
  cargando = true;

  constructor(private route: ActivatedRoute, private empleadosService: EmpleadosService) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.empleadosService.obtener(id).subscribe({
      next: (data) => { this.empleado = data; this.cargando = false; },
      error: () => { this.cargando = false; }
    });
  }

  iniciales(nombre: string): string {
    return nombre.split(' ').slice(0, 2).map(p => p.charAt(0)).join('').toUpperCase();
  }
}