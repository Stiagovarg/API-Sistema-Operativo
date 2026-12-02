
const express = require('express');
const { Pool } = require('pg');
const os = require('os');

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


// Endpoint JSON con métricas reales del contenedor/sistema
app.get('/api/metrics', (req, res) => {
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = totalMem - freeMem;
  const memPercentage = ((usedMem / totalMem) * 100).toFixed(2);
  const cpus = os.cpus();

  res.json({
    hostname: os.hostname(),
    plataforma: `${os.type()} ${os.release()} (${os.arch()})`,
    uptime_segundos: Math.floor(os.uptime()),
    cpu: {
      modelo: cpus[0].model.trim(),
      nucleos: cpus.length,
      carga_promedio_1m: os.loadavg()[0].toFixed(2)
    },
    memoria: {
      total_gb: (totalMem / (1024 ** 3)).toFixed(2),
      usada_gb: (usedMem / (1024 ** 3)).toFixed(2),
      libre_gb: (freeMem / (1024 ** 3)).toFixed(2),
      porcentaje_uso: memPercentage
    },
    timestamp: new Date().toLocaleTimeString()
  });
});

// Ruta web que renderiza el dashboard de monitoreo en tiempo real
app.get('/api/monitor', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <title>Monitor de Recursos - Contenedor Docker</title>
      <style>
        body { font-family: system-ui, sans-serif; background: #0f172a; color: #f8fafc; max-width: 850px; margin: 40px auto; padding: 20px; }
        h1 { color: #38bdf8; border-bottom: 1px solid #334155; padding-bottom: 10px; }
        .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 20px; margin-top: 20px; }
        .card { background: #1e293b; padding: 20px; border-radius: 8px; border: 1px solid #334155; }
        .card h3 { margin-top: 0; color: #94a3b8; font-size: 0.9rem; text-transform: uppercase; }
        .value { font-size: 1.8rem; font-weight: bold; color: #f8fafc; margin: 10px 0; }
        .bar-bg { background: #334155; height: 12px; border-radius: 6px; overflow: hidden; }
        .bar-fill { background: #22c55e; height: 100%; width: 0%; transition: width 0.4s ease, background 0.4s ease; }
        .meta { font-size: 0.85rem; color: #cbd5e1; margin-top: 8px; }
        .footer { margin-top: 25px; font-size: 0.85rem; color: #64748b; display: flex; justify-content: space-between; }
        a { color: #38bdf8; text-decoration: none; }
      </style>
    </head>
    <body>
      <h1>Monitor de Recursos del Sistema (Node.js)</h1>
      <div class="grid">
        <div class="card">
          <h3>Memoria RAM</h3>
          <div class="value" id="mem-pct">--%</div>
          <div class="bar-bg"><div class="bar-fill" id="mem-bar"></div></div>
          <div class="meta" id="mem-detail">Cargando...</div>
        </div>
        <div class="card">
          <h3>Procesador (CPU)</h3>
          <div class="value" id="cpu-load">--</div>
          <div class="meta" id="cpu-detail">Cargando...</div>
        </div>
        <div class="card">
          <h3>Entorno & Contenedor</h3>
          <div class="value" id="uptime">-- s</div>
          <div class="meta" id="sys-detail">Cargando...</div>
        </div>
      </div>
      <div class="footer">
        <span id="last-update">Actualizando...</span>
        <a href="/">← Volver al inicio</a>
      </div>

      <script>
        async function actualizarMetricas() {
          try {
            const res = await fetch('/api/metrics');
            const data = await res.json();

            const pct = parseFloat(data.memoria.porcentaje_uso);
            document.getElementById('mem-pct').textContent = pct + '%';
            const bar = document.getElementById('mem-bar');
            bar.style.width = pct + '%';
            bar.style.background = pct > 85 ? '#ef4444' : pct > 65 ? '#f59e0b' : '#22c55e';
            document.getElementById('mem-detail').textContent = 
              data.memoria.usada_gb + ' GB usados de ' + data.memoria.total_gb + ' GB';

            document.getElementById('cpu-load').textContent = data.cpu.carga_promedio_1m + ' load';
            document.getElementById('cpu-detail').textContent = 
              data.cpu.nucleos + ' núcleos | ' + data.cpu.modelo;

            document.getElementById('uptime').textContent = data.uptime_segundos + ' s';
            document.getElementById('sys-detail').textContent = 
              'Host: ' + data.hostname + ' | ' + data.plataforma;

            document.getElementById('last-update').textContent = 
              'Última lectura: ' + data.timestamp + ' (refresco cada 2s)';
          } catch (e) {
            document.getElementById('last-update').textContent = 'Error obteniendo métricas';
          }
        }
        actualizarMetricas();
        setInterval(actualizarMetricas, 2000);
      </script>
    </body>
    </html>
  `);
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Servidor API escuchando en http://0.0.0.0:${port}`);
});