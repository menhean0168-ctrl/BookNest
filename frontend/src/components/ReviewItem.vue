<script setup lang="ts">
import type { Review } from '@/types'

defineProps<{ review: Review; canDelete: boolean }>()
const emit = defineEmits<{ delete: [id: number] }>()
</script>

<template>
  <li class="review">
    <strong>{{ review.userName }}</strong> — {{ '★'.repeat(review.rating) }}
    <p v-if="review.text">{{ review.text }}</p>
    <button v-if="canDelete" @click="emit('delete', review.id)">Delete</button>
  </li>
</template>
