import './assets/main.css'

import { createPinia } from 'pinia'
import { createApp } from 'vue'

import App from './App.vue'
import router from './router'
import { initTheme } from './stores/theme'

const app = createApp(App)

app.use(createPinia())
initTheme()
app.use(router)

app.mount('#app')
