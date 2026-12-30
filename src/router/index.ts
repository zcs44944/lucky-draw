import { createRouter, createWebHashHistory } from 'vue-router'
import DrawView from '@/views/DrawView.vue'
import SettingsView from '@/views/SettingsView.vue'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'draw', component: DrawView, meta: { title: '抽奖' } },
    { path: '/settings', name: 'settings', component: SettingsView, meta: { title: '设置' } },
  ],
})

router.beforeEach((to) => {
  document.title = `LuckyDraw · ${String(to.meta.title ?? '抽奖')}`
  return true
})

export default router
