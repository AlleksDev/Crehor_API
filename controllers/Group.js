const { fn, col, Op } = require('sequelize');
const { Group, Schedule, connection } = require('../models');
const { ErrorHttp } = require('../middleware/errors');
const { texto, entero, id } = require('../middleware/validate');

/** hasSchedule no se acepta del cliente: lo decide el horario guardado */
const datosGrupo = async (d, propio = 0) => {
  const datos = { grade: entero(d.grade, 'grado', 1, 20), group: texto(d.group, 'la letra del grupo', 20).toUpperCase() };
  if (await Group.findOne({ where: { ...datos, id: { [Op.ne]: propio } } })) {
    throw new ErrorHttp(409, `El grupo ${datos.grade}°${datos.group} ya existe.`);
  }
  return datos;
};

const buscar = async (valor, opciones) => {
  const grupo = await Group.findByPk(id(valor), opciones);
  if (!grupo) throw new ErrorHttp(404, 'Ese grupo ya no existe.');
  return grupo;
};

/** Agrega horas a la semana y número de docentes, contados del horario */
const conResumen = async (grupos) => {
  const filas = await Schedule.findAll({
    attributes: ['groupId', [fn('COUNT', col('id')), 'hours'], [fn('COUNT', fn('DISTINCT', col('teacherId'))), 'teachers']],
    where: { groupId: grupos.map(g => g.id) },
    group: ['groupId'],
    raw: true
  });
  const porGrupo = new Map(filas.map(f => [f.groupId, f]));
  return grupos.map(g => ({
    id: g.id,
    grade: g.grade,
    group: g.group,
    hasSchedule: !!g.hasSchedule,
    hours: Number(porGrupo.get(g.id)?.hours || 0),
    teachers: Number(porGrupo.get(g.id)?.teachers || 0)
  }));
};

const createGroup = async (req, res) => {
  const grupo = await Group.create({ ...await datosGrupo(req.body), hasSchedule: false });
  res.status(201).json((await conResumen([grupo]))[0]);
};

const getAllGroups = async (req, res) => {
  res.status(200).json(await conResumen(await Group.findAll({ order: [['grade', 'ASC'], ['group', 'ASC']] })));
};

const getGroupById = async (req, res) => {
  res.status(200).json((await conResumen([await buscar(req.params.id)]))[0]);
};

const updateGroup = async (req, res) => {
  const grupo = await buscar(req.params.id);
  await grupo.update(await datosGrupo(req.body, grupo.id));
  res.status(200).json((await conResumen([grupo]))[0]);
};

/** El horario del grupo se borra con él */
const deleteGroup = async (req, res) => {
  await connection.transaction(async (transaction) => {
    const grupo = await buscar(req.params.id, { transaction });
    await Schedule.destroy({ where: { groupId: grupo.id }, transaction });
    await grupo.destroy({ transaction });
  });
  res.status(204).end();
};

module.exports = { createGroup, getAllGroups, getGroupById, updateGroup, deleteGroup };
