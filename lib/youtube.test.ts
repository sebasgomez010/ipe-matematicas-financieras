import { test } from 'node:test'
import assert from 'node:assert/strict'
import { defaultVideoSearch, extractVideoSearch, extractVideos, isValidVideoId, youtubeSearchUrl } from './youtube.ts'

test('solo acepta ids de YouTube de 11 caracteres', () => {
  assert.equal(isValidVideoId('dQw4w9WgXcQ'), true)
  assert.equal(isValidVideoId('abc'), false)
  assert.equal(isValidVideoId('dQw4w9WgXc"><script>'), false)
  assert.equal(isValidVideoId(123), false)
})

test('extrae videos válidos, descarta los malos y deja máximo 3', () => {
  const videos = extractVideos([
    { id: 'AAAAAAAAAAA', title: ' Interés compuesto ', channel: 'Canal 1' },
    { id: 'malo', title: 'No sirve' },
    null,
    { id: 'BBBBBBBBBBB' },
    { id: 'CCCCCCCCCCC', title: 'Tres', channel: 'Canal 3' },
    { id: 'DDDDDDDDDDD', title: 'Cuatro', channel: 'Canal 4' },
  ])
  assert.equal(videos.length, 3)
  assert.deepEqual(videos[0], { id: 'AAAAAAAAAAA', title: 'Interés compuesto', channel: 'Canal 1' })
  assert.deepEqual(videos[1], { id: 'BBBBBBBBBBB', title: 'Video recomendado', channel: '' })
  assert.equal(videos[2].id, 'CCCCCCCCCCC')
})

test('si n8n no manda una lista, no hay videos', () => {
  assert.deepEqual(extractVideos(undefined), [])
  assert.deepEqual(extractVideos('texto'), [])
})

test('texto de búsqueda y enlace a YouTube', () => {
  assert.equal(extractVideoSearch('  valor presente  '), 'valor presente')
  assert.equal(extractVideoSearch(''), null)
  assert.equal(extractVideoSearch(null), null)
  assert.match(defaultVideoSearch('Anualidades'), /^Anualidades /)
  assert.equal(youtubeSearchUrl('interés simple'), 'https://www.youtube.com/results?search_query=inter%C3%A9s%20simple')
})
