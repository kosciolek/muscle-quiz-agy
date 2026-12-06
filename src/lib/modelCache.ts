const MODEL_CACHE_PREFIX = 'muscle-quiz-models-'
const MODEL_CACHE_NAME = `${MODEL_CACHE_PREFIX}v3`

export interface CachedModelResult {
  buffer: ArrayBuffer
  fromCache: boolean
  byteLength: number
}

export interface LoadProgress {
  loaded: number
  total: number
  percent: number
  fromCache: boolean
}

async function cleanupOldModelCaches(): Promise<void> {
  if (!('caches' in window)) return
  try {
    const keys = await caches.keys()
    await Promise.all(
      keys
        .filter((k) => k.startsWith(MODEL_CACHE_PREFIX) && k !== MODEL_CACHE_NAME)
        .map((k) => caches.delete(k)),
    )
  } catch {
    // Ignore cleanup errors
  }
}

/**
 * Fetches the 3D GLB model once and persists it in browser Cache Storage
 * so subsequent page reloads load instantaneously without network transfer.
 */
export async function fetchCachedModelBuffer(
  url: string,
  onProgress?: (progress: LoadProgress) => void,
): Promise<CachedModelResult> {
  const resolvedUrl = new URL(url, window.location.href).href

  if ('caches' in window) {
    try {
      const cache = await caches.open(MODEL_CACHE_NAME)
      const cachedResponse = await cache.match(resolvedUrl)
      if (cachedResponse && cachedResponse.ok) {
        const buffer = await cachedResponse.arrayBuffer()
        if (buffer.byteLength > 0) {
          onProgress?.({ loaded: 1, total: 1, percent: 100, fromCache: true })
          return { buffer, fromCache: true, byteLength: buffer.byteLength }
        }
        // Corrupt/empty cached entry — remove and re-fetch
        await cache.delete(resolvedUrl)
      }
    } catch {
      // Cache Storage unavailable (e.g., private browsing restriction)
    }
  }

  const response = await fetch(resolvedUrl)
  if (!response.ok) {
    throw new Error(`Failed to fetch 3D model (${response.status})`)
  }

  const contentLengthHeader = response.headers.get('content-length')
  const total = contentLengthHeader ? Number(contentLengthHeader) : 0

  let buffer: ArrayBuffer
  if (response.body && total > 0 && onProgress) {
    const reader = response.body.getReader()
    const chunks: Uint8Array[] = []
    let loaded = 0

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (value) {
        chunks.push(value)
        loaded += value.byteLength
        onProgress({
          loaded,
          total,
          percent: Math.min(99, Math.round((loaded / total) * 100)),
          fromCache: false,
        })
      }
    }

    const merged = new Uint8Array(loaded)
    let offset = 0
    for (const chunk of chunks) {
      merged.set(chunk, offset)
      offset += chunk.byteLength
    }
    chunks.length = 0
    buffer = merged.buffer
    onProgress({ loaded, total, percent: 100, fromCache: false })
  } else {
    buffer = await response.arrayBuffer()
    onProgress?.({
      loaded: buffer.byteLength,
      total: buffer.byteLength,
      percent: 100,
      fromCache: false,
    })
  }

  if ('caches' in window && buffer.byteLength > 0) {
    try {
      const cache = await caches.open(MODEL_CACHE_NAME)
      await cache.put(
        resolvedUrl,
        new Response(buffer, {
          status: 200,
          headers: {
            'Content-Type': 'model/gltf-binary',
            'Content-Length': String(buffer.byteLength),
          },
        }),
      )
      void cleanupOldModelCaches()
    } catch {
      // Ignore cache write errors (quota / private mode)
    }
  }

  return { buffer, fromCache: false, byteLength: buffer.byteLength }
}
