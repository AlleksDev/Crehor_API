/**
 * Prueba la API completa contra una base real y desechable. Borra todas las tablas,
 * por eso exige que el nombre de la base termine en _test:
 *   DB_HOST=localhost DB_NAME=crehor_test DB_USER=... DB_PASSWORD=... npm test
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

if (!/_test$/.test(process.env.DB_NAME || '') || !process.env.DB_HOST) {
  test('API', { skip: 'Define DB_HOST y DB_NAME=algo_test' }, () => {});
} else {
  process.env.SECRET_KEY = 'solo-para-pruebas';
  process.env.ADMIN_USER = 'admin@crehor.com';
  process.env.ADMIN_PASSWORD = 'admin123';
  const { connection } = require('../models');
  const app = require('../app');
  const preparar = require('../seed');
  let servidor, base, coord, docente;

  const pedir = async (metodo, ruta, cuerpo, token) => {
    const r = await fetch(base + ruta, {
      method: metodo,
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo)
    });
    const t = await r.text();
    return { status: r.status, datos: t ? JSON.parse(t) : null };
  };
  const entrar = async (username, password) => (await pedir('POST', '/login', { username, password })).datos.token;
  const persona = (name, lastname) => ({ name, lastname, phone: '555', specialism: 1, degree: 'Maestría' });

  before(async () => {
    await connection.drop();
    await preparar();
    await preparar(); // repetirlo no duplica nada
    servidor = app.listen(0);
    base = `http://127.0.0.1:${servidor.address().port}`;
    coord = await entrar('admin@crehor.com', 'admin123');
  });
  after(async () => { servidor.close(); await connection.close(); });

  test('sesión: 401 sin token, con token malo y con contraseña incorrecta', async () => {
    assert.equal((await pedir('GET', '/groups')).status, 401);
    assert.equal((await pedir('GET', '/groups', undefined, 'null')).status, 401);
    const mala = await pedir('POST', '/login', { username: 'admin@crehor.com', password: 'x' });
    const nadie = await pedir('POST', '/login', { username: 'nadie@x.com', password: 'x' });
    assert.equal(mala.status, 401);
    assert.deepEqual(mala, nadie);
  });

  test('registro público: entra como docente y no puede modificar', async () => {
    const r = await pedir('POST', '/users', { username: 'Eva@Escuela.mx', password: 'secreto1', fullName: 'Eva Luna Ríos' });
    assert.equal(r.status, 201);
    assert.notEqual(r.datos.teachId, 16);
    assert.equal(r.datos.password, undefined);
    assert.equal((await pedir('POST', '/users', { username: 'eva@escuela.mx', password: 'secreto1' })).status, 409);
    docente = await entrar('eva@escuela.mx', 'secreto1');
    assert.equal((await pedir('GET', '/groups', undefined, docente)).status, 200);
    assert.equal((await pedir('POST', '/groups', { grade: 1, group: 'Z' }, docente)).status, 403);
    assert.equal((await pedir('POST', '/register', { username: 'yo@x.com', password: 'secreto1' }, docente)).status, 403);
    assert.equal((await pedir('POST', '/register', { username: 'yo@x.com', password: 'secreto1' })).status, 401);
  });

  test('docentes: el alta responde con el docente y un correo sin repetir', async () => {
    const alta = (t) => pedir('POST', '/register/', { username: t.name, password: 'maria123', isTeacher: true, teacher: t }, coord);
    const a = await alta(persona('María', 'González')), b = await alta(persona('María', 'Peña'));
    assert.equal(a.datos.name, 'María');
    assert.equal(a.datos.username, 'maria@crehor.com');
    assert.equal(b.datos.username, 'maria.pena@crehor.com');
    assert.ok(await entrar('maria@crehor.com', 'maria123'));
    assert.equal((await pedir('PUT', `/teachers/${a.datos.id}`, persona('María', 'González'), coord)).status, 200);
    assert.equal((await pedir('PUT', `/teachers/${a.datos.id}`, { ...persona('M', 'G'), specialism: 99 }, coord)).status, 400);
    assert.equal((await pedir('DELETE', '/teachers/16', undefined, coord)).status, 409);
  });

  test('grupos, horarios y choques', async () => {
    const [mate] = [(await pedir('POST', '/subjects/', { id: 0, name: 'Mate', credits: 8, hours: 5, grade: 1, state: true }, coord)).datos];
    const g1 = (await pedir('POST', '/groups/', { id: 0, grade: 1, group: 'a', hasSchedule: true }, coord)).datos;
    const g2 = (await pedir('POST', '/groups/', { grade: 1, group: 'B' }, coord)).datos;
    assert.deepEqual([g1.group, g1.hasSchedule, g1.hours], ['A', false, 0]);
    assert.equal((await pedir('POST', '/groups/', { grade: 1, group: 'A' }, coord)).status, 409);
    const ana = (await pedir('POST', '/register', { password: 'ana12345', isTeacher: true, teacher: persona('Ana', 'Torres') }, coord)).datos;
    const hora = (day, hour) => ({ day, hour, teacherId: ana.id, subjectId: mate.id });

    assert.equal((await pedir('POST', `/schedules/${g1.id}`, [hora(1, 1), hora(1, 2)], coord)).status, 201);
    const choque = await pedir('POST', `/schedules/${g2.id}`, [hora(1, 2)], coord);
    assert.equal(choque.status, 409);
    assert.equal(choque.datos.error, 'Ana Torres ya da clase en 1°A el lunes a las 8:00.');
    assert.equal((await pedir('POST', `/schedules/${g1.id}`, [hora(2, 1), hora(2, 1)], coord)).status, 400);
    assert.equal((await pedir('POST', `/schedules/${g1.id}`, [{ ...hora(2, 1), subjectId: 999 }], coord)).status, 400);
    assert.equal((await pedir('POST', '/schedules/999', [hora(3, 1)], coord)).status, 404);
    // Los intentos fallidos no tocaron el horario guardado; volver a guardarlo no choca consigo mismo
    assert.equal((await pedir('GET', `/schedules/${g1.id}`, undefined, coord)).datos.length, 2);
    assert.equal((await pedir('POST', `/schedules/${g1.id}`, [hora(1, 1), hora(1, 2)], coord)).status, 201);

    const lista = (await pedir('GET', '/groups/', undefined, coord)).datos;
    assert.deepEqual(lista.map(g => [g.group, g.hasSchedule, g.hours, g.teachers]), [['A', true, 2, 1], ['B', false, 0, 0]]);
    const suya = (await pedir('GET', `/schedules/teacher/${ana.id}`, undefined, coord)).datos;
    assert.deepEqual([suya[0].subject, suya[0].teacher, suya[0].group], ['Mate', 'Ana Torres', '1°A']);

    assert.equal((await pedir('PUT', `/groups/${g2.id}`, { ...g2, group: 'C' }, coord)).datos.group, 'C');
    assert.equal((await pedir('DELETE', `/teachers/${ana.id}`, undefined, coord)).status, 204);
    assert.equal((await pedir('GET', `/schedules/${g1.id}`, undefined, coord)).datos[0].teacher, 'Sin docente');
    assert.equal((await pedir('POST', '/login', { username: 'ana@crehor.com', password: 'ana12345' })).status, 401);
    assert.equal((await pedir('DELETE', `/subjects/${mate.id}`, undefined, coord)).status, 204);
    assert.equal((await pedir('DELETE', `/groups/${g1.id}`, undefined, coord)).status, 204);
    assert.equal((await pedir('DELETE', `/groups/${g1.id}`, undefined, coord)).status, 404);
  });

  test('dos guardados simultáneos no crean un choque', async () => {
    const m = (await pedir('POST', '/subjects', { name: 'Arte', credits: 2, hours: 2, grade: 2, state: 'true' }, coord)).datos;
    const t = (await pedir('POST', '/teachers', persona('Leo', 'Sol'), coord)).datos;
    const gs = await Promise.all(['X', 'Y'].map(async group => (await pedir('POST', '/groups', { grade: 2, group }, coord)).datos));
    const rs = await Promise.all(gs.map(g => pedir('POST', `/schedules/${g.id}`, [{ day: 5, hour: 1, teacherId: t.id, subjectId: m.id }], coord)));
    assert.deepEqual(rs.map(r => r.status).sort(), [201, 409]);
  });
}
