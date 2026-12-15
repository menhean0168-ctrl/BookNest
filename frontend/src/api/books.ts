import { http } from './http'
import type { Book, BookStatus, BookSuggestion } from '@/types'

export const getBooks = (status?: BookStatus) =>
  http<Book[]>(status ? `/books?status=${status}` : '/books')

export const getBook = (id: number) => http<Book>(`/books/${id}`)

// Who suggested it and the "pending" status are set by the API, from the login token.
export const createSuggestion = (s: BookSuggestion) =>
  http<Book>('/books', { method: 'POST', body: JSON.stringify(s) })

export const updateBookStatus = (id: number, status: BookStatus) =>
  http<Book>(`/books/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) })
