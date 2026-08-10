import * as THREE from 'three'

const NIGHT = 0x03040a

export function waterHeight(x, z, t) {
  return (
    0.06 * Math.sin(x * 0.8 + t * 1.1) +
    0.05 * Math.sin(z * 1.3 + t * 0.7) +
    0.04 * Math.sin((x + z) * 0.5 + t * 1.6)
  )
}

function makeWater() {
  // non-indexed + per-frame computeVertexNormals gives true per-face normals;
  // flatShading's dFdx normals collapse into noise at the 160x90 render target
  const geo = new THREE.PlaneGeometry(90, 90, 72, 72).toNonIndexed()
  geo.rotateX(-Math.PI / 2)
  const mat = new THREE.MeshPhongMaterial({
    color: 0x020610,
    specular: 0x8899bb,
    shininess: 30
  })
  const mesh = new THREE.Mesh(geo, mat)
  mesh.position.set(0, 0, -25)
  return mesh
}

function makeStars() {
  const positions = []
  for (let i = 0; i < 140; i++) {
    const az = Math.random() * Math.PI * 2
    const el = Math.random() * Math.PI * 0.4 + 0.12
    const r = 180
    positions.push(
      r * Math.cos(el) * Math.sin(az),
      r * Math.sin(el),
      -Math.abs(r * Math.cos(el) * Math.cos(az)) - 20
    )
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  const mat = new THREE.PointsMaterial({ color: 0x55668c, size: 1, sizeAttenuation: false, fog: false })
  return new THREE.Points(geo, mat)
}

function makeMoon() {
  const mat = new THREE.MeshBasicMaterial({ color: 0xeef2ff, fog: false })
  const moon = new THREE.Mesh(new THREE.CircleGeometry(4.5, 24), mat)
  moon.position.set(-32, 26, -160)
  moon.lookAt(0, 3, 9)
  return moon
}

function box(w, h, d, color, x, y, z, parent) {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshPhongMaterial({ color })
  )
  m.position.set(x, y, z)
  parent.add(m)
  return m
}

function makeMistTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')
  const grad = g.createRadialGradient(32, 32, 2, 32, 32, 30)
  grad.addColorStop(0, 'rgba(160,180,220,0.5)')
  grad.addColorStop(1, 'rgba(160,180,220,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(c)
}

export function createLake() {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(NIGHT)
  scene.fog = new THREE.Fog(NIGHT, 18, 85)

  const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 400)
  const camBase = new THREE.Vector3(0, 3.2, 9)
  camera.position.copy(camBase)
  camera.lookAt(0, 0.4, -8)

  // lighting: near-black ambient, cool moon, warm lantern
  scene.add(new THREE.HemisphereLight(0x223355, 0x000000, 0.1))
  const moonLight = new THREE.DirectionalLight(0xbfd4ff, 2.6)
  moonLight.position.set(-32, 26, -160)
  scene.add(moonLight, moonLight.target)

  const fill = new THREE.DirectionalLight(0x8090b0, 0.22)
  fill.position.set(2, 5, 12)
  scene.add(fill, fill.target)

  const lantern = new THREE.PointLight(0xff9040, 4.5, 9, 1.6)
  lantern.position.set(-3.4, 1.7, 5.2)
  scene.add(lantern)

  const water = makeWater()
  scene.add(water, makeStars(), makeMoon())

  // dock: planks and posts, reaching from shore toward the water
  const dock = new THREE.Group()
  const wood = 0x4a3b2c
  for (let i = 0; i < 5; i++) box(2.2, 0.12, 1.1, wood, 0, 0.55, 7.5 - i * 1.15, dock)
  for (const [x, z] of [[-0.9, 7.4], [0.9, 7.4], [-0.9, 4.6], [0.9, 4.6], [-0.9, 2.9], [0.9, 2.9]]) {
    box(0.18, 1.4, 0.18, 0x3a2e22, x, -0.1, z, dock)
  }
  const lanternBox = box(0.22, 0.3, 0.22, 0x222222, -0.9, 1.55, 5.2, dock)
  lanternBox.material = new THREE.MeshBasicMaterial({ color: 0xffb060 })
  box(0.1, 0.9, 0.1, 0x3a2e22, -0.9, 1.0, 5.2, dock)
  dock.position.x = -2.5
  scene.add(dock)
  lantern.position.set(-3.4, 1.55, 5.2)

  // character: static boxes, only the rod moves
  const kid = new THREE.Group()
  box(0.5, 0.65, 0.3, 0x35506e, 0, 1.0, 0, kid) // torso
  box(0.32, 0.32, 0.3, 0xc9a179, 0, 1.5, 0, kid) // head
  box(0.44, 0.14, 0.5, 0x6e5335, 0, 1.72, 0.02, kid) // hat
  box(0.16, 0.42, 0.2, 0x2a3a50, -0.13, 0.42, 0, kid) // legs
  box(0.16, 0.42, 0.2, 0x2a3a50, 0.13, 0.42, 0, kid)
  kid.position.set(-2.4, 0.6, 3.4)
  scene.add(kid)

  // rod pivots at the character's hands
  const rodPivot = new THREE.Group()
  rodPivot.position.set(0.28, 1.05, -0.15)
  kid.add(rodPivot)
  const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.03, 1.9, 5),
    new THREE.MeshPhongMaterial({ color: 0x8a7a5a })
  )
  rod.position.y = 0.95
  rodPivot.add(rod)
  const rodTip = new THREE.Object3D()
  rodTip.position.y = 1.9
  rodPivot.add(rodTip)

  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]),
    new THREE.LineBasicMaterial({ color: 0x99aabb, transparent: true, opacity: 0.55 })
  )
  scene.add(line)

  const bobber = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 8, 6),
    new THREE.MeshPhongMaterial({ color: 0xdd4433 })
  )
  bobber.visible = false
  scene.add(bobber)

  // ripple pool
  const ripples = []
  const rippleMat = new THREE.MeshBasicMaterial({
    color: 0x9fb8d8, transparent: true, side: THREE.DoubleSide
  })
  for (let i = 0; i < 8; i++) {
    const r = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 20), rippleMat.clone())
    r.rotation.x = -Math.PI / 2
    r.visible = false
    r.userData.life = 0
    ripples.push(r)
    scene.add(r)
  }

  // mist drifting over the water; sprites, not Points — point sizes are
  // computed from canvas height and balloon on the low-res render target
  const mistMat = new THREE.SpriteMaterial({
    map: makeMistTexture(), transparent: true, opacity: 0.13,
    depthWrite: false, blending: THREE.AdditiveBlending
  })
  const mists = []
  for (let i = 0; i < 30; i++) {
    const s = new THREE.Sprite(mistMat)
    s.position.set((Math.random() - 0.5) * 50, 0.5 + Math.random() * 0.8, -5 - Math.random() * 45)
    s.scale.setScalar(3 + Math.random() * 4)
    mists.push(s)
    scene.add(s)
  }

  // mutable state driven by the game
  const state = {
    rodAngle: -0.5, // target pivot rotation.x: negative = tip forward over water
    bobberFloating: false,
    dip: 0,
    shake: 0
  }

  function spawnRipple(x, z, scale = 1) {
    const r = ripples.find(r => !r.visible) || ripples[0]
    r.position.set(x, 0.02, z)
    r.scale.setScalar(0.2 * scale)
    r.userData.life = 1
    r.userData.grow = scale
    r.visible = true
  }

  const tipWorld = new THREE.Vector3()
  const mid = new THREE.Vector3()

  function update(dt, t) {
    // water
    const pos = water.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + water.position.x
      const z = pos.getZ(i) + water.position.z
      pos.setY(i, waterHeight(x, z, t))
    }
    pos.needsUpdate = true
    water.geometry.computeVertexNormals()

    // rod eases toward its target pose
    rodPivot.rotation.x += (state.rodAngle - rodPivot.rotation.x) * Math.min(1, dt * 10)

    // bobber floats on the waves, plus any dip impulse
    if (state.bobberFloating) {
      bobber.position.y = waterHeight(bobber.position.x, bobber.position.z, t) - state.dip
    }
    state.dip = Math.max(0, state.dip - dt * 0.9)

    // fishing line: rod tip -> sag midpoint -> bobber
    if (bobber.visible) {
      rodTip.getWorldPosition(tipWorld)
      mid.lerpVectors(tipWorld, bobber.position, 0.55)
      mid.y -= 0.4
      line.geometry.setFromPoints([tipWorld, mid, bobber.position])
      line.visible = true
    } else {
      line.visible = false
    }

    // ripples expand and fade
    for (const r of ripples) {
      if (!r.visible) continue
      r.userData.life -= dt * 0.8
      if (r.userData.life <= 0) { r.visible = false; continue }
      r.scale.addScalar(dt * 2.2 * r.userData.grow)
      r.material.opacity = r.userData.life * 0.5
      r.position.y = 0.02 + waterHeight(r.position.x, r.position.z, t)
    }

    // mist drift
    for (const s of mists) {
      s.position.x += dt * 0.35
      if (s.position.x > 26) s.position.x = -26
    }

    // camera shake while a fish runs
    camera.position.copy(camBase)
    if (state.shake > 0) {
      camera.position.x += (Math.random() - 0.5) * state.shake
      camera.position.y += (Math.random() - 0.5) * state.shake
    }
  }

  return { scene, camera, update, state, bobber, rodTip, spawnRipple }
}
