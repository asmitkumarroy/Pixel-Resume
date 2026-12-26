import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { COUNT, shapes } from './shapes.js'

const { lerp, clamp, smoothstep } = THREE.MathUtils
const V = () => new THREE.Vector3()
const fract = n => n - Math.floor(n)
const SPREAD = 0.55 // share of a transition used to stagger the blocks

// Pads a shape to COUNT blocks (extras hide inside visible ones) and measures it as seen from the front
function prepare(id) {
  const s = shapes[id], n = s.blocks.length
  const euler = new THREE.Euler(...s.rot)
  const bounds = new THREE.Box3()
  const blocks = Array.from({ length: COUNT }, (_, i) => {
    const b = s.blocks[i % n], pos = new THREE.Vector3(b.x, b.y, b.z)
    bounds.expandByPoint(pos.clone().applyEuler(euler))
    return { pos, scale: new THREE.Vector3(...b.scale).multiplyScalar(i < n ? 1 : 0.8), colour: new THREE.Color(b.c) }
  })
  if (s.offscreen) bounds.set(new THREE.Vector3(-10, -10, -2), new THREE.Vector3(10, 10, 2))
  bounds.expandByScalar(0.5)
  return { ...s, blocks, euler, centre: bounds.getCenter(V()), size: bounds.getSize(V()), ground: new THREE.Color(s.ground), shade: s.shade ?? 0.2 }
}

// chapters: [{ shape, side }] in page order. position(): current chapter as a float, e.g. 2.4
export function createStage(host, chapters, position, calm) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
  renderer.shadowMap.enabled = true
  host.append(renderer.domElement)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(28, 1, 1, 120)
  camera.position.z = 40
  scene.add(new THREE.HemisphereLight('#ffffff', '#b9c4d6', 2.3))
  const sun = new THREE.DirectionalLight('#ffffff', 2)
  sun.position.set(-9, 15, 26)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.radius = 5
  scene.add(sun)

  const group = new THREE.Group()
  const mesh = new THREE.InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 2, 0.09), new THREE.MeshLambertMaterial(), COUNT)
  mesh.castShadow = mesh.receiveShadow = true
  mesh.frustumCulled = false
  group.add(mesh)
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(200, 120), new THREE.ShadowMaterial({ color: '#14171f' }))
  paper.receiveShadow = true
  scene.add(group, paper)

  const stops = chapters.map(c => ({ ...c, ...prepare(c.shape) }))
  const labels = stops.flatMap((stop, index) => (stop.labels ?? []).map(({ text, at }) => {
    const el = document.createElement('span')
    el.textContent = text
    host.append(el)
    return { el, index, at: new THREE.Vector3(...at) }
  }))

  let W, H, width, height
  function resize() {
    width = innerWidth
    height = host.clientHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(width, height)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    H = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    W = H * camera.aspect
    Object.assign(sun.shadow.camera, { left: -W / 2 - 4, right: W / 2 + 4, top: H / 2 + 6, bottom: -H / 2 - 6, near: 5, far: 70 })
    sun.shadow.camera.updateProjectionMatrix()
    const narrow = matchMedia('(max-width: 820px)').matches
    for (const s of stops) {
      // centre x, centre y, width, height, all as shares of the screen; matches the empty side of each section in style.css
      const [cx, cy, bw, bh] = narrow ? [0, 0.2, 0.82, 0.35] : s.side === 'full' ? [0, 0.17, 0.8, 0.44] : [s.side === 'left' ? -0.23 : 0.23, -0.02, 0.4, 0.66]
      s.scale = Math.min((bw * W) / s.size.x, (bh * H) / s.size.y) * (s.fit ?? 1)
      s.offset = new THREE.Vector3(cx * W, cy * H, 0).addScaledVector(s.centre, -s.scale)
      s.back = (-s.size.z / 2) * s.scale - 0.4
    }
    dirty = true
  }

  const pointer = { x: 0, y: 0, tx: 0, ty: 0, force: 0, on: 0 }
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return
    pointer.tx = (e.clientX / innerWidth) * 2 - 1
    pointer.ty = 1 - (e.clientY / innerHeight) * 2
    pointer.on = 1
  })
  document.documentElement.addEventListener('pointerleave', () => (pointer.on = 0))

  const flight = { value: 0 } // moved by the contact form: 1 is past the right edge, -1 past the left
  const dummy = new THREE.Object3D(), colour = new THREE.Color(), ground = new THREE.Color()
  const origin = V(), ray = V(), away = V(), projected = V()
  const noise = Array.from({ length: COUNT }, (_, i) => fract(Math.sin(i * 12.9898) * 43758.5453))
  let current = position(), dirty = true, lastGround = ''

  function frame(ms) {
    requestAnimationFrame(frame)
    const goal = calm ? Math.round(position()) : position()
    if (calm && !dirty && goal === current) return
    dirty = false
    current = calm || Math.abs(goal - current) < 0.0005 ? goal : lerp(current, goal, 0.12)

    const index = Math.min(Math.floor(current), stops.length - 1)
    const a = stops[index], b = stops[Math.min(index + 1, stops.length - 1)], t = current - index
    const mid = smoothstep(t, 0, 1)
    const time = ms / 1000
    const loose = calm ? 0 : lerp(a.still ? 0 : 1, b.still ? 0 : 1, mid)

    for (const [k, v] of [['x', 'tx'], ['y', 'ty'], ['force', 'on']]) pointer[k] = lerp(pointer[k], pointer[v], 0.08)

    group.scale.setScalar(lerp(a.scale, b.scale, mid))
    group.position.lerpVectors(a.offset, b.offset, mid)
    group.position.x += flight.value * W
    group.position.y += flight.value * H * 0.6
    group.rotation.set(
      lerp(a.euler.x, b.euler.x, mid) - pointer.y * 0.08 * loose,
      lerp(a.euler.y, b.euler.y, mid) + (pointer.x * 0.14 + Math.sin(time * 0.6) * 0.05) * loose,
      lerp(a.euler.z, b.euler.z, mid),
    )
    group.updateMatrixWorld()
    paper.position.z = lerp(a.back, b.back, mid)
    paper.material.opacity = lerp(a.shade, b.shade, mid)

    // The mouse as a ray in the group's own space, so blocks part around it whatever the rotation
    origin.copy(camera.position)
    ray.set((pointer.x * W) / 2, (pointer.y * H) / 2, 0)
    group.worldToLocal(origin)
    group.worldToLocal(ray).sub(origin).normalize()
    const reach = 1.7 / group.scale.x, push = pointer.force * loose

    for (let i = 0; i < COUNT; i++) {
      const p = a.blocks[i], q = b.blocks[i]
      const k = smoothstep(t * (1 + SPREAD) - noise[i] * SPREAD, 0, 1)
      const lift = Math.sin(k * Math.PI)
      dummy.position.lerpVectors(p.pos, q.pos, k)
      dummy.position.z += (lift * (2 + noise[(i + 7) % COUNT] * 6)) / group.scale.x
      dummy.position.x += (lift * (noise[(i + 3) % COUNT] - 0.5) * 5) / group.scale.x
      dummy.rotation.set(k * Math.PI * 2 * Math.round(noise[i] * 2), k * Math.PI * 2, 0)
      dummy.scale.lerpVectors(p.scale, q.scale, k)
      if (push > 0.01) {
        away.copy(dummy.position).sub(origin)
        away.addScaledVector(ray, -away.dot(ray))
        const d = away.length()
        if (d < reach) dummy.position.addScaledVector(away.divideScalar(d || 1), (reach - d) * 0.7 * push)
      }
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      mesh.setColorAt(i, colour.lerpColors(p.colour, q.colour, k))
    }
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true

    const css = ground.lerpColors(a.ground, b.ground, clamp(t * 1.4 - 0.2, 0, 1)).getStyle()
    if (css !== lastGround) document.documentElement.style.setProperty('--ground', (lastGround = css))

    for (const { el, index: at, at: point } of labels) {
      const shown = clamp(1 - Math.abs(current - at) * 8, 0, 1)
      el.style.opacity = shown
      if (!shown) continue
      projected.copy(point).applyMatrix4(group.matrixWorld).project(camera)
      el.style.transform = `translate(${((projected.x + 1) * width) / 2}px, ${((1 - projected.y) * height) / 2}px) translate(-50%, -50%)`
    }
    renderer.render(scene, camera)
  }

  new ResizeObserver(resize).observe(host)
  resize()
  requestAnimationFrame(frame)
  return { flight }
}
