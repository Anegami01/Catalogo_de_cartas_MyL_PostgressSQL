# Catálogo de Cartas — Mitos y Leyendas (Primer Bloque)

Aplicación web Full Stack para consultar un catálogo de 514 cartas de *Mitos y Leyendas* (Primer Bloque / Leyendas Primer Bloque 4.0), conectando una base de datos relacional PostgreSQL con una API REST en Node.js/Express y un frontend interactivo con Bootstrap.

---

## 🛠️ Tecnologías Utilizadas

- **Base de Datos:** PostgreSQL local (consultas optimizadas mediante `INNER JOIN`).
- **Backend:** Node.js con Express, CORS, Dotenv y la librería `pg` (Pool de conexiones relacionales).
- **Frontend:** HTML5 semántico, CSS3 personalizado con zoom flotante en miniaturas, JavaScript Vanilla (Fetch API, filtrado múltiple reactivo) y Bootstrap 5 para el componente de paginación.

---

## 📁 Estructura del Proyecto

```text
├── Backend/
│   ├── .env.example       # Plantilla de configuración de conexión
│   ├── package.json       # Dependencias del servidor (express, pg, cors, dotenv)
│   └── server.js          # API REST y endpoints de consulta
├── Frontend/
│   ├── index.html         # Interfaz web con buscador, filtros y tabla
│   └── assets/
│       ├── css/
│       │   └── style.css  # Diseño oscuro, badges e interactividad hover
│       └── js/
│           └── script.js  # Consumo de API, multi-filtro y paginación Bootstrap (15 cartas por pág)
├── base_datos_myl_oficial.sql  # Script SQL con creación de tablas y las 514 cartas verificadas
├── .gitignore             # Protección de credenciales y dependencias
└── README.md              # Documentación del proyecto
```

---

## 🚀 Instalación y Puesta en Marcha

### 1. Base de Datos (PostgreSQL)
1. Abre tu gestor de PostgreSQL (pgAdmin o psql) y crea una base de datos llamada `Cartas`.
2. Ejecuta el script SQL `base_datos_myl_oficial.sql` para generar las tablas `demo_categorias` y `demo_productos` con los 514 registros verificados.

### 2. Backend (Servidor Express)
1. Abre una terminal dentro de la carpeta `Backend`:
   ```bash
   cd Backend
   ```
2. Instala las dependencias:
   ```bash
   npm install
   ```
3. Crea un archivo `.env` tomando como base `.env.example` y configura tu contraseña de PostgreSQL:
   ```env
   PORT=3000
   DB_HOST=localhost
   DB_PORT=5432
   DB_DATABASE=Cartas
   DB_USER=postgres
   DB_PASSWORD=tu_contraseña
   ```
4. Inicia el servidor:
   ```bash
   node server.js
   ```
   *El servidor estará disponible en `http://localhost:3000`.*

### 3. Frontend
Abre `http://localhost:3000` en tu navegador (el servidor Express sirve el frontend automáticamente), o abre `Frontend/index.html` con Live Server.

---

## ☁️ Despliegue en Render.com

El repositorio incluye un Blueprint ([render.yaml](render.yaml)) listo para desplegar el **Web Service** (Node.js/Express + Frontend) y la base de datos **PostgreSQL** automáticamente:

1. Sube tus cambios a tu repositorio en GitHub.
2. En [Render.com](https://render.com), haz clic en **New + → Blueprint**.
3. Conecta el repositorio `Catalogo_de_cartas_MyL_PostgressSQL`.
4. Render detectará `render.yaml` y creará automáticamente:
   - El servicio web `anegami-web` (Node.js, con health check en `/api/health`).
   - La base de datos PostgreSQL `cartas-db` (nombre interno `cartas`), conectada vía `DATABASE_URL`.
5. Al arrancar por primera vez, `Backend/server.js` ejecutará automáticamente `base_datos_myl_oficial.sql` dentro de una transacción para crear las tablas y cargar las 514 cartas.

> **Nota sobre el plan gratuito de Render:** El servicio web entra en reposo tras 15 minutos de inactividad (la primera carga puede tardar ~30–50 segundos en despertar) y las bases de datos PostgreSQL gratuitas expiran a los 30 días.
