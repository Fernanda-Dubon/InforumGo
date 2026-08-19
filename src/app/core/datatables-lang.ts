/**
 * Traducciones de DataTables en espanol, incluidas en el bundle.
 *
 * Antes esto se cargaba con `language: { url: 'https://cdn.datatables.net/...' }`.
 * Ese modo es asincrono: DataTables espera la respuesta del CDN antes de leer
 * las filas del <tbody>, y mientras tanto cualquier `draw()` borra las filas que
 * Angular ya habia pintado. El resultado era una tabla vacia ("No data available
 * in table") de forma intermitente, sobre todo en la primera carga o con red lenta.
 *
 * Con el objeto local la inicializacion es sincrona y ademas funciona sin internet.
 */
export const DT_LANG_ES = {
  emptyTable: 'Ningún dato disponible en esta tabla',
  info: 'Mostrando _START_ a _END_ de _TOTAL_ registros',
  infoEmpty: 'Mostrando 0 a 0 de 0 registros',
  infoFiltered: '(filtrado de un total de _MAX_ registros)',
  lengthMenu: 'Mostrar _MENU_ registros',
  loadingRecords: 'Cargando...',
  processing: 'Procesando...',
  search: 'Buscar:',
  searchPlaceholder: '',
  zeroRecords: 'No se encontraron resultados',
  thousands: ',',
  decimal: '',
  paginate: {
    first: 'Primero',
    last: 'Último',
    next: 'Siguiente',
    previous: 'Anterior'
  },
  aria: {
    orderable: 'Activar para ordenar',
    orderableRemove: 'Activar para quitar ordenación',
    orderableReverse: 'Activar para ordenar de forma inversa'
  },
  buttons: {
    copy: 'Copiar',
    copyTitle: 'Copiar al portapapeles',
    copySuccess: {
      _: 'Copiadas %d filas al portapapeles',
      1: 'Copiada 1 fila al portapapeles'
    },
    pdf: 'PDF',
    print: 'Imprimir'
  }
};
