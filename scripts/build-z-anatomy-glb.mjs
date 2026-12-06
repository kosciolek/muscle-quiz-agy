import { readFileSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Document, NodeIO } from '@gltf-transform/core'
import { KHRDracoMeshCompression } from '@gltf-transform/extensions'
import draco3d from 'draco3dgltf'
import * as THREE from 'three'
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js'
import {
  mergeGeometries,
  mergeVertices,
} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

globalThis.window ??= {}
globalThis.self ??= globalThis

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const defaultSrcDir =
  '/home/ksclk/.gemini/antigravity-cli/brain/49ab4ea3-204d-4b01-9d45-08536e73d579/scratch/z-anatomy'
const srcDir = process.argv[2] ?? defaultSrcDir
const outPath =
  process.argv[3] ?? path.resolve(__dirname, '../public/models/body.glb')

const SCALE = 0.01 // Z-Anatomy FBX is in centimeters -> meters

function normName(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '')
}

function parseMusclesTs() {
  const src = readFileSync(
    path.resolve(__dirname, '../src/data/muscles.ts'),
    'utf8',
  )
  const regex = /id:\s*'([^']+)'[\s\S]*?meshPrefixes:\s*\[([\s\S]*?)\]/g
  const list = []
  for (const m of src.matchAll(regex)) {
    list.push({
      id: m[1],
      prefixes: [...m[2].matchAll(/'([^']+)'/g)].map((x) => x[1]),
    })
  }
  return list
}

function loadFbx(filePath) {
  const buf = readFileSync(filePath)
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)
  const loader = new FBXLoader()
  const group = loader.parse(ab, '')
  group.updateMatrixWorld(true)
  return group
}

/**
 * Extracts world-space geometry in meters, fixes winding if mirrored,
 * welds duplicate vertices for smooth shading, and returns a clean indexed BufferGeometry.
 */
function bakeAndWeldGeometry(mesh) {
  let geom = mesh.geometry.clone()
  const det = mesh.matrixWorld.determinant()
  geom.applyMatrix4(mesh.matrixWorld)
  geom.scale(SCALE, SCALE, SCALE)

  // Drop unused attributes so vertex welding succeeds cleanly
  for (const attr of Object.keys(geom.attributes)) {
    if (attr !== 'position') {
      geom.deleteAttribute(attr)
    }
  }

  // Flip triangle winding if world transform was negatively scaled (mirrored)
  if (det < 0) {
    if (geom.index) {
      const arr = geom.index.array
      for (let i = 0; i < arr.length; i += 3) {
        const tmp = arr[i + 1]
        arr[i + 1] = arr[i + 2]
        arr[i + 2] = tmp
      }
      geom.index.needsUpdate = true
    } else {
      const pos = geom.getAttribute('position')
      for (let i = 0; i < pos.count; i += 3) {
        const x1 = pos.getX(i + 1),
          y1 = pos.getY(i + 1),
          z1 = pos.getZ(i + 1)
        pos.setXYZ(i + 1, pos.getX(i + 2), pos.getY(i + 2), pos.getZ(i + 2))
        pos.setXYZ(i + 2, x1, y1, z1)
      }
      pos.needsUpdate = true
    }
  }

  geom = mergeVertices(geom, 1e-4)
  geom.computeVertexNormals()
  return geom
}

function addThreeGeometryToGltf(doc, scene, buffer, name, geoms, extras) {
  if (geoms.length === 0) return 0
  const merged = geoms.length === 1 ? geoms[0] : mergeGeometries(geoms, false)
  if (!merged) {
    throw new Error(`Failed to merge geometries for ${name}`)
  }

  const posAttr = merged.getAttribute('position')
  const normAttr = merged.getAttribute('normal')
  const indexAttr = merged.getIndex()

  const posAcc = doc
    .createAccessor(`${name}_pos`)
    .setType('VEC3')
    .setArray(new Float32Array(posAttr.array))
    .setBuffer(buffer)

  const normAcc = doc
    .createAccessor(`${name}_norm`)
    .setType('VEC3')
    .setArray(new Float32Array(normAttr.array))
    .setBuffer(buffer)

  const idxArray =
    posAttr.count > 65535
      ? new Uint32Array(indexAttr.array)
      : new Uint16Array(indexAttr.array)
  const idxAcc = doc
    .createAccessor(`${name}_idx`)
    .setType('SCALAR')
    .setArray(idxArray)
    .setBuffer(buffer)

  const prim = doc
    .createPrimitive()
    .setAttribute('POSITION', posAcc)
    .setAttribute('NORMAL', normAcc)
    .setIndices(idxAcc)

  const gltfMesh = doc.createMesh(name).addPrimitive(prim)
  const node = doc.createNode(name).setMesh(gltfMesh).setExtras(extras)
  scene.addChild(node)

  const tris = Math.round(indexAttr.count / 3)
  for (const g of geoms) g.dispose()
  if (merged !== geoms[0]) merged.dispose()
  return tris
}

console.log('1. Parsing muscle catalog...')
const muscleDefs = parseMusclesTs()
const matchers = []
for (const def of muscleDefs) {
  for (const p of def.prefixes) {
    matchers.push({ muscleId: def.id, normPrefix: normName(p) })
  }
}

console.log('2. Loading undecimated MuscularSystem100.fbx...')
const muscularGroup = loadFbx(path.join(srcDir, 'MuscularSystem100.fbx'))

// Top-level Z-Anatomy groups that should NOT be included (fascia shell on right half, face/throat, pelvic floor)
const skipMuscleRoots = new Set([
  'Fasciaeg',
  'Cranial_part_of_muscular_systemg',
  'Pelvic_part_of_muscular_systemg',
  'Synovial_bursaeg',
  'Tendon_sheathsg',
  'Cross_Section_X001',
  'Cross_Section_Y001',
  'Cross_Section_Z001',
])

const gymBuckets = new Map()
for (const def of muscleDefs) {
  gymBuckets.set(def.id, { L: [], R: [] })
}
const minorMuscleGeoms = []
let skippedNonMuscle = 0

const tempBox = new THREE.Box3()
const tempCenter = new THREE.Vector3()

for (const rootChild of muscularGroup.children) {
  if (skipMuscleRoots.has(rootChild.name)) {
    skippedNonMuscle++
    continue
  }

  rootChild.traverse((obj) => {
    if (!obj.isMesh) return
    const name = obj.name

    // Skip bursae, tendon sheaths, retinacula, fascia, aponeuroses, ligaments, IT band
    if (
      /bursa|sheath|retinaculum|aponeurosis|ligament|septum|iliotibial_tract|linea_alba|cross_section|take_a_picture/i.test(
        name,
      )
    ) {
      skippedNonMuscle++
      return
    }

    const nName = normName(name)
    const hit = matchers.find(
      (m) =>
        nName === m.normPrefix ||
        nName === `${m.normPrefix}l` ||
        nName === `${m.normPrefix}r`,
    )

    if (hit) {
      const baked = bakeAndWeldGeometry(obj)
      baked.computeBoundingBox()
      tempBox.copy(baked.boundingBox)
      tempBox.getCenter(tempCenter)
      const bucket = gymBuckets.get(hit.muscleId)
      if (tempCenter.x >= 0) bucket.L.push(baked)
      else bucket.R.push(baked)
      return
    }

    // Skip fascia sheets, internal ribcage breathing muscles, throat/neck-front muscles, platysma
    if (
      /fascia|intercostal|diaphragm|transversus_thoracis|pharyngeal|laryngeal|hyoid|glossus|palat|stylo|mylo|genio|platysma|crico|arytenoid|thyro|longus_colli|longus_capitis/i.test(
        name,
      )
    ) {
      skippedNonMuscle++
      return
    }

    const baked = bakeAndWeldGeometry(obj)
    baked.computeBoundingBox()
    tempBox.copy(baked.boundingBox)
    tempBox.getCenter(tempCenter)
    if (tempCenter.y > 1.505) {
      baked.dispose()
      skippedNonMuscle++
      return
    }
    minorMuscleGeoms.push(baked)
  })
}

console.log(
  `   Muscles processed: ${muscleDefs.length} gym groups, ${minorMuscleGeoms.length} minor body meshes, skipped ${skippedNonMuscle} fascia/bursae/internal items.`,
)

const emptyMuscles = []
for (const [id, bucket] of gymBuckets.entries()) {
  if (bucket.L.length === 0 || bucket.R.length === 0) {
    emptyMuscles.push(`${id} (L:${bucket.L.length}, R:${bucket.R.length})`)
  }
}
if (emptyMuscles.length > 0) {
  console.error('ERROR: Missing bilateral FBX meshes for muscles:', emptyMuscles)
  process.exit(1)
}

console.log('3. Loading undecimated SkeletalSystem100.fbx...')
const skeletonGroup = loadFbx(path.join(srcDir, 'SkeletalSystem100.fbx'))
const skipSkeletonRoots = new Set([
  'Cross_Section_Z001',
  'Cross_Section_X001',
  'Cross_Section_Y001',
  'Take_a_picture',
  'Auditory_ossiclesg',
  'Laryngeal_cartilagesg',
  'Cartilages_of_earg',
  'Nasal_cartilagesg',
])

const boneGeoms = []
let skippedBoneDecals = 0
for (const rootChild of skeletonGroup.children) {
  if (skipSkeletonRoots.has(rootChild.name)) continue
  rootChild.traverse((obj) => {
    if (!obj.isMesh) return
    const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material
    const matName = mat?.name ?? ''
    if (!/^(Bone|Cartilage|Suture|Teeth)/i.test(matName)) {
      skippedBoneDecals++
      return
    }
    boneGeoms.push(bakeAndWeldGeometry(obj))
  })
}
console.log(
  `   Skeleton processed: ${boneGeoms.length} clean bone meshes kept, ${skippedBoneDecals} decals/labels stripped.`,
)

console.log('4. Building glTF document & applying Draco compression...')
const doc = new Document()
const buffer = doc.createBuffer()
const scene = doc.createScene('Z-Anatomy-HighPoly')

let totalTris = 0
let gymTris = 0
let nodeCount = 0

for (const [muscleId, bucket] of gymBuckets.entries()) {
  if (bucket.L.length > 0) {
    const t = addThreeGeometryToGltf(
      doc,
      scene,
      buffer,
      `muscle_${muscleId}_L`,
      bucket.L,
      { type: 'muscle', muscleId, side: 'L' },
    )
    gymTris += t
    totalTris += t
    nodeCount++
  }
  if (bucket.R.length > 0) {
    const t = addThreeGeometryToGltf(
      doc,
      scene,
      buffer,
      `muscle_${muscleId}_R`,
      bucket.R,
      { type: 'muscle', muscleId, side: 'R' },
    )
    gymTris += t
    totalTris += t
    nodeCount++
  }
}

const minorTris = addThreeGeometryToGltf(
  doc,
  scene,
  buffer,
  'Minor_Muscles',
  minorMuscleGeoms,
  { type: 'muscle_minor' },
)
totalTris += minorTris
nodeCount++

const boneTris = addThreeGeometryToGltf(
  doc,
  scene,
  buffer,
  'Skeleton',
  boneGeoms,
  { type: 'bone' },
)
totalTris += boneTris
nodeCount++

doc
  .createExtension(KHRDracoMeshCompression)
  .setRequired(true)
  .setEncoderOptions({
    method: KHRDracoMeshCompression.EncoderMethod.EDGEBREAKER,
    encodeSpeed: 5,
    decodeSpeed: 5,
    quantizationVolume: 'mesh',
    quantizePosition: 14,
    quantizeNormal: 10,
  })

const io = new NodeIO()
  .registerExtensions([KHRDracoMeshCompression])
  .registerDependencies({
    'draco3d.encoder': await draco3d.createEncoderModule(),
  })

const glbBytes = await io.writeBinary(doc)
writeFileSync(outPath, glbBytes)

const sizeMb = (statSync(outPath).size / (1024 * 1024)).toFixed(2)
console.log('-------------------------------------------')
console.log(`SUCCESS: Wrote ${outPath}`)
console.log(`File size:      ${sizeMb} MB (Draco compressed)`)
console.log(`Draw-call nodes:${nodeCount}`)
console.log(`Total tris:     ${totalTris.toLocaleString()}`)
console.log(`  Gym muscles:  ${gymTris.toLocaleString()} (100% undecimated, bilateral!)`)
console.log(`  Minor muscles:${minorTris.toLocaleString()}`)
console.log(`  Skeleton:     ${boneTris.toLocaleString()}`)
console.log('-------------------------------------------')
