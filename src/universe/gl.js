import * as T from 'three'
import { cloudTexture, makeMaterials, moonMaterial } from './materials.js'
import { system, stars } from './constellation.js'
import { frame, handles, sites, clamp } from './space.js'
import { imprint } from './art.js'

const tan = Math.tan((19 * Math.PI) / 180)
const smooth = (t) => t * t * (3 - 2 * t)
const sun = new T.Vector3(-0.81, 0.5, 0.34).normalize()

export function orbitView(canvas, items, callback) {
  let renderer,
    dead = false,
    hidden = false,
    raf = 0
  const controller = new AbortController()
  const signal = controller.signal
  let observer, detach
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(38, 1, 0.12, 720)
  const device = canvas.ownerDocument.defaultView
  const sky = stars(),
    field = cloudTexture()
  let materials, anchor, ring, surface, halo
  const shell = new T.SphereGeometry(1, 112, 72),
    dust = new T.RingGeometry(1.2, 1.99, 220),
    plane = new T.PlaneGeometry(1, 1)
  let width = 0,
    height = 0,
    dpr = Math.min(device.devicePixelRatio, device.innerWidth < 780 ? 1.5 : 1.7)
  const { points, tracks, extent } = sites(items.length)
  const bodies = items.map((x) => imprint(x))
  const positions = points.map((p) => new T.Vector3(...p))
  const fleet = system(positions, bodies, tracks)
  const sphere = new T.Group()
  const moon = new T.Mesh(new T.SphereGeometry(0.12, 32, 24), moonMaterial(field))
  const key = new T.Vector3()
  scene.add(sphere, sky, fleet.root, moon)
  const primary = new T.Vector3(),
    target = new T.Vector3(),
    start = new T.Vector3(),
    rotation = new T.Quaternion()
  let idx = -1,
    all = false,
    flight = null,
    time = 0,
    prior = 0
  let yaw = 0,
    pitch = 0,
    range = 6,
    wantYaw = 0,
    wantPitch = 0,
    zoom = 1,
    lens = frame(1, 1, false),
    cx = 0.5,
    cy = 0.5
  let dragging = false,
    stationary = false
  let phase = 0,
    paused = false,
    limit = 0,
    intervals = 0,
    frameTime = 0
  const mark = new T.Vector3()
  const projected = positions.map(() => ({}))
  const pins = [
    [-0.55, 0.36],
    [0.42, 0.29],
    [0.26, -0.52],
  ].map(([x, y]) => new T.Vector3(x, y, Math.sqrt(1 - x * x - y * y)).multiplyScalar(1.016))
  const pinPos = pins.map(() => ({}))
  function point(position, out) {
    mark.copy(position).project(camera)
    out.x = (mark.x + 1) * width * 0.5
    out.y = (1 - mark.y) * height * 0.5
    out.visible = mark.z < 1 && mark.z > 0 && Math.abs(mark.x) < 1 && Math.abs(mark.y) < 1
    return out
  }
  function free() {
    if (!materials) return
    sphere.clear()
    scene.remove(halo)
    for (const k of ['surface', 'ring', 'aura']) materials[k].dispose()
    materials = null
  }
  function dispose() {
    if (dead) return
    dead = true
    controller.abort()
    detach?.()
    cancelAnimationFrame(raf)
    observer?.disconnect()
    free()
    for (const g of [plane, shell, dust, field]) g.dispose()
    scene.traverse((x) => {
      x.geometry?.dispose()
      x.material?.dispose()
    })
    renderer?.dispose()
    if (renderer && !renderer.getContext().isContextLost()) renderer.forceContextLoss()
  }
  function lost(ev) {
    ev?.preventDefault()
    if (dead) return
    dispose()
    callback.lost()
  }
  function build(info) {
    phase = 0
    anchor = info
    moon.material.uniforms.shift.value = info.shift
    if (materials) {
      materials.apply(info)
      ring.visible = !!info.rings
      return
    }
    materials = makeMaterials(field, info)
    surface = new T.Mesh(shell, materials.surface)
    ring = new T.Mesh(dust, materials.ring)
    ring.rotation.x = -Math.PI / 2
    ring.visible = !!info.rings
    ring.renderOrder = 3
    halo = new T.Mesh(plane, materials.aura)
    halo.renderOrder = 1
    scene.add(halo)
    sphere.add(surface, ring)
  }
  function resize() {
    if (dead) return
    width = canvas.clientWidth || 1
    height = canvas.clientHeight || 1
    const ratio = Math.min(dpr, Math.sqrt(2440000 / (width * height)))
    renderer.setDrawingBufferSize(width, height, ratio)
    sky.material.uniforms.ratio.value = ratio
    camera.aspect = width / height
    lens = frame(width, height, all)
    paint()
  }
  function desired() {
    if (all) return (((extent + 4) / tan) * Math.max(0.97, 1.42 / (width / height))) / zoom
    const projected = height / (2 * tan * lens.radius)
    return Math.sqrt((projected / zoom) ** 2 + 1)
  }
  function select(n, overview = false, initial = false) {
    if (dead) return
    const old = idx,
      switched = old !== n
    idx = n
    all = overview
    lens = frame(width, height, all)
    if (switched) build(bodies[idx])
    start.copy(primary)
    if (!all) target.copy(positions[idx])
    else target.set(0, 0, 0)
    zoom = 1
    wantYaw = 0
    wantPitch = all ? 0.76 : 0
    stationary = false
    const first = initial || old === -1
    if (first) {
      start.copy(target)
      primary.copy(target)
      cx = lens.x
      cy = lens.y
      yaw = wantYaw - 0.26
      pitch = wantPitch + 0.22
      range = desired() * (all ? 1.35 : 1.96)
    }
    const path = start.distanceTo(target)
    flight = {
      at: performance.now(),
      first,
      length: first ? 1360 : Math.min(1900, 910 + path * 19),
      x: cx,
      y: cy,
      range,
      fromYaw: yaw,
      fromPitch: pitch,
      lift: Math.min(48, path * 0.55),
    }

    paint()
  }
  function tick(now) {
    raf = 0
    if (dead || hidden || paused) return
    if (prior && now - prior < (flight || dragging ? 11 : 31)) {
      paint()
      return
    }
    const elapsed = prior ? Math.min(120, now - prior) : 16
    time += elapsed / 1000
    prior = now
    const speed = 1 - Math.exp(-elapsed * 0.009)
    let warp = 0
    if (flight) {
      const f = flight,
        t = clamp((now - f.at) / f.length, 0, 1),
        a = smooth(t)
      warp = Math.sin(a * Math.PI)
      primary.lerpVectors(start, target, a)
      range = T.MathUtils.lerp(f.range, desired(), a) + f.lift * warp
      cx = T.MathUtils.lerp(f.x, lens.x, a)
      cy = T.MathUtils.lerp(f.y, lens.y, a)
      yaw = T.MathUtils.lerp(f.fromYaw, wantYaw, a)
      pitch = T.MathUtils.lerp(f.fromPitch, wantPitch, a) + warp * 0.12
      if (t >= 1) flight = null
    } else {
      yaw += (wantYaw - yaw) * speed
      pitch += (wantPitch - pitch) * speed
      range += (desired() - range) * speed
      primary.lerp(target, speed)
      cx += (lens.x - cx) * speed
      cy += (lens.y - cy) * speed
      dragging =
        Math.abs(wantYaw - yaw) + Math.abs(wantPitch - pitch) + Math.abs(desired() - range) > 0.002
    }

    camera.setViewOffset(width, height, (0.5 - cx) * width, (0.5 - cy) * height, width, height)
    camera.position.setFromSphericalCoords(range, Math.PI * 0.5 - pitch, yaw).add(primary)
    camera.lookAt(primary)
    camera.updateMatrixWorld()
    key.copy(sun).applyQuaternion(camera.quaternion)
    // The atmospheric limb is a camera-facing scattering pass, the rings and
    // moon are solid geometry. Travel runs through the shared 3D coordinates.
    sphere.position.copy(positions[idx])
    if (!dragging && !all && !flight) phase += elapsed * 0.000018
    sphere.rotation.set(anchor.angle, phase, -anchor.tilt, 'ZXY')
    const vector = materials.uniforms.sun.value
    vector.copy(key).applyQuaternion(rotation.copy(sphere.quaternion).invert())
    materials.uniforms.time.value = time
    const distance = sphere.position.distanceTo(camera.position)
    halo.position.copy(sphere.position)
    halo.quaternion.copy(camera.quaternion)
    halo.scale.setScalar(4.02 / Math.sqrt(Math.max(0.32, 1 - 1 / (distance * distance))))
    const a = anchor.moon * 1.35 - 0.65 + Math.sin(time * 0.081 + anchor.moon * 3.8) * 0.21
    moon.position
      .set(-1.48 + 0.17 * Math.cos(a), 0.93 + 0.44 * Math.sin(a), -0.28 - 0.34 * Math.cos(a))
      .add(sphere.position)
    moon.scale.setScalar(0.38 + anchor.moon * 0.79)
    moon.visible = !all
    moon.rotation.y = phase * 0.71 + anchor.longitude
    sky.position.copy(camera.position).multiplyScalar(0.68)
    sky.material.uniforms.time.value = time
    sky.material.uniforms.rush.value = warp
    fleet.material.uniforms.hide.value = idx
    fleet.material.uniforms.scale.value = all ? Math.min(2, 0.94 + extent / 88) : 0.61
    const view = all ? 1 : flight && !flight.first ? smooth(clamp((warp - 0.21) * 1.65, 0, 1)) : 0
    fleet.root.visible = view > 0.01
    fleet.material.uniforms.opacity.value = view
    fleet.path.material.opacity = (all ? 0.32 : 0.105) * view
    try {
      renderer.render(scene, camera)
    } catch {
      lost()
      return
    }
    if (dead) return
    if (all) for (let j = 0; j < positions.length; j++) point(positions[j], projected[j])
    if (!all)
      for (let j = 0; j < pins.length; j++) {
        const offset = pins[j].clone().applyQuaternion(sphere.quaternion)
        const front = camera.position.clone().sub(sphere.position).dot(offset) > 1.08
        point(offset.add(sphere.position), pinPos[j])
        if (!front) pinPos[j].visible = false
      }
    callback.frame(projected, pinPos, !!flight, yaw, pitch, zoom, warp)
    // Measure actual render throughput during motion, not the idle refresh limit.
    if (flight || dragging) {
      intervals++
      frameTime += elapsed
      if (intervals >= 28) {
        const ms = frameTime / intervals
        if (ms > 31 && dpr > 0.82 && now > limit) {
          dpr = Math.max(0.82, dpr * 0.81)
          limit = now + 2700
          resize()
        }
        intervals = frameTime = 0
      }
    }
    paint()
  }
  function paint() {
    if (!raf && !dead && !hidden && !paused) raf = requestAnimationFrame(tick)
  }
  function manual() {
    flight = null
    dragging = true
    if (!stationary) {
      stationary = true
      wantYaw = yaw
      wantPitch = pitch
    }
    paint()
  }
  const api = {
    select,
    drag(dx, dy) {
      manual()
      const rate = 3.5 / Math.max(390, height)
      wantYaw -= dx * rate
      wantPitch = clamp(wantPitch + dy * rate, all ? 0.08 : -1.33, 1.41)
    },
    zoom(scale) {
      manual()
      zoom = clamp(zoom * scale, all ? 0.7 : 0.61, all ? 4.4 : 2.35)
    },
    pick(x, y) {
      if (!all || flight) return false
      let near = -1,
        best = Infinity
      projected.forEach((p, j) => {
        if (!p.visible || (!all && j === idx)) return
        const distance = Math.hypot(p.x - x, p.y - y)
        if (
          distance < best &&
          distance <
            Math.max(
              23,
              Math.min(68, (height / (tan * positions[j].distanceTo(camera.position))) * 0.6),
            )
        ) {
          near = j
          best = distance
        }
      })
      if (near < 0) return false
      callback.pick(near)
      return true
    },
    reset: () => {
      phase = 0
      select(idx, all)
    },
    pause(v) {
      paused = v
      prior = 0
      paint()
    },
    dispose,
  }
  try {
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      powerPreference: 'default',
      premultipliedAlpha: true,
    })
    if (!gl) throw Error('webgl2')
    renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: false })
    renderer.setClearColor(0x000000, 0)
    renderer.debug.onShaderError = (gl, program, vs, fs) => {
      console.error('OrbitAway WebGL', gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs))
      queueMicrotask(() => lost())
    }
    renderer.sortObjects = true
    canvas.addEventListener('webglcontextlost', lost, { signal })
    document.addEventListener(
      'visibilitychange',
      () => {
        hidden = document.hidden
        prior = 0
        paint()
      },
      { signal },
    )
    detach = handles(canvas, api)
    observer = new ResizeObserver(resize)
    observer.observe(canvas)
    resize()
    select(callback.index, callback.all, true)
    return api
  } catch (err) {
    dispose()
    throw err
  }
}
