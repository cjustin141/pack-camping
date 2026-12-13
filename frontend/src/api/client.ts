async function requestJson<T>(path: string, options: RequestInit): Promise<T> {
  const headers = new Headers(options.headers)
  headers.set('Accept', 'application/json')

  const response = await fetch(path, {
    ...options,
    headers,
  })

  if (!response.ok) {
    throw new Error(`${options.method} ${path} failed with HTTP ${response.status}`)
  }

  return response.json()
}

export function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  return requestJson<T>(path, { method: 'GET', signal })
}

export function postJson<T>(path: string, body: object): Promise<T> {
  return requestJson<T>(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}
