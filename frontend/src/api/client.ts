async function request(path: string, options: RequestInit): Promise<Response> {
  const headers = new Headers(options.headers)
  headers.set('Accept', 'application/json')

  const response = await fetch(path, {
    ...options,
    headers,
  })

  if (!response.ok) {
    throw new Error(`${options.method} ${path} failed with HTTP ${response.status}`)
  }

  return response
}

export async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await request(path, { method: 'GET', signal })
  return response.json()
}

function sendJson(path: string, method: 'POST' | 'PUT', body: object): Promise<Response> {
  return request(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

export async function postJson<T>(path: string, body: object): Promise<T> {
  const response = await sendJson(path, 'POST', body)
  return response.json()
}

export async function putJson(path: string, body: object): Promise<void> {
  await sendJson(path, 'PUT', body)
}

export async function deleteResource(path: string): Promise<void> {
  await request(path, { method: 'DELETE' })
}
