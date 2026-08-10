import * as THREE from 'three'

const FONT = '"Menlo", "Consolas", "DejaVu Sans Mono", monospace'
// superset of candidates; we measure real pixel coverage and pick an evenly
// spaced ramp from it, so glyph order never needs hand-tuning
const CANDIDATES = " .`'-:_,;!i~+r=xzvcJ7fY5SG#$%&8@0OBWM"
const RAMP_SIZE = 12
const GLYPH_PX = 32
const COLS = 160

function measureCoverage(ch) {
  const size = 24
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d', { willReadFrequently: true })
  g.fillStyle = '#000'
  g.fillRect(0, 0, size, size)
  g.fillStyle = '#fff'
  g.font = `${size * 0.9}px ${FONT}`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(ch, size / 2, size / 2)
  const d = g.getImageData(0, 0, size, size).data
  let sum = 0
  for (let i = 0; i < d.length; i += 4) sum += d[i]
  return sum
}

function buildRamp() {
  const sorted = [...CANDIDATES].sort((a, b) => measureCoverage(a) - measureCoverage(b))
  const ramp = []
  for (let i = 0; i < RAMP_SIZE; i++) {
    ramp.push(sorted[Math.round((i / (RAMP_SIZE - 1)) * (sorted.length - 1))])
  }
  return ramp
}

function bakeAtlas(ramp) {
  const c = document.createElement('canvas')
  c.width = GLYPH_PX * ramp.length
  c.height = GLYPH_PX
  const g = c.getContext('2d')
  g.fillStyle = '#000'
  g.fillRect(0, 0, c.width, c.height)
  g.fillStyle = '#fff'
  g.font = `${GLYPH_PX * 0.9}px ${FONT}`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  ramp.forEach((ch, i) => g.fillText(ch, i * GLYPH_PX + GLYPH_PX / 2, GLYPH_PX / 2))
  const tex = new THREE.CanvasTexture(c)
  tex.minFilter = THREE.NearestFilter
  tex.magFilter = THREE.NearestFilter
  tex.generateMipmaps = false
  return tex
}

const VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`

const FRAG = /* glsl */ `
uniform sampler2D tScene;
uniform sampler2D tAtlas;
uniform vec2 uGrid;
uniform float uGlyphCount;
uniform float uBoost;
varying vec2 vUv;

void main() {
  vec2 cell = floor(vUv * uGrid);
  vec2 cellUv = fract(vUv * uGrid);
  // to sRGB first: glyph density should track perceived brightness, not linear
  vec3 col = pow(texture2D(tScene, (cell + 0.5) / uGrid).rgb, vec3(1.0 / 2.2));
  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
  // contrast curve: lift shadows a touch, crush near-black, saturate highlights
  lum = smoothstep(0.03, 0.78, pow(lum, 0.85));
  float idx = floor(lum * (uGlyphCount - 1.0) + 0.5);
  float mask = texture2D(tAtlas, vec2((idx + cellUv.x) / uGlyphCount, cellUv.y)).r;
  gl_FragColor = vec4(clamp(col * uBoost, 0.0, 1.0) * mask, 1.0);
}`

export function createAsciiPass(renderer) {
  const ramp = buildRamp()
  const atlas = bakeAtlas(ramp)

  let target = null
  let grid = { cols: COLS, rows: 90 }

  const material = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: {
      tScene: { value: null },
      tAtlas: { value: atlas },
      uGrid: { value: new THREE.Vector2(COLS, 90) },
      uGlyphCount: { value: ramp.length },
      uBoost: { value: 1.5 }
    },
    depthTest: false,
    depthWrite: false
  })

  const quadScene = new THREE.Scene()
  quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material))
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)

  function resize(width, height) {
    grid.rows = Math.max(24, Math.round(COLS * (height / width)))
    if (target) target.dispose()
    target = new THREE.WebGLRenderTarget(grid.cols, grid.rows, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      samples: 4,
      depthTexture: new THREE.DepthTexture(grid.cols, grid.rows)
    })
    material.uniforms.tScene.value = target.texture
    material.uniforms.uGrid.value.set(grid.cols, grid.rows)
  }

  function render(scene, camera) {
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    renderer.render(quadScene, quadCam)
  }

  return { resize, render }
}
