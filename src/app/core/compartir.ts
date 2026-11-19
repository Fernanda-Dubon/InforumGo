/** Utilidades para copiar o compartir un texto (por ejemplo, los datos de acceso de un usuario nuevo). */

/** Copia el texto al portapapeles. Devuelve true si se pudo. */
export async function copiarTexto(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    // Respaldo para navegadores/contextos sin acceso al portapapeles
    const area = document.createElement('textarea');
    area.value = texto;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    area.remove();
    return ok;
  }
}

/** Enlace que abre WhatsApp (app o WhatsApp Web) con el mensaje ya escrito, para elegir a quién enviarlo. */
export function enlaceWhatsApp(texto: string): string {
  return `https://wa.me/?text=${encodeURIComponent(texto)}`;
}

/** Enlace que abre el programa de correo con destinatario, asunto y mensaje ya escritos. */
export function enlaceCorreo(para: string, asunto: string, cuerpo: string): string {
  return `mailto:${encodeURIComponent(para)}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;
}
