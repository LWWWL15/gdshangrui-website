import { type RouteRecordRaw } from 'vue-router'

export const routes: RouteRecordRaw[] = [
  {
    // 经销商专用页：不进 LangLayout（无站点导航），noindex、不进 sitemap。
    // URL 带 v2026 后缀增加隐蔽性，后缀可按年份更换。
    path: '/:lang(cn|mic|vn|ru)/v2026',
    component: () => import('@/views/DealerView.vue'),
  },
  {
    path: '/:lang(cn|mic|vn|ru)',
    component: () => import('@/views/LangLayout.vue'),
    children: [
      { path: '', component: () => import('@/views/HomeView.vue') },
      { path: 'about', component: () => import('@/views/AboutView.vue') },
      { path: 'products', component: () => import('@/views/AllProductsView.vue') },
      { path: 'products/series', component: () => import('@/views/ProductsView.vue') },
      { path: 'products/:seriesId', component: () => import('@/views/ProductSeriesView.vue') },
      { path: 'products/:seriesId/:modelId', component: () => import('@/views/ProductModelView.vue') },
      { path: 'blog', component: () => import('@/views/BlogView.vue') },
      { path: 'blog/:slug', component: () => import('@/views/BlogDetailView.vue') },
      { path: 'contact', component: () => import('@/views/ContactView.vue') },
      { path: 'tools', component: () => import('@/views/ToolsView.vue') },
      { path: 'tools/pressure-calculator', component: () => import('@/views/PressureCalculatorView.vue') },
      { path: 'tools/ground-pressure-calculator', component: () => import('@/views/GroundPressureCalculator.vue') },
      { path: 'tools/container-loading', component: () => import('@/views/ContainerLoadingView.vue') },
      { path: '404', component: () => import('@/views/NotFoundView.vue') },
      { path: 'gallery', component: () => import('@/views/GalleryView.vue') },
      { path: 'certification', component: () => import('@/views/CertificationView.vue') },
      { path: 'privacy', component: () => import('@/views/PrivacyView.vue') },
      { path: 'terms', component: () => import('@/views/TermsView.vue') },
    ]
  },
  {
    path: '/',
    redirect: () => {
      const lang = navigator.language || ''
      if (lang.toLowerCase().startsWith('zh')) {
        return '/cn/'
      }
      return '/mic/'
    }
  },
  { path: '/:pathMatch(.*)*', redirect: (to) => {
    const lang = (navigator.language || '').toLowerCase().startsWith('zh') ? 'cn' : 'mic'
    return `/${lang}/404`
  }},
]