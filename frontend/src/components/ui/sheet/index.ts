import { cva } from 'class-variance-authority'

export { default as Sheet } from './Sheet.vue'
export { default as SheetClose } from './SheetClose.vue'
export { default as SheetContent } from './SheetContent.vue'
export { default as SheetDescription } from './SheetDescription.vue'
export { default as SheetFooter } from './SheetFooter.vue'
export { default as SheetHeader } from './SheetHeader.vue'
export { default as SheetTitle } from './SheetTitle.vue'
export { default as SheetTrigger } from './SheetTrigger.vue'

/**
 * Sides are logical so the sheet mirrors itself in RTL: `start` is the left
 * edge in LTR and the right edge in RTL, `end` the opposite. Slide animations
 * are direction-specific, hence the explicit `ltr:`/`rtl:` variants.
 */
export type SheetSide = 'start' | 'end' | 'top' | 'bottom'

export const sheetContentVariants = cva(
  'bg-popover text-popover-foreground fixed z-50 flex flex-col gap-4 bg-clip-padding text-sm shadow-lg transition duration-200 ease-in-out data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0',
  {
    variants: {
      side: {
        start:
          'inset-y-0 start-0 h-full w-3/4 border-e sm:max-w-sm ltr:data-[state=open]:slide-in-from-left-10 rtl:data-[state=open]:slide-in-from-right-10 ltr:data-[state=closed]:slide-out-to-left-10 rtl:data-[state=closed]:slide-out-to-right-10',
        end: 'inset-y-0 end-0 h-full w-3/4 border-s sm:max-w-sm ltr:data-[state=open]:slide-in-from-right-10 rtl:data-[state=open]:slide-in-from-left-10 ltr:data-[state=closed]:slide-out-to-right-10 rtl:data-[state=closed]:slide-out-to-left-10',
        top: 'inset-x-0 top-0 h-auto border-b data-[state=open]:slide-in-from-top-10 data-[state=closed]:slide-out-to-top-10',
        bottom:
          'inset-x-0 bottom-0 h-auto border-t data-[state=open]:slide-in-from-bottom-10 data-[state=closed]:slide-out-to-bottom-10',
      },
    },
    defaultVariants: {
      side: 'end',
    },
  },
)
