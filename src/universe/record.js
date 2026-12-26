import { art } from '../assets.js'
import { canvas } from './art.js'

const delay = () => new Promise((resolve) => setTimeout(resolve, 0))
export const videoType = (audio = false) => {
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) return ''
  return (
    [
      'video/mp4;codecs=avc1.42001f' + (audio ? ',mp4a.40.2' : ''),
      'video/webm;codecs=vp9' + (audio ? ',opus' : ''),
      'video/webm;codecs=vp8' + (audio ? ',opus' : ''),
      'video/mp4',
      'video/webm',
    ].find((x) => MediaRecorder.isTypeSupported(x)) || ''
  )
}

export async function loop(painter, signal, status) {
  const { GIFEncoder, quantize, applyPalette } = await import('./gifenc.js')
  const node = canvas(400, 500),
    c = node.getContext('2d', { willReadFrequently: true })
  const gif = GIFEncoder()
  for (let i = 0; i < 36; i++) {
    signal.throwIfAborted()
    painter.draw(node, 'loop', i / 36)
    const pixels = c.getImageData(0, 0, 400, 500).data
    const palette = quantize(pixels, 256, { format: 'rgb565' })
    const indices = applyPalette(pixels, palette, 'rgb565')
    gif.writeFrame(indices, 400, 500, { palette, delay: i % 3 === 0 ? 90 : 80, repeat: 0 })
    status((i + 1) / 36)
    await delay()
  }
  gif.finish()
  return new Blob([gif.bytes()], { type: 'image/gif' })
}

export async function still(painter) {
  const node = canvas(1440, 1800)
  painter.draw(node, 'print')
  return new Promise((resolve, reject) =>
    node.toBlob((x) => (x ? resolve(x) : reject(Error('encode'))), 'image/png'),
  )
}

export async function sound(context, signal) {
  const data = art.score.startsWith('data:')
    ? Uint8Array.from(atob(art.score.split(',')[1]), (x) => x.charCodeAt(0)).buffer
    : await fetch(art.score, { signal }).then((r) => {
        if (!r.ok) throw Error('score')
        return r.arrayBuffer()
      })
  signal.throwIfAborted()
  return context.decodeAudioData(data)
}

// Some browser media processes queue the first few camera frames during
// startup. Prime once with a private solid-colour canvas. No user data is used.
let primed = false
async function warmRecorder(node, type, signal) {
  if (primed) return
  const stream = node.captureStream(12)
  const sample = new MediaRecorder(stream, { mimeType: type.split(',')[0] })
  const c = node.getContext('2d')
  let timer, limit
  const clean = new AbortController()
  try {
    await new Promise((resolve, reject) => {
      function fill() {
        c.fillStyle = c.fillStyle === '#102741' ? '#102742' : '#102741'
        c.fillRect(0, 0, node.width, node.height)
      }
      signal.addEventListener('abort', () => reject(signal.reason), { signal: clean.signal })
      sample.ondataavailable = (ev) => {
        if (ev.data.size > 0) resolve()
      }
      sample.onerror = resolve
      sample.start(1200)
      fill()
      timer = setInterval(fill, 76)
      limit = setTimeout(resolve, 5900)
    })
    primed = true
  } finally {
    clearInterval(timer)
    clearTimeout(limit)
    clean.abort()
    if (sample.state === 'recording') sample.stop()
    stream.getTracks().forEach((x) => x.stop())
  }
}

// Record only our canvas and its optional instrumental track. Microphone,
// display capture, the speakers and the rest of the page are never recorded.
export async function film(painter, music, signal, status) {
  const mimeType = videoType(music)
  if (!mimeType) throw Error('video')
  const node = canvas(864, 1080)
  let audio, buffer, source, stream, recorder, timer, frame, timeout
  const clean = new AbortController()
  try {
    if (music) {
      audio = new AudioContext({ sampleRate: 48000 })
      await audio.resume()
      buffer = await sound(audio, signal)
      if (audio.state !== 'running') throw Error('score')
    }
    signal.throwIfAborted()
    painter.warm()
    if (window.VideoEncoder && (!music || window.AudioEncoder)) {
      try {
        const { encode } = await import('./encode.js')
        const movie = await encode(
          node,
          painter,
          buffer,
          mimeType.startsWith('video/mp4'),
          signal,
          status,
        )
        if (movie) return movie
      } catch {
        signal.throwIfAborted()
        // A codec may pass isConfigSupported but still be busy. Use the real-time path.
      }
    }
    signal.throwIfAborted()
    // Bound the real-time fallback to 30 source frames per second, even on
    // 120/144 Hz panels. Generate both orbital sprites before the clock starts.
    node.getContext('2d', { willReadFrequently: true, alpha: false })
    await warmRecorder(node, mimeType, signal)
    painter.draw(node, 'film', 0.18)
    painter.draw(node, 'film', 0.51)
    painter.draw(node, 'film', 0.88)
    painter.draw(node, 'film', 0)
    const manual =
      typeof window.CanvasCaptureMediaStreamTrack?.prototype.requestFrame === 'function'
    stream = node.captureStream(manual ? 0 : 24)
    const video = stream.getVideoTracks()[0]
    if (music) {
      const destination = audio.createMediaStreamDestination()
      source = audio.createBufferSource()
      source.buffer = buffer
      source.connect(destination)
      stream.addTrack(destination.stream.getAudioTracks()[0])
    }
    recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: 5400000,
      audioBitsPerSecond: 160000,
    })
    const chunks = []
    const result = await new Promise((resolve, reject) => {
      const fail = () => reject(Error('encode'))
      const abort = () => reject(signal.reason || Error('interrupted'))
      const watch = () => {
        if (document.hidden) abort()
      }
      const opts = { signal: clean.signal }
      document.addEventListener('visibilitychange', watch, opts)
      signal.addEventListener('abort', abort, opts)
      recorder.addEventListener(
        'dataavailable',
        (ev) => {
          if (ev.data?.size) chunks.push(ev.data)
        },
        opts,
      )
      recorder.addEventListener('error', fail, opts)
      recorder.addEventListener(
        'stop',
        () => {
          if (!chunks.length || !done) return fail()
          resolve(new Blob(chunks, { type: mimeType.split(';')[0] }))
        },
        opts,
      )
      let done = false
      if (document.hidden) return abort()
      recorder.start(1000)
      source?.start()
      const start = performance.now()
      let lastDraw = 0
      function tick() {
        const now = performance.now()
        if (lastDraw && now - lastDraw < 38) {
          frame = requestAnimationFrame(tick)
          return
        }
        lastDraw = now
        const time = Math.min(1, (performance.now() - start) / 12000)
        try {
          painter.draw(node, 'film', time)
          if (manual) video.requestFrame()
          status(time, node)
          if (time < 1) frame = requestAnimationFrame(tick)
          else {
            done = true
            timer = setTimeout(() => {
              if (recorder.state === 'recording') recorder.stop()
            }, 50)
          }
        } catch {
          fail()
        }
      }
      timeout = setTimeout(fail, 20000)
      tick()
    })
    return result
  } finally {
    clean.abort()
    clearTimeout(timer)
    clearTimeout(timeout)
    cancelAnimationFrame(frame)
    if (recorder?.state === 'recording') recorder.stop()
    stream?.getTracks().forEach((track) => track.stop())
    if (audio && audio.state !== 'closed') await audio.close().catch(() => {})
    node.width = node.height = 1
  }
}
