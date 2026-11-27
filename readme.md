# IPE – Plataforma de Aprendizaje Personalizado

**Implementación de una plataforma para el aprendizaje personalizado y análisis de progreso estudiantil (IPE)**

Plataforma web para la asignatura de **Matemáticas Financieras** de la Universidad UNINPAHU. Permite a los docentes crear clases, actividades y evaluaciones con calificación automática, y a los estudiantes resolverlas, ver su progreso por tema y recibir **recomendaciones de refuerzo generadas con inteligencia artificial**, adaptadas a su estilo de aprendizaje (visual, auditivo o lúdico).

La automatización de las recomendaciones se hace con **n8n**, conectado a un modelo de lenguaje compatible con la API de OpenAI (por defecto, Groq en su plan gratuito).

---

## Integrantes

| Nombre | Correo institucional |
| Laura Julieth Melo Ramírez | lmelora@uninpahu.edu.co |
| Juan Sebastián Gómez Tovar | jgomezto@uninpahu.edu.co |
| Daniel Santiago Chacón Olaya | dchaconol@uninpahu.edu.co |

---

## Funcionalidades

**Estudiante**
- Registro e inicio de sesión.
- Test inicial de estilo de aprendizaje (visual, auditivo o lúdico).
- Unirse a una clase con un código.
- Resolver actividades (varios intentos) y evaluaciones (un solo intento), con calificación automática.
- Ver su resultado, las respuestas correctas y la explicación del docente.
- Recibir una recomendación de refuerzo con IA cuando la nota es menor a 70 %, con **videos de YouTube** sobre el tema que falló.
- Ver su progreso por tema y su historial de intentos.
- **Dashboard personal**: promedio general, evolución de sus notas, promedio por tema y temas por reforzar.

**Docente**
- Crear clases y compartir el código de inscripción.
- Crear actividades y evaluaciones por tema.
- Agregar preguntas de selección múltiple (2 a 4 opciones) con explicación.
- Ver los resultados de cada estudiante y el progreso de la clase por tema, incluyendo cuántos estudiantes tienen dificultad.
- **Dashboard del docente** (filtrable por clase): indicadores, promedio por tema, distribución de estilos de aprendizaje y estudiantes que necesitan apoyo.

**Administrador**
- Ver usuarios y clases, y cambiar el rol de los usuarios.

---

## Tecnologías utilizadas

| Componente | Tecnología |
| Framework web (frontend + backend) | [Next.js 16](https://nextjs.org/) (App Router, Server Actions) con React 19 y TypeScript |
| Estilos e interfaz | Tailwind CSS 4, componentes shadcn/ui sobre Base UI, íconos Lucide |
| Gráficas de los dashboards | [Recharts](https://recharts.org/) |
| Videos | [YouTube Data API v3](https://developers.google.com/youtube/v3) (gratis, llamada desde n8n) |
| Base de datos | PostgreSQL (alojado en [Neon](https://neon.tech/)) |
| Acceso a datos (ORM) | Drizzle ORM con el driver `pg` |
| Autenticación | Better Auth (correo y contraseña, sesiones con cookie) |
| Automatización | [n8n](https://n8n.io/) (workflow que orquesta la recomendación) |
| Inteligencia artificial | API compatible con OpenAI: [Groq](https://console.groq.com/) (gratis) u OpenAI |
| Pruebas | Pruebas unitarias con `node:test` |
| Gestor de paquetes | pnpm |
| Despliegue | Vercel (a través de v0) |

### Versiones usadas en desarrollo

- **Node.js:** 24 LTS. Es necesario para n8n; con Node 25 la instalación de n8n falla en Windows porque no hay una versión precompilada de `isolated-vm`.
- **pnpm:** 12.11.2
- **Next.js:** 16.3.3 · **React:** 19.2.4 · **TypeScript:** 5.7.3
- **Better Auth:** 1.7.3 · **Drizzle ORM:** 0.45.2 · **pg:** 8.23.0
- **Tailwind CSS:** 4.3.3
- **n8n:** 2.43.7


---

## Arquitectura general

La aplicación sigue una arquitectura cliente-servidor. Next.js sirve las páginas y ejecuta en el servidor toda la lógica: permisos, calificación y consultas de progreso. La base de datos guarda la información estructurada, y n8n se encarga de la integración con la IA, separada de la aplicación.

```mermaid
flowchart LR
    U[Navegador<br/>estudiante / docente] -->|HTTPS| N[Next.js<br/>páginas + Server Actions]
    N -->|Better Auth| A[(Sesiones)]
    N -->|Drizzle ORM| DB[(PostgreSQL<br/>Neon)]
    N -->|POST webhook<br/>header x-ipe-secret| W[n8n]
    W -->|API compatible OpenAI| IA[Modelo de IA<br/>Groq / OpenAI]
    IA --> W
    W -->|recommendation| N
```

### Flujo de una recomendación

1. El estudiante envía sus respuestas.
2. El servidor valida el acceso, **califica en el servidor** y guarda el intento con sus respuestas en una transacción.
3. Si la nota es menor a 70 %, se crea una recomendación en estado `pending` y se envía a n8n **solo el contexto pedagógico**: tema, puntaje, estilo de aprendizaje y preguntas falladas. **No se envían nombre, correo ni identificación del estudiante.**
4. n8n arma el prompt, llama al modelo de IA y valida la respuesta. La IA también propone una búsqueda corta (`videoSearch`); n8n la usa para pedir 3 videos reales a la API de YouTube. **A la IA no se le piden enlaces** porque suele inventarlos.
5. La app guarda la recomendación como `ready`, con sus videos. Si n8n o la IA fallan, guarda un **texto de respaldo** construido con las explicaciones del docente (`fallback`), registra el error y el estudiante puede volver a pedirla. Sin videos, la tarjeta igual muestra el botón **Buscar videos en YouTube**.

### Modelo de datos

```mermaid
erDiagram
    user ||--o{ class : "dicta (teacherId)"
    user ||--o{ enrollment : "se inscribe"
    class ||--o{ enrollment : ""
    class ||--o{ activity : ""
    activity ||--o{ question : ""
    activity ||--o{ attempt : ""
    user ||--o{ attempt : "presenta"
    attempt ||--o{ attempt_answer : ""
    question ||--o{ attempt_answer : ""
    attempt ||--o| recommendation : ""
```

Las tablas `session`, `account` y `verification` las usa Better Auth para el inicio de sesión.

### Estructura del proyecto

```
app/
  actions/          Server Actions (clases, actividades, progreso)
  activities/[id]/  Página de una actividad (vista docente y estudiante)
  classes/[id]/     Página de una clase con progreso por tema
  student/ teacher/ admin/   Paneles por rol
  learning-test/    Test de estilo de aprendizaje
  sign-in/ sign-up/ Autenticación
components/         Componentes de interfaz
  dashboard/        Indicadores y gráficas de los dashboards
lib/
  db/schema.ts      Definición de tablas (Drizzle)
  auth.ts           Configuración de Better Auth
  grading.ts        Calificación automática
  progress.ts       Indicadores de progreso
  dashboard.ts      Cálculos de los dashboards (estudiante y docente)
  youtube.ts        Validación de videos y enlaces de YouTube
  recommendations.ts  Llamada a n8n y texto de respaldo
  *.test.ts         Pruebas unitarias
scripts/            Scripts SQL para crear las tablas
n8n/                Workflow de n8n para importar


## Instalación y ejecución local

### Requisitos

- **Node.js 24 LTS**: `node -v` debe mostrar `v24.x.x`.
- **pnpm**: `npm install -g pnpm`.
- Una base de datos **PostgreSQL**: Neon, o PostgreSQL 16 instalado en el equipo.
- **n8n** (opcional): sin n8n la app funciona y usa el texto de respaldo para las recomendaciones.

### 1. Instalar dependencias

```bash
pnpm install
```

### 2. Crear las tablas en la base de datos

Ejecutar los scripts en este orden, en el *SQL Editor* de Neon o con `psql`:

| Script | Cuándo |
| `scripts/001-tablas-base.sql` | Solo si la base de datos está vacía: usuarios, sesiones, clases y actividades |
| `scripts/002-actividades-progreso-recomendaciones.sql` | Siempre: preguntas, intentos, respuestas y recomendaciones |
| `scripts/003-videos-recomendaciones.sql` | Siempre, después de 002: videos de YouTube en las recomendaciones |

Ejemplo con PostgreSQL local:
```bash
psql -U postgres -c "CREATE DATABASE ipe"
psql -U postgres -d ipe -f scripts/001-tablas-base.sql
psql -U postgres -d ipe -f scripts/002-actividades-progreso-recomendaciones.sql
psql -U postgres -d ipe -f scripts/003-videos-recomendaciones.sql
```

### 3. Configurar las variables de entorno

Copiar `.env.example` como `.env.local` y llenar los valores (ver la sección siguiente).

### 4. Ejecutar la aplicación

```bash
pnpm dev
```
Abrir http://localhost:3000.

### 5. Pruebas unitarias

```bash
pnpm test
```

### 6. Configurar n8n (recomendaciones con IA)

1. Instalar y ejecutar n8n (en una terminal aparte):
   ```bash
   npm install -g n8n
   n8n
   ```
   Abrir http://localhost:5678 y crear el usuario local.
2. *Import from File* → `n8n/ipe-recomendaciones.workflow.json`.
3. Crear dos credenciales de tipo **Header Auth**:

   | Credencial | Nodo | Name | Value |
   | IPE secret | Webhook IPE | `x-ipe-secret` | el mismo valor de `N8N_WEBHOOK_SECRET` |
   | Groq | Llamar IA | `Authorization` | `Bearer <API key de Groq>` |

   Y una credencial de tipo **Query Auth** para los videos:

   | Credencial | Nodo | Name | Value |
   | YouTube | Buscar en YouTube | `key` | API key de YouTube Data API v3 |

   Para obtener la API key (gratis): en [Google Cloud Console](https://console.cloud.google.com/) crear un proyecto → *APIs y servicios* → habilitar **YouTube Data API v3** → *Credenciales* → *Crear credencial* → *Clave de API*. La cuota gratuita es de 10.000 unidades diarias y cada búsqueda gasta 100, o sea unas **100 recomendaciones con video al día**. Si no se configura, o se acaba la cuota, la recomendación llega sin videos y la app muestra el botón de búsqueda.

4. Guardar y presionar **Publish**.
5. Copiar la *Production URL* del nodo **Webhook IPE** en `N8N_WEBHOOK_URL` y reiniciar `pnpm dev`.

Para cambiar de proveedor de IA (por ejemplo, a OpenAI), basta con cambiar la URL del nodo **Llamar IA** y la constante `MODELO` del nodo **Armar prompt**. No hay que tocar el código de la app.

Más detalles en [`docs/FASE-3-4.md`](docs/FASE-3-4.md).

### Acceso desde otros equipos de la misma red (opcional)

1. Agregar la IP del equipo en `allowedDevOrigins` dentro de `next.config.mjs`.
2. Poner `BETTER_AUTH_URL=http://<IP>:3000` en `.env.local`.
3. Permitir el puerto 3000 en el firewall.

---

## Variables de entorno

Se definen en `.env.local` en desarrollo, y en *Settings → Environment Variables* en Vercel. **Este archivo no se sube al repositorio** (está en `.gitignore`). Nunca publicar sus valores.

| Variable | Obligatoria | Descripción |
| `DATABASE_URL` | Sí | Cadena de conexión a PostgreSQL. Ej.: `postgresql://USUARIO:CLAVE@HOST/BASE?sslmode=require` |
| `BETTER_AUTH_SECRET` | Sí | Texto aleatorio largo para firmar las sesiones. Generar con `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `BETTER_AUTH_URL` | En local | URL donde corre la app, ej. `http://localhost:3000`. En Vercel puede dejarse vacía |
| `N8N_WEBHOOK_URL` | No | *Production URL* del webhook de n8n, ej. `http://localhost:5678/webhook/ipe-recomendacion` |
| `N8N_WEBHOOK_SECRET` | No* | Clave compartida con n8n (header `x-ipe-secret`). *Obligatoria si se usa n8n |

La API key del proveedor de IA (Groq u OpenAI) **no** va en la app: se guarda como credencial dentro de n8n.

El archivo [`.env.example`](.env.example) tiene la plantilla, sin valores reales.

---

## Seguridad y datos personales

- La calificación se calcula en el servidor; el navegador no recibe las respuestas correctas antes de enviar.
- Cada acción valida el rol y la pertenencia a la clase.
- A la IA solo se envía contexto pedagógico, sin datos que identifiquen al estudiante (Ley 1581 de 2012).
- El webhook de n8n exige una clave compartida (`x-ipe-secret`).
- Las claves y conexiones se configuran como variables de entorno, fuera del código.

---

Proyecto académico · Universidad UNINPAHU · 2026
