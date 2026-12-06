import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { NodeIO } from '@gltf-transform/core'
import { KHRDracoMeshCompression } from '@gltf-transform/extensions'
import draco3d from 'draco3dgltf'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const modelPath =
  process.argv[2] ?? path.resolve(__dirname, '../public/models/body.glb')

const io = new NodeIO()
  .registerExtensions([KHRDracoMeshCompression])
  .registerDependencies({
    'draco3d.decoder': await draco3d.createDecoderModule(),
  })

const bytes = readFileSync(modelPath)
const doc = await io.readBinary(new Uint8Array(bytes))
const root = doc.getRoot()

const nodes = []
for (const node of root.listNodes()) {
  const mesh = node.getMesh()
  if (!mesh) continue
  let vertices = 0
  let primitives = 0
  for (const prim of mesh.listPrimitives()) {
    primitives++
    vertices += prim.getAttribute('POSITION')?.getCount() ?? 0
  }
  nodes.push({
    nodeName: node.getName(),
    meshName: mesh.getName(),
    primitives,
    vertices,
    extras: node.getExtras(),
  })
}

nodes.sort((a, b) => a.nodeName.localeCompare(b.nodeName))
console.log(JSON.stringify({ totalNodes: nodes.length, nodes }, null, 2))
