import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MUSCLE_BY_ID } from '@/data/muscles'
import { fetchCachedModelBuffer, type LoadProgress } from '@/lib/modelCache'
import type { MuscleDefinition, ThemeMode } from '@/types/anatomy'

export type RendererBackend = 'WebGPU' | 'WebGL 2'

export type XrayMode = 'off' | 'contextual' | 'full'

export interface SceneDiagnostics {
  backend: RendererBackend
  fromCache: boolean
  matchedMuscles: number
}

export interface AnatomySceneCallbacks {
  onProgress?: (progress: LoadProgress) => void
  onReady?: (diagnostics: SceneDiagnostics) => void
  onError?: (error: Error) => void
  onMuscleTap?: (muscleId: string) => void
  onUserOrbit?: () => void
}

interface CameraAnimation {
  startTime: number
  durationMs: number
  fromPos: THREE.Vector3
  toPos: THREE.Vector3
  fromTarget: THREE.Vector3
  toTarget: THREE.Vector3
}

interface RendererLike {
  domElement: HTMLCanvasElement
  setPixelRatio(value: number): void
  setSize(width: number, height: number, updateStyle?: boolean): void
  render(scene: THREE.Scene, camera: THREE.Camera): void
  setAnimationLoop(callback: ((time: number) => void) | null): void
  dispose(): void
  toneMapping: THREE.ToneMapping
  toneMappingExposure: number
  outputColorSpace: string
}

const MODEL_URL = './models/body.glb?v=3'
const DRACO_PATH = './draco/'

const FULL_BODY_TARGET = new THREE.Vector3(0, 0.9, 0)
const FULL_BODY_POS = new THREE.Vector3(0.28, 1.02, 2.35)

function disposeMaterial(mat: THREE.Material | THREE.Material[]): void {
  const list = Array.isArray(mat) ? mat : [mat]
  for (const m of list) {
    const std = m as THREE.MeshStandardMaterial
    std.map?.dispose()
    std.normalMap?.dispose()
    std.roughnessMap?.dispose()
    std.metalnessMap?.dispose()
    std.emissiveMap?.dispose()
    m.dispose()
  }
}

function disposeObjectSubtree(root: THREE.Object3D): void {
  const seenMaterials = new Set<THREE.Material>()
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry?.dispose()
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
        for (const m of mats) seenMaterials.add(m)
      }
    }
  })
  for (const m of seenMaterials) disposeMaterial(m)
}

function createMaterials(theme: ThemeMode) {
  const isDark = theme === 'dark'
  return {
    bone: new THREE.MeshStandardMaterial({
      color: isDark ? 0xd9d3c7 : 0xcbc3b6,
      roughness: 0.78,
      metalness: 0.04,
    }),
    muscleDefault: new THREE.MeshStandardMaterial({
      color: isDark ? 0x8f5960 : 0xa3646c,
      roughness: 0.56,
      metalness: 0.06,
    }),
    muscleMinor: new THREE.MeshStandardMaterial({
      color: isDark ? 0x5c4f55 : 0x9b8f94,
      roughness: 0.72,
      metalness: 0.03,
    }),
    muscleHighlight: new THREE.MeshStandardMaterial({
      color: 0xff5140,
      emissive: 0xd42615,
      emissiveIntensity: 0.62,
      roughness: 0.36,
      metalness: 0.08,
    }),
    muscleGhost: new THREE.MeshStandardMaterial({
      color: isDark ? 0x8c9cb5 : 0x7b879c,
      roughness: 0.5,
      metalness: 0.02,
      transparent: true,
      opacity: isDark ? 0.14 : 0.18,
      depthWrite: false,
    }),
  }
}

export class AnatomyScene {
  private container: HTMLElement
  private callbacks: AnatomySceneCallbacks
  private scene = new THREE.Scene()
  private camera: THREE.PerspectiveCamera
  private renderer: RendererLike | null = null
  private controls: OrbitControls | null = null
  private resizeObserver: ResizeObserver | null = null

  private materials: ReturnType<typeof createMaterials>
  private muscleMeshes = new Map<string, THREE.Mesh[]>()
  private meshToMuscleId = new Map<THREE.Mesh, string>()
  private allGymMeshes: THREE.Mesh[] = []
  private boneMeshes: THREE.Mesh[] = []
  private minorMuscleMeshes: THREE.Mesh[] = []
  private ghostedMeshes = new Set<THREE.Mesh>()

  private activeMuscleId: string | null = null
  private xrayMode: XrayMode = 'off'
  private interactive = false
  private cameraAnim: CameraAnimation | null = null
  private isApplyingAnim = false
  private userDragging = false
  private disposed = false
  private modelLoaded = false
  private isHidden = false
  private needsRender = true
  private prevCamPos = new THREE.Vector3()
  private prevTarget = new THREE.Vector3()

  private activePointers = new Set<number>()
  private pointerDownPos: {
    id: number
    x: number
    y: number
    time: number
    pointerType: string
  } | null = null
  private raycaster = new THREE.Raycaster()
  private pointerNdc = new THREE.Vector2()

  constructor(
    container: HTMLElement,
    theme: ThemeMode,
    callbacks: AnatomySceneCallbacks,
  ) {
    this.container = container
    this.callbacks = callbacks
    this.materials = createMaterials(theme)

    const width = Math.max(container.clientWidth, 1)
    const height = Math.max(container.clientHeight, 1)
    this.camera = new THREE.PerspectiveCamera(36, width / height, 0.05, 25)
    this.camera.position.copy(FULL_BODY_POS)

    this.setupLights()
  }

  private setupLights(): void {
    const hemi = new THREE.HemisphereLight(0xf6f8ff, 0x394154, 1.35)
    this.scene.add(hemi)

    const key = new THREE.DirectionalLight(0xfff5ee, 2.05)
    key.position.set(2.2, 2.8, 2.6)
    this.scene.add(key)

    const rim = new THREE.DirectionalLight(0xa3c8ff, 1.2)
    rim.position.set(-2.4, 2.2, -2.4)
    this.scene.add(rim)

    const fill = new THREE.DirectionalLight(0xffe9dc, 0.75)
    fill.position.set(-1.6, 0.7, 1.8)
    this.scene.add(fill)
  }

  private async createRenderer(): Promise<{
    renderer: RendererLike
    backend: RendererBackend
  }> {
    try {
      const webgpuModule = await import('three/webgpu')
      const WebGPURendererCtor = webgpuModule.WebGPURenderer
      const renderer = new WebGPURendererCtor({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      })
      await renderer.init()
      const backendObj = (
        renderer as unknown as { backend?: { isWebGPUBackend?: boolean } }
      ).backend
      const backend: RendererBackend = backendObj?.isWebGPUBackend
        ? 'WebGPU'
        : 'WebGL 2'
      return { renderer: renderer as unknown as RendererLike, backend }
    } catch {
      const fallback = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      })
      return { renderer: fallback, backend: 'WebGL 2' }
    }
  }

  async init(): Promise<void> {
    try {
      const { renderer, backend } = await this.createRenderer()
      if (this.disposed) {
        renderer.dispose()
        return
      }

      this.renderer = renderer
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
      renderer.setSize(
        Math.max(this.container.clientWidth, 1),
        Math.max(this.container.clientHeight, 1),
        false,
      )
      renderer.toneMapping = THREE.ACESFilmicToneMapping
      renderer.toneMappingExposure = 1.06
      renderer.outputColorSpace = THREE.SRGBColorSpace

      const canvas = renderer.domElement
      canvas.style.display = 'block'
      canvas.style.width = '100%'
      canvas.style.height = '100%'
      canvas.style.touchAction = 'none'
      canvas.setAttribute('data-testid', 'anatomy-canvas')
      canvas.setAttribute('data-renderer-backend', backend)
      this.container.appendChild(canvas)

      const controls = new OrbitControls(this.camera, canvas)
      controls.enableDamping = true
      controls.dampingFactor = 0.08
      controls.rotateSpeed = 0.82
      controls.zoomSpeed = 0.9
      controls.panSpeed = 0.65
      controls.minDistance = 0.32
      controls.maxDistance = 3.8
      controls.minPolarAngle = 0.12
      controls.maxPolarAngle = Math.PI - 0.12
      controls.target.copy(FULL_BODY_TARGET)
      controls.update()
      controls.addEventListener('start', this.handleControlsStart)
      controls.addEventListener('end', this.handleControlsEnd)
      controls.addEventListener('change', this.handleControlsChange)
      this.controls = controls

      canvas.addEventListener('pointerdown', this.handlePointerDown)
      canvas.addEventListener('pointerup', this.handlePointerUp)
      canvas.addEventListener('pointercancel', this.handlePointerCancel)
      document.addEventListener('visibilitychange', this.handleVisibility)

      this.resizeObserver = new ResizeObserver(this.handleResize)
      this.resizeObserver.observe(this.container)

      const { buffer, fromCache } = await fetchCachedModelBuffer(
        MODEL_URL,
        (progress) => this.callbacks.onProgress?.(progress),
      )
      if (this.disposed) return

      await this.loadModelFromBuffer(buffer)
      if (this.disposed) return

      this.modelLoaded = true
      canvas.setAttribute('data-matched-muscles', String(this.muscleMeshes.size))
      this.startLoop()

      this.callbacks.onReady?.({
        backend,
        fromCache,
        matchedMuscles: this.muscleMeshes.size,
      })
    } catch (err) {
      if (!this.disposed) {
        this.callbacks.onError?.(
          err instanceof Error ? err : new Error(String(err)),
        )
      }
    }
  }

  private async loadModelFromBuffer(buffer: ArrayBuffer): Promise<void> {
    const loader = new GLTFLoader()
    const dracoLoader = new DRACOLoader()
    dracoLoader.setDecoderPath(DRACO_PATH)
    loader.setDRACOLoader(dracoLoader)

    try {
      const gltf = await new Promise<{ scene: THREE.Group }>(
        (resolve, reject) => {
          loader.parse(buffer, '', resolve, reject)
        },
      )

      if (this.disposed) {
        disposeObjectSubtree(gltf.scene)
        return
      }

      const root = gltf.scene
      const originalMaterials = new Set<THREE.Material>()

      root.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return
        const mesh = obj
        if (mesh.material) {
          const mats = Array.isArray(mesh.material)
            ? mesh.material
            : [mesh.material]
          for (const m of mats) originalMaterials.add(m)
        }

        const extras = (mesh.userData ?? {}) as {
          type?: string
          muscleId?: string
        }

        if (extras.type === 'bone') {
          mesh.material = this.materials.bone
          this.boneMeshes.push(mesh)
          return
        }

        if (
          extras.type === 'muscle' &&
          extras.muscleId &&
          MUSCLE_BY_ID[extras.muscleId]
        ) {
          mesh.material = this.materials.muscleDefault
          this.meshToMuscleId.set(mesh, extras.muscleId)
          this.allGymMeshes.push(mesh)
          const list = this.muscleMeshes.get(extras.muscleId) ?? []
          list.push(mesh)
          this.muscleMeshes.set(extras.muscleId, list)
          return
        }

        if (extras.type === 'muscle_minor') {
          mesh.material = this.materials.muscleMinor
          this.minorMuscleMeshes.push(mesh)
          return
        }

        mesh.visible = false
      })

      for (const mat of originalMaterials) {
        disposeMaterial(mat)
      }

      this.scene.add(root)
      root.updateMatrixWorld(true)
      this.applyVisualState()
    } finally {
      dracoLoader.dispose()
    }
  }

  setTheme(theme: ThemeMode): void {
    const oldMats = this.materials
    this.materials = createMaterials(theme)

    for (const mesh of this.boneMeshes) {
      mesh.material = this.materials.bone
    }
    this.applyVisualState()
    this.needsRender = true

    oldMats.bone.dispose()
    oldMats.muscleDefault.dispose()
    oldMats.muscleMinor.dispose()
    oldMats.muscleHighlight.dispose()
    oldMats.muscleGhost.dispose()
  }

  setInteractive(enabled: boolean): void {
    this.interactive = enabled
  }

  setXrayMode(mode: XrayMode): void {
    this.xrayMode = mode
    this.applyVisualState()
    this.needsRender = true
  }

  setHighlightedMuscle(
    muscleId: string | null,
    options?: { focusCamera?: boolean; xrayMode?: XrayMode },
  ): void {
    this.activeMuscleId = muscleId
    if (options?.xrayMode !== undefined) {
      this.xrayMode = options.xrayMode
    }
    this.applyVisualState()
    this.needsRender = true

    if (options?.focusCamera !== false) {
      if (muscleId) {
        this.focusMuscle(muscleId)
      } else {
        this.resetCamera()
      }
    }
  }

  refocus(): void {
    if (this.activeMuscleId) {
      this.focusMuscle(this.activeMuscleId)
    } else {
      this.resetCamera()
    }
  }

  resetCamera(): void {
    this.animateCameraTo(FULL_BODY_POS, FULL_BODY_TARGET, 520)
  }

  private applyVisualState(): void {
    this.ghostedMeshes.clear()
    const activeMuscle = this.activeMuscleId
      ? MUSCLE_BY_ID[this.activeMuscleId]
      : null

    const overlyingIds = new Set<string>(activeMuscle?.overlyingMuscleIds ?? [])
    const ghostAllSuperficial = this.xrayMode === 'full'
    const ghostContextual = this.xrayMode === 'contextual' && overlyingIds.size > 0

    for (const [muscleId, meshes] of this.muscleMeshes.entries()) {
      const def = MUSCLE_BY_ID[muscleId]
      const isActive = muscleId === this.activeMuscleId
      const shouldGhost =
        !isActive &&
        ((ghostContextual && overlyingIds.has(muscleId)) ||
          (ghostAllSuperficial && !def?.deep))

      for (const mesh of meshes) {
        if (isActive) {
          mesh.material = this.materials.muscleHighlight
          mesh.renderOrder = 2
        } else if (shouldGhost) {
          mesh.material = this.materials.muscleGhost
          mesh.renderOrder = 1
          this.ghostedMeshes.add(mesh)
        } else {
          mesh.material = this.materials.muscleDefault
          mesh.renderOrder = 0
        }
      }
    }

    // Ghost non-gym minor muscles during full or contextual deep X-ray so deep
    // targets (erector spinae, subscapularis, coracobrachialis) are clearly unobstructed
    const ghostMinor = ghostAllSuperficial || ghostContextual
    for (const mesh of this.minorMuscleMeshes) {
      if (ghostMinor) {
        mesh.material = this.materials.muscleGhost
        mesh.renderOrder = 1
        this.ghostedMeshes.add(mesh)
      } else {
        mesh.material = this.materials.muscleMinor
        mesh.renderOrder = 0
      }
    }
  }

  private computeMuscleFocusFrame(muscle: MuscleDefinition): {
    target: THREE.Vector3
    position: THREE.Vector3
  } {
    const meshes = this.muscleMeshes.get(muscle.id) ?? []
    if (meshes.length === 0) {
      return {
        target: FULL_BODY_TARGET.clone(),
        position: FULL_BODY_POS.clone(),
      }
    }

    const fullBox = new THREE.Box3()
    for (const mesh of meshes) {
      fullBox.expandByObject(mesh)
    }
    const fullSize = new THREE.Vector3()
    fullBox.getSize(fullSize)

    // For laterally separated limb muscles (biceps, forearms, lateral delts, side glutes),
    // frame the +X side cluster so the muscle sits dead-center on narrow mobile portrait screens
    // while both bilateral sides remain brightly highlighted.
    const isLateralView =
      muscle.cameraView.azimuthDeg >= 30 && muscle.cameraView.azimuthDeg <= 155
    let focusBox = fullBox

    if (isLateralView && fullSize.x > 0.24 && meshes.length >= 2) {
      const positiveSideMeshes = meshes.filter((mesh) => {
        const b = new THREE.Box3().setFromObject(mesh)
        const c = new THREE.Vector3()
        b.getCenter(c)
        return c.x >= 0
      })
      if (
        positiveSideMeshes.length > 0 &&
        positiveSideMeshes.length < meshes.length
      ) {
        const sideBox = new THREE.Box3()
        for (const m of positiveSideMeshes) {
          sideBox.expandByObject(m)
        }
        focusBox = sideBox
      }
    }

    const target = new THREE.Vector3()
    const size = new THREE.Vector3()
    focusBox.getCenter(target)
    focusBox.getSize(size)

    const sphereRadius = Math.max(size.length() * 0.5, 0.11)
    const fovRad = THREE.MathUtils.degToRad(this.camera.fov)
    const aspect = Math.max(this.camera.aspect, 0.45)

    const hFov = 2 * Math.atan(Math.tan(fovRad / 2) * aspect)
    const limitingFov = Math.min(fovRad, hFov)
    const baseDistance = (sphereRadius / Math.sin(limitingFov / 2)) * 1.18
    const distance = THREE.MathUtils.clamp(
      baseDistance * (muscle.cameraView.distanceScale ?? 1),
      0.52,
      1.75,
    )

    const az = THREE.MathUtils.degToRad(muscle.cameraView.azimuthDeg)
    const el = THREE.MathUtils.degToRad(muscle.cameraView.elevationDeg)

    const offset = new THREE.Vector3(
      Math.sin(az) * Math.cos(el) * distance,
      Math.sin(el) * distance,
      Math.cos(az) * Math.cos(el) * distance,
    )

    return {
      target,
      position: target.clone().add(offset),
    }
  }

  private focusMuscle(muscleId: string): void {
    const muscle = MUSCLE_BY_ID[muscleId]
    if (!muscle) return
    const { target, position } = this.computeMuscleFocusFrame(muscle)
    this.animateCameraTo(position, target, 480)
  }

  private animateCameraTo(
    toPos: THREE.Vector3,
    toTarget: THREE.Vector3,
    durationMs: number,
  ): void {
    if (!this.controls) return
    this.cameraAnim = {
      startTime: performance.now(),
      durationMs,
      fromPos: this.camera.position.clone(),
      toPos: toPos.clone(),
      fromTarget: this.controls.target.clone(),
      toTarget: toTarget.clone(),
    }
    this.needsRender = true
  }

  private startLoop(): void {
    if (!this.renderer) return
    this.needsRender = true
    this.renderer.setAnimationLoop(() => {
      if (this.disposed || this.isHidden || !this.renderer || !this.controls) {
        return
      }

      if (this.cameraAnim) {
        const elapsed = performance.now() - this.cameraAnim.startTime
        const t = Math.min(1, elapsed / this.cameraAnim.durationMs)
        const eased = 1 - Math.pow(1 - t, 3)

        this.isApplyingAnim = true
        this.camera.position.lerpVectors(
          this.cameraAnim.fromPos,
          this.cameraAnim.toPos,
          eased,
        )
        this.controls.target.lerpVectors(
          this.cameraAnim.fromTarget,
          this.cameraAnim.toTarget,
          eased,
        )
        this.camera.lookAt(this.controls.target)

        if (t >= 1) {
          const prevDamping = this.controls.enableDamping
          this.controls.enableDamping = false
          this.controls.update()
          this.controls.enableDamping = prevDamping
          this.cameraAnim = null
        }
        this.isApplyingAnim = false
        this.needsRender = true
      } else {
        this.prevCamPos.copy(this.camera.position)
        this.prevTarget.copy(this.controls.target)
        this.controls.update()
        if (
          this.userDragging ||
          this.camera.position.distanceToSquared(this.prevCamPos) > 1e-10 ||
          this.controls.target.distanceToSquared(this.prevTarget) > 1e-10
        ) {
          this.needsRender = true
        }
      }

      if (this.needsRender) {
        this.renderer.render(this.scene, this.camera)
        this.needsRender = false
      }
    })
  }

  private handleControlsStart = (): void => {
    this.cameraAnim = null
    this.userDragging = true
    this.needsRender = true
  }

  private handleControlsEnd = (): void => {
    this.userDragging = false
    this.needsRender = true
  }

  private handleControlsChange = (): void => {
    this.needsRender = true
    if (this.userDragging && !this.isApplyingAnim) {
      this.callbacks.onUserOrbit?.()
    }
  }

  private handlePointerDown = (e: PointerEvent): void => {
    this.activePointers.add(e.pointerId)
    if (this.activePointers.size > 1) {
      // Multi-touch pinch/pan — cancel any tap detection
      this.pointerDownPos = null
      return
    }
    if (!this.interactive || !e.isPrimary) return
    this.pointerDownPos = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      time: performance.now(),
      pointerType: e.pointerType,
    }
  }

  private handlePointerCancel = (e: PointerEvent): void => {
    this.activePointers.delete(e.pointerId)
    this.pointerDownPos = null
  }

  private handlePointerUp = (e: PointerEvent): void => {
    this.activePointers.delete(e.pointerId)
    if (
      !this.interactive ||
      !this.pointerDownPos ||
      this.pointerDownPos.id !== e.pointerId ||
      !this.renderer
    ) {
      this.pointerDownPos = null
      return
    }

    const dx = e.clientX - this.pointerDownPos.x
    const dy = e.clientY - this.pointerDownPos.y
    const dt = performance.now() - this.pointerDownPos.time
    const maxSlop = this.pointerDownPos.pointerType === 'touch' ? 12 : 8
    this.pointerDownPos = null

    if (Math.hypot(dx, dy) > maxSlop || dt > 360) return

    const rect = this.renderer.domElement.getBoundingClientRect()
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1

    this.raycaster.setFromCamera(this.pointerNdc, this.camera)

    // Intersect all visible non-ghosted opaque meshes (including bones & minor muscles)
    // so taps on visible bones don't shoot through to muscles on the back of the body.
    const candidates: THREE.Mesh[] = []
    for (const m of this.allGymMeshes) {
      if (m.visible && !this.ghostedMeshes.has(m)) candidates.push(m)
    }
    for (const m of this.boneMeshes) {
      if (m.visible) candidates.push(m)
    }
    for (const m of this.minorMuscleMeshes) {
      if (m.visible && !this.ghostedMeshes.has(m)) candidates.push(m)
    }

    const hits = this.raycaster.intersectObjects(candidates, false)
    if (hits.length > 0) {
      const hitMesh = hits[0].object as THREE.Mesh
      const muscleId = this.meshToMuscleId.get(hitMesh)
      if (muscleId) {
        this.callbacks.onMuscleTap?.(muscleId)
      }
    }
  }

  private handleResize = (): void => {
    if (!this.renderer || this.disposed) return
    const width = Math.max(this.container.clientWidth, 1)
    const height = Math.max(this.container.clientHeight, 1)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(width, height, false)
    if (this.modelLoaded) {
      this.renderer.render(this.scene, this.camera)
    }
  }

  private handleVisibility = (): void => {
    this.isHidden = document.hidden
  }

  dispose(): void {
    this.disposed = true
    document.removeEventListener('visibilitychange', this.handleVisibility)
    this.resizeObserver?.disconnect()

    if (this.controls) {
      this.controls.removeEventListener('start', this.handleControlsStart)
      this.controls.removeEventListener('end', this.handleControlsEnd)
      this.controls.removeEventListener('change', this.handleControlsChange)
      this.controls.dispose()
      this.controls = null
    }

    if (this.renderer) {
      const canvas = this.renderer.domElement
      canvas.removeEventListener('pointerdown', this.handlePointerDown)
      canvas.removeEventListener('pointerup', this.handlePointerUp)
      canvas.removeEventListener('pointercancel', this.handlePointerCancel)
      this.renderer.setAnimationLoop(null)
      this.renderer.dispose()
      canvas.remove()
      this.renderer = null
    }

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose()
      }
    })

    this.materials.bone.dispose()
    this.materials.muscleDefault.dispose()
    this.materials.muscleMinor.dispose()
    this.materials.muscleHighlight.dispose()
    this.materials.muscleGhost.dispose()
  }
}
