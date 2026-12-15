import { createRouter, createWebHistory } from 'vue-router'
import { setSessionExpiredHandler } from '@/api/http'
import { useAuthStore } from '@/stores/auth'
import BookListView from '../views/BookListView.vue'

declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean
    requiresAdmin?: boolean
    guestOnly?: boolean
  }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: BookListView },
    {
      path: '/books/:id',
      name: 'book-detail',
      component: () => import('../views/BookDetailView.vue'),
    },
    {
      path: '/suggest',
      name: 'suggest',
      component: () => import('../views/SuggestBookView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/admin/pending',
      name: 'admin-pending',
      component: () => import('../views/AdminPendingView.vue'),
      meta: { requiresAuth: true, requiresAdmin: true },
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/LoginView.vue'),
      meta: { guestOnly: true },
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('../views/RegisterView.vue'),
      meta: { guestOnly: true },
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('../views/NotFoundView.vue'),
    },
  ],
})

// These guards only decide what the UI shows. The real protection is the API (401 / 403).
router.beforeEach(async (to) => {
  const auth = useAuthStore()
  await auth.restore()
  if (to.meta.requiresAuth && !auth.isLoggedIn) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  if (to.meta.requiresAdmin && !auth.isAdmin) return { name: 'home' } // logged in, wrong role
  if (to.meta.guestOnly && auth.isLoggedIn) return { name: 'home' }
})

// A request with a token came back 401: the token expired. Drop the session, go to login.
setSessionExpiredHandler(() => {
  useAuthStore().logout()
  if (router.currentRoute.value.name !== 'login') {
    void router.push({ name: 'login', query: { redirect: router.currentRoute.value.fullPath } })
  }
})

export default router
