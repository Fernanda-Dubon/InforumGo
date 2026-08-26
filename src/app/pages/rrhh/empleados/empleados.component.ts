import { Component, OnInit } from '@angular/core'; //Componente Angular - Indica que se inicialará 
import { CommonModule } from '@angular/common'; //Importa funcionalidades comunes de Angular
import { RouterLink } from '@angular/router'; //Pemrite navegar entre páginas
import { DataTablesModule } from 'angular-datatables'; //Importa las funcionalidades de DataTable
import { EmpleadosService } from '../../../core/empleados.service'; //Comunicación con el backend del modulo
import { Empleado } from '../../../core/models/empleado.model';
import { TablaBaseComponent } from '../../../core/tabla-base.component';
import { crearDtOptions } from '../../../core/datatables-config';
import { ConfirmDialogService } from '../../../core/confirm-dialog.service';

@Component({ //indica que la clase a continuación es un componente
  selector: 'app-empleados', //Define el nombre HTML del componente
  standalone: true,
  imports: [CommonModule, RouterLink, DataTablesModule], //funcionalidades externas que necesita el componente
  templateUrl: './empleados.component.html',
  styleUrls: ['./empleados.component.scss']
})
export class EmpleadosComponent extends TablaBaseComponent implements OnInit { //export class crea la clase, extends indica que la clase hereda de Datatables
  empleadosActivos: Empleado[] = []; 
  empleadosInactivos: Empleado[] = [];
  vistaActual: 'activos' | 'inactivos' = 'activos'; // Union Type de Typescript, activos o inactivos "='activos'" significa que inicialmente la pantalla mostrará los empleados activos.  
  cargando = true; //sirve para la codición de cargar empleados

  constructor(private empleadosService: EmpleadosService, private confirmDialog: ConfirmDialogService) {
    super(); //llama al constructor de la clase padre de datatables
  }

  ngOnInit(): void {
    this.dtOptions = crearDtOptions({ //configuración de dataTables
      titulo: 'Listado de Empleados', //Titulo a la tabla para exportar
      orientacionPdf: 'landscape', //Es para que el PDF sea Horizontal
      columnDefs: [ //Tamaño para cada columna
        { targets: 0, width: '50%' },
        { targets: 1, width: '18%' },
        { targets: 2, width: '14%' },
        { targets: 3, width: '18%' }
      ]
    });

    this.cargar(); //carga a los empleados desde el backend
  }

  cargar(): void { //Método cargar
    this.cargando = true;
    this.empleadosService.listar().subscribe({ //Se llama al método listar del servicio .subscribe es un metodo observarle para recibir la respuesta
      next: (data) => { //Se ejecuta cuando el servidor responde mostrando los empleados llamados en el backend 
        this.empleadosActivos = data.filter(e => e.activo === 1); //Para cada empleado e, verifica si su propiedad activo es igual a 1
        this.empleadosInactivos = data.filter(e => e.activo === 0);
        this.cargando = false; //Cuando ya se recibe a los empleados, se deja de cargar
        this.renderizarTabla(); //indica a la tabla que debe construirse con los datos nuevos
      },
      error: () => { this.cargando = false; } //Si ocurre un error al cargar los empleados se muestra esto
    });
  }

  cambiarVista(vista: 'activos' | 'inactivos'): void { //Cambiarvista es un método y vista el parametro
    if (this.vistaActual === vista) return; //Si ya estoy en la vista actual, se evita renderizar de nuevo 
    this.vistaActual = vista;
    this.renderizarTabla();
  }

  async eliminar(empleado: Empleado): Promise<void> { //Método para eliminar el objeto empleado
    const confirmado = await this.confirmDialog.confirmar({
      mensaje: `¿Está seguro que desea eliminar a "${empleado.nombre_completo}"? Esta acción no se puede deshacer.`
    });
    if (!confirmado) return; //Sino confirma se cancela la operación

    this.empleadosService.eliminar(empleado.id).subscribe({
      next: () => this.cargar(),
      error: () => alert('No se pudo eliminar el empleado')
    });
  }
}