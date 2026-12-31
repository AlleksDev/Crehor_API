/**
 * Todas las respuestas de error tienen la forma { error: 'mensaje' }.
 * La web muestra ese texto tal cual, así que se escribe para quien usa la app.
 */
class ErrorHttp extends Error {
  constructor(status, mensaje) {
    super(mensaje);
    this.status = status;
  }
}

/** Envía a manejarErrores lo que falle dentro de un controlador async */
const asincrono = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const noEncontrado = (req, res) => {
  res.status(404).json({ error: `No existe ${req.method} ${req.path}` });
};

const manejarErrores = (error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.status && error.status < 500) {
    const mensaje = error.type === 'entity.parse.failed' ? 'El cuerpo no es JSON válido.' : error.message;
    return res.status(error.status).json({ error: mensaje });
  }
  console.error(`${req.method} ${req.path}:`, error);
  res.status(500).json({ error: 'Ocurrió un error en el servidor. Intenta de nuevo.' });
};

module.exports = { ErrorHttp, asincrono, noEncontrado, manejarErrores };
