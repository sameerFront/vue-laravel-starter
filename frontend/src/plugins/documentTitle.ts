import type { Router } from 'vue-router'
import { watch } from 'vue'

import { i18n } from '@/plugins/i18n'

/** Keeps `document.title` in sync with the route's `titleKey` and the active locale. */
export function setupDocumentTitle(router: Router): void {
  const update = () => {
    const appName = i18n.global.t('app.name')
    const titleKey = router.currentRoute.value.meta.titleKey
    document.title = titleKey ? `${i18n.global.t(titleKey)} · ${appName}` : appName
  }

  router.afterEach(update)
  watch(i18n.global.locale, update)
}
