import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { Observable, of, delay } from 'rxjs';
import { MOCK_MODE, MOCK_API_BASE, MOCK_DELAY_MS } from './mock.config';
import {
  MOCK_TOKEN,
  MOCK_USUARIO_SESION,
  MOCK_EMPLEADOS,
  MOCK_DEPARTAMENTOS,
  MOCK_PUESTOS,
  MOCK_USUARIOS,
  MOCK_ROLES,
  MOCK_PERMISOS_AGRUPADOS
} from './mock-data';

/** Responde con 200 y el cuerpo indicado, imitando la latencia de un API real. */
function ok<T>(body: T): Observable<HttpResponse<T>> {
  return of(new HttpResponse({ status: 200, body })).pipe(delay(MOCK_DELAY_MS));
}

/**
 * Intercepta las llamadas al backend cuando MOCK_MODE esta activo y las
 * responde con los datos de src/app/core/mock/mock-data.ts.
 *
 * Solo cubre las lecturas (GET) y el login; las escrituras devuelven un
 * mensaje de exito sin persistir nada, para que los formularios no exploten.
 */
export const mockApiInterceptor: HttpInterceptorFn = (req, next) => {
  if (!MOCK_MODE || !req.url.startsWith(MOCK_API_BASE)) {
    return next(req);
  }

  // Ruta relativa al API, sin query string: "empleados/3/estado"
  const ruta = req.url.slice(MOCK_API_BASE.length).replace(/^\/+|\/+$/g, '').split('?')[0];
  const partes = ruta.split('/');
  const recurso = partes[0];
  const id = Number(partes[1]);

  console.info(`[MOCK] ${req.method} /${ruta}`);

  // --- Autenticacion: cualquier credencial es valida ---
  if (recurso === 'auth') {
    return ok({ token: MOCK_TOKEN, usuario: MOCK_USUARIO_SESION });
  }

  // --- Escrituras: se aceptan pero no persisten ---
  if (req.method !== 'GET') {
    return ok({ id: Date.now(), mensaje: 'Operacion simulada (modo sin backend)' });
  }

  switch (recurso) {
    case 'empleados':
      return partes.length > 1
        ? ok(MOCK_EMPLEADOS.find(e => e.id === id) ?? MOCK_EMPLEADOS[0])
        : ok(MOCK_EMPLEADOS);

    case 'departamentos':
      return partes.length > 1
        ? ok(MOCK_DEPARTAMENTOS.find(d => d.id === id) ?? MOCK_DEPARTAMENTOS[0])
        : ok(MOCK_DEPARTAMENTOS);

    case 'puestos': {
      if (partes.length > 1) {
        return ok(MOCK_PUESTOS.find(p => p.id === id) ?? MOCK_PUESTOS[0]);
      }
      const depId = Number(req.params.get('departamentoId'));
      return ok(depId ? MOCK_PUESTOS.filter(p => p.departamento_id === depId) : MOCK_PUESTOS);
    }

    case 'usuarios':
      return partes.length > 1
        ? ok(MOCK_USUARIOS.find(u => u.id === id) ?? MOCK_USUARIOS[0])
        : ok(MOCK_USUARIOS);

    case 'roles':
      return partes.length > 1
        ? ok(MOCK_ROLES.find(r => r.id === id) ?? MOCK_ROLES[0])
        : ok(MOCK_ROLES);

    case 'permisos':
      return ok(MOCK_PERMISOS_AGRUPADOS);

    default:
      // Modulos que aun no tienen datos de ejemplo: lista vacia en vez de error.
      return ok([]);
  }
};
