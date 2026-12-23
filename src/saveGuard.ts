type Resource = 'bill' | 'rule'

// Reserve the entire batch before any async work, including a React render.
export function createSaveGuard() {
  const locked = new Set<string>()

  function acquire(resource: Resource, ids: string[]) {
    const keys = ids.map((id) => resource + ':' + id)
    if (keys.some((key) => locked.has(key))) return
    for (const key of keys) locked.add(key)

    return () => {
      for (const key of keys) locked.delete(key)
    }
  }

  return { acquire }
}

export type SaveGuard = ReturnType<typeof createSaveGuard>
