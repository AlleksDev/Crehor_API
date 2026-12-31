const { Specialism, Teacher } = require('../models');
const { ErrorHttp } = require('../middleware/errors');
const { texto, id } = require('../middleware/validate');

const buscar = async (valor) => {
  const especialidad = await Specialism.findByPk(id(valor));
  if (!especialidad) throw new ErrorHttp(404, 'Esa especialidad ya no existe.');
  return especialidad;
};

const createSpecialism = async (req, res) => {
  res.status(201).json(await Specialism.create({ name: texto(req.body.name, 'el nombre') }));
};

const getAllSpecialisms = async (req, res) => {
  res.status(200).json(await Specialism.findAll({ order: [['id', 'ASC']] }));
};

const updateSpecialism = async (req, res) => {
  const especialidad = await buscar(req.params.id);
  res.status(200).json(await especialidad.update({ name: texto(req.body.name, 'el nombre') }));
};

const deleteSpecialism = async (req, res) => {
  const especialidad = await buscar(req.params.id);
  if (await Teacher.count({ where: { specialism: especialidad.id } })) {
    throw new ErrorHttp(409, 'Hay docentes con esa especialidad. Cámbiala primero.');
  }
  await especialidad.destroy();
  res.status(204).end();
};

module.exports = { createSpecialism, getAllSpecialisms, updateSpecialism, deleteSpecialism };
