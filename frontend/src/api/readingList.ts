import { http } from './http'
import type { ReadingListItem } from '@/types'

// The API returns the logged-in user's own list.
export const getReadingList = () => http<ReadingListItem[]>('/reading-list')
