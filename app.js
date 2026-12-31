const express = require('express');
const cors = require('cors');
const { noEncontrado, manejarErrores } = require('./middleware/errors');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/', require('./routes/User'));
app.use('/', require('./routes/Specialism'));
app.use('/', require('./routes/Teacher'));
app.use('/', require('./routes/Subject'));
app.use('/', require('./routes/Group'));
app.use('/', require('./routes/Schedule'));

app.use(noEncontrado);
app.use(manejarErrores);

module.exports = app;
