<template>
  <ResponsivePopup v-model:show="visible" :label="dialogTitle" width="42rem" height="90%">
    <div class="dialog-container">
      <div class="dialog-header">
        <button class="header-btn cancel-btn" @click="onCancel">取消</button>
        <h2 class="dialog-title">{{ dialogTitle }}</h2>
        <button class="header-btn save-btn" @click="onSubmit">保存</button>
      </div>

      <div class="dialog-content">
        <div class="form-section">
          <label class="form-label" for="media-name">名称</label>
          <input
            id="media-name"
            v-model="form.name"
            class="form-input"
            type="text"
            placeholder="输入作品名称"
          />
        </div>

        <fieldset class="form-section choice-field">
          <legend class="form-label">类型</legend>
          <div class="option-group">
            <button
              v-for="item in MEDIA_TYPES"
              :key="item.value"
              class="option-btn"
              type="button"
              :aria-pressed="form.type === item.value"
              @click="onTypeChange(item.value)"
            >
              {{ item.label }}
            </button>
          </div>
        </fieldset>

        <div v-if="supportsAuthor(form.type)" class="form-section">
          <label class="form-label" for="media-author">作者</label>
          <input
            id="media-author"
            v-model="form.author"
            class="form-input"
            type="text"
            placeholder="输入作者（可选）"
          />
        </div>

        <fieldset v-if="form.type === 'tv'" class="form-section choice-field tv-region-field">
          <legend class="form-label">剧集分类</legend>
          <div class="option-group">
            <button
              v-for="region in TV_REGIONS"
              :key="region.value"
              class="option-btn"
              type="button"
              :aria-pressed="form.tvRegion === region.value"
              @click="form.tvRegion = region.value"
            >
              {{ region.label }}
            </button>
          </div>
        </fieldset>

        <div v-if="supportsSeason(form.type)" class="form-section season-field">
          <label for="media-season" class="form-label season-label">季数（可选）</label>
          <div class="season-control">
            <span aria-hidden="true">第</span>
            <input
              id="media-season"
              ref="seasonInput"
              v-model.number="form.season"
              class="stepper-input season-input"
              type="number"
              inputmode="numeric"
              min="1"
              :max="Number.MAX_SAFE_INTEGER"
              step="1"
              placeholder="—"
            />
            <span aria-hidden="true">季</span>
          </div>
        </div>

        <fieldset class="form-section choice-field">
          <legend class="form-label">状态</legend>
          <div class="option-group">
            <button
              v-for="item in MEDIA_STATUSES"
              :key="item.value"
              class="option-btn"
              type="button"
              :aria-pressed="form.status === item.value"
              @click="onStatusChange(item.value)"
            >
              {{ item.label }}
            </button>
          </div>
        </fieldset>

        <div
          class="form-row progress-form-row"
          :class="{ 'progress-form-row--want': !showDoneField }"
        >
          <div class="form-section" :class="{ half: showDoneField }">
            <label class="form-label">{{ totalLabel }}</label>
            <div class="stepper-container">
              <button
                type="button"
                class="stepper-btn"
                :disabled="isWholeUnitType(form.type)"
                @click="decrementTotal"
              >
                <svg width="16" height="2" viewBox="0 0 16 2" fill="none">
                  <path d="M0 1h16" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
                </svg>
              </button>
              <input
                v-model.number="form.total"
                class="stepper-input"
                type="number"
                inputmode="numeric"
                pattern="[0-9]*"
                min="1"
                :readonly="isWholeUnitType(form.type)"
                @blur="normalizeTotal"
              />
              <button
                type="button"
                class="stepper-btn"
                :disabled="isWholeUnitType(form.type)"
                @click="incrementTotal"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path
                    d="M8 0v16M0 8h16"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                  />
                </svg>
              </button>
            </div>
          </div>

          <div v-if="showDoneField" class="form-section half">
            <label class="form-label">{{ doneLabel }}</label>
            <div class="stepper-container">
              <button type="button" class="stepper-btn" @click="decrementDone">
                <svg width="16" height="2" viewBox="0 0 16 2" fill="none">
                  <path d="M0 1h16" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
                </svg>
              </button>
              <input
                v-model.number="form.done"
                class="stepper-input"
                type="number"
                inputmode="numeric"
                pattern="[0-9]*"
                min="0"
                :max="form.total"
                @blur="normalizeDone"
              />
              <button type="button" class="stepper-btn" @click="incrementDone">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path
                    d="M8 0v16M0 8h16"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>

        <div class="form-row date-form-row">
          <div v-if="form.type !== 'movie'" class="form-section">
            <label class="form-label">开始日期</label>
            <div class="date-field">
              <button
                type="button"
                class="date-picker-btn"
                aria-haspopup="dialog"
                :aria-label="form.startDate ? `开始日期 ${form.startDate}` : '选择开始日期'"
                @click="openDatePicker('start')"
              >
                <span :class="{ placeholder: !form.startDate }">
                  {{ form.startDate ? formatDisplayDate(form.startDate) : '选择日期' }}
                </span>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <rect
                    x="3"
                    y="4"
                    width="18"
                    height="18"
                    rx="2"
                    stroke="currentColor"
                    stroke-width="2"
                  />
                  <path
                    d="M16 2v4M8 2v4M3 10h18"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                  />
                </svg>
              </button>
              <button
                v-if="form.startDate"
                type="button"
                class="date-clear-btn"
                aria-label="清空开始日期"
                @click="clearDate('start')"
              >
                ×
              </button>
            </div>
          </div>

          <div class="form-section">
            <label class="form-label">完成日期</label>
            <div class="date-field">
              <button
                type="button"
                class="date-picker-btn"
                aria-haspopup="dialog"
                :aria-label="form.date ? `完成日期 ${form.date}` : '选择完成日期'"
                @click="openDatePicker('end')"
              >
                <span :class="{ placeholder: !form.date }">
                  {{ form.date ? formatDisplayDate(form.date) : '选择日期' }}
                </span>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <rect
                    x="3"
                    y="4"
                    width="18"
                    height="18"
                    rx="2"
                    stroke="currentColor"
                    stroke-width="2"
                  />
                  <path
                    d="M16 2v4M8 2v4M3 10h18"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                  />
                </svg>
              </button>
              <button
                v-if="form.date"
                type="button"
                class="date-clear-btn"
                aria-label="清空完成日期"
                @click="clearDate('end')"
              >
                ×
              </button>
            </div>
          </div>
        </div>

        <details ref="moreOptions" class="form-more">
          <summary class="more-summary">更多</summary>
          <fieldset class="choice-field more-content">
            <legend class="form-label">主题颜色</legend>
            <div class="color-picker">
              <button
                v-for="color in healthColors"
                :key="color.value"
                :style="{ backgroundColor: color.value }"
                class="color-option"
                type="button"
                :aria-pressed="form.color === color.value"
                :aria-label="color.name"
                :title="color.name"
                @click="form.color = color.value"
              >
                <svg
                  v-if="form.color === color.value"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                >
                  <path
                    d="M20 6L9 17l-5-5"
                    stroke="white"
                    stroke-width="3"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              </button>
            </div>
          </fieldset>
        </details>
      </div>
    </div>
  </ResponsivePopup>

  <ResponsivePopup v-model:show="showDatePicker" :label="datePickerTitle" width="24rem">
    <form class="date-picker-form" @submit.prevent="onDateConfirm">
      <h2 class="dialog-title">{{ datePickerTitle }}</h2>
      <div class="date-picker-selects">
        <label>
          <span class="form-label">年</span>
          <select v-model="dateDraft.year" class="form-input date-select">
            <option v-for="year in datePickerYears" :key="year" :value="year">{{ year }}</option>
          </select>
        </label>
        <label>
          <span class="form-label">月</span>
          <select v-model="dateDraft.month" class="form-input date-select">
            <option v-for="month in 12" :key="month" :value="month">{{ month }}</option>
          </select>
        </label>
        <label>
          <span class="form-label">日</span>
          <select v-model="dateDraft.day" class="form-input date-select">
            <option v-for="day in datePickerDayCount" :key="day" :value="day">{{ day }}</option>
          </select>
        </label>
      </div>
      <div class="date-picker-actions">
        <button type="button" class="header-btn cancel-btn" @click="showDatePicker = false">
          取消
        </button>
        <button type="submit" class="header-btn save-btn">确定</button>
      </div>
    </form>
  </ResponsivePopup>
</template>

<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import dayjs from 'dayjs'
import ResponsivePopup from './ResponsivePopup.vue'
import type { MediaItem, MediaType, MediaStatus, TvRegion } from '@/types/media'
import {
  MEDIA_TYPES,
  MEDIA_STATUSES,
  TV_REGIONS,
  getTotalLabel,
  getDoneLabel,
  defaultTotal,
  isWholeUnitType,
  normalizeAuthor,
  normalizeSeason,
  supportsAuthor,
  supportsSeason,
  withoutSeasonSuffix,
} from '@/types/media'
import { applyMediaStatusChange } from '@/utils/mediaStatus'

const props = defineProps<{
  modelValue: boolean
  media?: MediaItem | null
  defaultStatus?: MediaStatus
  defaultType?: MediaType
  defaultTvRegion?: TvRegion
}>()

const emit = defineEmits(['update:modelValue', 'submit', 'cancel'])
const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
})
const seasonInput = ref<HTMLInputElement | null>(null)
const moreOptions = ref<HTMLDetailsElement | null>(null)
const showDatePicker = ref(false)
const datePickerTarget = ref<'start' | 'end'>('start')
const dateDraft = ref({ year: 1970, month: 1, day: 1 })
const datePickerYears = ref<number[]>([])

const datePickerTitle = computed(() =>
  datePickerTarget.value === 'start' ? '选择开始日期' : '选择完成日期',
)
const datePickerMonth = computed(() =>
  dayjs().date(1).year(dateDraft.value.year).month(dateDraft.value.month - 1),
)
const datePickerDayCount = computed(() => datePickerMonth.value.daysInMonth())

watch(datePickerDayCount, (dayCount) => {
  dateDraft.value.day = Math.min(dateDraft.value.day, dayCount)
})

const totalLabel = computed(() => getTotalLabel(form.value.type))
const doneLabel = computed(() => getDoneLabel(form.value.type))
const showDoneField = computed(() => form.value.status !== 'want')
const dialogTitle = computed(() => (form.value.id ? '编辑作品' : '新增作品'))

watch(
  () => props.modelValue,
  (val) => {
    if (!val) {
      showDatePicker.value = false
      return
    }

    if (moreOptions.value) moreOptions.value.open = false
    if (props.media) {
      form.value = {
        ...props.media,
        tvRegion: props.media.type === 'tv' ? (props.media.tvRegion ?? 'other') : undefined,
        startDate: props.media.startDate ?? '',
        date: props.media.date ?? '',
      }
    } else {
      resetForm(props.defaultStatus, props.defaultType)
    }
  },
)

const form = ref<MediaItem>({
  id: '',
  name: '',
  type: 'comic',
  status: 'want',
  total: defaultTotal('comic'),
  done: 0,
  color: '#007aff',
  startDate: dayjs().format('YYYY-MM-DD'),
  date: '',
})

const healthColors = [
  { name: '红色', value: '#ff3b30' },
  { name: '橙色', value: '#ff9500' },
  { name: '黄色', value: '#ffcc00' },
  { name: '绿色', value: '#34c759' },
  { name: '薄荷', value: '#00c7be' },
  { name: '蓝色', value: '#007aff' },
  { name: '靛蓝', value: '#5856d6' },
  { name: '紫色', value: '#af52de' },
  { name: '粉色', value: '#ff2d55' },
]

function resetForm(status: MediaStatus = 'want', type: MediaType = 'comic') {
  const initial: MediaItem = {
    id: '',
    name: '',
    type,
    tvRegion: type === 'tv' ? (props.defaultTvRegion ?? 'other') : undefined,
    status: 'want',
    total: defaultTotal(type),
    done: 0,
    color: '#007aff',
    startDate: dayjs().format('YYYY-MM-DD'),
    date: null,
  }
  const initialized = applyMediaStatusChange(initial, status)
  form.value = {
    ...initialized,
    startDate: initialized.startDate ?? '',
    date: initialized.date ?? '',
  }
}

function onTypeChange(type: MediaType) {
  if (type === form.value.type) return
  form.value.type = type
  if (type === 'tv') form.value.tvRegion ??= 'other'
  form.value.total = defaultTotal(type)
  if (type === 'movie') {
    form.value.startDate = ''
  }
  if (form.value.status === 'finished') {
    form.value.done = form.value.total
  } else if (isWholeUnitType(type)) {
    form.value.done = 0
  } else if (form.value.done > form.value.total) {
    form.value.done = form.value.total
  }
}

function onStatusChange(status: MediaStatus) {
  const current: MediaItem = {
    ...form.value,
    startDate: form.value.startDate || null,
    date: form.value.date || null,
  }
  const result = applyMediaStatusChange(current, status)
  form.value.status = result.status
  form.value.done = result.done
  form.value.total = result.total
  form.value.startDate = result.startDate ?? ''
  form.value.date = result.date ?? ''
}

function normalizeTotal() {
  let value = Number(form.value.total)
  if (!Number.isFinite(value) || value < 1) {
    value = isWholeUnitType(form.value.type) ? 1 : defaultTotal(form.value.type)
  }
  if (isWholeUnitType(form.value.type)) value = 1
  form.value.total = Math.floor(value)
  if (form.value.done > form.value.total) {
    form.value.done = form.value.total
  }
}

function normalizeDone() {
  let value = Number(form.value.done)
  if (!Number.isFinite(value) || value < 0) value = 0
  if (value > form.value.total) value = form.value.total
  form.value.done = Math.floor(value)
}

function incrementTotal() {
  if (!isWholeUnitType(form.value.type)) form.value.total++
}

function decrementTotal() {
  if (isWholeUnitType(form.value.type)) return
  if (form.value.total > 1) {
    form.value.total--
    if (form.value.done > form.value.total) {
      form.value.done = form.value.total
    }
  }
}

function incrementDone() {
  if (form.value.done < form.value.total) {
    form.value.done++
  }
}

function decrementDone() {
  if (form.value.done > 0) {
    form.value.done--
  }
}

function formatDisplayDate(date: string) {
  return dayjs(date).format('YY/MM/DD')
}

function clearDate(target: 'start' | 'end') {
  if (target === 'start') {
    form.value.startDate = ''
  } else {
    form.value.date = ''
  }
}

function openDatePicker(target: 'start' | 'end') {
  const storedDate = target === 'start' ? form.value.startDate : form.value.date
  const parsed = dayjs(storedDate || undefined)
  const selectedDate = parsed.isValid() ? parsed : dayjs()
  const year = selectedDate.year()
  const earliestYear = Math.min(1970, year)
  const latestYear = Math.max(2099, year)

  datePickerTarget.value = target
  dateDraft.value = { year, month: selectedDate.month() + 1, day: selectedDate.date() }
  datePickerYears.value = Array.from(
    { length: latestYear - earliestYear + 1 },
    (_, index) => latestYear - index,
  )
  showDatePicker.value = true
}

function onDateConfirm() {
  const formatted = datePickerMonth.value.date(dateDraft.value.day).format('YYYY-MM-DD')
  if (datePickerTarget.value === 'start') {
    form.value.startDate = formatted
  } else {
    form.value.date = formatted
  }
  showDatePicker.value = false
}

function onSubmit() {
  if (seasonInput.value && !seasonInput.value.reportValidity()) return
  normalizeTotal()
  normalizeDone()
  if (!form.value.name || form.value.total <= 0) {
    return window.alert('请填写名称')
  }
  const { author, tvRegion, season, ...values } = form.value
  const savedAuthor = normalizeAuthor(values.type, author)
  const savedSeason = normalizeSeason(values.type, season)
  const payload: MediaItem = {
    ...values,
    name: savedSeason ? withoutSeasonSuffix(values.name, savedSeason) : values.name,
    ...(savedAuthor ? { author: savedAuthor } : {}),
    ...(values.type === 'tv' ? { tvRegion: tvRegion ?? 'other' } : {}),
    ...(savedSeason ? { season: savedSeason } : {}),
    startDate: values.type === 'movie' ? null : values.startDate || null,
    date: values.date || null,
  }
  emit('submit', payload)
  visible.value = false
}

function onCancel() {
  emit('cancel')
  visible.value = false
}
</script>

<style scoped>
.dialog-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--color-background-secondary);
}

.dialog-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--spacing-md);
  border-bottom: 1px solid var(--color-separator);
  background: var(--color-background-card);
}

.dialog-title {
  font-size: 17px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.header-btn {
  font-size: 17px;
  background: none;
  border: none;
  cursor: pointer;
  padding: var(--spacing-xs) var(--spacing-sm);
}

.cancel-btn {
  color: var(--color-primary);
}

.save-btn {
  color: var(--color-primary);
  font-weight: 600;
}

.dialog-content {
  flex: 1;
  padding: var(--spacing-md);
  overflow-y: auto;
}

.form-section {
  margin-bottom: var(--spacing-md);
}

.form-section.half {
  flex: 1;
  min-width: 0;
}

.form-row {
  display: flex;
  gap: var(--spacing-md);
}

.date-form-row .form-section {
  flex: 1;
  min-width: 0;
}

@media (max-width: 340px) {
  .date-form-row {
    flex-direction: column;
    gap: 0;
  }
}

.progress-form-row--want {
  justify-content: center;
}

.progress-form-row--want .form-section {
  flex: none;
  width: 100%;
  max-width: 280px;
}

.progress-form-row--want .form-label {
  text-align: center;
}

.form-label {
  display: block;
  font-size: 13px;
  font-weight: 500;
  color: var(--color-text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.02em;
  margin-bottom: var(--spacing-sm);
}

.form-input {
  width: 100%;
  padding: var(--spacing-md);
  font-size: 17px;
  color: var(--color-text-primary);
  background: var(--color-background-card);
  border: none;
  border-radius: var(--radius-md);
  outline: none;
  transition: box-shadow 0.2s ease;
}

.form-input:focus {
  box-shadow: 0 0 0 3px var(--color-primary-soft);
}

.form-input::placeholder {
  color: var(--color-text-tertiary);
}

.stepper-container {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  background: var(--color-background-card);
  border-radius: var(--radius-md);
  padding: var(--spacing-sm);
}

.stepper-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  background: var(--color-primary-soft);
  border: none;
  border-radius: var(--radius-sm);
  color: var(--color-primary);
  cursor: pointer;
  transition: opacity 0.2s ease;
}

.stepper-btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.stepper-btn:active:not(:disabled) {
  opacity: 0.7;
}

.stepper-input {
  flex: 1;
  min-width: 0;
  width: 100%;
  padding: 8px 4px;
  font-size: 18px;
  font-weight: 600;
  text-align: center;
  color: var(--color-text-primary);
  background: transparent;
  border: none;
  outline: none;
  -moz-appearance: textfield;
  appearance: textfield;
}

.stepper-input:focus {
  box-shadow: 0 0 0 2px var(--color-primary-soft);
  border-radius: var(--radius-sm);
}

.stepper-input::-webkit-outer-spin-button,
.stepper-input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

.stepper-input:read-only {
  color: var(--color-text-secondary);
}

.choice-field {
  min-width: 0;
  padding: 0;
  border: 0;
}

.option-group {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  gap: 4px;
  background: var(--color-background-card);
  border-radius: var(--radius-md);
  padding: 4px;
}

.option-btn {
  min-height: 40px;
  padding: 4px;
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-secondary);
  background: transparent;
  border: none;
  border-radius: var(--radius-sm);
  cursor: pointer;
  text-align: center;
  transition: all 0.2s ease;
}

.option-btn[aria-pressed='true'] {
  background: var(--color-primary);
  color: white;
}

.tv-region-field {
  margin-bottom: var(--spacing-sm);
}

.season-field {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-sm);
}

.season-label {
  margin: 0;
}

.season-control {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  padding: 0 var(--spacing-sm);
  border-radius: var(--radius-md);
  background: var(--color-background-card);
  color: var(--color-text-secondary);
  font-size: 13px;
}

.season-input {
  flex: none;
  width: 5ch;
  min-height: 44px;
  font-size: 16px;
  font-variant-numeric: tabular-nums;
}

.more-summary {
  padding: 12px;
  border-radius: var(--radius-md);
  background: var(--color-background-card);
  color: var(--color-text-primary);
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
}

.more-content {
  margin-top: var(--spacing-md);
}

.color-picker {
  display: flex;
  gap: var(--spacing-sm);
  flex-wrap: wrap;
  padding: var(--spacing-md);
  background: var(--color-background-card);
  border-radius: var(--radius-md);
}

.color-option {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease;
}

.color-option:active {
  transform: scale(0.95);
}

.color-option[aria-pressed='true'] {
  box-shadow:
    0 0 0 3px var(--color-background-card),
    0 0 0 5px currentColor;
}

.date-field {
  display: flex;
  align-items: center;
  gap: 4px;
}

.date-picker-btn {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex: 1;
  gap: 4px;
  min-width: 0;
  min-height: 44px;
  padding: 0 var(--spacing-sm);
  font-size: 15px;
  color: var(--color-text-primary);
  background: var(--color-background-card);
  border: none;
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: opacity 0.2s ease;
  white-space: nowrap;
}

.date-clear-btn {
  flex-shrink: 0;
  width: 32px;
  height: 44px;
  font-size: 22px;
  line-height: 1;
  color: var(--color-text-tertiary);
  background: var(--color-background-card);
  border: none;
  border-radius: var(--radius-md);
  cursor: pointer;
  transition:
    color 0.2s ease,
    opacity 0.2s ease;
}

.date-clear-btn:active {
  color: var(--color-health-red);
  opacity: 0.8;
}

.date-picker-btn:active {
  opacity: 0.7;
}

.date-picker-btn .placeholder {
  color: var(--color-text-tertiary);
}

.date-picker-btn svg {
  flex-shrink: 0;
  width: 16px;
  height: 16px;
  color: var(--color-text-tertiary);
}

.date-picker-form {
  padding: var(--spacing-md);
  padding-bottom: calc(var(--spacing-md) + env(safe-area-inset-bottom, 0px));
  background: var(--color-background-secondary);
}

.date-picker-selects {
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) repeat(2, minmax(0, 1fr));
  gap: var(--spacing-sm);
  margin: var(--spacing-md) 0;
}

.date-select {
  min-height: 44px;
  padding: 0 var(--spacing-sm);
  border: 1px solid var(--color-border);
}

:global(html.dark) .date-select {
  color-scheme: dark;
}

.date-picker-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--spacing-sm);
}

.date-picker-actions button {
  min-height: 44px;
}
</style>
