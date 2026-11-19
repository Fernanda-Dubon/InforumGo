/**
 * Abrir o descargar un archivo que se baja con el token (no se puede enlazar directo).
 *
 * En celulares el navegador bloquea las ventanas que se abren DESPUÉS de una petición (ya no las ve como
 * resultado directo del toque). Por eso la pestaña se abre en el mismo instante del toque
 * (`prepararVentana`) y el archivo se carga en ella cuando termina la descarga (`entregarArchivo`).
 */

/** ¿Este tipo de archivo se puede ver en el navegador (PDF e imágenes)? Word y Excel se descargan. */
export function seAbreEnNavegador(mime: string): boolean {
  return mime === 'application/pdf' || mime.startsWith('image/');
}

/**
 * Abre una pestaña en blanco. Debe llamarse directamente desde el clic (antes de la petición).
 * Devuelve null si el archivo no se abre en el navegador o si el navegador la bloqueó.
 */
export function prepararVentana(mime: string): Window | null {
  if (!seAbreEnNavegador(mime)) return null;
  const ventana = window.open('', '_blank');
  if (ventana) {
    try { ventana.document.write('<p style="font-family:sans-serif;padding:16px">Cargando archivo…</p>'); } catch { /* sin acceso: no pasa nada */ }
  }
  return ventana;
}

/** Muestra el archivo descargado: en la pestaña preparada si se puede; si no, lo descarga con su nombre. */
export function entregarArchivo(blob: Blob, mime: string, nombre: string, ventana: Window | null): void {
  const url = window.URL.createObjectURL(new Blob([blob], { type: mime }));

  if (ventana && !ventana.closed) {
    ventana.location.href = url;
  } else {
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombre;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
  }
  setTimeout(() => window.URL.revokeObjectURL(url), 5 * 60 * 1000);
}

/** La descarga falló: cierra la pestaña en blanco que se había abierto. */
export function cancelarVentana(ventana: Window | null): void {
  if (ventana && !ventana.closed) ventana.close();
}
