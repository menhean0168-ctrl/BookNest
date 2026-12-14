import { defineStore } from 'pinia'
import { ref } from 'vue'
import * as booksApi from '@/api/books'
import * as reviewsApi from '@/api/reviews'
import type { Book, Review } from '@/types'

export const useReviewsStore = defineStore('reviews', () => {
  const book = ref<Book | null>(null)
  const reviews = ref<Review[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function loadBook(id: number) {
    loading.value = true
    error.value = null
    book.value = null
    try {
      const [b, r] = await Promise.all([booksApi.getBook(id), reviewsApi.getReviewsForBook(id)])
      book.value = b
      reviews.value = r
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Something went wrong'
    } finally {
      loading.value = false
    }
  }

  async function removeReview(id: number) {
    error.value = null
    try {
      await reviewsApi.deleteReview(id)
      reviews.value = reviews.value.filter((r) => r.id !== id)
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Something went wrong'
    }
  }

  return { book, reviews, loading, error, loadBook, removeReview }
})
