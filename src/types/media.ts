export type MediaType = 'anime' | 'tv' | 'movie' | 'comic' | 'book'
export type MediaStatus = 'want' | 'watching' | 'finished'

export const TV_REGIONS = [
  { value: 'jp', label: '日剧' },
  { value: 'uk', label: '英剧' },
  { value: 'us', label: '美剧' },
  { value: 'kr', label: '韩剧' },
  { value: 'other', label: '其他' },
] as const

export type TvRegion = (typeof TV_REGIONS)[number]['value']

export interface MediaItem {
  id?: string
  name: string
  type: MediaType
  author?: string
  tvRegion?: TvRegion
  season?: number
  status: MediaStatus
  total: number
  done: number
  color: string
  startDate: string | null
  date: string | null
  order?: number
}

export const MEDIA_TYPE_LABELS: Record<MediaType, string> = {
  anime: '动',
  tv: '剧',
  movie: '影',
  comic: '漫',
  book: '书',
}

export const MEDIA_STATUS_LABELS: Record<MediaStatus, string> = {
  want: '想看',
  watching: '在看',
  finished: '看过',
}

export const MEDIA_TYPES: { value: MediaType; label: string }[] = [
  { value: 'anime', label: '动画' },
  { value: 'tv', label: '剧集' },
  { value: 'movie', label: '电影' },
  { value: 'comic', label: '漫画' },
  { value: 'book', label: '图书' },
]

export const MEDIA_STATUSES: { value: MediaStatus; label: string }[] = [
  { value: 'want', label: '想看' },
  { value: 'watching', label: '在看' },
  { value: 'finished', label: '看过' },
]

export function getTvRegionLabel(item: Pick<MediaItem, 'type' | 'tvRegion'>): string | undefined {
  return item.type === 'tv'
    ? TV_REGIONS.find((region) => region.value === item.tvRegion)?.label
    : undefined
}

export function supportsSeason(type: MediaType): boolean {
  return type === 'tv' || type === 'anime'
}

export function normalizeSeason(type: MediaType, season: unknown): number | undefined {
  if (
    supportsSeason(type) &&
    typeof season === 'number' &&
    Number.isSafeInteger(season) &&
    season > 0
  ) {
    return season
  }
  return undefined
}

export function withoutSeasonSuffix(name: string, season: number): string {
  const part = /\s*([前后後上下](?:篇|半)|\bPart\.?\s*[0-9]+)\s*$/i.exec(name)
  const nameWithoutPart = part ? name.slice(0, part.index) : name
  const suffix =
    /\s*(?:第\s*([0-9一二两三四五六七八九十]+)\s*(?:季|期|シーズン)|\bSeason\s*([0-9]+))\s*$/i.exec(
      nameWithoutPart,
    )
  if (!suffix) return name

  const ordinal = suffix[1] ?? suffix[2] ?? ''
  let suffixSeason = Number(ordinal)
  if (Number.isNaN(suffixSeason)) {
    if (
      !/^(?:[一二两三四五六七八九]|[一二两三四五六七八九]?十[一二两三四五六七八九]?)$/.test(ordinal)
    ) {
      return name
    }
    const digits = '〇一二三四五六七八九'
    const [tens = '', ones] = ordinal.replace(/两/g, '二').split('十')
    suffixSeason =
      ones === undefined
        ? digits.indexOf(tens)
        : (tens ? digits.indexOf(tens) : 1) * 10 + (ones ? digits.indexOf(ones) : 0)
  }
  if (suffixSeason !== season) return name
  const title = nameWithoutPart.slice(0, suffix.index).trimEnd()
  return title ? [title, part?.[1]].filter(Boolean).join(' ') : name
}

export function supportsAuthor(type: MediaType): boolean {
  return type === 'book' || type === 'comic'
}

export function normalizeAuthor(type: MediaType, author: unknown): string | undefined {
  return supportsAuthor(type) && typeof author === 'string' ? author.trim() || undefined : undefined
}

export function isWholeUnitType(type: MediaType): boolean {
  return type === 'movie' || type === 'book'
}

export function getMediaProgressStatus(done: number, total: number): 'watching' | 'finished' {
  return total > 0 && done >= total ? 'finished' : 'watching'
}

export function getTotalLabel(type: MediaType): string {
  if (type === 'comic') return '总话数'
  if (type === 'tv' || type === 'anime') return '总集数'
  if (type === 'book') return '整本'
  return '整部'
}

export function getDoneLabel(type: MediaType): string {
  if (type === 'comic') return '当前话数'
  if (type === 'tv' || type === 'anime') return '当前集数'
  if (type === 'book') return '已读完'
  return '已观看'
}

export function getProgressUnit(type: MediaType): string {
  if (type === 'comic') return '话'
  if (type === 'tv' || type === 'anime') return '集'
  return ''
}

export function getFinishedText(type: MediaType): string {
  if (type === 'book') return '已读完'
  if (type === 'movie') return '已观看'
  return ''
}

export function defaultTotal(type: MediaType): number {
  if (type === 'comic') return 200
  if (type === 'tv') return 12
  if (type === 'anime') return 12
  return 1
}

const VALID_TYPES: MediaType[] = ['anime', 'tv', 'movie', 'comic', 'book']

function normalizeType(raw: unknown): MediaType {
  if (VALID_TYPES.includes(raw as MediaType)) return raw as MediaType
  return 'anime'
}

export function migrateLegacyItem(item: Record<string, unknown>): MediaItem {
  const type = normalizeType(item.type)
  const name = String(item.name ?? '')
  const author = normalizeAuthor(type, item.author)
  const season = normalizeSeason(type, item.season)
  const tvRegion =
    type === 'tv'
      ? (TV_REGIONS.find((region) => region.value === item.tvRegion)?.value ?? 'other')
      : undefined
  const done = Number(item.done ?? 0)
  const total = Number(item.total ?? 10)
  let status: MediaStatus = 'want'

  if (item.status === 'want' || item.status === 'finished') {
    status = item.status
  } else if (item.status === 'watching' || done > 0) {
    status = getMediaProgressStatus(done, total)
  }

  return {
    id: item.id as string | undefined,
    name: season ? withoutSeasonSuffix(name, season) : name,
    type,
    ...(author ? { author } : {}),
    ...(tvRegion ? { tvRegion } : {}),
    ...(season ? { season } : {}),
    status,
    total,
    done,
    color: String(item.color ?? '#007aff'),
    startDate: (item.startDate as string | null) ?? null,
    date: (item.date as string | null) ?? null,
    order: Number(item.order ?? 0),
  }
}
