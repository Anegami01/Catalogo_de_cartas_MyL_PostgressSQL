require("dotenv").config();

const fs = require("fs");
const path = require("path");
const express = require("express");
const cors = require("cors");
const { Pool } = require("pg");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());

// Render proporciona DATABASE_URL. Las variables DB_* siguen disponibles para desarrollo local.
const pool = process.env.DATABASE_URL
    ? new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: process.env.NODE_ENV === "production"
            ? { rejectUnauthorized: false }
            : false
      })
    : new Pool({
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT || 5432),
        database: process.env.DB_DATABASE,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD
      });

async function inicializarBaseDeDatos() {
    if (!process.env.DATABASE_URL && !process.env.DB_DATABASE) {
        console.warn("No hay configuración de PostgreSQL. El servidor iniciará, pero /api/productos fallará.");
        return;
    }

    const resultado = await pool.query("SELECT to_regclass('public.demo_categorias') AS categorias");

    if (!resultado.rows[0].categorias) {
        const rutaSql = path.join(__dirname, "..", "base_datos_myl_oficial.sql");
        const sql = fs.readFileSync(rutaSql, "utf8");
        await pool.query(sql);
        console.log("Base de datos creada e inicializada con las cartas oficiales.");
    } else {
        console.log("Base de datos ya inicializada.");
    }
}

// Sirve index.html y los recursos del frontend desde el mismo despliegue.
app.use(express.static(path.join(__dirname, "..", "Frontend")));

// Ruta de salud
app.get("/api/health", async (req, res) => {
    try {
        await pool.query("SELECT 1");
        res.json({ status: "ok", database: "connected" });
    } catch (error) {
        res.status(503).json({ status: "error", database: "disconnected" });
    }
});

// Ruta principal que pide tu Frontend: /api/productos
// Realiza la consulta SQL a las dos tablas con INNER JOIN
app.get("/api/productos", async (req, res) => {
    try {
        const consulta = `
      SELECT
          p.producto_id,
          p.nombre,
          p.tipo_carta,
          p.ataque,
          p.costo,
          p.edicion,
          p.descripcion,
          p.precio,
          p.imagen_url,
          c.nombre AS categoria
      FROM demo_productos AS p
      INNER JOIN demo_categorias AS c
          ON p.categoria_id = c.categoria_id
      ORDER BY p.producto_id ASC;
    `;

        const resultado = await pool.query(consulta);
        res.json(resultado.rows);
    } catch (error) {
        console.error("Error al consultar PostgreSQL:", error);
        res.status(500).json({ error: "Error al consultar la base de datos" });
    }
});

async function iniciarServidor() {
    try {
        await inicializarBaseDeDatos();
    } catch (error) {
        console.error("No se pudo inicializar PostgreSQL:", error);
    }

    app.listen(PORT, () => {
        console.log(`Servidor ejecutándose en el puerto ${PORT}`);
    });
}

iniciarServidor();