import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { NodeIO } from '@gltf-transform/core'
import { KHRDracoMeshCompression } from '@gltf-transform/extensions'
import draco3d from 'draco3dgltf'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const modelPath = path.resolve(__dirname, '../public/models/body.glb')
const musclesSrc = readFileSync(
  path.resolve(__dirname, '../src/data/muscles.ts'),
  'utf8',
)

const muscleIds = [...musclesSrc.matchAll(/^\s*id:\s*'([^']+)'/gm)].map(
  (m) => m[1],
)

const io = new NodeIO()
  .registerExtensions([KHRDracoMeshCompression])
  .registerDependencies({
    'draco3d.decoder': await draco3d.createDecoderModule(),
  })

const doc = await io.readBinary(new Uint8Array(readFileSync(modelPath)))
const glbMuscleCounts = new Map()
let boneNodes = 0
let minorNodes = 0

for (const node of doc.getRoot().listNodes()) {
  if (!node.getMesh()) continue
  const extras = node.getExtras() ?? {}
  if (extras.type === 'muscle' && typeof extras.muscleId === 'string') {
    glbMuscleCounts.set(
      extras.muscleId,
      (glbMuscleCounts.get(extras.muscleId) ?? 0) + 1,
    )
  } else if (extras.type === 'bone') {
    boneNodes++
  } else if (extras.type === 'muscle_minor') {
    minorNodes++
  }
}

let failures = 0
for (const id of muscleIds) {
  if (!glbMuscleCounts.has(id)) {
    console.error(`MISSING IN GLB: ${id}`)
    failures++
  }
}

for (const id of glbMuscleCounts.keys()) {
  if (!muscleIds.includes(id)) {
    console.error(`ORPHAN IN GLB: ${id}`)
    failures++
  }
}

console.log(
  `Verified ${muscleIds.length} muscles (${glbMuscleCounts.size} matched), ${boneNodes} skeleton node(s), ${minorNodes} minor-muscle node(s).`,
)
if (failures > 0 || boneNodes === 0) {
  console.error(`FAILED with ${failures} mapping error(s).`)
  process.exit(1)
}
console.log('ALL HIGH-POLY MUSCLE MAPPINGS VALID (0 missing, 0 orphans).')
