// Pruebas unitarias de la calificación automática.
// Ejecutar con: pnpm test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { findUnansweredQuestions, gradeAnswers } from './grading.ts'

const questions = [
  { id: 1, correctOption: 0 },
  { id: 2, correctOption: 2 },
  { id: 3, correctOption: 1 },
]

test('califica 2 de 3 correctas como 67%', () => {
  const result = gradeAnswers(questions, { 1: 0, 2: 2, 3: 0 })
  assert.equal(result.correctCount, 2)
  assert.equal(result.totalQuestions, 3)
  assert.equal(result.score, 67)
  assert.equal(result.answers[2].isCorrect, false)
})

test('todas correctas da 100%', () => {
  const result = gradeAnswers(questions, { 1: 0, 2: 2, 3: 1 })
  assert.equal(result.score, 100)
})

test('una actividad sin preguntas da 0% sin dividir por cero', () => {
  const result = gradeAnswers([], {})
  assert.equal(result.score, 0)
})

test('detecta preguntas sin responder', () => {
  const missing = findUnansweredQuestions(questions, { 1: 0 })
  assert.deepEqual(missing, [2, 3])
})

test('la opción 0 cuenta como respondida', () => {
  const missing = findUnansweredQuestions(questions, { 1: 0, 2: 0, 3: 0 })
  assert.deepEqual(missing, [])
})
