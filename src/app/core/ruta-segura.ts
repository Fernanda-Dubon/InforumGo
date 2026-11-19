/**
 * Devuelve la ruta si es una ruta INTERNA de la aplicación (empieza con "/", no es otra dirección ni el login);
 * si no, null. Evita que un enlace manipulado lleve a otro sitio después de iniciar sesión.
 */
export function rutaInterna(pedido: string | null | undefined): string | null {
  const esInterna = !!pedido && pedido.startsWith('/') && !pedido.startsWith('//') && !pedido.includes('\\')
    && !pedido.startsWith('/login') && !pedido.startsWith('/cambiar-password') && !pedido.includes('://');
  return esInterna ? pedido! : null;
}
