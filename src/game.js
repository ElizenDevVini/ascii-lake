import * as THREE from 'three'
import { rollFish, rollSize, recordCatch } from './fish.js'
import * as ui from './ui.js'
import { sfx, initAudio } from './audio.js'

// all tuning lives here
const CAST_PERIOD = 1.2      // seconds for the power bar to sweep 0 -> 1
const FLIGHT_TIME = 0.7
const BITE_MIN = 4, BITE_MAX = 12
const NIBBLE_MIN = 1.5, NIBBLE_MAX = 3.5
const BITE_WINDOW = 0.9
const TENSION_RISE = 0.35    // holding
const TENSION_FALL = 0.85    // released
const REEL_RATE = 0.2        // progress per second while holding
const PROGRESS_DECAY = 0.04
const PULL_BASE = 0.3        // scaled by species pullStrength
const RUN_MULT = 3.0         // pull multiplier during a run
const FAR_CAST = 0.55        // power above this fishes the far pool

const rand = (a, b) => a + Math.random() * (b - a)

export function createGame(lake) {
  const input = { down: false, pressed: false }

  function press() {
    initAudio()
    if (!input.down) input.pressed = true
    input.down = true
  }
  function release() { input.down = false }

  addEventListener('keydown', e => {
    if (e.repeat) return
    if (e.code === 'Space') { e.preventDefault(); press() }
    if (e.code === 'Tab') { e.preventDefault(); ui.toggleLog() }
    if (e.code === 'KeyB' && current === WAITING) biteTimer = 0
    if (e.code === 'KeyC' && current === REELING) progress = 1
  })
  addEventListener('keyup', e => { if (e.code === 'Space') release() })
  addEventListener('pointerdown', e => { if (e.button === 0) press() })
  addEventListener('pointerup', release)
  addEventListener('pointercancel', release)
  addEventListener('blur', release)

  let current = null
  let stateTime = 0

  // state working vars
  let castPower = 0
  let flightFrom = new THREE.Vector3()
  let flightTo = new THREE.Vector3()
  let biteTimer = 0, nibbleTimer = 0
  let fish = null, tension = 0, progress = 0
  let runTimer = 0, running = false, runLeft = 0
  let caught = null

  function transition(next) {
    if (current?.exit) current.exit()
    current = next
    stateTime = 0
    if (import.meta.env.DEV) console.log('[fsm]', next.name)
    if (current.enter) current.enter()
  }

  const IDLE = {
    enter() {
      lake.state.rodAngle = -0.5
      lake.state.shake = 0
      lake.bobber.visible = false
      lake.state.bobberFloating = false
      ui.clearBars()
      ui.setPrompt('[ hold space to cast ]')
    },
    update() {
      if (input.down && stateTime > 0.15) transition(CASTING)
    }
  }

  const CASTING = {
    enter() {
      lake.state.rodAngle = 0.5
      ui.setPrompt('[ release to cast ]')
    },
    update() {
      // power ping-pongs 0 -> 1 -> 0
      const t = (stateTime / CAST_PERIOD) % 2
      castPower = t < 1 ? t : 2 - t
      ui.showCastBar(castPower)
      if (!input.down) {
        sfx.whoosh()
        lake.rodTip.getWorldPosition(flightFrom)
        flightTo.set(rand(-1.5, 1.5), 0, 2 - 3 - castPower * 11)
        lake.bobber.visible = true
        lake.bobber.position.copy(flightFrom)
        ui.clearBars()
        transition(FLIGHT)
      }
    }
  }

  const FLIGHT = {
    enter() {
      lake.state.rodAngle = -0.9
      ui.setPrompt('')
    },
    update() {
      const t = Math.min(1, stateTime / FLIGHT_TIME)
      lake.bobber.position.lerpVectors(flightFrom, flightTo, t)
      lake.bobber.position.y += Math.sin(t * Math.PI) * 2.2 + (1 - t) * flightFrom.y
      if (t >= 1) {
        sfx.splash()
        lake.spawnRipple(flightTo.x, flightTo.z, 1.4)
        lake.state.bobberFloating = true
        transition(WAITING)
      }
    }
  }

  const WAITING = {
    enter() {
      biteTimer = rand(BITE_MIN, BITE_MAX)
      nibbleTimer = rand(NIBBLE_MIN, NIBBLE_MAX)
      ui.setPrompt('[ wait... space to reel in ]')
    },
    update(dt) {
      nibbleTimer -= dt
      biteTimer -= dt
      if (input.pressed) { transition(IDLE); return }
      if (biteTimer <= 0) {
        sfx.thunk()
        lake.state.dip = 0.45
        lake.spawnRipple(lake.bobber.position.x, lake.bobber.position.z, 1.6)
        ui.showBang(true)
        transition(BITE)
        return
      }
      if (nibbleTimer <= 0) {
        nibbleTimer = rand(NIBBLE_MIN, NIBBLE_MAX)
        sfx.tick()
        lake.state.dip = 0.12
        lake.spawnRipple(lake.bobber.position.x, lake.bobber.position.z, 0.7)
      }
    }
  }

  const BITE = {
    update() {
      if (input.pressed) {
        fish = rollFish(castPower > FAR_CAST ? 'far' : 'near')
        ui.showBang(false)
        transition(REELING)
        return
      }
      if (stateTime > BITE_WINDOW) {
        ui.showBang(false)
        ui.toast('it got away.')
        transition(IDLE)
      }
    }
  }

  const REELING = {
    enter() {
      tension = 0.2
      progress = 0
      running = false
      runTimer = rand(1.0, 2.5)
      ui.setPrompt('[ hold to reel · release to ease off ]')
    },
    update(dt) {
      // fish runs in bursts; eels run more often
      runTimer -= dt
      if (!running && runTimer <= 0) {
        running = true
        runLeft = rand(0.5, 1.0)
        lake.state.shake = 0.06
      }
      if (running) {
        runLeft -= dt
        if (runLeft <= 0) {
          running = false
          runTimer = rand(1.5, fish.runsOften ? 2.0 : 3.0)
          lake.state.shake = 0
        }
      }

      const pull = PULL_BASE * fish.pullStrength * (running ? RUN_MULT : 1)
      if (input.down) {
        tension += (TENSION_RISE + pull) * dt
        progress += REEL_RATE * dt
      } else {
        tension = Math.max(0, tension - (TENSION_FALL - pull) * dt)
        progress = Math.max(0, progress - PROGRESS_DECAY * dt)
      }

      lake.state.rodAngle = -0.9 - tension * 0.5
      lake.state.dip = 0.2 + tension * 0.15
      if (Math.random() < dt * 3) {
        lake.spawnRipple(lake.bobber.position.x, lake.bobber.position.z, 0.6)
      }
      ui.showReelBars(progress, tension)

      if (tension >= 1) {
        sfx.snap()
        ui.toast('the line snapped.')
        transition(IDLE)
        return
      }
      if (progress >= 1) transition(CATCH)
    },
    exit() {
      lake.state.shake = 0
    }
  }

  const CATCH = {
    enter() {
      sfx.chime()
      const size = rollSize(fish)
      const isNew = recordCatch(fish, size)
      caught = { fish, size, isNew }
      lake.bobber.visible = false
      lake.state.bobberFloating = false
      lake.state.rodAngle = -0.3
      ui.clearBars()
      ui.setPrompt('')
      ui.showCard(fish, size, isNew)
    },
    update() {
      if (input.pressed && stateTime > 0.4) {
        ui.hideCard()
        transition(IDLE)
      }
    }
  }

  for (const [name, s] of Object.entries({ IDLE, CASTING, FLIGHT, WAITING, BITE, REELING, CATCH })) s.name = name
  transition(IDLE)

  return {
    update(dt) {
      stateTime += dt
      current.update(dt)
      input.pressed = false
    }
  }
}
