# Guía: autenticación

Registro, login, cierre de sesión y permisos por rol, con bcrypt, JWT y cookie.

## Capas

| Archivo | Qué hace |
|---|---|
| `auth.rutas.ts` | Método + URL → controller |
| `auth.controller.ts` | Lee el pedido, llama al service, responde y pone la **cookie** |
| `auth.validacion.ts` | Revisa y limpia el body (400 si está mal) |
| `auth.service.ts` | Reglas: **bcrypt** y **JWT** |
| `auth.repository.ts` | SQL |

## Registro paso a paso

```
POST /api/auth/registro   { nombre, email, contrasena }
├─ validarRegistro()          → 400 si algo está mal
├─ existeEmail()              → 409 si ya existe
├─ bcrypt.hash()              → la contraseña se guarda como hash
├─ crear() + buscarPorId()    → usuario sin contraseña
├─ crearToken()               → JWT con { sub: id, rol }, dura 7 días
└─ res.cookie('token', ...)   → 201 + usuario en el JSON
```

El token viaja **solo en la cookie**, no en el JSON.

## Probarlo

Con MySQL prendido: `npm run dev --prefix backend`. Después, en la consola del navegador:

```js
await fetch('http://localhost:3000/api/auth/registro', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  credentials: 'include', // sin esto el navegador no guarda la cookie
  body: JSON.stringify({ nombre: 'Juan', email: 'juan@mail.com', contrasena: '12345678' }),
}).then(r => r.json())
```

Para ver la cookie: F12 → Application → Cookies → `token` (con HttpOnly tildado).

## Login paso a paso

```
POST /api/auth/login   { email, contrasena }
├─ validarLogin()                  → 400 si falta algo
├─ buscarPorEmailConContrasena()
├─ bcrypt.compare()                → 401, el mismo mensaje si falla el email o la contraseña
├─ crearToken()
└─ res.cookie('token', ...)        → usuario sin el hash
```

`GET /api/auth/yo` dice quién tiene la sesión iniciada. `POST /api/auth/logout` borra la cookie.

## Quién puede entrar a cada lado

Los permisos se ponen en `src/app.ts` y los revisa `src/middlewares/sesion.ts`:

| Ruta | Quién |
|---|---|
| `/api/catalogo` | Cualquiera (servicios y precios de la portada) |
| `/api/turnos` | Solo clientes, y cada uno ve únicamente sus turnos |
| `/api/panel` | Solo el jefe (`rol = 'admin'`) |

## Crear al jefe

Todos los que se registran son clientes. Para hacer jefe a alguien, primero se registra en la web y después:

```
npm run crear-jefe --prefix backend -- email@ejemplo.com
```

## Otras cosas útiles

- `npm run crear-tablas --prefix backend`: crea las tablas que falten. No borra nada.
- `src/config/barberia.ts`: horario, días cerrados y límite para cancelar.
