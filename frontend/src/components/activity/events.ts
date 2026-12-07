import {
  ActivityIcon,
  LogInIcon,
  LogOutIcon,
  PencilIcon,
  RotateCcwIcon,
  ShieldAlertIcon,
  Trash2Icon,
  UserPlusIcon,
} from '@lucide/vue'
import type { Component } from 'vue'

/** Events the backend writes (model events on the users log, auth events on the auth log). */
export const ACTIVITY_EVENTS = [
  'created',
  'updated',
  'deleted',
  'restored',
  'login',
  'logout',
  'login_failed',
] as const

export type ActivityEvent = (typeof ACTIVITY_EVENTS)[number]

/** Model events: their entries have a subject and, usually, a diff. */
export const MODEL_EVENTS: ReadonlySet<string> = new Set([
  'created',
  'updated',
  'deleted',
  'restored',
])

export function isActivityEvent(value: unknown): value is ActivityEvent {
  return typeof value === 'string' && (ACTIVITY_EVENTS as readonly string[]).includes(value)
}

interface EventStyle {
  icon: Component
  /** Classes for the round icon marker (tinted background + foreground). */
  tone: string
  /** Mirror arrow-like icons in RTL. */
  directional?: boolean
}

const STYLES: Record<ActivityEvent | 'other', EventStyle> = {
  created: {
    icon: UserPlusIcon,
    tone: 'bg-emerald-500/10 text-emerald-700 ring-emerald-500/20 dark:text-emerald-400',
  },
  updated: {
    icon: PencilIcon,
    tone: 'bg-sky-500/10 text-sky-700 ring-sky-500/20 dark:text-sky-400',
  },
  deleted: {
    icon: Trash2Icon,
    tone: 'bg-destructive/10 text-destructive ring-destructive/20',
  },
  restored: {
    icon: RotateCcwIcon,
    tone: 'bg-violet-500/10 text-violet-700 ring-violet-500/20 dark:text-violet-400',
  },
  login: {
    icon: LogInIcon,
    tone: 'bg-primary/10 text-primary ring-primary/20',
    directional: true,
  },
  logout: {
    icon: LogOutIcon,
    tone: 'bg-muted text-muted-foreground ring-border',
    directional: true,
  },
  login_failed: {
    icon: ShieldAlertIcon,
    tone: 'bg-amber-500/10 text-amber-700 ring-amber-500/20 dark:text-amber-400',
  },
  other: {
    icon: ActivityIcon,
    tone: 'bg-muted text-muted-foreground ring-border',
  },
}

export function eventStyle(event: string | null): EventStyle {
  return isActivityEvent(event) ? STYLES[event] : STYLES.other
}
