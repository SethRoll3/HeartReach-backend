<a id="inicio"></a>

<div align="center">
  <img src="docs/banner-backend.svg" alt="HeartReach API — Donde el tiempo se convierte en impacto" width="100%" />
</div>

<br />

<div align="center">
  <img src="https://img.shields.io/badge/Node.js-20%2B-1F4D3F?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Express-4.19-2E6B57?style=for-the-badge&logo=express&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/MongoDB-Mongoose%208-3F7D69?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB" />
  <img src="https://img.shields.io/badge/Socket.IO-4.7-E85D42?style=for-the-badge&logo=socketdotio&logoColor=white" alt="Socket.IO" />
  <img src="https://img.shields.io/badge/JWT-HS256-C9472C?style=for-the-badge&logo=jsonwebtokens&logoColor=white" alt="JWT" />
  <img src="https://img.shields.io/badge/Tests-4%2F4%20passing-2E8B57?style=for-the-badge&logo=checkmarx&logoColor=white" alt="Tests" />
  <br /><br />
  <a href="https://github.com/SethRoll3/HeartReach-backend"><img src="https://img.shields.io/badge/Repositorio-GitHub-181717?style=flat-square&logo=github&logoColor=white" alt="Repositorio en GitHub" /></a>
</div>

<h3 align="center">API REST + tiempo real para conectar voluntarios con causas que importan.</h3>

<p align="center">
  <sub>Proyecto final · <strong>Los Gauchitos</strong> · Guatemala 🇬🇹</sub>
</p>

---

## Tabla de contenidos

| | |
| :-- | :-- |
| [✨ Qué es HeartReach](#que-es) | [🧱 Stack tecnológico](#stack) |
| [🏗️ Arquitectura](#arquitectura) | [📁 Estructura del proyecto](#estructura) |
| [🗃️ Modelo de datos](#modelo-de-datos) | [🔐 Roles y permisos](#roles) |
| [🔌 Referencia de la API](#api) | [⚡ Tiempo real](#tiempo-real) |
| [🛡️ Seguridad](#seguridad) | [🚀 Puesta en marcha](#instalacion) |
| [🧪 Testing](#testing) | [🧠 Decisiones de diseño](#decisiones) |
| [🧭 Deuda técnica y roadmap](#roadmap) | [👥 Equipo](#equipo) |

---

<a id="que-es"></a>

## ✨ Qué es HeartReach

> **HeartReach convierte el tiempo libre en impacto social.** Voluntariados de un día, cerca de ti, con organizaciones reales de Guatemala.

HeartReach es una plataforma que conecta a personas que quieren ayudar con organizaciones que necesitan manos. La promesa es simple: **encuentra una causa cerca de ti, únete en un clic y aparece un día**. Sin compromisos eternos, sin trámites interminables.

Esta API es el motor de esa experiencia: autenticación, organizaciones, voluntariados, reseñas, chat en tiempo real y un trabajo programado que mantiene el estado de cada actividad al día.

### Las tres fricciones que resuelve

| La barrera | La respuesta de HeartReach |
| :-- | :-- |
| *“No tengo tiempo”* | Voluntariados de **un solo día**, con horario y cupo claros. |
| *“No sé dónde ayudar”* | Mapa con geolocalización y radio de **50 km** alrededor del usuario. |
| *“No conozco a las organizaciones”* | Perfiles verificados, reseñas con estrellas y **chat directo**. |

---

<a id="stack"></a>

## 🧱 Stack tecnológico

| Capa | Tecnología | Para qué |
| :-- | :-- | :-- |
| Runtime | **Node.js 20+** · ES Modules | Servidor moderno y sin `require`. |
| Framework | **Express 4.19** | Rutas, middlewares y composición modular. |
| Base de datos | **MongoDB** + **Mongoose 8** | Documentos flexibles con esquemas validados. |
| Autenticación | **JWT (HS256 · 3 h)** + **bcrypt** | Sesiones stateless y contraseñas hasheadas. |
| Tiempo real | **Socket.IO 4.7** | Mensajería instantánea por salas privadas. |
| Archivos | **Multer** | Subida de imágenes (máx. 20 MB, solo imágenes). |
| Seguridad | **Helmet · CORS · express-rate-limit** | Cabeceras, orígenes permitidos y anti-fuerza bruta. |
| Observabilidad | **Morgan** | Log de peticiones HTTP en desarrollo. |
| Zona horaria | **moment-timezone** | Cálculo de estados en `America/Guatemala`. |
| Testing | **node:test** + **Supertest** | Pruebas de humo sin dependencia de MongoDB. |

---

<a id="arquitectura"></a>

## 🏗️ Arquitectura

Monolito modular organizado **por dominio**. Cada módulo agrupa su modelo, controlador y rutas; `config/` compone la aplicación y `src/utils/` concentra las piezas transversales.

```mermaid
flowchart TB
    subgraph Client["Cliente"]
        SPA["React SPA"]
        SOC["Socket.IO Client"]
    end

    subgraph API["HeartReach API · Express"]
        MW["Helmet · CORS · Rate limit · Morgan"]
        AUTH["validateJwt · isAdmin"]
        subgraph Modules["Módulos de dominio"]
            U["/user"]
            O["/org"]
            V["/volu"]
            R["/review"]
        end
        SIO["Socket.IO Server"]
        STATIC["/dataImages"]
    end

    DB[("MongoDB")]
    FS[["Archivos"]]

    SPA -->|"HTTPS · JSON"| MW
    MW --> AUTH
    AUTH --> Modules
    Modules --> DB
    SOC <-->|"WebSocket"| SIO
    U -->|"avatares"| FS
    STATIC --> FS
    V -->|"imágenes base64"| DB
```

### Ciclo de una petición

```mermaid
sequenceDiagram
    autonumber
    participant C as Cliente
    participant E as Express
    participant J as validateJwt
    participant K as Controlador
    participant M as MongoDB

    C->>E: Petición HTTP + token
    E->>E: Helmet · CORS · Rate limit
    E->>J: ¿Ruta protegida?
    J->>M: Buscar usuario por uid
    M-->>J: Usuario activo
    J->>K: req.user
    K->>M: Consulta / escritura
    M-->>K: Resultado
    K-->>C: JSON + status
```

---

<a id="estructura"></a>

## 📁 Estructura del proyecto

```text
.
├── index.js                  # Punto de entrada: conecta Mongo, arranca HTTP y el job de estados
├── config/
│   ├── app.js                # Express, CORS, Helmet, rate limits, Socket.IO y montaje de rutas
│   └── mongo.js              # Conexión y eventos de Mongoose
├── src/
│   ├── User/                 # Registro, login, perfiles, contactos y mensajes
│   ├── organization/         # Solicitudes, aprobación, edición y búsqueda de organizaciones
│   ├── volunteering/         # Voluntariados, tipos, cupos, asignaciones y estados
│   ├── reviews/              # Reseñas y recálculo del rating promedio
│   ├── chat/                 # Modelos de mensajes (público, privado y usuario↔usuario)
│   ├── middlewares/
│   │   └── validate-jwt.js   # Verifica token, carga req.user y bloquea cuentas inactivas
│   └── utils/
│       ├── validator.js      # bcrypt, guards de rol y validación de updates
│       ├── jwt.js            # Firma de tokens (HS256, 3 h)
│       ├── multerConfig.js   # Subida de imágenes con filtro y límite de tamaño
│       ├── seedAdmin.js      # Admin inicial idempotente
│       └── errorHandler.js   # Normalización de errores de Mongoose y AppError
├── dataImages/               # Avatares subidos (contenido no versionado, solo .gitkeep)
├── docs/
│   └── banner-backend.svg    # Identidad visual de este README
├── index.test.js             # Pruebas de humo con node:test + Supertest
├── .env.example              # Plantilla de variables de entorno
└── package.json
```

---

<a id="modelo-de-datos"></a>

## 🗃️ Modelo de datos

```mermaid
erDiagram
    USER ||--o{ ORGANIZATION : "solicita / administra"
    USER ||--o{ REVIEW : "escribe"
    ORGANIZATION ||--o{ REVIEW : "recibe"
    ORGANIZATION ||--o{ VOLUNTEERING : "publica"
    TYPE_OF_VOLUNTEERING ||--o{ VOLUNTEERING : "clasifica"
    USER }o--o{ VOLUNTEERING : "participa"
    USER ||--o{ USER_MESSAGE : "envía / recibe"
    USER ||--o{ PRIVATE_MESSAGE : "escribe"
    ORGANIZATION ||--o{ PRIVATE_MESSAGE : "recibe"

    USER {
        ObjectId _id
        string name
        string surname
        string dpi
        string username
        string password
        string email
        string phone
        string habilities
        StringList imageProfile
        string role
        boolean status
        ObjectIdList volusTerminados
    }

    ORGANIZATION {
        ObjectId _id
        string name
        string description
        string address
        string phone
        string email
        number rating
        StringList images
        string role
        ObjectId owner
    }

    VOLUNTEERING {
        ObjectId _id
        ObjectId organization
        string title
        ObjectId typeOfVolunteering
        string description
        number lat
        number lng
        string date
        string timeStart
        string timeEnd
        number quota
        string estado
        ObjectIdList volunteers
    }

    REVIEW {
        ObjectId _id
        string review
        number rating
        date created
        ObjectId userR
        ObjectId organizationR
    }

    TYPE_OF_VOLUNTEERING {
        ObjectId _id
        string name
    }

    USER_MESSAGE {
        ObjectId _id
        MessageList messages
        ObjectId sender
        ObjectId receiver
    }

    PRIVATE_MESSAGE {
        ObjectId _id
        MessageList messages
        ObjectId user
        ObjectId organization
    }
```

### Colecciones y su propósito

| Colección | Propósito | Notas |
| :-- | :-- | :-- |
| `users` | Personas registradas | Roles `ADMIN`, `ADMIN-ASOCIATION`, `USER`; `status` controla el acceso. |
| `organizations` | Organizaciones y solicitudes | `role` funciona como estado: `EN ESPERA`, `ACEPTADO`, `DENEGADO`. |
| `volunteerings` | Actividades publicadas | Cupo 1–20, estado calculado por fecha/hora, lista de voluntarios. |
| `typeofvolunteerings` | Catálogo de causas | Se siembra al arrancar: educación, salud, ambiente, deportes, cultura y asistencia social. |
| `reveworgs` | Reseñas de organizaciones | Una reseña por usuario y organización; recalcula el promedio. |
| `messages` | Chat de un voluntariado | Asociado a `chatRoom = volunteering._id`. |
| `privatemessages` | Chat usuario ↔ organización | Arreglo de mensajes con `username` denormalizado. |
| `usermessages` | Chat usuario ↔ usuario | Un documento por conversación, sin importar quién inició. |

---

<a id="roles"></a>

## 🔐 Roles y permisos

| Capacidad | `USER` | `ADMIN-ASOCIATION` | `ADMIN` |
| :-- | :--: | :--: | :--: |
| Registrarse e iniciar sesión | ✅ | ✅ | ✅ |
| Ver organizaciones y voluntariados | ✅ | ✅ | ✅ |
| Asignarse / retirarse de un voluntariado | ✅ | ✅ | ✅ |
| Reseñar una organización | ✅ | ✅ | ✅ |
| Chatear con usuarios y organizaciones | ✅ | ✅ | ✅ |
| Solicitar el registro de una organización | ✅ | — | — |
| Publicar voluntariados | ✅\* | ✅ | ✅ |
| Aprobar o denegar organizaciones | — | — | ✅ |
| Ver listado de usuarios, admins y asociaciones | — | — | ✅ |
| Ver solicitudes pendientes | — | — | ✅ |

> \* **Nota de transparencia:** hoy `POST /volu/registerV` valida sesión, pero no exige el rol `ADMIN-ASOCIATION`. Restringirlo es una de las mejoras listadas en el [roadmap](#roadmap).

### Cómo se obtiene cada rol

```mermaid
stateDiagram-v2
    [*] --> USER: Registro público
    USER --> EN_ESPERA: Solicita organización
    EN_ESPERA --> ADMIN_ASOCIATION: Admin aprueba
    EN_ESPERA --> DENEGADO: Admin rechaza
    DENEGADO --> USER: Puede volver a intentarlo
    ADMIN_ASOCIATION --> USER: Organización eliminada
    [*] --> ADMIN: Seeded al arrancar
```

---

<a id="api"></a>

## 🔌 Referencia de la API

**Base URL local:** `http://localhost:2690`

### Autenticación

La API recibe el token **en crudo** dentro del header `Authorization` (sin el prefijo `Bearer`):

```http
Authorization: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

El login devuelve `{ message, loggedUser, token }`. El token expira a las **3 horas**.

### Convenciones de respuesta

```jsonc
// Éxito
{ "message": "¡El voluntariado se ha registrado con éxito!" }

// Error de controlador
{ "message": "No se ha encontrado ningún voluntariado" }

// Error normalizado por errorHandler
{
  "success": false,
  "error": { "message": "Duplicate field value entered" }
}
```

### 👤 Usuarios · `/user`

| Método | Ruta | Acceso | Descripción |
| :--: | :-- | :--: | :-- |
| `GET` | `/user/test` | Público | Health check del módulo. |
| `POST` | `/user/register` | Público | Registro con rol `USER`; acepta hasta 10 imágenes (`images`). |
| `POST` | `/user/registerForAdmin` | `ADMIN` | Crea un usuario con rol `ADMIN`. |
| `POST` | `/user/login` | Público | Login por `username` o `email` + `password`. |
| `PUT` | `/user/updateProfile` | JWT | Edita el perfil propio (whitelist de campos + avatar). |
| `GET` | `/user/getUser` | JWT | Devuelve el perfil del usuario autenticado. |
| `GET` | `/user/get` | `ADMIN` | Lista todos los usuarios `USER`. |
| `GET` | `/user/getAdmins` | `ADMIN` | Lista administradores de plataforma. |
| `GET` | `/user/getAdminsAsociation` | `ADMIN` | Lista administradores de asociación. |
| `POST` | `/user/privateMessages` | JWT | Historial usuario ↔ organización. |
| `POST` | `/user/privateMessages/send` | JWT | Envía mensaje a una organización. |
| `POST` | `/user/userMessages` | JWT | Historial usuario ↔ usuario. |
| `POST` | `/user/userMessages/send` | JWT | Envía mensaje a otro usuario. |
| `POST` | `/user/contacts` | JWT | Contactos del usuario (personas y organizaciones). |
| `GET` | `/user/search/users?query=` | JWT | Búsqueda por nombre (case-insensitive). |
| `GET` | `/user/get/volunterings/participated` | JWT | Historial de voluntariados completados. |

### 🏢 Organizaciones · `/org`

| Método | Ruta | Acceso | Descripción |
| :--: | :-- | :--: | :-- |
| `GET` | `/org/test` | Público | Health check del módulo. |
| `POST` | `/org/request` | JWT | Solicitud de registro (multipart, campo `img`). |
| `PUT` | `/org/confirm` | `ADMIN` | Aprueba por `name` y promueve al dueño a `ADMIN-ASOCIATION`. |
| `PUT` | `/org/deny` | `ADMIN` | Deniega una solicitud por `name`. |
| `PUT` | `/org/remove` | `ADMIN` | Elimina una organización y devuelve al dueño a `USER`. |
| `PUT` | `/org/update/:id` | JWT | Actualiza datos de la organización. |
| `POST` | `/org/search` | Público | Busca por `id` en el body. |
| `GET` | `/org/get` | Público | Lista organizaciones aceptadas. |
| `GET` | `/org/get/pending` | `ADMIN` | Lista solicitudes en espera con el nombre del dueño. |
| `GET` | `/org/search/organizations?query=` | Público | Búsqueda por nombre (case-insensitive). |

### 🤝 Voluntariados · `/volu`

| Método | Ruta | Acceso | Descripción |
| :--: | :-- | :--: | :-- |
| `GET` | `/volu/test` | Público | Health check del módulo. |
| `POST` | `/volu/registerV` | JWT | Crea un voluntariado (multipart, campo `img`). |
| `DELETE` | `/volu/deleteV/:id` | JWT | Elimina un voluntariado. |
| `GET` | `/volu/listarVolunteering` | JWT | Lista todos los voluntariados. |
| `PUT` | `/volu/UpdateV/:id` | JWT | Actualiza un voluntariado. |
| `PUT` | `/volu/add/Type` | JWT | Agrega un tipo de voluntariado. |
| `GET` | `/volu/messages/:chatRoom` | Público | Historial del chat de una actividad. |
| `GET` | `/volu/getTypesOfVolunteering` | JWT | Catálogo de tipos. |
| `GET` | `/volu/actualizate/status` | Público | Fuerza el recálculo de estados. |
| `PUT` | `/volu/assignVolunteering` | JWT | Asigna al usuario autenticado (valida cupo y duplicados). |
| `PUT` | `/volu/backOut` | JWT | Retira al usuario del voluntariado. |
| `POST` | `/volu/verifyIfIsOn` | JWT | ¿El usuario está asignado? `true` / `false`. |
| `POST` | `/volu/listarVolunteeringDisponiblesEnCurso` | Público | Disponibles y en curso de una organización. |
| `GET` | `/volu/getVolunteering/:id` | Público | Detalle de un voluntariado. |
| `GET` | `/volu/get/volunterings/participating` | JWT | Voluntariados en los que participa el usuario. |
| `GET` | `/volu/get/volunterings/orgs` | Público | Voluntariados de una organización (body con `organizationId`). |

#### Reglas de negocio al crear un voluntariado

- Título único y de **5 a 100** caracteres.
- Descripción de máximo **150** caracteres.
- Cupo entre **1 y 20** personas.
- Fecha estrictamente futura (zona horaria de Guatemala).
- Hora de fin posterior a la hora de inicio.
- Máximo **3** voluntariados por organización.
- Una organización no puede repetir título.

#### Estados calculados automáticamente

| Estado | Cuándo |
| :-- | :-- |
| `Disponible` | La actividad es hoy más tarde o en el futuro. |
| `En Curso` | Hoy, entre `timeStart` y `timeEnd`. |
| `Terminado` | La fecha ya pasó o la hora de fin ya ocurrió. |

El job corre **cada 60 segundos** y usa `bulkWrite` para actualizar estados y registrar el voluntariado en `volusTerminados` sin consultas N+1.

### ⭐ Reseñas · `/review`

| Método | Ruta | Acceso | Descripción |
| :--: | :-- | :--: | :-- |
| `POST` | `/review/newRevew` | JWT | Crea una reseña (1–5 estrellas). Una por usuario/organización. |
| `GET` | `/review/getAllReviews` | Público | Todas las reseñas con usuario y organización. |
| `POST` | `/review/getOrganizationReviews` | JWT | Reseñas de una organización (`orgId` en el body). |

Al crear una reseña se recalcula el **promedio real** de todas las reseñas de la organización y se guarda redondeado a un decimal.

---

<a id="tiempo-real"></a>

## ⚡ Tiempo real

Socket.IO comparte el mismo servidor HTTP (puerto `2690`). Las conversaciones se aíslan en salas deterministas: los dos IDs se ordenan y se unen con `_`.

```js
const room = [senderId, receiverId].sort().join('_')
```

| Evento | Dirección | Payload | Descripción |
| :-- | :--: | :-- | :-- |
| `connection` | Servidor | `socket.id` | Cliente conectado; se registra en consola. |
| `joinRoom` | Cliente → Servidor | `{ senderId, receiverId }` | Une el socket a la sala privada. |
| `sendMessage` | Cliente → Servidor | `{ senderId, receiverId, message }` | Difunde a la sala. |
| `receiveMessage` | Servidor → Cliente | `{ senderId, message, timestamp }` | Mensaje en vivo para la otra persona. |
| `disconnect` | Servidor | `socket.id` | Cliente desconectado. |

> Los mensajes también se persisten vía REST (`/user/*Messages/send`), de modo que el historial sobrevive a la reconexión.

---

<a id="seguridad"></a>

## 🛡️ Seguridad

| Medida | Implementación |
| :-- | :-- |
| Hashing de contraseñas | `bcrypt` con costo **10**. |
| Sesiones | JWT **HS256** firmado con `SECRET_KEY`, expiración **3 h**. |
| Cuentas desactivadas | `validateJwt` bloquea cualquier petición si `status === false`. |
| Cabeceras HTTP | `helmet` (con `crossOriginResourcePolicy: false` para servir imágenes). |
| CORS | Lista blanca configurable con `CORS_ORIGINS`; en dev permite `*` si está vacío. |
| Fuerza bruta | `20` intentos / 15 min en login y registro; `300` / 15 min en el resto. |
| Subida de archivos | Solo `image/*`, máximo **20 MB**, nombre único con timestamp. |
| Mass assignment | `updateProfile` solo acepta `name`, `surname`, `username`, `email`, `phone`, `habilities`. |
| Integridad de cupos | Validación de duplicados y límite de `quota` antes de asignar. |
| Reseñas | Restricción de una reseña por usuario y organización. |
| Fechas | Validación de fecha futura y rango horario coherente. |
| Secretos | `.env` ignorado por Git; se incluye `.env.example`. |

> ### ⚠️ Antes de producción
> El arranque crea automáticamente un administrador con credenciales conocidas (`admin` / `admin123`) si no existe ninguno. **Cámbialas de inmediato**, rota `SECRET_KEY` y define `CORS_ORIGINS` con los dominios reales.

---

<a id="instalacion"></a>

## 🚀 Puesta en marcha

### Requisitos

| Herramienta | Versión recomendada |
| :-- | :-- |
| Node.js | **20 LTS o superior** |
| npm | 10+ |
| MongoDB | Local en `27017` o Atlas |
| Git | Cualquier versión reciente |
| Frontend | [HeartReach-frontend](https://github.com/SethRoll3/HeartReach-frontend) (opcional, para la interfaz) |

### 1 · Clonar e instalar

```bash
git clone https://github.com/SethRoll3/HeartReach-backend.git
cd HeartReach-backend
npm install
```

### 2 · Configurar variables de entorno

```bash
cp .env.example .env
```

En Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

| Variable | Ejemplo | Requerida | Descripción |
| :-- | :-- | :--: | :-- |
| `PORT` | `2690` | No | Puerto HTTP. Por defecto `2690`. |
| `URI_MONGO` | `mongodb://127.0.0.1:27017/HeartReach` | **Sí** | Cadena de conexión de MongoDB. |
| `SECRET_KEY` | `una-clave-larga-y-aleatoria` | **Sí** | Firma de los JWT. |
| `CORS_ORIGINS` | `http://localhost:5173` | No | Orígenes permitidos, separados por coma. |

Genera una clave segura con:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### 3 · Arrancar

```bash
npm run dev
```

> La carpeta `dataImages/` se versiona vacía (`.gitkeep`); las imágenes que suban los usuarios se guardan ahí y **no** se commitean.

Salida esperada:

```text
MongoDB | try connecting
MongoDB | connected to mongodb
MongoDB | connected to database || Welcome to Heart Reach
Admin user already exists. Skipping creation.
Server HTTP running in port 2690
Tipos de voluntariado por defecto creados
```

### 4 · Verificar

```bash
curl http://localhost:2690/user/test
curl http://localhost:2690/org/test
curl http://localhost:2690/volu/test
```

---

<a id="testing"></a>

## 🧪 Testing

```bash
npm test
```

Resultado actual:

```text
✔ GET /org/test responde con mensaje
✔ GET /user/test responde con mensaje
✔ GET /volu/test responde con mensaje
✔ Ruta protegida sin token responde 401

ℹ tests 4
ℹ pass 4
ℹ fail 0
```

Las pruebas usan el runner nativo `node --test` + `supertest` y **no necesitan MongoDB**: validan los health checks y que una ruta protegida responda `401` sin token.

---

<a id="instalacion-scripts"></a>

## 📜 Scripts disponibles

| Comando | Qué hace |
| :-- | :-- |
| `npm run dev` | Levanta el servidor con `nodemon` y recarga en caliente. |
| `npm test` | Ejecuta la suite de humo con `node --test`. |
| `node index.js` | Arranque directo sin watcher (producción). |

---

<a id="decisiones"></a>

## 🧠 Decisiones de diseño

- **Monolito modular por dominio.** Cada carpeta es dueña de su modelo, controlador y rutas; mover un módulo a un servicio aparte sería mecánico.
- **ES Modules en todo el backend.** Consistencia con el frontend y con el ecosistema actual de Node.
- **JWT stateless.** El servidor no guarda sesiones; cada petición revalida al usuario y su estado.
- **Estados derivados, no manuales.** `updateStatus` calcula `Disponible`, `En Curso` y `Terminado` con `moment-timezone`, evitando que un voluntariado quede “abierto” para siempre.
- **`bulkWrite` para el job de estados.** Una sola operación por colección en lugar de N actualizaciones.
- **Mensajes denormalizados.** El historial guarda `username` junto al texto para pintar el chat sin `populate`.
- **Imágenes con dos estrategias.** Avatares en disco (URLs ligeras) e imágenes de organizaciones/voluntariados en base64 dentro del documento (portabilidad total).
- **Errores predecibles.** `errorHandler` traduce `CastError`, `11000` y `ValidationError` a respuestas consistentes.

---

<a id="roadmap"></a>

## 🧭 Deuda técnica y roadmap

Estas son las siguientes mejoras con mayor impacto, en orden sugerido:

- [ ] **Restringir la gestión de voluntariados a `ADMIN-ASOCIATION`** (hoy `registerV`, `UpdateV` y `deleteV` solo exigen JWT).
- [ ] **Autenticar el handshake de Socket.IO** para que nadie pueda unirse a una sala ajena.
- [ ] **Unificar el formato de errores** entre controladores y `errorHandler`.
- [ ] **Agregar paginación y filtros** a listados de usuarios, organizaciones y voluntariados.
- [ ] **Mover imágenes a object storage** (S3/Cloudinary) en lugar de base64 o disco local.
- [ ] **Evitar crear conversaciones vacías al leer** (`getPrivateMessages` debería ser solo lectura).
- [ ] **Tests de integración con `mongodb-memory-server`** para cubrir flujos completos.
- [ ] **Documentación OpenAPI/Swagger** generada desde las rutas.
- [ ] **Logger estructurado (pino)** en lugar de `console.log`.
- [ ] **CI con GitHub Actions**: lint, tests y build en cada PR.
- [ ] **Refresh tokens** o rotación de sesión para una UX más fluida.
- [ ] **Rate limit por usuario** además de por IP.

---

<a id="equipo"></a>

## 👥 Equipo

<div align="center">

**Los Gauchitos**

`Boteo` · `Carlos` · `Itzep` · `Xitumul` · `Zabala`

Proyecto final · Desarrollo de aplicaciones web · Guatemala

</div>

---

## 📄 Licencia

Distribuido bajo licencia **ISC**. El código se comparte con fines académicos y de portafolio; las marcas, fotografías y contenidos de terceros pertenecen a sus respectivos autores.

---

<div align="center">

### “Dona un día. Cambia una vida.”

<sub>Hecho con ❤️ y mucho café en Guatemala.</sub>

<br /><br />

<a href="#inicio">↑ Volver arriba</a>

</div>
