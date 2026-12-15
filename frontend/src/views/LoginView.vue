<script setup lang="ts">
import { reactive, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const form = reactive({ email: '', password: '' })
const errors = ref<{ email?: string; password?: string }>({})
const formError = ref('')
const submitting = ref(false)

function validate(): boolean {
  errors.value = {}
  if (!/^\S+@\S+\.\S+$/.test(form.email)) errors.value.email = 'Enter a valid email'
  if (!form.password) errors.value.password = 'Enter your password'
  return Object.keys(errors.value).length === 0
}

async function onSubmit() {
  formError.value = ''
  if (!validate()) return
  submitting.value = true
  try {
    await auth.login(form.email, form.password)
    // only follow redirects inside the app
    const r = route.query.redirect
    await router.push(typeof r === 'string' && r.startsWith('/') && !r.startsWith('//') ? r : '/')
  } catch (e) {
    formError.value = e instanceof Error ? e.message : 'Something went wrong'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <h1>Log in</h1>
  <form novalidate @submit.prevent="onSubmit">
    <label>
      Email
      <input v-model="form.email" type="email" />
      <span v-if="errors.email" class="error">{{ errors.email }}</span>
    </label>
    <label>
      Password
      <input v-model="form.password" type="password" />
      <span v-if="errors.password" class="error">{{ errors.password }}</span>
    </label>
    <p v-if="formError" class="error">{{ formError }}</p>
    <button type="submit" :disabled="submitting">Log in</button>
  </form>
  <p>No account? <RouterLink to="/register">Register</RouterLink></p>
</template>

<style scoped>
form {
  display: grid;
  gap: 0.75rem;
  max-width: 24rem;
}
label {
  display: grid;
  gap: 0.25rem;
}
.error {
  color: #c00;
  font-size: 0.85rem;
}
</style>
