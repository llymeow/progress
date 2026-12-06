import dayjs from 'dayjs'
import type { MediaItem, MediaStatus } from '@/types/media'
import { getMediaProgressStatus, isWholeUnitType } from '@/types/media'

export function getCompletionDate(item: MediaItem): string | null {
  if (item.status !== 'finished' || typeof item.date !== 'string') return null
  const date = item.date.trim()
  const parsed = dayjs(date)
  return parsed.isValid() && parsed.format('YYYY-MM-DD') === date ? date : null
}

export function applyMediaStatusChange(item: MediaItem, status: MediaStatus): MediaItem {
  const updated: MediaItem = { ...item, status }
  if (updated.type === 'movie') {
    updated.startDate = null
  }

  if (status === 'want') {
    updated.done = 0
    updated.date = null
  } else if (status === 'watching') {
    const isRestarting = item.status === 'finished'
    if (updated.type !== 'movie' && (!updated.startDate || isRestarting)) {
      updated.startDate = dayjs().format('YYYY-MM-DD')
    }
    if (isWholeUnitType(updated.type)) updated.total = 1
    if (isRestarting || isWholeUnitType(updated.type)) {
      updated.done = 0
    }
    updated.date = null
  } else if (status === 'finished') {
    updated.done = updated.total
    if (!updated.date && item.status !== 'finished') {
      updated.date = dayjs().format('YYYY-MM-DD')
    }
  }

  return updated
}

export function applyMediaProgress(item: MediaItem): MediaItem {
  if (item.status === 'want') return applyMediaStatusChange(item, 'want')
  if (getMediaProgressStatus(item.done, item.total) === 'finished') {
    return applyMediaStatusChange(item, 'finished')
  }
  return { ...item, status: 'watching', date: null }
}

export function getStatusActionLabel(from: MediaStatus, to: MediaStatus): string {
  if (to === 'watching') return from === 'finished' ? '重新开始看' : '开始看'
  if (to === 'finished') return '标为看过'
  return '移回想看'
}

export function getStatusActions(current: MediaStatus) {
  const targets: MediaStatus[] = ['want', 'watching', 'finished']
  return targets
    .filter((status) => status !== current)
    .map((status) => ({
      status,
      name: getStatusActionLabel(current, status),
    }))
}
