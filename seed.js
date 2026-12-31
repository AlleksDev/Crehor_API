/**
 * Prepara una base nueva: especialidades, registro de coordinación y su primera cuenta.
 * Se puede ejecutar varias veces; no cambia lo que ya existe.
 */
require('dotenv').config();
const bcrypt = require('bcrypt');
const { connection, Specialism, Teacher, User } = require('./models');
const { COORDINACION } = require('./middleware/auth');

const ESPECIALIDADES = ['Sistemas Computacionales', 'Ciencias Básicas', 'Diseño Gráfico y UI/UX', 'Inteligencia Artificial'];

async function preparar() {
  await connection.sync();
  if (!await Specialism.count()) await Specialism.bulkCreate(ESPECIALIDADES.map(name => ({ name })));

  if (!await Teacher.findByPk(COORDINACION)) {
    const { id } = await Specialism.findOne({ order: [['id', 'ASC']] });
    await Teacher.create({ id: COORDINACION, name: 'Coordinación', lastname: '', phone: '', specialism: id, degree: '' });
  }

  const username = (process.env.ADMIN_USER || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  if (!username || !password) return 'Catálogos listos. Define ADMIN_USER y ADMIN_PASSWORD para crear la cuenta de coordinación.';
  if (password.length < 6) throw new Error('ADMIN_PASSWORD debe tener al menos 6 caracteres.');
  if (await User.findOne({ where: { username } })) return `La cuenta ${username} ya existe; no se modificó.`;
  await User.create({ username, password: await bcrypt.hash(password, 10), idTeacherAssociated: COORDINACION });
  return `Cuenta de coordinación creada: ${username}`;
}

module.exports = preparar;

if (require.main === module) {
  preparar()
    .then(m => console.log(m))
    .catch(e => { console.error('No se pudo preparar la base:', e.message); process.exitCode = 1; })
    .finally(() => connection.close());
}
