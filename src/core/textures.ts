type Disposable = { destroy(): void }

// Keep only the maps the camera needs soon. Holding every 4K map would exhaust GPU memory.
export function textureCache<T extends Disposable>(
  load: (file: string) => Promise<T | undefined>,
  fail: (error: unknown) => void,
) {
  const maps = new Map<string, T>()
  const loading = new Set<string>()
  let wanted = new Set<string>()
  return {
    keep(files: Iterable<string>) {
      wanted = new Set(files)
      for (const [file, map] of maps) {
        if (!wanted.has(file)) {
          map.destroy()
          maps.delete(file)
        }
      }
      for (const file of wanted) {
        if (maps.has(file) || loading.has(file)) continue
        loading.add(file)
        load(file)
          .then((map) => {
            loading.delete(file)
            if (!map) return
            if (wanted.has(file)) maps.set(file, map)
            else map.destroy()
          })
          .catch((error) => {
            loading.delete(file)
            if (wanted.has(file)) fail(error)
          })
      }
    },
    get: (file: string) => maps.get(file),
  }
}
