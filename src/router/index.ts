import { createRouter, createWebHashHistory } from 'vue-router'
import DrawView from '@/views/DrawView.vue'
import ManageView from '@/views/ManageView.vue'
import SettingsView from '@/views/SettingsView.vue'
import AdminHiddenView from '@/views/AdminHiddenView.vue'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'draw', component: DrawView, meta: { title: '抽奖' } },
    { path: '/manage', name: 'manage', component: ManageView, meta: { title: '名单与奖项' } },
    { path: '/settings', name: 'settings', component: SettingsView, meta: { title: '设置' } },
    { path: '/admin', name: 'admin', component: AdminHiddenView, meta: { title: '定向配置', hidden: true } },
  ],
})

// 视图切换使用 View Transitions API，不支持时自动降级
router.beforeEach((to) => {
  const title = String(to.meta.title ?? '抽奖')
  if (!document.startViewTransition) return true
  document.startViewTransition(() => {
    document.title = `LuckyDraw · ${title}`
  })
  return true
})

export default router
