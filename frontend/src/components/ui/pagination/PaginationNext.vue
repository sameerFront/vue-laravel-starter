<script setup lang="ts">
import type { PaginationNextProps } from 'reka-ui'

import type { HTMLAttributes } from 'vue'
import type { ButtonVariants } from '@/components/ui/button'
import { ChevronRightIcon } from '@lucide/vue'
import { reactiveOmit } from '@vueuse/core'
import { cn } from 'cn'
import { PaginationNext, useForwardProps } from 'reka-ui'
import { buttonVariants } from '@/components/ui/button'

const props = withDefaults(
  defineProps<
    PaginationNextProps & {
      size?: ButtonVariants['size']
      class?: HTMLAttributes['class']
      /** Button text (visually hidden below `sm`); pass a translated string. */
      label?: string
    }
  >(),
  {
    size: 'default',
    label: 'Next',
  },
)

const delegatedProps = reactiveOmit(props, 'class', 'size', 'label')
const forwarded = useForwardProps(delegatedProps)
</script>

<template>
  <PaginationNext
    data-slot="pagination-next"
    :class="cn(buttonVariants({ variant: 'ghost', size }), 'pe-1.5!', props.class)"
    v-bind="forwarded"
  >
    <slot>
      <span class="sr-only sm:not-sr-only">{{ label }}</span>
      <ChevronRightIcon data-icon="inline-end" class="rtl:rotate-180" aria-hidden="true" />
    </slot>
  </PaginationNext>
</template>
