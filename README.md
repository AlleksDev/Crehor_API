# Crehor API

API de Crehor: grupos, materias, docentes y horarios escolares. Express, Sequelize y MySQL.

## Empezar

1. `npm install`
2. Copia `.env.example` como `.env` y llena los valores.
3. `npm run seed` crea las tablas, las especialidades y la primera cuenta de coordinación (`ADMIN_USER` y `ADMIN_PASSWORD`).
4. `npm run dev`

## Permisos

Todas las rutas piden `Authorization: Bearer <token>`, menos `POST /login` y `POST /users`.
Consultar está abierto a cualquier cuenta. Crear, editar y borrar es solo para coordinación (docente 16).

## Rutas

| Ruta | Qué hace |
|---|---|
| `POST /login` | `{ username, password }` y devuelve `{ token }` |
| `POST /users` | Registro público. La cuenta entra como docente |
| `POST /register` | Coordinación da de alta a un docente con su cuenta. Devuelve el docente y su `username` |
| `GET /groups` | Grupos con `hours` y `teachers` contados del horario |
| `POST` `PUT` `DELETE /groups/:id` | Al borrar un grupo se borra su horario |
| `GET /subjects`, `/teachers`, `/specialisms` | Catálogos, también con `POST`, `PUT` y `DELETE` |
| `GET /schedules/:groupId` | Horario de un grupo |
| `GET /schedules/teacher/:teacherId` | Semana de un docente, con el grupo de cada clase |
| `POST /schedules/:groupId` | Reemplaza el horario. Rechaza choques de docente con 409 |

Los errores siempre son `{ "error": "mensaje" }`: 400 dato inválido, 401 sin sesión, 403 sin permiso, 404 no existe, 409 conflicto.

## Pruebas

Usan una base real y **borran sus tablas**, por eso el nombre debe terminar en `_test`:

`DB_HOST=localhost DB_NAME=crehor_test DB_USER=... DB_PASSWORD=... npm test`
