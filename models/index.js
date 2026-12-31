require('dotenv').config();
const fs = require('fs');
const path = require('path');
const Sequelize = require('sequelize');

// Las variables de entorno mandan; config/config.json queda como respaldo
const archivo = path.join(__dirname, '../config/config.json');
const local = fs.existsSync(archivo) ? JSON.parse(fs.readFileSync(archivo, 'utf8')).development : {};
const env = process.env;

const sequelize = new Sequelize(
    env.DB_NAME || local.database,
    env.DB_USER || local.username,
    env.DB_PASSWORD ?? local.password,
    {
        host: env.DB_HOST || local.host,
        port: env.DB_PORT || local.port || 3306,
        dialect: local.dialect || 'mysql',
        logging: false
    }
);

const db = { Sequelize, connection: sequelize };

for (const nombre of ['Specialism', 'Teacher', 'Group', 'Subject', 'Schedule', 'User']) {
    db[nombre] = require(`./${nombre}`)(sequelize, Sequelize);
}
for (const modelo of [db.Specialism, db.Teacher, db.Group, db.Subject, db.Schedule, db.User]) {
    if (modelo.associate) modelo.associate(db);
}

module.exports = db;
