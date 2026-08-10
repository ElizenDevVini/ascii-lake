import * as THREE from 'three'
import { createAsciiPass } from './ascii.js'
import { createLake } from './scene.js'
import { createGame } from './game.js'

async function boot() {
  await document.fonts.ready

  const renderer = new THREE.WebGLRenderer({ antialias: false })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.NoToneMapping
  document.body.prepend(renderer.domElement)

  const lake = createLake()
  const pass = createAsciiPass(renderer)
  const game = createGame(lake)

  let asciiOn = true
  addEventListener('keydown', e => {
    if (e.code === 'KeyA') asciiOn = !asciiOn
  })

  function resize() {
    const w = innerWidth, h = innerHeight
    renderer.setSize(w, h)
    lake.camera.aspect = w / h
    lake.camera.updateProjectionMatrix()
    pass.resize(w, h)
  }
  addEventListener('resize', resize)
  resize()

  const clock = new THREE.Clock()
  renderer.setAnimationLoop(() => {
    // cap dt so a background tab doesn't dump 30s into the FSM timers
    const dt = Math.min(clock.getDelta(), 0.05)
    const t = clock.elapsedTime
    game.update(dt)
    lake.update(dt, t)
    if (asciiOn) {
      pass.render(lake.scene, lake.camera)
    } else {
      renderer.setRenderTarget(null)
      renderer.render(lake.scene, lake.camera)
    }
  })
}

boot()
