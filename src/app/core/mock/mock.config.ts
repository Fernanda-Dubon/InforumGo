/**
 * Modo demo sin backend.
 *
 * Con MOCK_MODE = true, el interceptor de src/app/core/mock/mock-api.interceptor.ts
 * responde las llamadas a http://localhost:3000/api/... con datos de ejemplo,
 * asi que podes entrar al sistema y navegar sin levantar el servidor.
 *
 * Login: cualquier correo y contrasena (el usuario demo trae todos los permisos).
 *
 * Ponelo en false cuando tengas el backend corriendo.
 */
export const MOCK_MODE = false;

/** Base del API que el interceptor debe simular. */
export const MOCK_API_BASE = 'http://localhost:3000/api';

/** Retardo artificial (ms) para que se vean los estados de "Cargando...". */
export const MOCK_DELAY_MS = 300;
