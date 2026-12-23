const express = require('express');
const route = require('./routes/orchestrator.routes');
const cors = require("cors");

const app = express();

// Middleware para interpretar peticiones JSON
app.use(express.json());

app.use(cors());

// Registrar rutas
app.use('/', route);

module.exports = app;