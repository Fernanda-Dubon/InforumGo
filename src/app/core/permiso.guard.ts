import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const permisoGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const permisoRequerido = route.data['permiso'] as string;

  if (!permisoRequerido || auth.tienePermiso(permisoRequerido)) {
    return true;
  }

  router.navigate(['/dashboard']);
  return false;
};