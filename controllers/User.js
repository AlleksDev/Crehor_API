const bcrypt = require('bcrypt');
const { User, Teacher, Specialism, connection } = require('../models');
const { ErrorHttp } = require('../middleware/errors');
const { texto } = require('../middleware/validate');
const { COORDINACION, crearToken } = require('../middleware/auth');
const { datosDocente } = require('./Teacher');

const DOMINIO = 'crehor.com';

const contrasena = (valor) => {
  if (typeof valor !== 'string' || valor.length < 6) {
    throw new ErrorHttp(400, 'La contraseña debe tener al menos 6 caracteres.');
  }
  // bcrypt ignora lo que pase de 72 bytes
  if (Buffer.byteLength(valor) > 72) throw new ErrorHttp(400, 'La contraseña es demasiado larga.');
  return bcrypt.hash(valor, 10);
};

const existe = (username, transaction) => User.findOne({ where: { username }, transaction });

const enCorreo = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '');

/** maria@crehor.com; si ya existe, maria.gonzalez@crehor.com; después maria.gonzalez2@... */
const correoDisponible = async (docente, transaction) => {
  const nombre = enCorreo(docente.name).slice(0, 16) || 'docente';
  const completo = `${nombre}.${enCorreo(docente.lastname).slice(0, 16)}`.replace(/\.$/, '');
  for (let i = 0; ; i++) {
    const usuario = i === 0 ? nombre : i === 1 ? completo : `${completo}${i}`;
    const correo = `${usuario}@${DOMINIO}`;
    if (!await existe(correo, transaction)) return correo;
  }
};

/**
 * POST /users (público). Quien se registra solo entra como docente:
 * puede consultar, y ve su semana cuando coordinación le asigne clases.
 */
const signUp = async (req, res) => {
  const username = texto(req.body.username, 'el correo', 50).toLowerCase();
  const password = await contrasena(req.body.password);
  const fullName = typeof req.body.fullName === 'string' ? req.body.fullName.trim() : '';
  const [name, ...resto] = (fullName || username.split('@')[0]).split(/\s+/);

  const user = await connection.transaction(async (transaction) => {
    if (await existe(username, transaction)) throw new ErrorHttp(409, 'Ya existe una cuenta con ese correo.');
    const especialidad = await Specialism.findOne({ order: [['id', 'ASC']], transaction })
      || await Specialism.create({ name: 'General' }, { transaction });
    const teacher = await Teacher.create({
      name: name.slice(0, 255),
      lastname: resto.join(' ').slice(0, 255),
      phone: '',
      specialism: especialidad.id,
      degree: 'Sin especificar'
    }, { transaction });
    return User.create({ username, password, idTeacherAssociated: teacher.id }, { transaction });
  });

  res.status(201).json({ id: user.id, username: user.username, teachId: user.idTeacherAssociated });
};

/**
 * POST /register (solo coordinación).
 * Con isTeacher crea al docente y su cuenta, y responde con el docente más su usuario.
 * Sin isTeacher crea otra cuenta de coordinación.
 */
const registerUser = async (req, res) => {
  const { isTeacher, teacher } = req.body;
  const password = await contrasena(req.body.password);

  if (!isTeacher) {
    const username = texto(req.body.username, 'el correo', 50).toLowerCase();
    if (await existe(username)) throw new ErrorHttp(409, 'Ya existe una cuenta con ese correo.');
    const user = await User.create({ username, password, idTeacherAssociated: COORDINACION });
    return res.status(201).json({ id: user.id, username, teachId: COORDINACION });
  }

  const datos = await datosDocente(teacher);
  const respuesta = await connection.transaction(async (transaction) => {
    const docente = await Teacher.create(datos, { transaction });
    const username = await correoDisponible(docente, transaction);
    await User.create({ username, password, idTeacherAssociated: docente.id }, { transaction });
    return { ...docente.toJSON(), username };
  });
  res.status(201).json(respuesta);
};

/** Mismo mensaje si falla el correo o la contraseña, para no revelar qué cuentas existen */
const loginUser = async (req, res) => {
  const { username, password } = req.body;
  const user = typeof username === 'string' && typeof password === 'string'
    ? await existe(username.trim())
    : null;
  if (!user || !await bcrypt.compare(password, user.password)) {
    throw new ErrorHttp(401, 'El correo o la contraseña no coinciden.');
  }
  res.status(200).json({ token: crearToken(user) });
};

module.exports = { signUp, registerUser, loginUser };
