# InforumGo

[![Build](https://github.com/Fernanda-Dubon/InforumGo/actions/workflows/build.yml/badge.svg)](https://github.com/Fernanda-Dubon/InforumGo/actions/workflows/build.yml)

Frontend de **InforumGo** (Angular), la plataforma de Grupo Inforum para gestionar permisos, incapacidades y vacaciones del personal y los envíos de correo a clientes.

**Token de propiedad:** `LEARN-CAP-B96803C1`

- **Sitio:** https://inforumgo.web.app (Firebase Hosting)
- **API:** repositorio [InforumGoBack](https://github.com/Fernanda-Dubon/InforumGoBack) (Render) — pruebas automáticas y documentación de la API allí.
- **Integración continua:** GitHub Actions compila el proyecto en cada push y pull request ([`.github/workflows/build.yml`](.github/workflows/build.yml)).
- **Headers de seguridad** (en `firebase.json`): `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Strict-Transport-Security`, `Permissions-Policy`.

---

This project was generated with [Angular CLI](https://github.com/angular/angular-cli) version 17.3.17.

## Development server

Run `ng serve` for a dev server. Navigate to `http://localhost:4200/`. The application will automatically reload if you change any of the source files.

## Code scaffolding

Run `ng generate component component-name` to generate a new component. You can also use `ng generate directive|pipe|service|class|guard|interface|enum|module`.

## Build

Run `ng build` to build the project. The build artifacts will be stored in the `dist/` directory.

## Running unit tests

Run `ng test` to execute the unit tests via [Karma](https://karma-runner.github.io).

## Running end-to-end tests

Run `ng e2e` to execute the end-to-end tests via a platform of your choice. To use this command, you need to first add a package that implements end-to-end testing capabilities.

## Further help

To get more help on the Angular CLI use `ng help` or go check out the [Angular CLI Overview and Command Reference](https://angular.io/cli) page.
 
 ----------------------------------------------------------------------------------------------------------
 # Guía paso a paso: Autenticación con JWT (Node + Express + MySQL + Angular)

Esta guía asume que ya tienes (o vas a tener) un backend en Node.js/Express conectado a MySQL. Si aún no tienes el esqueleto del backend armado, dímelo y hacemos esa parte primero — esta guía asume que ya existe un proyecto Express corriendo.

**Qué vamos a lograr:**
1. Backend: endpoint `/api/auth/login` que valida usuario/contraseña contra MySQL y devuelve un **token JWT**.
2. Backend: middleware que protege rutas privadas (solo accesibles si el token es válido).
3. Frontend: `login.component.ts` real (ya no navega directo), un `AuthService`, un `Interceptor` que adjunta el token a cada petición, y un `Guard` que protege las rutas del `MainLayoutComponent`.

---

## PARTE 1 — BACKEND

### Paso 1: Instalar dependencias necesarias

En la raíz de tu proyecto backend:

```bash
npm install bcrypt jsonwebtoken dotenv
```

**Para qué sirve cada una:**
- `bcrypt`: para **hashear** contraseñas (nunca se guarda una contraseña en texto plano en la base de datos).
- `jsonwebtoken`: para crear y verificar los tokens JWT.
- `dotenv`: para guardar secretos (como la clave de firma del JWT) fuera del código, en un archivo `.env`.

### Paso 2: Crear la tabla de usuarios en MySQL

```sql
CREATE TABLE usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  rol VARCHAR(50) NOT NULL DEFAULT 'usuario',
  creado_en DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

**Por qué así:**
- `email UNIQUE`: no pueden existir dos usuarios con el mismo correo.
- `password_hash`: aquí NUNCA va la contraseña real, solo el resultado de pasarla por `bcrypt`.
- `rol`: te sirve a futuro para diferenciar permisos (admin, RRHH, comercial, etc.) — no es obligatorio usarlo ahora, pero es buena práctica dejarlo desde el diseño.

### Paso 3: Crear el archivo `.env` con el secreto del JWT

En la raíz del backend, crea `.env` (y agrégalo a `.gitignore` si usas Git — **nunca subas este archivo a un repositorio**):

```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=tu_password_mysql
DB_NAME=inforumgo
JWT_SECRET=una_frase_larga_y_dificil_de_adivinar_12345
JWT_EXPIRES_IN=8h
```

`JWT_SECRET` es la clave que usa el servidor para "firmar" los tokens — si alguien no la conoce, no puede falsificar un token válido. Cámbiala por algo único tuyo, mientras más larga y aleatoria, mejor.

En tu archivo principal (ej. `app.js` o `index.js`), asegúrate de cargar el `.env` al inicio:

```javascript
require('dotenv').config();
```

### Paso 4: Crear el modelo/consulta de usuario

Crea `models/usuario.model.js` (ajusta según cómo tengas organizada tu conexión a MySQL):

```javascript
const pool = require('../db'); // tu conexión/pool de MySQL

async function buscarPorEmail(email) {
  const [rows] = await pool.query(
    'SELECT * FROM usuarios WHERE email = ?',
    [email]
  );
  return rows[0]; // undefined si no existe
}

module.exports = { buscarPorEmail };
```

El `?` en la consulta es un **parámetro preparado** — así evitas inyección SQL. Nunca concatenes el email directamente en el string del query.

### Paso 5: Crear un script para insertar tu primer usuario (con contraseña hasheada)

Crea `scripts/crear-usuario.js` (lo corres una sola vez manualmente, no es parte de la app):

```javascript
require('dotenv').config();
const bcrypt = require('bcrypt');
const pool = require('../db');

async function crearUsuario() {
  const nombre = 'Fernanda Dubón';
  const email = 'fernandndr005@gmail.com';
  const passwordPlano = 'MiPasswordSegura123';
  const rol = 'admin';

  const hash = await bcrypt.hash(passwordPlano, 10); // 10 = "costo" del hash

  await pool.query(
    'INSERT INTO usuarios (nombre, email, password_hash, rol) VALUES (?, ?, ?, ?)',
    [nombre, email, hash, rol]
  );

  console.log('Usuario creado correctamente');
  process.exit(0);
}

crearUsuario();
```

Corre el script una sola vez:

```bash
node scripts/crear-usuario.js
```

El `10` en `bcrypt.hash(passwordPlano, 10)` es el número de "rondas" de hasheo — más alto es más seguro pero más lento. `10` es el estándar recomendado, no lo cambies a menos que sepas por qué.

### Paso 6: Crear el endpoint de login

Crea `routes/auth.routes.js`:

```javascript
const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { buscarPorEmail } = require('../models/usuario.model');

const router = express.Router();

router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ mensaje: 'Email y contraseña son obligatorios' });
  }

  const usuario = await buscarPorEmail(email);
  if (!usuario) {
    return res.status(401).json({ mensaje: 'Credenciales inválidas' });
  }

  const passwordValido = await bcrypt.compare(password, usuario.password_hash);
  if (!passwordValido) {
    return res.status(401).json({ mensaje: 'Credenciales inválidas' });
  }

  const token = jwt.sign(
    { id: usuario.id, email: usuario.email, rol: usuario.rol },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN }
  );

  res.json({
    token,
    usuario: { id: usuario.id, nombre: usuario.nombre, email: usuario.email, rol: usuario.rol }
  });
});

module.exports = router;
```

**Puntos clave de seguridad:**
- El mensaje de error es **el mismo** ("Credenciales inválidas") si el usuario no existe o si la contraseña está mal — así no le das pistas a un atacante de si el email existe o no en el sistema.
- `bcrypt.compare()` compara la contraseña en texto plano que envía el usuario contra el hash guardado — nunca "deshashea" nada, solo compara.
- El `token` incluye info del usuario (`id`, `email`, `rol`) pero **nunca la contraseña**, ni siquiera el hash.

Y regístralo en tu archivo principal:

```javascript
const authRoutes = require('./routes/auth.routes');
app.use('/api/auth', authRoutes);
```

### Paso 7: Crear el middleware que protege rutas privadas

Crea `middleware/verificarToken.js`:

```javascript
const jwt = require('jsonwebtoken');

function verificarToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // formato: "Bearer <token>"

  if (!token) {
    return res.status(401).json({ mensaje: 'Token no proporcionado' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ mensaje: 'Token inválido o expirado' });
    }
    req.usuario = decoded; // queda disponible en las siguientes rutas
    next();
  });
}

module.exports = verificarToken;
```

Úsalo en cualquier ruta que quieras proteger, por ejemplo `routes/empleados.routes.js`:

```javascript
const verificarToken = require('../middleware/verificarToken');

router.get('/', verificarToken, async (req, res) => {
  // solo llega aquí si el token es válido
  // ... tu lógica para devolver empleados
});
```

---

## PARTE 2 — FRONTEND (Angular)

### Paso 8: Crear el `AuthService`

```bash
ng generate service core/auth --skip-tests
```

```typescript
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';

interface LoginResponse {
  token: string;
  usuario: { id: number; nombre: string; email: string; rol: string };
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private apiUrl = 'http://localhost:3000/api/auth'; // ajusta al puerto/URL de tu backend

  constructor(private http: HttpClient, private router: Router) {}

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/login`, { email, password }).pipe(
      tap(res => {
        localStorage.setItem('token', res.token);
        localStorage.setItem('usuario', JSON.stringify(res.usuario));
      })
    );
  }

  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  estaAutenticado(): boolean {
    return !!this.getToken();
  }

  getUsuario() {
    const data = localStorage.getItem('usuario');
    return data ? JSON.parse(data) : null;
  }
}
```

### Paso 9: Habilitar `HttpClient` en `app.config.ts`

```typescript
import { ApplicationConfig } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { routes } from './app.routes';
import { authInterceptor } from './core/auth.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideHttpClient(withInterceptors([authInterceptor]))
  ]
};
```

### Paso 10: Crear el interceptor (adjunta el token a cada petición automáticamente)

Crea `src/app/core/auth.interceptor.ts`:

```typescript
import { HttpInterceptorFn } from '@angular/common/http';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = localStorage.getItem('token');

  if (token) {
    const reqClonada = req.clone({
      setHeaders: { Authorization: `Bearer ${token}` }
    });
    return next(reqClonada);
  }

  return next(req);
};
```

Gracias a esto, **no tienes que agregar el token manualmente en cada llamada HTTP** que hagas desde tus componentes (empleados, clientes, etc.) — el interceptor lo hace por ti automáticamente en cada petición saliente.

### Paso 11: Crear el guard que protege las rutas privadas

```bash
ng generate guard core/auth --skip-tests
```
(elige tipo `CanActivate` cuando te lo pregunte)

```typescript
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.estaAutenticado()) {
    return true;
  }

  router.navigate(['/login']);
  return false;
};
```

### Paso 12: Aplicar el guard en `app.routes.ts`

```typescript
import { authGuard } from './core/auth.guard';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [authGuard],
    children: [
      // ... todas tus rutas actuales
    ]
  },
  { path: '**', redirectTo: 'dashboard' }
];
```

Con `canActivate: [authGuard]` en el padre, **todas** las rutas hijas quedan protegidas automáticamente — no hace falta repetirlo en cada una.

### Paso 13: Conectar el `login.component.ts` real

Reemplaza el contenido de tu `login.component.ts` (el que hoy navega directo sin validar nada):

```typescript
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent {
  email = '';
  password = '';
  showPassword = false;
  errorMensaje = '';
  cargando = false;

  constructor(private auth: AuthService, private router: Router) {}

  onSubmit(): void {
    this.errorMensaje = '';
    this.cargando = true;

    this.auth.login(this.email, this.password).subscribe({
      next: () => {
        this.cargando = false;
        this.router.navigate(['/dashboard']);
      },
      error: () => {
        this.cargando = false;
        this.errorMensaje = 'Correo o contraseña incorrectos';
      }
    });
  }
}
```

En tu `login.component.html`, agrega justo antes del botón de submit (o donde prefieras visualmente) un mensaje de error:

```html
<div class="alert alert-danger" *ngIf="errorMensaje">{{ errorMensaje }}</div>
```

Y opcionalmente, deshabilita el botón mientras carga:

```html
<button type="submit" class="btn-tz-accent w-100 login-submit" [disabled]="cargando">
  {{ cargando ? 'Ingresando...' : 'Iniciar sesión' }}
</button>
```

---

## Paso 14: Probar todo el flujo

1. Levanta el backend: `node index.js` (o el comando que uses).
2. Levanta el frontend: `ng serve`.
3. Entra a `/login`, ingresa el email/contraseña que creaste en el Paso 5.
4. Debe redirigirte al dashboard y guardar el token en `localStorage` (puedes verificarlo en las DevTools del navegador → pestaña Application → Local Storage).
5. Intenta entrar directamente a `http://localhost:4200/dashboard` en una ventana de incógnito (sin haber hecho login) — el `authGuard` debe redirigirte de vuelta a `/login`.

---

## Notas finales importantes

- **`localStorage` vs cookies:** esta guía usa `localStorage` porque es lo más simple de implementar y suficiente para un proyecto de tesis. Si tu tesis requiere mayor rigor de seguridad, la alternativa más robusta es usar **cookies HttpOnly** (el navegador las maneja automáticamamente y JavaScript no puede leerlas, lo que reduce el riesgo de robo de token vía XSS) — es más complejo de configurar (requiere CORS con credenciales), así que te recomiendo empezar con `localStorage` y mencionarlo como "mejora futura" en tu documento de tesis si aplica.
- **CORS:** cuando conectes tu Angular (`localhost:4200`) con tu backend (`localhost:3000` u otro puerto), vas a necesitar instalar y configurar el paquete `cors` en Express (`npm install cors`, y `app.use(cors())`) para que el navegador no bloquee las peticiones. Si te sale un error de CORS al probar, avísame y lo resolvemos.
- **Logout:** ya está implementado en `AuthService.logout()` — solo falta que le agregues un botón en tu sidebar (junto a la info del usuario) que lo llame: `(click)="auth.logout()"`.

¿En qué paso quieres que nos detengamos a revisar en detalle, o prefieres que primero armemos el CORS y la conexión general del backend con Angular antes de probar el login?
-----------------------------------------------------------------------------------------------------------
# Guía paso a paso: Crear el backend desde cero (Node.js + Express + MySQL)

Esta guía crea la base del proyecto backend, con la misma estructura de carpetas que usa la guía de autenticación JWT (`db.js`, `models/`, `routes/`, `middleware/`), para que después puedas seguir esa guía sin ajustar nada.

---

## 0. Requisitos previos

- **Node.js** ya lo tienes instalado (lo usas para Angular).
- **MySQL Server** instalado y corriendo. Si no lo tienes, la forma más simple es instalar **XAMPP** (incluye MySQL + phpMyAdmin, que ya conoces por tu experiencia con PHP): [https://www.apachefriends.org](https://www.apachefriends.org). Con XAMPP solo enciendes el módulo "MySQL" desde su panel de control.
- Un cliente para administrar la base de datos: **phpMyAdmin** (viene con XAMPP) o **MySQL Workbench**.

---

## 1. Crear la carpeta del proyecto

Importante: este backend es un proyecto **totalmente separado** de tu proyecto Angular (InforumGo). No va adentro de esa carpeta.

```powershell
cd C:\Users\Nicole
mkdir InforumGo-api
cd InforumGo-api
```

## 2. Inicializar el proyecto Node

```powershell
npm init -y
```

Esto crea un `package.json` con valores por defecto. Ábrelo y cambia el campo `"main"` a `"index.js"` si no quedó así, y opcionalmente ajusta `"name"`.

## 3. Instalar las dependencias

**Dependencias de producción** (necesarias para que la app corra):

```powershell
npm install express mysql2 cors dotenv bcrypt jsonwebtoken
```

**Qué hace cada una:**
| Paquete | Para qué sirve |
|---|---|
| `express` | El framework del servidor/API |
| `mysql2` | Driver para conectar Node con MySQL (más rápido y moderno que el paquete `mysql` original, y soporta `async/await`) |
| `cors` | Permite que tu Angular (`localhost:4200`) pueda hacer peticiones a este backend (`localhost:3000`) sin que el navegador las bloquee |
| `dotenv` | Carga variables de entorno desde un archivo `.env` |
| `bcrypt` | Hashea contraseñas (lo usarás en la guía de JWT) |
| `jsonwebtoken` | Crea/verifica tokens JWT (también para la guía de JWT) |

**Dependencia de desarrollo** (solo te ayuda mientras programas):

```powershell
npm install --save-dev nodemon
```

`nodemon` reinicia el servidor automáticamente cada vez que guardas un cambio — sin esto, tendrías que apagar y prender el servidor manualmente cada vez.

## 4. Configurar los scripts de arranque

Abre `package.json` y reemplaza la sección `"scripts"` por:

```json
"scripts": {
  "start": "node index.js",
  "dev": "nodemon index.js"
}
```

Así, mientras desarrollas usas `npm run dev` (con recarga automática), y en producción usarías `npm start`.

## 5. Crear el archivo `.env`

En la raíz de `InforumGo-api`, crea `.env`:

```
PORT=3000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=inforumgo
JWT_SECRET=una_frase_larga_y_dificil_de_adivinar_12345
JWT_EXPIRES_IN=8h
```

Notas:
- Si usas XAMPP, por defecto el usuario de MySQL es `root` y **la contraseña queda vacía** — déjala así (`DB_PASSWORD=`) a menos que le hayas puesto una.
- `JWT_SECRET` y `JWT_EXPIRES_IN` los vas a usar en la guía de autenticación — puedes dejarlos ya listos desde ahora.

Crea también un `.gitignore` (si vas a usar Git/GitHub para tu tesis) con:

```
node_modules
.env
```

Esto evita subir tus credenciales y la carpeta pesada de dependencias al repositorio.

## 6. Crear la base de datos en MySQL

Abre **phpMyAdmin** (`http://localhost/phpmyadmin` si usas XAMPP) o tu cliente MySQL preferido, y crea la base de datos:

```sql
CREATE DATABASE inforumgo CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

`utf8mb4` es importante para que soporte tildes, la "ñ" y emojis sin errores — es el estándar recomendado hoy en día para MySQL (el viejo `utf8` de MySQL en realidad no soporta todos los caracteres Unicode).

## 7. Crear la conexión a MySQL (`db.js`)

En la raíz del proyecto, crea `db.js`:

```javascript
require('dotenv').config();
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

module.exports = pool;
```

**Por qué un "pool" y no una sola conexión:** un *pool* mantiene varias conexiones abiertas y las reutiliza entre peticiones, en vez de abrir/cerrar una conexión nueva cada vez — es mucho más eficiente cuando tu API recibe muchas peticiones simultáneas (por ejemplo, varias páginas de tu Angular pidiendo datos al mismo tiempo).

## 8. Crear las carpetas del proyecto

```powershell
mkdir models
mkdir routes
mkdir middleware
```

Esta es la misma estructura que usa la guía de autenticación JWT (`models/usuario.model.js`, `routes/auth.routes.js`, `middleware/verificarToken.js`), así que cuando la sigas, todo va a encajar directamente.

## 9. Crear el archivo principal `index.js`

En la raíz del proyecto:

```javascript
require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();

// Middlewares globales
app.use(cors());
app.use(express.json()); // permite leer JSON en el body de las peticiones

// Ruta de prueba
app.get('/api/health', (req, res) => {
  res.json({ estado: 'ok', mensaje: 'API InforumGo funcionando' });
});

// Aquí se irán registrando las rutas reales, por ejemplo:
// const authRoutes = require('./routes/auth.routes');
// app.use('/api/auth', authRoutes);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
```

## 10. Probar que el servidor arranca

```powershell
npm run dev
```

Deberías ver en la terminal:

```
Servidor corriendo en http://localhost:3000
```

Abre el navegador en `http://localhost:3000/api/health` — debe mostrarte:

```json
{"estado":"ok","mensaje":"API InforumGo funcionando"}
```

Si ves eso, tu backend está funcionando correctamente y ya puedes seguir con la guía de autenticación JWT (los pasos de `models/`, `routes/auth.routes.js` y `middleware/verificarToken.js` que ya tienes) — solo falta registrar esa ruta en `index.js` como se muestra comentado en el Paso 9.

---

## Resumen del árbol de archivos hasta este punto

```
InforumGo-api/
├─ .env
├─ .gitignore
├─ db.js
├─ index.js
├─ package.json
├─ models/
├─ routes/
└─ middleware/
```

---

## Siguiente paso

Con esto ya tienes el backend base corriendo y conectado a MySQL. El siguiente paso natural es retomar la **guía de autenticación JWT** que ya te di: crear la tabla `usuarios`, el script para tu primer usuario, y el endpoint `/api/auth/login`.

¿Seguimos directo con eso, o prefieres primero probar que la conexión a MySQL sí funciona (por ejemplo creando un endpoint simple que liste algo de la base de datos)?