const jwt = require('jsonwebtoken');
const { ErrorHttp } = require('./errors');

/** Docente reservado que identifica a coordinación. La web usa este mismo número. */
const COORDINACION = 16;

const crearToken = (user) => jwt.sign(
  { id: user.id, teachId: user.idTeacherAssociated },
  process.env.SECRET_KEY,
  { expiresIn: `${Number(process.env.SESSION_HOURS) || 8}h` }
);

/** 401 significa "vuelve a iniciar sesión"; la web lo interpreta así */
const verifyToken = (req, res, next) => {
  const cabecera = req.headers.authorization || req.headers['x-access-token'] || '';
  const token = cabecera.replace(/^Bearer\s+/i, '');
  try {
    const datos = jwt.verify(token, process.env.SECRET_KEY);
    req.userId = datos.id;
    req.teacherId = datos.teachId;
    next();
  } catch {
    next(new ErrorHttp(401, 'Tu sesión terminó. Inicia sesión de nuevo.'));
  }
};

const soloCoordinacion = (req, res, next) => {
  if (req.teacherId === COORDINACION) return next();
  next(new ErrorHttp(403, 'Solo coordinación puede hacer este cambio.'));
};

module.exports = { COORDINACION, crearToken, verifyToken, soloCoordinacion };
