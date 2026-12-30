import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import './style.css'
import './assets/themes/festive.css'
import './assets/themes/tech.css'
import './assets/themes/minimal.css'

createApp(App).use(createPinia()).use(router).mount('#app')
