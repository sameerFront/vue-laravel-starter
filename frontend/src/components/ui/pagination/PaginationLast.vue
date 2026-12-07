<script setup lang="ts">
import type { PaginationLastProps } from 'reka-ui'

import type { HTMLAttributes } from 'vue'
import type { ButtonVariants } from '@/components/ui/button'
import { ChevronsRightIcon } from '@lucide/vue'
import { reactiveOmit } from '@vueuse/core'
import { cn } from 'cn'
import { PaginationLast, useForwardProps } from 'reka-ui'
import { buttonVariants } from '@/components/ui/button'

const props = withDefaults(
  defineProps<
    PaginationLastProps & {
      size?: ButtonVariants['size']
      class?: HTMLAttributes['class']
      /** Button text (visually hidden below `sm`); pass a translated string. */
      label?: string
    }
  >(),
  {
    size: 'default',
    label: 'Last',
  },
)

const delegatedProps = reactiveOmit(props, 'class', 'size', 'label')
const forwarded = useForwardProps(delegatedProps)
</script>

<template>
  <PaginationLast
    data-slot="pagination-last"
    :class="cn(buttonVariants({ variant: 'ghost', size }), '', props.class)"
    v-bind="forwarded"
  >
    <slot>
      <span class="sr-only sm:not-sr-only">{{ label }}</span>
      <ChevronsRightIcon data-icon="inline-end" class="rtl:rotate-180" aria-hidden="true" />
    </slot>
  </PaginationLast>
</template>
