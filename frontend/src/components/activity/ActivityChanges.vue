<script setup lang="ts">
import { ArrowRightIcon } from '@lucide/vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import { useFormat } from '@/composables/useFormat'
import type { ActivityChanges } from '@/types/activity'

/** Field-by-field diff of a model event: old value → new value. */
const props = defineProps<{ changes: ActivityChanges }>()

const { t, te } = useI18n()
const { dateTime } = useFormat()

const DATE_FIELDS = new Set(['email_verified_at'])

interface DiffRow {
  field: string
  label: string
  hasOld: boolean
  old: string | null
  next: string | null
}

const rows = computed<DiffRow[]>(() => {
  const attributes = props.changes.attributes ?? {}
  const old = props.changes.old
  const fields = [...new Set([...Object.keys(attributes), ...Object.keys(old ?? {})])]

  return fields.map((field) => ({
    field,
    label: fieldLabel(field),
    hasOld: old !== undefined,
    old: old ? display(field, old[field]) : null,
    next: display(field, attributes[field]),
  }))
})

function fieldLabel(field: string): string {
  const key = `activity.fields.${field}`
  return te(key) ? t(key) : field
}

/** Display text for a value; `null` (shown as an em dash) when empty. */
function display(field: string, value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null
  if (DATE_FIELDS.has(field) && !Number.isNaN(Date.parse(String(value)))) {
    return dateTime(String(value))
  }
  return typeof value === 'object' ? JSON.stringify(value) : String(value)
}
</script>

<template>
  <dl class="grid gap-2 text-sm sm:grid-cols-[minmax(7rem,auto)_1fr] sm:gap-x-4">
    <template v-for="row in rows" :key="row.field">
      <dt class="text-muted-foreground font-medium" :data-test="`diff-field-${row.field}`">
        {{ row.label }}
      </dt>
      <dd
        class="flex min-w-0 flex-wrap items-center gap-2 max-sm:mb-1"
        :data-test="`diff-value-${row.field}`"
      >
        <template v-if="row.hasOld">
          <del
            class="text-muted-foreground decoration-muted-foreground/60 min-w-0 break-all line-through"
            data-test="diff-old"
          >
            <span class="sr-only">{{ t('activity.changes.before') }}</span>
            <span v-if="row.old !== null" dir="auto">{{ row.old }}</span>
            <template v-else>
              <span aria-hidden="true">—</span>
              <span class="sr-only">{{ t('activity.changes.empty') }}</span>
            </template>
          </del>
          <ArrowRightIcon
            class="text-muted-foreground size-3.5 shrink-0 rtl:rotate-180"
            aria-hidden="true"
          />
        </template>
        <ins
          class="min-w-0 rounded-sm bg-emerald-500/10 px-1.5 py-0.5 font-medium break-all text-emerald-800 no-underline dark:text-emerald-300"
          data-test="diff-new"
        >
          <span class="sr-only">{{ t('activity.changes.after') }}</span>
          <span v-if="row.next !== null" dir="auto">{{ row.next }}</span>
          <template v-else>
            <span aria-hidden="true">—</span>
            <span class="sr-only">{{ t('activity.changes.empty') }}</span>
          </template>
        </ins>
      </dd>
    </template>
  </dl>
</template>
