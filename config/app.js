'use strict'

import express from 'express'
import morgan from 'morgan'
import helmet from 'helmet'
import cors from 'cors'
import { config } from 'dotenv'
import http from 'http'
import { Server } from 'socket.io'
import { fileURLToPath } from 'url'
import { dirname } from 'path'
import path from 'path'
import rateLimit from 'express-rate-limit'
import volunteeringRoutes from '../src/volunteering/volunteering.routes.js'
import orgRoutes from '../src/organization/organization.routes.js'
import userRoutes from '../src/User/user.routes.js'
import reviewRoutes from '../src/reviews/review.routes.js'
import { errorHandler } from '../src/utils/errorHandler.js'
import { createDefaultAdmin } from '../src/utils/seedAdmin.js'

// Inicialización
config()
const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)
const app = express()
const port = process.env.PORT || 2690

// Orígenes permitidos por CORS. Si CORS_ORIGINS está vacío se permiten todos (solo dev).
const allowedOrigins = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map(o => o.trim())
  .filter(Boolean)
const corsOptions = {
  origin: allowedOrigins.length ? allowedOrigins : '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}

// Middlewares base
app.use(helmet({ crossOriginResourcePolicy: false }))
app.use(cors(corsOptions))
app.use(express.json({ limit: '100mb' }))
app.use(express.urlencoded({ extended: true }))
app.use(morgan('dev'))

// Rate limiting general para toda la API
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 300,
  standardHeaders: true,
  legacyHeaders: false
})

// Rate limiting estricto para autenticación (mitiga fuerza bruta)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { message: 'Demasiados intentos. Intenta de nuevo más tarde.' },
  standardHeaders: true,
  legacyHeaders: false
})

// Archivos estáticos (sin rate limit)
const staticFilesPath = path.join(__dirname, '../dataImages')
app.use('/dataImages', express.static(staticFilesPath))

// Límites de autenticación antes de las rutas de usuario
app.use('/user/login', authLimiter)
app.use('/user/register', authLimiter)

// Declaración de rutas (con límite general)
app.use('/volu', apiLimiter, volunteeringRoutes)
app.use('/org', apiLimiter, orgRoutes)
app.use('/user', apiLimiter, userRoutes)
app.use('/review', apiLimiter, reviewRoutes)

// Middleware de manejo de errores (SIEMPRE al final, después de las rutas)
app.use(errorHandler)

// Crear servidor HTTP
const server = http.createServer(app)
// Configuración de Socket.IO
const io = new Server(server, {
  cors: {
    origin: allowedOrigins.length ? allowedOrigins : '*',
    methods: ['GET', 'POST']
  }
})

// Manejo de conexiones de Socket.IO
io.on('connection', (socket) => {
  console.log('Nuevo cliente conectado:', socket.id)

  socket.on('joinRoom', ({ senderId, receiverId }) => {
    const room = [senderId, receiverId].sort().join('_')
    socket.join(room)
    console.log(`Socket ${socket.id} joined room: ${room}`)
  })

  socket.on('sendMessage', ({ senderId, receiverId, message }) => {
    const room = [senderId, receiverId].sort().join('_')
    io.to(room).emit('receiveMessage', {
      senderId,
      message,
      timestamp: new Date()
    })
  })

  socket.on('disconnect', () => {
    console.log('Cliente desconectado:', socket.id)
  })
})

export const initServer = async () => {
  try {
    await createDefaultAdmin()
    server.listen(port, () => {
      console.log(`Server HTTP running in port ${port}`)
    })
  } catch (error) {
    console.error('Server error:', error)
    process.exit(1)
  }
}

export { app }
