import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { rutaInterna } from './ruta-segura';

export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  // Un token vencido se descarta: así quien llega desde un enlace (por ejemplo, de un correo) inicia sesión de nuevo
  if (auth.estaAutenticado() && auth.tokenVencido()) {
    auth.limpiarSesion();
  }

  if (auth.estaAutenticado()) {
    // Con contraseña temporal no se puede usar la aplicación hasta elegir una nueva
    if (auth.debeCambiarPassword() && !state.url.startsWith('/cambiar-password')) {
      const destino = rutaInterna(state.url);
      router.navigate(['/cambiar-password'], destino && destino !== '/dashboard' ? { queryParams: { redirigir: destino } } : {});
      return false;
    }
    return true;
  }

  // Se recuerda a dónde quería ir, para llevarlo ahí después de iniciar sesión
  const destino = state.url && state.url !== '/' && state.url !== '/dashboard' ? state.url : null;
  router.navigate(['/login'], destino ? { queryParams: { redirigir: destino } } : {});
  return false;
};
