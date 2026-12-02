
const express = require('express');
const { Pool } = require('pg');

const app = express();
const port = process.env.NODE_PORT || 3000;

const pool = new Pool({
  user: process.env.POSTGRES_USER,
  host: process.env.DB_HOST,
  database: process.env.POSTGRES_DB,
  password: process.env.POSTGRES_PASSWORD,
  port: process.env.DB_PORT,
});

app.get('/api/status', (req, res) => {
  res.json({
    servicio: 'Node.js Express API',
    estado: 'Operativo',
    entorno: 'Docker sobre Ubuntu Nativo',
    timestamp: new Date().toISOString()
  });
});

app.get('/api/db-check', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW() AS fecha_servidor, current_database() AS base_datos;');
    res.json({
      conexion_postgresql: 'Exitosa',
      datos: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({
      conexion_postgresql: 'Error',
      detalle: error.message
    });
  }
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Servidor API escuchando en http://0.0.0.0:${port}`);
});
