// Loaded on demand. This timeline does not depend on the screen refresh rate.
// VideoEncoder backpressure slows the work but never drops a frame from the film.
import {
  Quality,
  Output,
  BufferTarget,
  CanvasSource,
  AudioBufferSource,
  Mp4OutputFormat,
  WebMOutputFormat,
  canEncodeVideo,
  canEncodeAudio,
} from 'mediabunny'

export async function encode(node, painter, audio, mp4, signal, status) {
  const codec = mp4 ? 'avc' : 'vp9',
    audioCodec = mp4 ? 'aac' : 'opus',
    fps = 30
  const quality = new Quality({ bitrate: 6400000 }),
    keyFrameInterval = 2
  const ok = await canEncodeVideo(codec, {
    width: node.width,
    height: node.height,
    frameRate: fps,
    quality,
  })
  if (!ok) return null
  if (
    audio &&
    !(await canEncodeAudio(audioCodec, {
      sampleRate: audio.sampleRate,
      numberOfChannels: audio.numberOfChannels,
      quality: new Quality({ bitrate: 160000 }),
    }))
  )
    return null
  signal.throwIfAborted()
  const target = new BufferTarget()
  const format = mp4 ? new Mp4OutputFormat({ fastStart: 'in-memory' }) : new WebMOutputFormat()
  const output = new Output({ format, target })
  const video = new CanvasSource(node, { codec, quality, keyFrameInterval })
  output.addVideoTrack(video, { frameRate: fps })
  const track = audio
    ? new AudioBufferSource({ codec: audioCodec, quality: new Quality({ bitrate: 160000 }) })
    : null
  if (track) output.addAudioTrack(track)
  try {
    await output.start()
    let failed
    const soundtrack = track
      ?.add(audio)
      .then(() => track.close())
      .catch((error) => {
        failed = error
      })
    for (let i = 0; i < fps * 12; i++) {
      if (failed) throw failed
      signal.throwIfAborted()
      const at = i / (fps * 12)
      painter.draw(node, 'film', at)
      await video.add(i / fps, 1 / fps)
      if (i % 3 === 0) {
        status(at, node)
        await new Promise((r) => setTimeout(r, 0))
      }
    }
    video.close()
    await soundtrack
    if (failed) throw failed
    signal.throwIfAborted()
    await output.finalize()
    status(1, node)
    return new Blob([target.buffer], { type: mp4 ? 'video/mp4' : 'video/webm' })
  } catch (err) {
    if (output.state === 'started') await output.cancel().catch(() => {})
    throw err
  }
}
