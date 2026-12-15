import { http } from './http'
import type { AuthResponse, User } from '@/types'

export const login = (email: string, password: string) =>
  http<AuthResponse>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) })

export const register = (name: string, email: string, password: string) =>
  http<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
  })

export const getMe = () => http<User>('/auth/me')
