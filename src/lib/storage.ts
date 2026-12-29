/** Minimal IndexedDB store for one saved project, including the uploaded files. */
const open = () => new Promise<IDBDatabase>((resolve, reject) => {
  const req = indexedDB.open('launchpack', 1)
  req.onupgradeneeded = () => req.result.createObjectStore('kv')
  req.onsuccess = () => resolve(req.result)
  req.onerror = () => reject(req.error)
})

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction('kv', mode)
      const req = fn(tx.objectStore('kv'))
      tx.oncomplete = () => resolve(req.result)
      tx.onerror = tx.onabort = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}
export const loadProject = <T,>() => run<T | undefined>('readonly', s => s.get('project'))
export const saveProject = (value: unknown) => run('readwrite', s => s.put(value, 'project'))
