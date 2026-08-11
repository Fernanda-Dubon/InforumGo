import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { RolesService } from '../../../../core/roles.service';
import { Rol } from '../../../../core/models/rol.model';

@Component({
  selector: 'app-rol-detalle',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './rol-detalle.component.html',
  styleUrl: './rol-detalle.component.scss'
})
export class RolDetalleComponent implements OnInit {
  rol: Rol | null = null;
  cargando = true;

  constructor(private route: ActivatedRoute, private rolesService: RolesService) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.rolesService.obtener(id).subscribe({
      next: (data) => { this.rol = data; this.cargando = false; },
      error: () => { this.cargando = false; }
    });
  }
}