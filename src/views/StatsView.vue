<template>
  <div class="stats-view">
    <div class="stats-header">
      <h1 class="page-title">统计</h1>
      <button type="button" class="backup-btn" :disabled="savingPending" @click="showBackup = true">
        备份
      </button>
    </div>

    <div class="stats-overview">
      <dl class="summary-grid">
        <div class="summary-card">
          <dt class="summary-label">本月</dt>
          <dd class="summary-value">{{ summary.thisMonth }}</dd>
        </div>
        <div class="summary-card summary-card--primary">
          <dt class="summary-label">今年</dt>
          <dd class="summary-value">{{ summary.thisYear }}</dd>
        </div>
        <div class="summary-card">
          <dt class="summary-label">累计看过</dt>
          <dd class="summary-value">{{ summary.totalFinished }}</dd>
        </div>
      </dl>
      <button
        v-if="summary.missingCompletionDate"
        ref="pendingTrigger"
        type="button"
        class="summary-note"
        :disabled="savingPending"
        @click="showPending = true"
      >
        <span>待补完成日期 · {{ summary.missingCompletionDate }} 条</span>
        <span>查看</span>
      </button>
    </div>

    <div class="period-tabs">
      <button
        type="button"
        class="period-tab"
        :class="{ active: periodMode === 'month' }"
        @click="periodMode = 'month'"
      >
        按月
      </button>
      <button
        type="button"
        class="period-tab"
        :class="{ active: periodMode === 'year' }"
        @click="periodMode = 'year'"
      >
        按年
      </button>
    </div>

    <section
      v-if="!loading && periodMode === 'month'"
      class="trend-card"
      aria-labelledby="monthly-trend-title"
    >
      <h2 id="monthly-trend-title" class="section-title">最近 6 个月</h2>
      <div class="trend-months">
        <button
          v-for="month in recentMonths"
          :key="month.key"
          type="button"
          class="trend-month"
          :aria-label="`${month.label}，${month.total} 条`"
          :aria-pressed="month.key === selectedMonth?.key"
          @click="selectedMonthKey = month.key"
        >
          <span class="trend-count">{{ month.total }}</span>
          <span class="trend-track" aria-hidden="true">
            <span
              class="trend-bar"
              :style="{ height: `${(month.total / maxRecentTotal) * 100}%` }"
            />
          </span>
          <span class="trend-label">{{ Number(month.key.slice(-2)) }}月</span>
        </button>
      </div>
    </section>

    <div v-if="loading" class="loading-text">加载中…</div>

    <div v-else-if="periodStats.length === 0" class="empty-state">
      <p class="empty-text">暂无带完成日期的记录</p>
      <p class="empty-hint">在「看过」中补填完成日期后，作品会出现在对应月份和年份</p>
    </div>

    <div v-else class="period-list">
      <div v-for="stat in periodStats" :key="stat.key" class="period-card">
        <div class="period-card-header">
          <span class="period-label">{{ stat.label }}</span>
          <span class="period-total">{{ stat.total }} 条</span>
        </div>

        <div v-if="stat.byType.length" class="type-breakdown">
          <span
            v-for="t in stat.byType"
            :key="t.type"
            class="type-tag"
            :class="`type-tag--${t.type}`"
          >
            {{ t.label }} {{ t.count }}
          </span>
        </div>

        <p v-if="stat.total === 0" class="period-empty">这个月暂无完成记录</p>
        <ul v-else-if="isSelectedMonth(stat.key) || expandedKeys.has(stat.key)" class="work-list">
          <li v-for="(work, index) in stat.works" :key="work.id ?? index">
            <span>{{ work.name }}</span>
            <time :datetime="work.date">{{ work.date }}</time>
          </li>
        </ul>
        <button
          v-if="!isSelectedMonth(stat.key)"
          type="button"
          class="toggle-works-btn"
          :aria-expanded="expandedKeys.has(stat.key)"
          @click="toggleExpand(stat.key)"
        >
          {{ expandedKeys.has(stat.key) ? '收起' : '查看作品' }}
        </button>
      </div>
    </div>

    <ResponsivePopup v-model:show="showPending" label="待补完成日期" max-height="75vh">
      <section class="stats-sheet" aria-labelledby="pending-title">
        <div class="sheet-header">
          <h2 id="pending-title" class="section-title">待补完成日期</h2>
          <button type="button" class="sheet-close" @click="showPending = false">关闭</button>
        </div>
        <ul v-if="pendingItems.length" class="pending-list">
          <li v-for="item in pendingItems" :key="item.id">
            <button type="button" class="pending-work" @click="editPendingItem(item)">
              <span>{{ item.name }}</span>
              <span class="pending-action">补日期</span>
            </button>
          </li>
        </ul>
        <p v-else class="period-empty">所有看过的作品都已有完成日期</p>
      </section>
    </ResponsivePopup>

    <ResponsivePopup v-model:show="showBackup" label="数据备份" max-height="75vh">
      <section class="stats-sheet" aria-labelledby="backup-title">
        <div class="sheet-header">
          <h2 id="backup-title" class="section-title">数据备份</h2>
          <button type="button" class="sheet-close" @click="showBackup = false">关闭</button>
        </div>
        <p class="data-section-hint">导入会覆盖现有记录，建议先导出 JSON 备份</p>
        <div class="data-actions">
          <button type="button" class="data-btn" @click="triggerImport">导入 JSON</button>
          <button type="button" class="data-btn data-btn--secondary" @click="handleExport('json')">
            导出 JSON
          </button>
          <button type="button" class="data-btn data-btn--secondary" @click="handleExport('csv')">
            导出 CSV
          </button>
        </div>
      </section>
    </ResponsivePopup>

    <input
      ref="importInputRef"
      type="file"
      accept=".json,application/json"
      class="import-input"
      @change="onImportFile"
    />

    <MediaDialog
      v-model:modelValue="showEditor"
      :media="editingItem"
      @submit="savePendingItem"
      @cancel="showEditor = false"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { showToast, showConfirmDialog } from 'vant'
import { fetchMediaItems, replaceAllMediaItems, updateMediaItem } from '@/db/mediaStore'
import MediaDialog from '@/components/MediaDialog.vue'
import ResponsivePopup from '@/components/ResponsivePopup.vue'
import type { MediaItem } from '@/types/media'
import { exportMedia, getExportSuccessMessage, type ExportFormat } from '@/utils/exportMedia'
import { readImportFile, ImportMediaError } from '@/utils/importMedia'
import { applyMediaProgress, applyMediaStatusChange, getCompletionDate } from '@/utils/mediaStatus'
import {
  groupFinishedByPeriod,
  getStatsSummary,
  getMaxPeriodTotal,
  getRecentMonthStats,
  type StatsPeriod,
} from '@/utils/mediaStats'

const items = ref<MediaItem[]>([])
const loading = ref(true)
const periodMode = ref<StatsPeriod>('month')
const selectedMonthKey = ref('')
const expandedKeys = ref(new Set<string>())
const pendingTrigger = ref<HTMLButtonElement | null>(null)
const showPending = ref(false)
const showEditor = ref(false)
const showBackup = ref(false)
const savingPending = ref(false)
const editingItem = ref<MediaItem | null>(null)
const importInputRef = ref<HTMLInputElement | null>(null)

async function loadItems() {
  items.value = await fetchMediaItems()
}

onMounted(async () => {
  await loadItems()
  loading.value = false
})

const summary = computed(() => getStatsSummary(items.value))
const pendingItems = computed(() =>
  items.value.filter((item) => item.status === 'finished' && !getCompletionDate(item)),
)

const monthlyStats = computed(() => groupFinishedByPeriod(items.value, 'month'))
const yearlyStats = computed(() => groupFinishedByPeriod(items.value, 'year'))
const recentMonths = computed(() => getRecentMonthStats(monthlyStats.value))
const selectedMonth = computed(() => {
  const months = recentMonths.value
  return months.find((month) => month.key === selectedMonthKey.value) ?? months[months.length - 1]
})
const maxRecentTotal = computed(() => getMaxPeriodTotal(recentMonths.value))
const periodStats = computed(() => {
  if (periodMode.value === 'year') return yearlyStats.value

  const recentKeys = new Set(recentMonths.value.map((month) => month.key))
  const otherMonths = monthlyStats.value.filter((month) => !recentKeys.has(month.key))
  return selectedMonth.value ? [selectedMonth.value, ...otherMonths] : otherMonths
})

function isSelectedMonth(key: string) {
  return periodMode.value === 'month' && selectedMonth.value?.key === key
}

function toggleExpand(key: string) {
  const next = new Set(expandedKeys.value)
  if (next.has(key)) next.delete(key)
  else next.add(key)
  expandedKeys.value = next
}

function editPendingItem(item: MediaItem) {
  editingItem.value = applyMediaStatusChange(item, 'finished')
  pendingTrigger.value?.focus({ preventScroll: true })
  showPending.value = false
  showEditor.value = true
}

async function savePendingItem(draft: MediaItem) {
  if (savingPending.value) return
  savingPending.value = true
  showEditor.value = false
  try {
    const saved = await updateMediaItem(applyMediaProgress(draft))
    const index = items.value.findIndex((item) => item.id === saved.id)
    if (index !== -1) items.value[index] = saved
    editingItem.value = null
    showToast('已保存')
  } catch {
    editingItem.value = draft
    showEditor.value = true
    showToast('保存失败，请重试')
  } finally {
    savingPending.value = false
  }
}

function triggerImport() {
  importInputRef.value?.click()
}

async function onImportFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return

  try {
    const imported = await readImportFile(file)
    const existing = items.value.length
    const message =
      existing > 0
        ? `将导入 ${imported.length} 条记录，并覆盖现有 ${existing} 条记录。是否继续？`
        : `将导入 ${imported.length} 条记录。是否继续？`

    try {
      await showConfirmDialog({ title: '导入数据', message })
    } catch {
      return
    }

    await replaceAllMediaItems(imported)
    await loadItems()
    showBackup.value = false
    showToast(`已导入 ${imported.length} 条记录`)
  } catch (error) {
    const message = error instanceof ImportMediaError ? error.message : '导入失败，请检查文件格式'
    showToast(message)
  }
}

async function handleExport(format: ExportFormat) {
  if (!items.value.length) {
    showToast('暂无数据，请先添加记录')
    return
  }
  const result = await exportMedia(items.value, format)
  if (result === 'cancelled') return
  showToast(getExportSuccessMessage(result))
}
</script>

<style scoped>
.stats-view {
  padding: 0 var(--page-gutter) var(--page-gutter);
}

.stats-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--spacing-sm);
}

.page-title {
  font-size: 28px;
  font-weight: 700;
  color: var(--color-text-primary);
  letter-spacing: -0.02em;
}

.backup-btn {
  min-height: 40px;
  padding: 0 var(--spacing-md);
  border: 0;
  border-radius: var(--radius-md);
  background: var(--color-background-card);
  color: var(--color-text-primary);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.stats-overview {
  margin-bottom: var(--spacing-md);
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--spacing-sm);
}

.summary-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--spacing-xs);
  padding: var(--spacing-sm) var(--spacing-xs);
  background: var(--color-background-card);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card);
}

.summary-card--primary {
  background: var(--color-primary-soft);
  box-shadow: inset 0 0 0 1px var(--color-primary);
}

.summary-value {
  max-width: 100%;
  font-size: 24px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--color-text-primary);
  line-height: 1.2;
  overflow-wrap: anywhere;
}

.summary-card--primary .summary-label {
  color: var(--color-text-primary);
  font-weight: 600;
}

.summary-label {
  font-size: 13px;
  color: var(--color-text-secondary);
}

.summary-note {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  min-height: 40px;
  margin-top: var(--spacing-sm);
  padding: 0 var(--spacing-sm);
  border: 0;
  border-radius: var(--radius-sm);
  background: var(--color-background-card);
  color: var(--color-text-primary);
  font-size: 13px;
  cursor: pointer;
}

.summary-note span:last-child {
  color: var(--color-primary);
}

.period-tabs {
  display: flex;
  gap: 4px;
  padding: 4px;
  margin-bottom: var(--spacing-md);
  background: var(--color-background-card);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-card);
}

.period-tab {
  flex: 1;
  padding: 10px;
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text-secondary);
  background: transparent;
  border: none;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all 0.2s ease;
}

.period-tab.active {
  color: white;
  background: var(--color-primary);
}

.trend-card {
  padding: var(--spacing-md);
  margin-bottom: var(--spacing-md);
  border-radius: var(--radius-lg);
  background: var(--color-background-card);
  box-shadow: var(--shadow-card);
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.trend-months {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: var(--spacing-xs);
  margin-top: var(--spacing-sm);
}

.trend-month {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--spacing-xs);
  min-width: 0;
  padding: var(--spacing-xs) 0;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-text-primary);
  font-size: 12px;
  cursor: pointer;
}

.trend-month[aria-pressed='true'] {
  background: var(--color-primary-soft);
}

.trend-count {
  max-width: 100%;
  overflow-wrap: anywhere;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.trend-track {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  width: 75%;
  height: 64px;
  border-bottom: 1px solid var(--color-separator);
}

.trend-bar {
  width: 72%;
  max-width: 26px;
  border-radius: 4px 4px 0 0;
  background: var(--color-primary);
  opacity: 0.5;
}

.trend-month[aria-pressed='true'] .trend-bar {
  opacity: 1;
}

.trend-label {
  white-space: nowrap;
}

.loading-text {
  text-align: center;
  padding: var(--spacing-xl);
  color: var(--color-text-secondary);
}

.empty-state {
  text-align: center;
  padding: var(--spacing-xl) var(--spacing-md);
}

.empty-text {
  font-size: 17px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin-bottom: var(--spacing-xs);
}

.empty-hint {
  font-size: 14px;
  color: var(--color-text-secondary);
  line-height: 1.5;
}

.period-list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

.period-card {
  padding: var(--spacing-md);
  background: var(--color-background-card);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card);
}

.period-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--spacing-sm);
}

.period-label {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.period-total {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-primary);
}

.type-breakdown {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: var(--spacing-sm);
}

.type-tag {
  font-size: 12px;
  font-weight: 600;
  padding: 3px 8px;
  border-radius: 6px;
}

.type-tag--comic {
  background: rgba(0, 122, 255, 0.15);
  color: var(--color-primary);
}

.type-tag--anime {
  background: rgba(255, 45, 85, 0.15);
  color: #ff2d55;
}

.type-tag--movie {
  background: rgba(255, 149, 0, 0.15);
  color: #ff9500;
}

.type-tag--tv {
  background: rgba(88, 86, 214, 0.15);
  color: #5856d6;
}

.type-tag--book {
  background: rgba(52, 199, 89, 0.15);
  color: #34c759;
}

.work-list {
  list-style: none;
  margin: 0 0 var(--spacing-sm);
  padding: var(--spacing-sm) 0 0;
  border-top: 1px solid var(--color-separator);
}

.work-list li {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--spacing-sm);
  padding: var(--spacing-xs) 0;
  color: var(--color-text-primary);
  font-size: 14px;
}

.work-list li span {
  min-width: 0;
  overflow-wrap: anywhere;
}

.work-list time {
  flex-shrink: 0;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  color: var(--color-text-secondary);
}

.period-empty {
  font-size: 14px;
  color: var(--color-text-secondary);
}

.toggle-works-btn {
  font-size: 13px;
  font-weight: 500;
  color: var(--color-primary);
  background: none;
  border: none;
  cursor: pointer;
  padding: 0;
}

.toggle-works-btn:active {
  opacity: 0.7;
}

.stats-sheet {
  padding: var(--spacing-md);
  padding-bottom: calc(var(--spacing-md) + env(safe-area-inset-bottom));
}

.sheet-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--spacing-sm);
}

.sheet-close {
  min-height: 40px;
  padding: 0 var(--spacing-sm);
  border: 0;
  background: transparent;
  color: var(--color-primary);
  font-size: 14px;
  cursor: pointer;
}

.pending-list {
  list-style: none;
}

.pending-list li + li {
  border-top: 1px solid var(--color-separator);
}

.pending-work {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-sm);
  width: 100%;
  min-height: 44px;
  padding: var(--spacing-sm) 0;
  border: 0;
  background: transparent;
  text-align: left;
  overflow-wrap: anywhere;
  color: var(--color-text-primary);
  font-size: 15px;
  cursor: pointer;
}

.pending-action {
  flex-shrink: 0;
  color: var(--color-primary);
  font-size: 13px;
  font-weight: 600;
}

.data-section-hint {
  font-size: 13px;
  color: var(--color-text-secondary);
  margin: 0 0 var(--spacing-md);
  line-height: 1.5;
}

.import-input {
  display: none;
}

.data-actions {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
}

.data-btn {
  width: 100%;
  padding: 12px 16px;
  font-size: 15px;
  font-weight: 600;
  color: white;
  background: var(--color-primary);
  border: none;
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: opacity 0.2s ease;
}

.data-btn:active {
  opacity: 0.85;
}

.data-btn--secondary {
  color: var(--color-primary);
  background: rgba(0, 122, 255, 0.12);
}

@media (min-width: 720px) {
  .summary-grid {
    gap: var(--spacing-md);
  }

  .summary-card {
    padding: var(--spacing-md);
  }

  .period-list {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: start;
  }

  .period-card:only-child,
  .trend-card + .period-list > .period-card:first-child {
    grid-column: 1 / -1;
  }
}

@media (min-width: 1024px) {
  .stats-view {
    display: grid;
    grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
    align-items: start;
    gap: var(--spacing-md);
  }

  .stats-header,
  .stats-overview,
  .period-tabs,
  .loading-text,
  .empty-state,
  .period-list {
    grid-column: 1 / -1;
  }

  .stats-header,
  .stats-overview,
  .period-tabs,
  .trend-card {
    margin-bottom: 0;
  }

  .trend-card {
    grid-column: 1;
  }

  .trend-card + :is(.period-list, .empty-state) {
    grid-column: 2;
  }

  .trend-card + .period-list {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
