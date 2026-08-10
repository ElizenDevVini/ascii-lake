# ascii lake

A quiet night of fishing. A real three.js scene rendered entirely as colored ascii glyphs by a custom shader pass. Built for a three.js hackathon.

Cast, watch the bobber, tell nibbles from bites, manage line tension, fill the collection. Eight fish, hand-drawn as ascii cards.

## Controls

- space (or click): cast, hook, reel
- tab: collection log
- a: toggle the ascii pass off to see the plain render

## How the renderer works

The scene renders into a 160-column render target where each texel is one glyph cell. A fullscreen pass maps each cell's brightness through a contrast curve to a glyph baked into a font atlas, sorted by measured pixel coverage, then tints it with the scene color. MSAA on the render target keeps thin geometry from flickering between glyphs.

## Dev

```
npm install
npm run dev
```
