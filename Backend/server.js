require("dotenv").config();

const fs = require("fs");
const path = require("path");
const express = require("express");
const cors = require("cors");
const { Pool } = require("pg");

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0";

app.use(cors());

// Render proporciona DATABASE_URL. Las variables DB_* siguen disponibles para desarrollo local.
const usaDatabaseUrl = Boolean(process.env.DATABASE_URL);
const esDatabaseUrlLocal = usaDatabaseUrl && /localhost|127\.0\.0\.1/i.test(process.env.DATABASE_URL);

const pool = usaDatabaseUrl
    ? new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: esDatabaseUrlLocal ? false : { rejectUnauthorized: false }
      })
    : new Pool({
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT || 5432),
        database: process.env.DB_DATABASE,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD
      });

// Evita caídas del servidor si PostgreSQL cierra una conexión inactiva.
pool.on("error", (error) => {
    console.error("Error inesperado en el pool de PostgreSQL:", error.message);
});

let dbInicializada = false;
let promesaInicializacion = null;

async function inicializarBaseDeDatos() {
    if (!process.env.DATABASE_URL && !process.env.DB_DATABASE) {
        console.warn("No hay configuración de PostgreSQL. El servidor iniciará, pero /api/productos fallará.");
        return false;
    }

    const estadoTablas = await pool.query(`
        SELECT
            to_regclass('public.demo_categorias') AS categorias,
            to_regclass('public.demo_productos') AS productos
    `);

    const { categorias, productos } = estadoTablas.rows[0];
    let necesitaCarga = !categorias || !productos;

    if (!necesitaCarga) {
        const conteo = await pool.query("SELECT COUNT(*)::int AS total FROM demo_productos");
        necesitaCarga = conteo.rows[0].total === 0;
    }

    if (necesitaCarga) {
        const rutaSql = path.join(__dirname, "..", "base_datos_myl_oficial.sql");
        const sql = fs.readFileSync(rutaSql, "utf8");
        const client = await pool.connect();

        try {
            await client.query("BEGIN");
            await client.query(sql);
            await client.query("COMMIT");
            console.log("Base de datos creada e inicializada con las 514 cartas oficiales.");
        } catch (error) {
            await client.query("ROLLBACK").catch(() => {});
            throw error;
        } finally {
            client.release();
        }
    } else {
        console.log("Base de datos ya inicializada.");
    }

    dbInicializada = true;
    return true;
}

function asegurarBaseDeDatos() {
    if (dbInicializada) {
        return Promise.resolve(true);
    }

    if (!promesaInicializacion) {
        promesaInicializacion = inicializarBaseDeDatos().finally(() => {
            promesaInicializacion = null;
        });
    }

    return promesaInicializacion;
}

async function inicializarConReintentos(intentos = 5, esperaMs = 2000) {
    for (let intento = 1; intento <= intentos; intento++) {
        try {
            await asegurarBaseDeDatos();
            return;
        } catch (error) {
            console.error(`Intento ${intento}/${intentos} al inicializar PostgreSQL falló:`, error.message);
            if (intento < intentos) {
                await new Promise((resolve) => setTimeout(resolve, esperaMs * intento));
            }
        }
    }
}

// Sirve index.html y los recursos del frontend desde el mismo despliegue.
app.use(express.static(path.join(__dirname, "..", "Frontend")));

// Ruta de salud usada por Render (healthCheckPath: /api/health)
app.get("/api/health", async (req, res) => {
    try {
        await asegurarBaseDeDatos();
        const conteo = await pool.query("SELECT COUNT(*)::int AS total FROM demo_productos");
        res.json({
            status: "ok",
            database: "connected",
            totalCartas: conteo.rows[0].total
        });
    } catch (error) {
        res.status(503).json({
            status: "error",
            database: "disconnected"
        });
    }
});

// Ruta principal que pide el Frontend: /api/productos
// Realiza la consulta SQL a las dos tablas con INNER JOIN
app.get("/api/productos", async (req, res) => {
    try {
        await asegurarBaseDeDatos();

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

function iniciarServidor() {
    const server = app.listen(PORT, HOST, () => {
        console.log(`Servidor ejecutándose en http://${HOST}:${PORT}`);
    });

    inicializarConReintentos();

    const cerrarServidor = () => {
        console.log("Cerrando servidor...");
        server.close(() => {
            pool.end().finally(() => process.exit(0));
        });
    };

    process.on("SIGTERM", cerrarServidor);
    process.on("SIGINT", cerrarServidor);
}

iniciarServidor();
