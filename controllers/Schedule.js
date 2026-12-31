const { Op } = require('sequelize');
const { Schedule, Subject, Teacher, Group, connection } = require('../models');
const { ErrorHttp } = require('../middleware/errors');
const { entero, id } = require('../middleware/validate');

const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes'];
const cuando = (b) => `el ${DIAS[b.day - 1]} a las ${b.hour + 6}:00`;

const INCLUIR = [
  { model: Subject, attributes: ['name'] },
  { model: Teacher, attributes: ['name', 'lastname'] },
  { model: Group, attributes: ['grade', 'group'] }
];

const formato = (b) => ({
  day: b.day,
  hour: b.hour,
  subject: b.Subject?.name || 'Sin materia',
  teacher: b.Teacher ? `${b.Teacher.name} ${b.Teacher.lastname}`.trim() : 'Sin docente',
  group: b.Group ? `${b.Group.grade}°${b.Group.group}` : '',
  subjectId: b.subjectId,
  teacherId: b.teacherId,
  groupId: b.groupId
});

const listar = async (where) => (await Schedule.findAll({
  where, include: INCLUIR, order: [['hour', 'ASC'], ['day', 'ASC']]
})).map(formato);

const getSchedulesByGroup = async (req, res) => {
  res.status(200).json(await listar({ groupId: id(req.params.groupId) }));
};

const getSchedulesByTeacher = async (req, res) => {
  res.status(200).json(await listar({ teacherId: id(req.params.teacherId) }));
};

/** Revisa que cada docente esté libre en los demás grupos */
const revisarChoques = async (bloques, groupId, transaction) => {
  if (!bloques.length) return;
  const choque = await Schedule.findOne({
    where: {
      groupId: { [Op.ne]: groupId },
      [Op.or]: bloques.map(({ teacherId, day, hour }) => ({ teacherId, day, hour }))
    },
    include: INCLUIR,
    transaction
  });
  if (choque) {
    const c = formato(choque);
    throw new ErrorHttp(409, `${c.teacher} ya da clase en ${c.group || 'otro grupo'} ${cuando(c)}.`);
  }
};

const revisarCatalogo = async (modelo, ids, mensaje, transaction) => {
  const unicos = [...new Set(ids)];
  if (await modelo.count({ where: { id: unicos }, transaction }) !== unicos.length) throw new ErrorHttp(400, mensaje);
};

/**
 * Reemplaza el horario completo del grupo. Todo ocurre en una transacción:
 * si algo falla, el horario anterior queda intacto. Una lista vacía lo borra.
 */
const setSchedulesByGroup = async (req, res) => {
  if (!Array.isArray(req.body)) throw new ErrorHttp(400, 'El horario debe ser una lista de horas.');
  const groupId = id(req.params.groupId);

  const ocupadas = new Set();
  const bloques = req.body.map((b) => {
    const bloque = {
      groupId,
      subjectId: id(b?.subjectId),
      teacherId: id(b?.teacherId),
      day: entero(b.day, 'día', 1, 5),
      hour: entero(b.hour, 'hora', 1, 10)
    };
    const clave = `${bloque.day}-${bloque.hour}`;
    if (ocupadas.has(clave)) throw new ErrorHttp(400, `Hay dos clases ${cuando(bloque)}.`);
    ocupadas.add(clave);
    return bloque;
  });

  await connection.transaction(async (transaction) => {
    // Bloquea los grupos para que dos personas guardando a la vez no creen un choque
    const grupos = await Group.findAll({ attributes: ['id'], order: [['id', 'ASC']], transaction, lock: transaction.LOCK.UPDATE });
    if (!grupos.some(g => g.id === groupId)) throw new ErrorHttp(404, 'Ese grupo ya no existe.');
    await revisarCatalogo(Subject, bloques.map(b => b.subjectId), 'Una de las materias ya no existe.', transaction);
    await revisarCatalogo(Teacher, bloques.map(b => b.teacherId), 'Uno de los docentes ya no existe.', transaction);
    await revisarChoques(bloques, groupId, transaction);

    await Schedule.destroy({ where: { groupId }, transaction });
    await Schedule.bulkCreate(bloques, { transaction });
    await Group.update({ hasSchedule: bloques.length > 0 }, { where: { id: groupId }, transaction });
  });

  res.status(201).json({ message: 'Horario guardado.' });
};

module.exports = { getSchedulesByGroup, getSchedulesByTeacher, setSchedulesByGroup };
