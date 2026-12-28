import { refreshSession } from '@netlify/identity';

/** Requests to the team database. Everyone can read; only signed-in coaches can change things. */
async function request(path: string, init?: RequestInit) {
  if (init?.method) await refreshSession(); // a tab left open may hold an expired sign-in
  const res = await fetch(path, init);
  if (!res.ok) {
    const problem = await res.json().catch(() => null);
    throw new Error(problem?.error ?? 'Something went wrong. Please try again.');
  }
  return res.status === 204 ? null : res.json();
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

const shortDay = (value: string) =>
  new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

const withDay = (item: any) => ({ ...item, date: shortDay(item.createdAt) });

export async function loadTeam() {
  const team = await request('/api/team');
  return { ...team, reels: team.reels.map(withDay), photos: team.photos.map(withDay) };
}

export type Collection = 'reels' | 'drills' | 'events' | 'announcements' | 'photos';

export const addItem = (collection: Collection, item: object) =>
  request(`/api/team/${collection}`, json('POST', item));

export const deleteItem = (collection: Collection, id: string) =>
  request(`/api/team/${collection}/${encodeURIComponent(id)}`, { method: 'DELETE' });

export const saveBanner = (bannerSrc: string) => request('/api/team/banner', json('PUT', { bannerSrc }));

/** Uploads a photo or video in parts and returns the address it can be viewed at. */
export async function uploadFile(file: Blob, onProgress?: (percent: number) => void): Promise<string> {
  const { url, partSize } = await request('/api/media', json('POST', { contentType: file.type, size: file.size }));
  const parts = Math.ceil(file.size / partSize);
  for (let part = 0; part < parts; part++) {
    onProgress?.(Math.round((part / parts) * 100));
    const body = file.slice(part * partSize, (part + 1) * partSize);
    await request(`${url}/${part}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/octet-stream' }, // without this the bytes can be read as text
      body,
    });
  }
  return url;
}

/** Shrinks a phone photo so it uploads and loads quickly. */
export async function shrinkPhoto(file: File, maxSide = 2000): Promise<Blob> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) throw new Error("That photo couldn't be opened. Try a JPG or PNG.");
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const paint = canvas.getContext('2d')!;
  paint.fillStyle = '#ffffff'; // JPEG has no transparency
  paint.fillRect(0, 0, canvas.width, canvas.height);
  paint.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.85));
  if (!blob) throw new Error("That photo couldn't be prepared for upload.");
  return blob;
}
