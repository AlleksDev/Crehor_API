const { ErrorHttp } = require('./errors');

const texto = (valor, campo, max = 255) => {
  const limpio = typeof valor === 'string' ? valor.trim() : '';
  if (!limpio) throw new ErrorHttp(400, `Falta ${campo}.`);
  if (limpio.length > max) throw new ErrorHttp(400, `Demasiado largo: ${campo} admite ${max} caracteres.`);
  return limpio;
};

const entero = (valor, campo, min, max = 1000) => {
  const n = valor === null || valor === '' || typeof valor === 'boolean' ? NaN : Number(valor);
  if (!Number.isInteger(n) || n < min || n > max) {
    throw new ErrorHttp(400, `Valor inválido en ${campo}: debe ser un número entre ${min} y ${max}.`);
  }
  return n;
};

const id = (valor) => {
  const n = Number(valor);
  if (!Number.isInteger(n) || n < 1) throw new ErrorHttp(400, 'El identificador no es válido.');
  return n;
};

const booleano = (valor) => valor === true || valor === 1 || valor === 'true' || valor === '1';

module.exports = { texto, entero, id, booleano };
