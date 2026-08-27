import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ClientesService } from '../../../../core/clientes.service';
import { Cliente } from '../../../../core/models/cliente.model';

@Component({
  selector: 'app-cliente-detalle',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './cliente-detalle.component.html',
  styleUrl: './cliente-detalle.component.scss'
})
export class ClienteDetalleComponent implements OnInit {
  cliente: Cliente | null = null;
  cargando = true;

  constructor(private route: ActivatedRoute, private clientesService: ClientesService) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.clientesService.obtener(id).subscribe({
      next: (data) => { this.cliente = data; this.cargando = false; },
      error: () => { this.cargando = false; }
    });
  }

  iniciales(nombre: string): string {
    return nombre.split(' ').slice(0, 2).map(p => p.charAt(0)).join('').toUpperCase();
  }
}