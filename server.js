require('dotenv').config();
const http = require('http');

if (!process.env.SECRET_KEY) {
  console.error('Falta SECRET_KEY. Copia .env.example como .env y define una clave.');
  process.exit(1);
}

const app = require('./app');
const { connection } = require('./models');

const PORT = process.env.PORT || 3000;

connection.sync() // Crea las tablas que falten; no modifica las existentes
  .then(() => {
    http.createServer(app).listen(PORT, () => {
      console.log(`Servidor corriendo en el puerto ${PORT}`);
    });
  })
  .catch((error) => {
    console.error('Error al conectar con la base de datos:', error.message);
    process.exit(1);
  });
