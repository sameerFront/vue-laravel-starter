<script setup lang="ts">
import { ChevronDownIcon } from '@lucide/vue'
import { computed, ref } from 'vue'
import { I18nT, useI18n } from 'vue-i18n'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { useFormat } from '@/composables/useFormat'
import type { Activity } from '@/types/activity'

import ActivityChanges from './ActivityChanges.vue'
import { eventStyle, isActivityEvent, MODEL_EVENTS } from './events'

const props = defineProps<{
  activity: Activity
  /** Pre-formatted relative time ("5 minutes ago"), refreshed by the page. */
  relativeTime: string
}>()

const { t, te } = useI18n()
const { number, dateTime } = useFormat()

const open = ref(false)

const event = computed(() => props.activity.event)
const style = computed(() => eventStyle(event.value))
const eventLabel = computed(() =>
  isActivityEvent(event.value) ? t(`activity.events.${event.value}`) : t('activity.events.other'),
)

/** Model events without a causer come from the system (seeders, console); others are unknown. */
const causerName = computed(
  () =>
    props.activity.causer?.name ??
    (MODEL_EVENTS.has(event.value ?? '')
      ? t('activity.causer.system')
      : t('activity.causer.unknown')),
)

const subjectLabel = computed(() => {
  const { subject_type: type, subject_id: id } = props.activity
  if (!type || id === null) return type ?? '—'
  const formattedId = number(id, { useGrouping: false })
  const key = `activity.subject.${type}`
  return te(key)
    ? t(key, { id: formattedId })
    : t('activity.subject.other', { type, id: formattedId })
})

const stringProperty = (name: string): string | null => {
  const value = props.activity.properties[name]
  return typeof value === 'string' && value !== '' ? value : null
}
const email = computed(() => stringProperty('email'))
const ip = computed(() => stringProperty('ip'))

const keypath = computed(() => {
  const value = event.value
  if (value === 'login_failed') {
    return email.value ? 'activity.sentence.login_failed' : 'activity.sentence.login_failedNoEmail'
  }
  return isActivityEvent(value) ? `activity.sentence.${value}` : 'activity.sentence.other'
})

const changeCount = computed(() => {
  const { attributes, old } = props.activity.changes ?? {}
  return new Set([...Object.keys(attributes ?? {}), ...Object.keys(old ?? {})]).size
})

const absoluteTime = computed(() =>
  props.activity.created_at ? dateTime(props.activity.created_at) : undefined,
)
</script>

<template>
  <li class="flex gap-3 px-4 py-4 sm:gap-4 sm:px-6" :data-test="`activity-${activity.id}`">
    <span
      :class="[
        'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full ring-1 ring-inset',
        style.tone,
      ]"
      data-test="event-icon"
      :data-event="activity.event ?? 'other'"
      aria-hidden="true"
    >
      <component :is="style.icon" :class="['size-4', style.directional && 'rtl:-scale-x-100']" />
    </span>

    <div class="grid min-w-0 flex-1 gap-1.5">
      <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
        <I18nT
          :keypath="keypath"
          tag="p"
          scope="global"
          class="min-w-0 text-sm leading-6"
          data-test="sentence"
        >
          <template #causer>
            <bdi class="font-medium" data-test="causer">{{ causerName }}</bdi>
          </template>
          <template #subject>
            <span class="font-medium">{{ subjectLabel }}</span>
          </template>
          <template #email>
            <bdi class="font-medium">{{ email }}</bdi>
          </template>
          <template #description>
            <span>{{ activity.description }}</span>
          </template>
        </I18nT>

        <time
          v-if="activity.created_at"
          :datetime="activity.created_at"
          :title="absoluteTime"
          class="text-muted-foreground shrink-0 text-xs"
          data-test="time"
        >
          {{ relativeTime }}
        </time>
      </div>

      <div class="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        <Badge variant="outline" data-test="event-badge">{{ eventLabel }}</Badge>
        <span v-if="ip" data-test="ip">{{ t('activity.ip', { ip }) }}</span>
      </div>

      <Collapsible v-if="changeCount > 0" v-model:open="open">
        <CollapsibleTrigger as-child>
          <Button
            variant="ghost"
            size="xs"
            class="text-muted-foreground -ms-2 w-fit"
            data-test="toggle-changes"
          >
            <ChevronDownIcon
              :class="['transition-transform', open && 'rotate-180']"
              aria-hidden="true"
            />
            {{
              open
                ? t('activity.changes.hide')
                : t('activity.changes.show', { count: number(changeCount) })
            }}
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent
          class="data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down overflow-hidden"
        >
          <div class="bg-muted/40 mt-1 rounded-lg border p-3" data-test="changes">
            <ActivityChanges :changes="activity.changes" />
          </div>
        </CollapsibleContent>
      </Collapsible>
    </div>
  </li>
</template>
