const { Teacher, Specialism, Schedule, User, connection } = require('../models');
const { ErrorHttp } = require('../middleware/errors');
const { texto, entero, id } = require('../middleware/validate');
const { COORDINACION } = require('../middleware/auth');

const datosDocente = async (cuerpo) => {
  const d = cuerpo || {};
  const datos = {
    name: texto(d.name, 'el nombre'),
    lastname: texto(d.lastname, 'el apellido'),
    phone: texto(d.phone, 'el teléfono'),
    specialism: entero(d.specialism, 'especialidad', 1, 2147483647),
    degree: texto(d.degree, 'el grado académico')
  };
  if (!await Specialism.findByPk(datos.specialism)) throw new ErrorHttp(400, 'Esa especialidad no existe.');
  return datos;
};

const buscar = async (valor, opciones) => {
  const docente = await Teacher.findByPk(id(valor), opciones);
  if (!docente) throw new ErrorHttp(404, 'Ese docente ya no existe.');
  return docente;
};

const createTeacher = async (req, res) => {
  res.status(201).json(await Teacher.create(await datosDocente(req.body)));
};

const getAllTeachers = async (req, res) => {
  res.status(200).json(await Teacher.findAll({ order: [['id', 'ASC']] }));
};

const getTeacherById = async (req, res) => {
  res.status(200).json(await buscar(req.params.id));
};

const updateTeacher = async (req, res) => {
  const docente = await buscar(req.params.id);
  res.status(200).json(await docente.update(await datosDocente(req.body)));
};

/** Sus horas quedan sin docente y su cuenta se elimina con él */
const deleteTeacher = async (req, res) => {
  if (id(req.params.id) === COORDINACION) throw new ErrorHttp(409, 'La cuenta de coordinación no se puede eliminar.');
  await connection.transaction(async (transaction) => {
    const docente = await buscar(req.params.id, { transaction });
    await Schedule.update({ teacherId: null }, { where: { teacherId: docente.id }, transaction });
    await User.destroy({ where: { idTeacherAssociated: docente.id }, transaction });
    await docente.destroy({ transaction });
  });
  res.status(204).end();
};

module.exports = { datosDocente, createTeacher, getAllTeachers, getTeacherById, updateTeacher, deleteTeacher };
