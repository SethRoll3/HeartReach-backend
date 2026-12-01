'use strict'

// Pruebas de humo con el runner nativo de Node (node --test) + supertest.
// No requieren conexión a MongoDB: golpean las rutas públicas /test de cada módulo.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import { app } from './config/app.js'

test('GET /org/test responde con mensaje', async () => {
  const res = await request(app).get('/org/test')
  assert.equal(res.status, 200)
  assert.equal(res.body.message, 'test')
})

test('GET /user/test responde con mensaje', async () => {
  const res = await request(app).get('/user/test')
  assert.equal(res.status, 200)
  assert.match(res.body.message, /running/i)
})

test('GET /volu/test responde con mensaje', async () => {
  const res = await request(app).get('/volu/test')
  assert.equal(res.status, 200)
  assert.match(res.body.message, /running/i)
})

test('Ruta protegida sin token responde 401', async () => {
  const res = await request(app).get('/user/getUser')
  assert.equal(res.status, 401)
})
