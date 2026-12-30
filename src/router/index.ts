import { nextTick } from 'vue'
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

/** 视图切换用 View Transitions API，不支持时自动降级为淡入过渡 */
router.beforeEach((to, from) => {
  document.title = `LuckyDraw · ${String(to.meta.title ?? '抽奖')}`
  // 首次加载不触发 View Transition，避免初始快照蒙层
  if (!from.name) return true
  const startViewTransition = document.startViewTransition
  if (!startViewTransition) return true
  return new Promise<void>((resolve) => {
    const transition = startViewTransition.call(document, () => {
      return new Promise<void>((resolveDom) => {
        let settled = false
        const finish = () => {
          if (settled) return
          settled = true
          stop()
          nextTick(() => {
            resolve()
            resolveDom()
          })
        }
        const stop = router.afterEach(finish)
        window.setTimeout(finish, 400)
      })
    })
    void transition.finished.catch(() => undefined)
  })
})

export default router
