// The ONLY place that touches the token in the browser (localStorage).
// Everything else asks this file, so moving it later (e.g. to a cookie) is a one-file change.
const KEY = 'booknest_token'

export const getToken = (): string | null => localStorage.getItem(KEY)
export const setToken = (token: string) => localStorage.setItem(KEY, token)
export const clearToken = () => localStorage.removeItem(KEY)
