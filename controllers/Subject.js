const { Subject, Schedule, connection } = require('../models');
const { ErrorHttp } = require('../middleware/errors');
const { texto, entero, id, booleano } = require('../middleware/validate');

const datosMateria = (d) => ({
  name: texto(d.name, 'el nombre'),
  credits: entero(d.credits, 'créditos', 0),
  hours: entero(d.hours, 'horas por semana', 1, 50),
  grade: entero(d.grade, 'grado', 1, 20),
  state: d.state === undefined ? true : booleano(d.state)
});

const buscar = async (valor, opciones) => {
  const materia = await Subject.findByPk(id(valor), opciones);
  if (!materia) throw new ErrorHttp(404, 'Esa materia ya no existe.');
  return materia;
};

const createSubject = async (req, res) => {
  res.status(201).json(await Subject.create(datosMateria(req.body)));
};

const getAllSubjects = async (req, res) => {
  res.status(200).json(await Subject.findAll({ order: [['id', 'ASC']] }));
};

const getSubjectById = async (req, res) => {
  res.status(200).json(await buscar(req.params.id));
};

const updateSubject = async (req, res) => {
  const materia = await buscar(req.params.id);
  res.status(200).json(await materia.update(datosMateria(req.body)));
};

/** Las horas que la usaban quedan sin materia */
const deleteSubject = async (req, res) => {
  await connection.transaction(async (transaction) => {
    const materia = await buscar(req.params.id, { transaction });
    await Schedule.update({ subjectId: null }, { where: { subjectId: materia.id }, transaction });
    await materia.destroy({ transaction });
  });
  res.status(204).end();
};

module.exports = { createSubject, getAllSubjects, getSubjectById, updateSubject, deleteSubject };
