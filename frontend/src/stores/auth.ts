import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import * as authApi from '@/api/auth'
import { clearToken, getToken, setToken } from '@/api/token'
import type { AuthResponse, User } from '@/types'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const isLoggedIn = computed(() => user.value !== null)
  const isAdmin = computed(() => user.value?.role === 'admin')

  function startSession({ accessToken, user: u }: AuthResponse) {
    setToken(accessToken)
    user.value = u
  }

  async function login(email: string, password: string) {
    startSession(await authApi.login(email, password))
  }

  async function register(name: string, email: string, password: string) {
    startSession(await authApi.register(name, email, password))
  }

  // JWTs are stateless, so "log out" = forget the token here.
  function logout() {
    clearToken()
    user.value = null
  }

  // After a page refresh the token is still in the browser: ask the API who it belongs to.
  // Runs once, before the first route guard decides anything.
  let restoring: Promise<void> | null = null
  function restore() {
    restoring ??= (async () => {
      if (!getToken()) return
      try {
        user.value = await authApi.getMe()
      } catch {
        logout() // expired or invalid
      }
    })()
    return restoring
  }

  return { user, isLoggedIn, isAdmin, login, register, logout, restore }
})
