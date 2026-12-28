import type { Category, Deck, DeckSummary } from '../shared/schema';

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: unknown) {
    super(message);
  }
}

async function req<T>(url: string, init?: RequestInit): Promise<{ data: T; etag: string | null }> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    throw new ApiError(0, 'offline', "Can't reach the server. Are you offline?");
  }
  if (res.status === 204) return { data: undefined as T, etag: null };
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const e = body?.error ?? {};
    throw new ApiError(res.status, e.code ?? 'error', e.message ?? res.statusText, e.details);
  }
  return { data: body as T, etag: res.headers.get('ETag') };
}

const json = (method: string, body: unknown, headers: Record<string, string> = {}): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json', ...headers },
  body: JSON.stringify(body),
});

export const api = {
  list: () => req<DeckSummary[]>('/api/decks').then((r) => r.data),
  get: (id: string) => req<Deck>(`/api/decks/${id}`).then((r) => r.data),
  create: (title: string, category?: Category) => req<Deck>('/api/decks', json('POST', { title, category })).then((r) => r.data),
  save: (deck: Deck, force = false) =>
    req<Deck>(`/api/decks/${deck.id}${force ? '?force=1' : ''}`, json('PUT', deck, { 'If-Match': `"${deck.modifiedAt}"` })).then((r) => r.data),
  remove: (id: string) => req<void>(`/api/decks/${id}`, { method: 'DELETE' }),
  duplicate: (id: string) => req<Deck>(`/api/decks/${id}/duplicate`, { method: 'POST' }).then((r) => r.data),
  assets: (id: string) => req<string[]>(`/api/decks/${id}/assets`).then((r) => r.data),
  upload: (id: string, file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return req<{ src: string }>(`/api/decks/${id}/assets`, { method: 'POST', body: fd }).then((r) => r.data.src);
  },
  deleteAsset: (id: string, name: string) => req<void>(`/api/decks/${id}/assets/${encodeURIComponent(name)}`, { method: 'DELETE' }),
};

export const mediaUrl = (deckId: string, src: string) => `/media/${deckId}/${src.split('/').map(encodeURIComponent).join('/')}`;
