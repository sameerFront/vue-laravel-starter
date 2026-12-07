import './assets/main.css'
import '@fontsource/ibm-plex-sans-arabic/400.css'
import '@fontsource/ibm-plex-sans-arabic/500.css'
import '@fontsource/ibm-plex-sans-arabic/600.css'
import '@fontsource/ibm-plex-sans-arabic/700.css'

import { createPinia } from 'pinia'
import { createApp } from 'vue'

import { configureApi } from './api'
import App from './App.vue'
import { setupAuth } from './plugins/auth'
import { setupDocumentTitle } from './plugins/documentTitle'
import { i18n } from './plugins/i18n'
import router from './router'
import { initLocale } from './stores/locale'
import { initTheme } from './stores/theme'

const app = createApp(App)

app.use(createPinia())
app.use(i18n)
initTheme()

// The API answers in the active locale (Laravel's SetLocale middleware).
configureApi({ getLocale: () => i18n.global.locale.value })
setupAuth(router)
setupDocumentTitle(router)

app.use(router)

void initLocale().finally(() => app.mount('#app'))
