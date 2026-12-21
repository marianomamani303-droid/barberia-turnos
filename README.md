# ✂ Barbería turnos

Aplicación web para una barbería: los clientes reservan solos en menos de un minuto y el jefe maneja la agenda, los cierres y los ingresos desde su panel.

![Portada](docs/capturas/portada.jpg)

## Qué hace

**El cliente**
- Reserva en tres pasos: servicio, barbero y horario. Solo ve horarios que de verdad están libres.
- Cancela o reprograma hasta 2 horas antes.
- Guarda el turno en su calendario y ve su historial.

**El jefe**
- **Agenda:** el día por barbero, a quién atiende cada uno ahora y qué turnos falta cerrar.
- **Turnos:** anota a quien llama o entra sin reservar, y busca por nombre, teléfono o número de ticket.
- **Cierres:** bloquea feriados, vacaciones u horas sueltas, de toda la barbería o de un barbero. Avisa si ya había turnos.
- **Ingresos:** cobrado, por cobrar, ausencias, horas pico y servicios más pedidos.
- **Servicios y clientes:** precios, barberos, historial y gasto de cada cliente.

| Agenda | Ingresos |
|---|---|
| ![Agenda](docs/capturas/agenda.jpg) | ![Ingresos](docs/capturas/ingresos.jpg) |

| Reservar en el celular | Turno confirmado |
|---|---|
| <img src="docs/capturas/reservar-celular.jpg" alt="Elegir horario en el celular" width="260"> | <img src="docs/capturas/ticket-celular.jpg" alt="Ticket del turno confirmado" width="260"> |

## Probarla con datos inventados

Hace falta Node 22 o más nuevo y MySQL o MariaDB prendido (por ejemplo, el de XAMPP).

```bash
npm run instalar
cp backend/.env.example backend/.env   # revisá el puerto, usuario y clave de tu MySQL
npm run demo
```

Abrí http://localhost:3001 y entrá con la clave `demo1234`:

| Rol | Email |
|---|---|
| Jefe | `jefe@demo.test` |
| Cliente | `cliente@demo.test` |

La demo usa su propia base (`barberia_turnos_demo`) y la rehace cada vez que arranca.

## Con qué está hecha

- **Frontend:** React 19, TypeScript, React Router y Vite. CSS propio, sin librerías de componentes ni de gráficos. Modo claro y oscuro.
- **Backend:** Node, Express 5 y TypeScript, con SQL directo (`mysql2`) sobre MySQL/MariaDB.
- **Pruebas:** el corredor que trae Node, contra la API y una base de datos reales.

## Decisiones que vale la pena mirar

- **Dos personas no pueden quedarse con el mismo horario.** Cada reserva bloquea la fila del barbero y la del cliente (`SELECT … FOR UPDATE`) antes de revisar si está libre. Hay pruebas que lanzan pedidos simultáneos. → [`turnos.service.ts`](backend/src/features/turnos/turnos.service.ts)
- **Bloquear un horario usa el mismo candado.** Si alguien reserva justo en ese momento, o no lo consigue o aparece en el aviso al jefe. → [`bloqueos.repository.ts`](backend/src/features/bloqueos/bloqueos.repository.ts)
- **Las horas son siempre las de la barbería**, no las del celular del cliente ni las del servidor. → [`fechas.ts`](backend/src/utils/fechas.ts)
- **El precio queda guardado en el turno.** Subir un precio no cambia los ingresos ya cobrados.
- **Los permisos se controlan en el servidor**, no solo escondiendo pantallas.
- **Seguridad:** contraseñas con bcrypt, sesión en una cookie `httpOnly`, límite de intentos en el login, consultas parametrizadas y cabeceras de Helmet. → [`GUIA-AUTH.md`](backend/GUIA-AUTH.md)

## Pruebas

```bash
npm test
```

Son 23 y cubren cuentas y permisos, reservas simultáneas, reglas de cancelación, panel del jefe y cierres. Cada archivo crea su propia base y la borra al terminar.

## Usarla en serio

1. En `backend/.env` completá `JWT_SECRETO` (el archivo dice cómo generarlo) y los datos de tu MySQL.
2. Poné nombre, dirección, teléfono y horarios en [`backend/src/config/barberia.ts`](backend/src/config/barberia.ts).
3. Creá las tablas: `npm run crear-tablas --prefix backend`
4. Prendé los dos servidores, cada uno en su terminal: `npm run dev --prefix backend` y `npm run dev --prefix frontend`
5. Registrate en http://localhost:5173 y convertite en jefe: `npm run crear-jefe --prefix backend -- tu@email.com`

**Para publicarla:** `npm run build` y después `npm start`, con `NODE_ENV=production` y HTTPS. El backend entrega también la web, así que alcanza con un solo servidor.

## Cómo está organizada

```
backend/
  database/schema.sql   tablas y datos de arranque
  src/config/           horarios y reglas de la barbería, variables de entorno
  src/features/         auth, catálogo, turnos, bloqueos, panel
  test/                 pruebas automáticas
frontend/src/
  compartido/           pedidos a la API, fechas, tipos
  features/             página principal, auth, cliente, jefe
```

## Lo que falta

- Avisos por mail o WhatsApp al confirmar, mover o cancelar un turno.
- Recuperar la contraseña olvidada.
