<template>
  <van-swipe-cell class="media-swipe-cell">
    <div
      class="media-card"
      :class="{ 'media-card--long-pressing': isLongPressing }"
      @touchstart.passive="onPressStart"
      @touchend="onPressEnd"
      @touchmove="onPressMove"
      @touchcancel="onPressEnd"
      @mousedown="onPressStart"
      @mouseup="onPressEnd"
      @mouseleave="onPressEnd"
      @mousemove="onPressMove"
      @contextmenu.prevent="onContextMenu"
    >
      <div class="card-content">
        <div class="media-info">
          <h2 class="media-title">{{ media.name }}</h2>
          <div class="media-meta">
            <span class="type-badge" :class="`type-badge--${media.type}`">
              {{ getTvRegionLabel(media) ?? MEDIA_TYPE_LABELS[media.type] }}
            </span>
            <span v-if="showStatus" class="media-status">{{ MEDIA_STATUS_LABELS[media.status] }}</span>
            <span v-if="supportsSeason(media.type) && media.season" class="media-season">
              第 {{ media.season }} 季
            </span>
            <span v-if="media.author" class="media-author">{{ media.author }}</span>
            <span v-if="progressText">{{ progressText }}</span>
            <span v-if="dateRangeText" class="media-date">{{ dateRangeText }}</span>
            <span v-if="completionDate" class="media-date">
              完成于 <time :datetime="completionDate">{{ completionDate }}</time>
            </span>
            <span v-else-if="isFinished">待补完成日期</span>
          </div>
        </div>

        <div class="card-right">
          <button
            v-if="!isFinished"
            class="progress-ring-container"
            type="button"
            :disabled="!canIncrement"
            :aria-label="canIncrement ? incrementLabel : undefined"
            @click="onIncrement"
          >
            <svg class="progress-ring" viewBox="0 0 60 60" aria-hidden="true">
              <circle
                class="progress-ring-bg"
                cx="30"
                cy="30"
                r="24"
                fill="none"
                stroke-width="6"
              />
              <circle
                class="progress-ring-fill"
                cx="30"
                cy="30"
                r="24"
                fill="none"
                stroke-width="6"
                :stroke="media.color || '#007aff'"
                :stroke-dasharray="circumference"
                :stroke-dashoffset="strokeDashoffset"
                stroke-linecap="round"
              />
            </svg>
            <span class="progress-text" :class="{ 'progress-text--want': media.status === 'want' }">
              <template v-if="isWholeUnitType(media.type)">
                <span class="progress-done">{{ media.done >= media.total ? '✓' : '—' }}</span>
              </template>
              <template v-else-if="media.status === 'want'">
                <span class="progress-done progress-done--solo">{{ media.total }}</span>
              </template>
              <template v-else>
                <span class="progress-done">{{ media.done }}</span>
                <span class="progress-total">/{{ media.total }}</span>
              </template>
            </span>
          </button>

          <div class="card-actions">
            <button
              class="action-btn"
              type="button"
              :aria-label="`编辑作品：${media.name}`"
              title="编辑作品"
              @click="$emit('edit', media)"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
                <path
                  d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </button>
            <button
              class="action-btn"
              type="button"
              :aria-label="`更多操作：${media.name}`"
              title="更多操作"
              aria-haspopup="dialog"
              :aria-expanded="showActions"
              @click="showActions = true"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <circle cx="5" cy="12" r="2" />
                <circle cx="12" cy="12" r="2" />
                <circle cx="19" cy="12" r="2" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>

    <template #right>
      <button class="delete-btn" type="button" tabindex="-1" aria-label="删除作品" @click="confirmDelete">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
          <path
            d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6h14z"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </button>
    </template>
  </van-swipe-cell>

  <ResponsivePopup v-model:show="showActions" :label="`作品操作：${media.name}`" width="24rem">
    <div class="media-actions">
      <h2 class="actions-title">作品操作</h2>
      <button
        v-for="action in statusActions"
        :key="action.status"
        type="button"
        class="menu-action"
        @click="onStatusSelect(action.status)"
      >
        {{ action.name }}
      </button>
      <button type="button" class="menu-action menu-action--delete" @click="confirmDelete">
        删除作品
      </button>
      <button type="button" class="menu-action" @click="showActions = false">取消</button>
    </div>
  </ResponsivePopup>
</template>

<script setup lang="ts">
import { computed, ref, onBeforeUnmount } from 'vue'
import dayjs from 'dayjs'
import { showConfirmDialog } from 'vant'
import ResponsivePopup from './ResponsivePopup.vue'
import type { MediaItem, MediaStatus } from '@/types/media'
import {
  MEDIA_STATUS_LABELS,
  MEDIA_TYPE_LABELS,
  getProgressUnit,
  getTvRegionLabel,
  isWholeUnitType,
  supportsSeason,
  getFinishedText,
} from '@/types/media'
import { getCompletionDate, getStatusActions } from '@/utils/mediaStatus'

const LONG_PRESS_MS = 500

const props = defineProps<{
  media: MediaItem
  showStatus?: boolean
}>()

const emit = defineEmits<{
  increment: [media: MediaItem]
  edit: [media: MediaItem]
  delete: [id: string]
  statusChange: [media: MediaItem, status: MediaStatus]
}>()

const showActions = ref(false)
const isLongPressing = ref(false)
let pressTimer: ReturnType<typeof setTimeout> | null = null
let pressStartX = 0
let pressStartY = 0

const statusActions = computed(() => getStatusActions(props.media.status))

const circumference = 2 * Math.PI * 24
const percentage = computed(() => (props.media.total ? props.media.done / props.media.total : 0))
const strokeDashoffset = computed(() => circumference - percentage.value * circumference)
const isFinished = computed(() => props.media.status === 'finished')
const completionDate = computed(() => getCompletionDate(props.media))

const canIncrement = computed(() => !isFinished.value && props.media.done < props.media.total)
const incrementLabel = computed(() => {
  const action = props.media.status === 'want' ? '开始看' : '增加进度'
  return `${action}：${props.media.name}`
})

function formatDate(date?: string | null) {
  if (!date) return ''
  const parsed = dayjs(date)
  return parsed.isValid() ? parsed.format('YY/MM/DD') : ''
}

const dateRangeText = computed(() => {
  const start = formatDate(props.media.startDate)
  if (isFinished.value) return start ? `${start} 开始` : ''
  const end = formatDate(props.media.date)
  if (start && end) return `${start} ~ ${end}`
  return start || end
})

const progressText = computed(() => {
  if (isWholeUnitType(props.media.type)) {
    if (isFinished.value) return getFinishedText(props.media.type)
    return ''
  }
  if (props.media.status === 'want') return ''
  const unit = getProgressUnit(props.media.type)
  if (!unit || !props.media.total) return ''
  if (isFinished.value) return `${props.media.total} ${unit}`
  return `${props.media.done} / ${props.media.total} ${unit}`
})

function onIncrement() {
  if (canIncrement.value) {
    emit('increment', props.media)
  }
}

function isInteractiveTarget(target: EventTarget | null) {
  const el = target as HTMLElement | null
  if (!el) return true
  return !!el.closest('.progress-ring-container, .action-btn, .delete-btn')
}

function clearPressTimer() {
  if (pressTimer) {
    clearTimeout(pressTimer)
    pressTimer = null
  }
  isLongPressing.value = false
}

function onPressStart(event: TouchEvent | MouseEvent) {
  if (isInteractiveTarget(event.target)) return
  if ('button' in event && event.button !== 0) return

  const point = 'touches' in event ? event.touches[0] : event
  pressStartX = point.clientX
  pressStartY = point.clientY

  clearPressTimer()
  isLongPressing.value = true
  pressTimer = setTimeout(() => {
    pressTimer = null
    isLongPressing.value = false
    navigator.vibrate?.(10)
    showActions.value = true
  }, LONG_PRESS_MS)
}

function onPressMove(event: TouchEvent | MouseEvent) {
  if (!pressTimer) return
  const point = 'touches' in event ? event.touches[0] : event
  const dx = point.clientX - pressStartX
  const dy = point.clientY - pressStartY
  if (Math.abs(dx) > 10 || Math.abs(dy) > 10) {
    clearPressTimer()
  }
}

function onPressEnd() {
  clearPressTimer()
}

function onContextMenu(event: MouseEvent) {
  if (isInteractiveTarget(event.target)) return
  showActions.value = true
}

function onStatusSelect(status: MediaStatus) {
  showActions.value = false
  emit('statusChange', props.media, status)
}

onBeforeUnmount(() => {
  clearPressTimer()
})

function confirmDelete() {
  const trigger = document.activeElement
  showConfirmDialog({
    title: '确认删除',
    message: `确定删除「${props.media.name}」吗？`,
    confirmButtonText: '删除',
    cancelButtonText: '取消',
    confirmButtonColor: 'var(--color-health-red)',
  })
    .then(() => {
      showActions.value = false
      if (props.media.id) emit('delete', props.media.id)
    })
    .catch(() => {
      if (trigger instanceof HTMLElement) trigger.focus({ preventScroll: true })
    })
}
</script>

<style scoped>
.media-swipe-cell {
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card);
}

.media-card {
  padding: 10px 14px;
  background: var(--color-background-card);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  transition: transform 0.2s ease;
}

.media-card:active {
  transform: scale(0.98);
}

.media-card--long-pressing {
  transform: scale(0.98);
  opacity: 0.92;
}

.card-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.media-info {
  flex: 1;
  min-width: 0;
}

.type-badge {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-xs);
  padding: 2px 6px;
  color: var(--color-text-secondary);
  background: var(--color-background-secondary);
  border-radius: var(--radius-sm);
  font-size: 11px;
  font-weight: 600;
  line-height: 1.4;
  white-space: nowrap;
}

.type-badge::before {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--type-accent);
  content: '';
}

.type-badge--comic {
  --type-accent: var(--color-health-blue);
}

.type-badge--anime {
  --type-accent: var(--color-health-pink);
}

.type-badge--movie {
  --type-accent: var(--color-health-orange);
}

.type-badge--tv {
  --type-accent: #5856d6;
}

.type-badge--book {
  --type-accent: var(--color-health-green);
}

.media-title {
  display: -webkit-box;
  min-width: 0;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  font-size: 17px;
  font-weight: 700;
  line-height: 1.3;
  color: var(--color-text-primary);
  letter-spacing: -0.01em;
  overflow-wrap: anywhere;
  overflow: hidden;
}

.media-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--spacing-xs) var(--spacing-sm);
  margin-top: 6px;
  color: var(--color-text-secondary);
  font-size: 13px;
}

.media-status {
  padding: 2px 6px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  font-size: 11px;
  font-weight: 600;
  line-height: 1.25;
}

.media-date,
.media-season {
  font-variant-numeric: tabular-nums;
}

.media-date time,
.media-season {
  white-space: nowrap;
}

.media-author {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-right {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: var(--spacing-sm);
}

.card-actions {
  display: flex;
  flex-direction: column;
  padding: 2px;
  background: var(--color-background-secondary);
  border-radius: var(--radius-md);
}

@media (min-width: 720px) {
  .media-card {
    padding: var(--spacing-md);
  }

  .media-title {
    font-size: 18px;
  }

  .card-actions {
    flex-direction: row;
  }
}

.progress-ring-container {
  position: relative;
  width: 60px;
  height: 60px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  font: inherit;
  cursor: pointer;
  transition: transform 0.2s ease;
}

.progress-ring-container:disabled {
  cursor: default;
  opacity: 0.5;
}

.progress-ring-container:not(:disabled):active {
  transform: scale(0.95);
}

.progress-ring {
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}

.progress-ring-bg {
  stroke: var(--color-border);
}

.progress-ring-fill {
  transition: stroke-dashoffset 0.5s cubic-bezier(0.4, 0, 0.2, 1);
}

.progress-text {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.progress-text--want {
  display: flex;
  align-items: center;
  justify-content: center;
}

.progress-done--solo {
  font-size: 18px;
  font-weight: 700;
  color: var(--color-text-primary);
}

.progress-done {
  font-size: 16px;
  font-weight: 700;
  color: var(--color-text-primary);
}

.progress-total {
  font-size: 11px;
  color: var(--color-text-secondary);
}

.action-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border: none;
  background: transparent;
  border-radius: var(--radius-sm);
  color: var(--color-text-secondary);
  cursor: pointer;
  transition:
    background-color 0.2s ease,
    transform 0.2s ease;
}

@media (hover: hover) {
  .action-btn:hover {
    color: var(--color-text-primary);
    background: var(--color-separator);
  }
}

.action-btn:active {
  transform: scale(0.95);
  background: var(--color-separator);
}

.action-btn:focus-visible,
.progress-ring-container:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.delete-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 60px;
  height: 100%;
  border: none;
  background: var(--color-health-red);
  color: white;
  cursor: pointer;
  margin-left: var(--spacing-sm);
  border-radius: var(--radius-lg);
}

.delete-btn:active {
  opacity: 0.8;
}

.media-actions {
  padding-bottom: env(safe-area-inset-bottom, 0px);
  background: var(--color-background-card);
}

.actions-title {
  padding: var(--spacing-md);
  text-align: center;
  font-size: 16px;
  font-weight: 600;
}

.menu-action {
  display: block;
  width: 100%;
  min-height: 48px;
  padding: var(--spacing-sm) var(--spacing-md);
  border: 0;
  border-top: 1px solid var(--color-separator);
  background: transparent;
  color: var(--color-text-primary);
  font: inherit;
  cursor: pointer;
}

.menu-action:hover,
.menu-action:focus-visible {
  background: var(--color-primary-soft);
}

.menu-action:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: -2px;
}

.menu-action--delete {
  color: var(--color-health-red);
}
</style>
