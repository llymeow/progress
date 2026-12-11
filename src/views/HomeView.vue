<template>
  <div class="home-view">
    <div class="page-header">
      <h1 v-show="!isSearchOpen" class="page-title">我的书影音</h1>
      <div
        v-show="isSearchOpen"
        id="home-search"
        class="search-bar"
        role="search"
        @keydown.esc.prevent="closeSearch"
      >
        <input
          ref="searchInput"
          v-model="searchQuery"
          class="search-input"
          type="search"
          aria-label="搜索全部作品"
          placeholder="搜索全部作品"
          enterkeyhint="search"
        />
        <button
          v-if="searchQuery"
          type="button"
          class="search-clear"
          aria-label="清除搜索"
          @click="clearSearch"
        >
          ×
        </button>
      </div>
      <button
        v-if="items.length || isSearchOpen"
        ref="searchToggle"
        class="search-toggle"
        type="button"
        :aria-label="isSearchOpen ? '关闭搜索' : '搜索作品'"
        :aria-expanded="isSearchOpen"
        aria-controls="home-search"
        @click="toggleSearch"
      >
        <span v-if="isSearchOpen">取消</span>
        <svg v-else width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="2" />
          <path d="M20 20l-4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
        </svg>
      </button>
      <button class="add-btn" type="button" aria-label="新增" @click="openDialog()">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
          <path
            d="M12 5v14M5 12h14"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
          />
        </svg>
      </button>
    </div>

    <div v-if="items.length === 0" class="empty-state">
      <div class="empty-icon">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none">
          <path
            d="M4 19.5A2.5 2.5 0 016.5 17H20"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
          />
          <path
            d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"
            stroke="currentColor"
            stroke-width="1.5"
          />
          <path d="M8 7h8M8 11h6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
        </svg>
      </div>
      <p class="empty-text">暂无记录</p>
      <p class="empty-hint">点击右上角 + 添加动画、剧集、电影、漫画或图书</p>
    </div>

    <template v-else>
      <div v-if="!isSearching" class="status-tabs">
        <button
          v-for="tab in statusTabs"
          :key="tab.value"
          type="button"
          class="status-tab"
          :class="{ active: activeStatus === tab.value }"
          @click="activeStatus = tab.value"
        >
          {{ tab.label }}
          <span v-if="statusCounts[tab.value]" class="tab-count">{{
            statusCounts[tab.value]
          }}</span>
        </button>
      </div>

      <div v-if="!isSearching" class="type-filters">
        <button
          v-for="chip in typeFilterChips"
          :key="chip.value"
          type="button"
          class="type-chip"
          :class="{ active: activeTypeFilter === chip.value }"
          :aria-pressed="activeTypeFilter === chip.value"
          @click="selectTypeFilter(chip.value)"
        >
          {{ chip.label }}
          <span v-if="chip.count" class="chip-count">{{ chip.count }}</span>
        </button>
      </div>

      <div
        v-if="!isSearching && activeTypeFilter === 'tv'"
        class="tv-region-filters"
        role="group"
        aria-label="剧集分类"
      >
        <button
          v-for="region in tvRegionFilters"
          :key="region.label"
          type="button"
          class="tv-region-chip"
          :aria-pressed="activeTvRegion === region.value"
          @click="activeTvRegion = region.value"
        >
          {{ region.label }}
        </button>
      </div>

      <div v-if="filteredItems.length === 0" class="empty-filter">
        <p class="empty-filter-text">
          {{ isSearching ? '未找到匹配的作品' : '当前分类下暂无记录' }}
        </p>
        <button v-if="isSearching" type="button" class="empty-filter-btn" @click="clearSearch">
          清除搜索
        </button>
        <button
          v-else-if="activeTypeFilter === 'tv' && activeTvRegion"
          type="button"
          class="empty-filter-btn"
          @click="activeTvRegion = undefined"
        >
          查看全部剧集
        </button>
        <button
          v-else-if="activeTypeFilter !== 'all'"
          type="button"
          class="empty-filter-btn"
          @click="selectTypeFilter('all')"
        >
          查看全部
        </button>
      </div>

      <template v-else>
        <nav v-if="pageCount > 1" class="media-pagination" aria-label="作品分页">
          <button type="button" :disabled="currentPage === 1" @click="goToPage(currentPage - 1)">
            上一页
          </button>
          <select
            :value="currentPage"
            aria-label="跳转到页码"
            @change="goToPage(Number(($event.target as HTMLSelectElement).value))"
          >
            <option v-for="page in pageCount" :key="page" :value="page">
              第 {{ page }} / {{ pageCount }} 页
            </option>
          </select>
          <button
            type="button"
            :disabled="currentPage === pageCount"
            @click="goToPage(currentPage + 1)"
          >
            下一页
          </button>
        </nav>
        <div class="media-list">
          <MediaCard
            v-for="item in pageItems"
            :key="item.id"
            :media="item"
            :show-status="isSearching"
            @edit="openDialog"
            @delete="deleteMediaById"
            @increment="incrementProgress"
            @status-change="changeMediaStatus"
          />
        </div>
      </template>
    </template>

    <MediaDialog
      v-model:modelValue="showDialog"
      :media="editingItem"
      :default-status="activeStatus"
      :default-type="activeTypeFilter === 'all' ? 'tv' : activeTypeFilter"
      :default-tv-region="!isSearching && activeTypeFilter === 'tv' ? activeTvRegion : undefined"
      @submit="saveMedia"
      @cancel="showDialog = false"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, onMounted, watch } from 'vue'
import { showToast } from 'vant'
import {
  fetchMediaItems,
  createMediaItem,
  updateMediaItem,
  deleteMediaItem,
} from '../db/mediaStore'
import MediaCard from '../components/MediaCard.vue'
import MediaDialog from '../components/MediaDialog.vue'
import type { MediaItem, MediaStatus, MediaType, TvRegion } from '@/types/media'
import { MEDIA_TYPES, MEDIA_STATUS_LABELS, TV_REGIONS } from '@/types/media'
import { sortItemsByStartDate } from '@/utils/mediaSort'
import { applyMediaProgress, applyMediaStatusChange } from '@/utils/mediaStatus'

type TypeFilter = MediaType | 'all'

const PAGE_SIZE = 15

const statusTabs = [
  { value: 'watching' as MediaStatus, label: '在看' },
  { value: 'want' as MediaStatus, label: '想看' },
  { value: 'finished' as MediaStatus, label: '看过' },
]
const tvRegionFilters = [{ value: undefined, label: '全部剧集' }, ...TV_REGIONS]

onMounted(async () => {
  const res = await fetchMediaItems()
  items.value = res.sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
})

const items = ref<MediaItem[]>([])
const activeStatus = ref<MediaStatus>('watching')
const activeTypeFilter = ref<TypeFilter>('all')
const activeTvRegion = ref<TvRegion>()
const isSearchOpen = ref(false)
const searchInput = ref<HTMLInputElement | null>(null)
const searchToggle = ref<HTMLButtonElement | null>(null)
const searchQuery = ref('')
const normalizedQuery = computed(() => searchQuery.value.trim().toLowerCase())
const isSearching = computed(() => normalizedQuery.value.length > 0)
const listPage = ref(1)
const searchPage = ref(1)
const showDialog = ref(false)
const editingItem = ref<MediaItem | null>(null)

const statusCounts = computed(() => {
  const counts: Record<MediaStatus, number> = { want: 0, watching: 0, finished: 0 }
  for (const item of items.value) {
    counts[item.status]++
  }
  return counts
})

const currentStatusItems = computed(() =>
  items.value
    .filter((t) => t.status === activeStatus.value)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
)

const filteredItems = computed(() => {
  if (isSearching.value) {
    return items.value.filter((item) => item.name.toLowerCase().includes(normalizedQuery.value))
  }
  const type = activeTypeFilter.value
  if (type === 'all') return currentStatusItems.value

  const tvRegion = type === 'tv' ? activeTvRegion.value : undefined
  return currentStatusItems.value.filter(
    (item) => item.type === type && (!tvRegion || item.tvRegion === tvRegion),
  )
})

const pageCount = computed(() => Math.max(1, Math.ceil(filteredItems.value.length / PAGE_SIZE)))
const currentPage = computed(() => (isSearching.value ? searchPage.value : listPage.value))
const pageItems = computed(() => {
  const start = (currentPage.value - 1) * PAGE_SIZE
  return filteredItems.value.slice(start, start + PAGE_SIZE)
})

watch([activeStatus, activeTypeFilter, activeTvRegion], () => {
  listPage.value = 1
})
watch(normalizedQuery, () => {
  searchPage.value = 1
})
watch([isSearching, pageCount], () => {
  if (currentPage.value > pageCount.value) setCurrentPage(pageCount.value)
})

const typeFilterChips = computed(() => {
  const statusItems = currentStatusItems.value
  const chips: { value: TypeFilter; label: string; count: number }[] = [
    { value: 'all', label: '全部', count: statusItems.length },
  ]
  for (const type of MEDIA_TYPES) {
    const count = statusItems.filter((item) => item.type === type.value).length
    chips.push({ value: type.value, label: type.label, count })
  }
  return chips
})

function selectTypeFilter(type: TypeFilter) {
  activeTypeFilter.value = type
  activeTvRegion.value = undefined
}

function setCurrentPage(page: number) {
  const pageRef = isSearching.value ? searchPage : listPage
  pageRef.value = page
}

function goToPage(page: number) {
  if (!Number.isInteger(page) || page < 1 || page > pageCount.value) return
  setCurrentPage(page)
  window.scrollTo(0, 0)
}

function clearSearch() {
  searchQuery.value = ''
  searchInput.value?.focus()
}

async function closeSearch() {
  searchQuery.value = ''
  isSearchOpen.value = false
  await nextTick()
  searchToggle.value?.focus()
}

async function toggleSearch() {
  if (isSearchOpen.value) {
    await closeSearch()
    return
  }
  isSearchOpen.value = true
  await nextTick()
  searchInput.value?.focus()
}

function openDialog(item?: MediaItem) {
  editingItem.value = item ?? null
  showDialog.value = true
}

async function applyDateSortAndSave() {
  const sorted = sortItemsByStartDate(items.value)
  items.value = sorted
  for (const item of sorted) {
    await updateMediaItem(item)
  }
}

let pendingWrite = Promise.resolve()

function queueWrite<Args extends unknown[]>(write: (...args: Args) => Promise<void>) {
  return (...args: Args) => {
    pendingWrite = pendingWrite
      .then(() => write(...args))
      .catch(() => {
        showToast('操作未完成，请重试')
      })
  }
}

const saveMedia = queueWrite(async (draft: MediaItem) => {
  const item = applyMediaProgress(draft)
  if (!item.name || !item.total) {
    showToast('请填写完整信息')
    return
  }

  const existing = item.id ? items.value.find((t) => t.id === item.id) : null
  const needsDateSort =
    !existing || existing.startDate !== item.startDate || existing.status !== item.status

  if (item.id) {
    const res = await updateMediaItem(item)
    const index = items.value.findIndex((t) => t.id === item.id)
    if (index !== -1) {
      items.value[index] = res
    }
    if (needsDateSort) {
      await applyDateSortAndSave()
    }
  } else {
    const res = await createMediaItem({
      ...item,
      order: items.value.length,
    })
    items.value.push(res)
    await applyDateSortAndSave()
    if (!isSearching.value) activeStatus.value = item.status
  }

  if (draft.status !== 'finished' && item.status === 'finished') {
    showToast('已看完，移至「看过」')
  }
})

const incrementProgress = queueWrite(async (requestedItem: MediaItem) => {
  const index = items.value.findIndex((item) => item.id === requestedItem.id)
  const item = items.value[index]
  if (!item || item.status === 'finished' || item.done >= item.total) return

  const isStarting = item.status === 'want'
  const updated: MediaItem = isStarting
    ? applyMediaStatusChange({ ...item, done: 0, startDate: null }, 'watching')
    : { ...item }

  if (!isStarting || updated.total > 1) {
    updated.done++
  }

  const res = await updateMediaItem(applyMediaProgress(updated))
  items.value[index] = res

  if (isStarting) {
    await applyDateSortAndSave()
    if (!isSearching.value) activeStatus.value = 'watching'
  }

  if (res.status === 'finished') {
    showToast('已看完，移至「看过」')
  }
})

const changeMediaStatus = queueWrite(async (requestedItem: MediaItem, status: MediaStatus) => {
  const index = items.value.findIndex((item) => item.id === requestedItem.id)
  const item = items.value[index]
  if (!item || item.status === status) return

  const updated = applyMediaStatusChange(item, status)
  const res = await updateMediaItem(updated)
  items.value[index] = res
  await applyDateSortAndSave()

  showToast(`已移至「${MEDIA_STATUS_LABELS[status]}」`)
})

const deleteMediaById = queueWrite(async (id: string) => {
  await deleteMediaItem(id)
  items.value = items.value.filter((t) => t.id !== id)
})
</script>

<style scoped>
.home-view {
  padding: 0 var(--page-gutter) var(--page-gutter);
}

.page-header {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  margin-bottom: var(--spacing-md);
}

.page-title {
  flex: 1;
  font-size: 28px;
  font-weight: 700;
  color: var(--color-text-primary);
  letter-spacing: -0.02em;
}

.search-toggle,
.add-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 44px;
  height: 44px;
  border: none;
  border-radius: 50%;
  cursor: pointer;
}

.search-toggle {
  padding: 0;
  background: transparent;
  color: var(--color-text-secondary);
  font-size: 14px;
}

.search-toggle[aria-expanded='true'] {
  color: var(--color-primary);
}

.add-btn {
  background: var(--color-primary);
  color: white;
  box-shadow: 0 4px 12px rgba(0, 122, 255, 0.3);
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease;
}

.add-btn:hover {
  transform: scale(1.05);
  box-shadow: 0 6px 16px rgba(0, 122, 255, 0.4);
}

.add-btn:active {
  transform: scale(0.95);
}

.search-bar {
  display: flex;
  flex: 1;
  min-width: 0;
  align-items: center;
  padding: 0 var(--spacing-sm);
  height: 40px;
  background: var(--color-background-card);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-card);
}

.search-input {
  flex: 1;
  min-width: 0;
  border: none;
  background: transparent;
  font-size: 16px;
  color: var(--color-text-primary);
  outline: none;
}

.search-input::placeholder {
  color: var(--color-text-tertiary);
}

.search-input::-webkit-search-cancel-button {
  display: none;
}

.search-clear {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  padding: 0;
  font-size: 18px;
  line-height: 1;
  color: var(--color-text-tertiary);
  background: var(--color-separator);
  border: none;
  border-radius: 50%;
  cursor: pointer;
}

.status-tabs {
  display: flex;
  gap: 4px;
  padding: 4px;
  margin-bottom: var(--spacing-sm);
  background: var(--color-background-card);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

.status-tab {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 10px 8px;
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text-secondary);
  background: transparent;
  border: none;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all 0.2s ease;
}

.status-tab.active {
  color: white;
  background: var(--color-primary);
}

.tab-count {
  font-size: 12px;
  font-weight: 600;
  min-width: 18px;
  height: 18px;
  line-height: 18px;
  padding: 0 5px;
  border-radius: 9px;
  background: var(--color-background-secondary);
}

.status-tab.active .tab-count {
  background: rgba(255, 255, 255, 0.25);
}

.type-filters {
  display: flex;
  gap: 8px;
  margin-bottom: var(--spacing-sm);
  overflow-x: auto;
  padding-bottom: 2px;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
}

.type-filters::-webkit-scrollbar {
  display: none;
}

.type-chip {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 14px;
  font-size: 13px;
  font-weight: 500;
  color: var(--color-text-secondary);
  background: var(--color-background-card);
  border: 1px solid var(--color-border);
  border-radius: 16px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.type-chip.active {
  color: var(--color-primary);
  border-color: var(--color-primary);
  background: var(--color-primary-soft, rgba(0, 122, 255, 0.1));
}

.chip-count {
  font-size: 11px;
  opacity: 0.7;
}

.tv-region-filters {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-xs);
  margin-bottom: var(--spacing-sm);
}

.tv-region-chip {
  min-height: 32px;
  padding: 4px 8px;
  border: 1px solid var(--color-separator);
  border-radius: var(--radius-sm);
  background: var(--color-background-card);
  color: var(--color-text-primary);
  font-size: 13px;
  cursor: pointer;
}

.tv-region-chip[aria-pressed='true'] {
  border-color: var(--color-primary);
  background: var(--color-primary-soft);
  font-weight: 600;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--spacing-xl) var(--spacing-md);
  margin-top: var(--spacing-xl);
}

.empty-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 80px;
  height: 80px;
  background: var(--color-background-card);
  border-radius: var(--radius-xl);
  color: var(--color-text-tertiary);
  margin-bottom: var(--spacing-md);
}

.empty-text {
  font-size: 18px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin-bottom: var(--spacing-xs);
}

.empty-hint {
  font-size: 14px;
  color: var(--color-text-secondary);
}

.empty-filter {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: var(--spacing-xl) var(--spacing-md);
}

.empty-filter-text {
  font-size: 15px;
  color: var(--color-text-secondary);
  margin-bottom: var(--spacing-sm);
}

.empty-filter-btn {
  font-size: 14px;
  font-weight: 600;
  color: var(--color-primary);
  background: none;
  border: none;
  cursor: pointer;
  padding: var(--spacing-xs) var(--spacing-sm);
}

.media-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: var(--spacing-md);
}

.media-pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-sm);
  margin-top: var(--spacing-md);
  margin-bottom: var(--spacing-sm);
}

.media-pagination + .media-list {
  margin-top: 0;
}

.media-pagination button,
.media-pagination select {
  min-height: 40px;
  padding-inline: var(--spacing-sm);
  border: 1px solid var(--color-separator);
  border-radius: var(--radius-sm);
  background: var(--color-background-card);
  color: var(--color-text-primary);
}

.media-pagination button:not(:disabled),
.media-pagination select {
  cursor: pointer;
}

.media-pagination button:disabled {
  color: var(--color-text-tertiary);
}

@media (min-width: 720px) {
  .page-header {
    margin-bottom: var(--spacing-lg);
  }

  .page-title {
    font-size: 32px;
  }

  .status-tabs {
    max-width: 32rem;
  }

  .type-filters {
    flex-wrap: wrap;
    overflow: visible;
  }

  .media-pagination {
    justify-content: flex-end;
  }

  .media-list {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: start;
    gap: var(--spacing-md);
  }
}

@media (min-width: 1200px) {
  .media-list {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
</style>
