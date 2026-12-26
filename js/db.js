// Saves everything on this device (IndexedDB). One record = one thing: a workout, the plan, a body check...
// Every change is written at once. "at" is the time of the change: it decides which copy is newer when devices sync.
const NAME = 'soft-power';
export const records = new Map();
export const hooks = { saved() {}, failed() {} };
let base = null;

const wait = request => new Promise((done, fail) => { request.onsuccess = () => done(request.result); request.onerror = () => fail(request.error); });
const finished = tx => new Promise((done, fail) => { tx.oncomplete = () => done(); tx.onabort = tx.onerror = () => fail(tx.error); });
const store = (name, mode = 'readonly') => {
  const tx = base.transaction(name, mode, { durability: 'strict' });
  return [tx.objectStore(name), tx];
};

export async function open() {
  try {
    const request = indexedDB.open(NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('records', { keyPath: 'id' });
      request.result.createObjectStore('photos', { keyPath: 'id' }); // photos stay on this device
      request.result.createObjectStore('meta');
    };
    base = await wait(request);
    base.onversionchange = () => base.close();
    for (const r of await wait(store('records')[0].getAll())) records.set(r.id, r);
  } catch (error) {
    console.error('The storage does not open:', error);
    hooks.failed(error);
  }
}

async function write(name, work) {
  if (!base) return hooks.failed(new Error('no storage'));
  try {
    const [box, tx] = store(name, 'readwrite');
    const end = finished(tx);
    work(box);
    await end;
  } catch (error) {
    console.error('Not saved:', error);
    hooks.failed(error);
  }
}

// ---------- records ----------
export const get = id => { const r = records.get(id); return r && !r.gone ? r.data : null; };
export const list = kind => [...records.values()].filter(r => r.kind === kind && !r.gone).map(r => r.data);

export function put(id, kind, data) {
  const record = { id, kind, at: Math.max(Date.now(), (records.get(id)?.at ?? 0) + 1), data, dirty: 1 };
  records.set(id, record);
  const saved = write('records', box => box.put(record));
  hooks.saved();
  return saved;
}
export function remove(id) {
  const old = records.get(id);
  if (!old) return;
  const record = { id, kind: old.kind, at: Math.max(Date.now(), old.at + 1), data: null, gone: true, dirty: 1 };
  records.set(id, record);
  hooks.saved();
  return write('records', box => box.put(record));
}
// Many records at once, exactly as they are (sync and backup)
export function putAll(list) {
  for (const r of list) records.set(r.id, r);
  return write('records', box => { for (const r of list) box.put(r); });
}

// ---------- small things that stay on this device ----------
export const readMeta = async key => (base ? wait(store('meta')[0].get(key)).catch(() => undefined) : undefined);
export const writeMeta = (key, value) => write('meta', box => (value === undefined ? box.delete(key) : box.put(value, key)));

// ---------- photos ----------
export const photos = async () => (base ? (await wait(store('photos')[0].getAll())).sort((a, b) => (a.date < b.date ? 1 : -1)) : []);
export const putPhoto = photo => write('photos', box => box.put(photo));
export const removePhoto = id => write('photos', box => box.delete(id));

export async function deleteAll() {
  records.clear();
  for (const name of ['records', 'photos', 'meta']) await write(name, box => box.clear());
}
