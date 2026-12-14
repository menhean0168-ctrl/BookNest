import { getToken } from './token'

const BASE_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

// Called when the API says 401 for a request that carried a token (expired or invalid).
let onSessionExpired: () => void = () => {}
export const setSessionExpiredHandler = (fn: () => void) => {
  onSessionExpired = fn
}

export async function http<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken()
  let res: Response
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    })
  } catch {
    throw new Error(`Cannot reach the server. Is the backend running at ${BASE_URL}?`)
  }
  if (!res.ok) {
    // The API always answers { statusCode, error, message: string[] }
    const body = await res.json().catch(() => null)
    const message = Array.isArray(body?.message)
      ? body.message.join(', ')
      : `Request failed (${res.status})`
    if (res.status === 401 && token) onSessionExpired()
    throw new ApiError(res.status, message)
  }
  return (res.status === 204 ? undefined : await res.json()) as T
}
