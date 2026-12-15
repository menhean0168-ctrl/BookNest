<script setup lang="ts">
import { reactive, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()

const form = reactive({ name: '', email: '', password: '' })
const errors = ref<{ name?: string; email?: string; password?: string }>({})
const formError = ref('')
const submitting = ref(false)

function validate(): boolean {
  errors.value = {}
  if (!form.name.trim()) errors.value.name = 'Name is required'
  if (!/^\S+@\S+\.\S+$/.test(form.email)) errors.value.email = 'Enter a valid email'
  if (form.password.length < 8) errors.value.password = 'Password must be at least 8 characters'
  return Object.keys(errors.value).length === 0
}

async function onSubmit() {
  formError.value = ''
  if (!validate()) return
  submitting.value = true
  try {
    await auth.register(form.name.trim(), form.email, form.password) // logs you in too
    await router.push('/')
  } catch (e) {
    formError.value = e instanceof Error ? e.message : 'Something went wrong'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <h1>Register</h1>
  <form novalidate @submit.prevent="onSubmit">
    <label>
      Name
      <input v-model="form.name" autocomplete="name" />
      <span v-if="errors.name" class="error">{{ errors.name }}</span>
    </label>
    <label>
      Email
      <input v-model="form.email" type="email" autocomplete="email" />
      <span v-if="errors.email" class="error">{{ errors.email }}</span>
    </label>
    <label>
      Password
      <input v-model="form.password" type="password" autocomplete="new-password" />
      <span v-if="errors.password" class="error">{{ errors.password }}</span>
    </label>
    <p v-if="formError" class="error">{{ formError }}</p>
    <button type="submit" :disabled="submitting">Create account</button>
  </form>
  <p>Already registered? <RouterLink to="/login">Log in</RouterLink></p>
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
