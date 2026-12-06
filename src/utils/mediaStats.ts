import dayjs from 'dayjs'
import type { MediaItem, MediaType } from '@/types/media'
import { MEDIA_TYPES } from '@/types/media'
import { getCompletionDate } from '@/utils/mediaStatus'

export type StatsPeriod = 'month' | 'year'

export interface TypeCount {
  type: MediaType
  label: string
  count: number
}

export interface PeriodStat {
  key: string
  label: string
  total: number
  byType: TypeCount[]
  works: CompletedWork[]
}

interface CompletedWork {
  id?: string
  name: string
  date: string
}

export interface StatsSummary {
  totalFinished: number
  missingCompletionDate: number
  thisMonth: number
  thisYear: number
  watching: number
  want: number
}

function emptyByType(): Record<MediaType, number> {
  return { anime: 0, tv: 0, movie: 0, comic: 0, book: 0 }
}

export function groupFinishedByPeriod(items: MediaItem[], period: StatsPeriod): PeriodStat[] {
  const map = new Map<string, { byType: Record<MediaType, number>; works: CompletedWork[] }>()

  for (const item of items) {
    const date = getCompletionDate(item)
    if (!date) continue
    const key = date.slice(0, period === 'month' ? 7 : 4)

    if (!map.has(key)) {
      map.set(key, { byType: emptyByType(), works: [] })
    }
    const entry = map.get(key)!
    entry.byType[item.type]++
    entry.works.push({ id: item.id, name: item.name, date })
  }

  const results: PeriodStat[] = []
  for (const [key, data] of map) {
    const label = period === 'month' ? dayjs(`${key}-01`).format('YYYY年M月') : `${key}年`
    const byType = MEDIA_TYPES.map((t) => ({
      type: t.value,
      label: t.label,
      count: data.byType[t.value],
    })).filter((x) => x.count > 0)
    const works = data.works.sort((a, b) => b.date.localeCompare(a.date))
    results.push({ key, label, total: works.length, byType, works })
  }

  return results.sort((a, b) => b.key.localeCompare(a.key))
}

export function getRecentMonthStats(monthStats: PeriodStat[], now = dayjs()): PeriodStat[] {
  const statsByMonth = new Map(monthStats.map((stat) => [stat.key, stat]))
  const currentMonth = now.startOf('month')

  return Array.from({ length: 6 }, (_, index) => {
    const month = currentMonth.subtract(5 - index, 'month')
    const key = month.format('YYYY-MM')
    return (
      statsByMonth.get(key) ?? {
        key,
        label: month.format('YYYY年M月'),
        total: 0,
        byType: [],
        works: [],
      }
    )
  })
}

export function getStatsSummary(items: MediaItem[]): StatsSummary {
  const now = dayjs()
  const monthKey = now.format('YYYY-MM')
  const yearKey = now.format('YYYY')

  let totalFinished = 0
  let missingCompletionDate = 0
  let thisMonth = 0
  let thisYear = 0
  let watching = 0
  let want = 0

  for (const item of items) {
    if (item.status === 'want') want++
    else if (item.status === 'watching') watching++
    else if (item.status === 'finished') {
      totalFinished++
      const date = getCompletionDate(item)
      if (date) {
        if (date.startsWith(monthKey)) thisMonth++
        if (date.startsWith(yearKey)) thisYear++
      } else {
        missingCompletionDate++
      }
    }
  }

  return { totalFinished, missingCompletionDate, thisMonth, thisYear, watching, want }
}

export function getMaxPeriodTotal(stats: PeriodStat[]): number {
  if (!stats.length) return 1
  return Math.max(...stats.map((s) => s.total), 1)
}
