<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useHead } from '@unhead/vue'
import { dealerSeries } from '@/data/dealerProducts'
import type { DealerSeries } from '@/data/dealerProducts'

const route = useRoute()
const lang = computed(() => (route.params.lang as string) || 'cn')

// 俄语页：WhatsApp 在俄罗斯被封禁 → 改电话直达（2026-12-29 主人规则）
const isRu = computed(() => lang.value === 'ru')

// 系列名按当前语言
function seriesName(s: DealerSeries): string {
  const map: Record<string, string> = {
    cn: s.nameCn, mic: s.nameMic, vn: s.nameVn, ru: s.nameRu,
  }
  return map[lang.value] || s.nameCn
}

const activeId = ref(dealerSeries[0]?.id || '')
const activeSeries = computed(() => dealerSeries.find(s => s.id === activeId.value))

function select(id: string) {
  activeId.value = id
}

function modelName(m: { nameCn: string; nameMic: string; nameVn?: string; nameRu?: string }): string {
  const map: Record<string, string | undefined> = {
    cn: m.nameCn, mic: m.nameMic, vn: m.nameVn, ru: m.nameRu,
  }
  return map[lang.value] || m.nameMic || m.nameCn
}

const contact = {
  phone: '+86 139-2915-1908',
  whatsapp: 'https://wa.me/8613929151908',
  email: 'caya15@qq.com',
}

// 俄语页：WhatsApp 在俄罗斯被封禁 → 联系条改走电话（2026-12-29 主人规则）
const phoneHref = computed(() => (isRu.value ? 'tel:+8613929151908' : contact.whatsapp))

const text = computed(() => {
  const L = lang.value
  return {
    phoneLabel: L === 'ru' ? 'Телефон' : L === 'cn' ? '电话 / WhatsApp' : 'Phone / WhatsApp',
    emailLabel: L === 'cn' ? '邮箱' : 'Email',
    empty: L === 'cn' ? '该系列产品整理中' : 'Products coming soon',
  }
})

// 经销商专用页：禁止搜索引擎收录
useHead({
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
  title: 'SHANG RUI — Products',
})
</script>

<template>
  <div class="dealer-page">
    <header class="dealer-bar">
      <div class="bar-inner">
        <div class="bar-brand">
          <span class="bar-name-cn">佛山市顺德区上锐机械有限公司</span>
          <span class="bar-name-en">FOSHAN SHUNDE SHANGRUI MACHINERY CO., LTD.</span>
        </div>
        <div class="bar-contact">
          <a :href="phoneHref" target="_blank" rel="noopener" class="bar-item">
            <span class="bar-label">{{ text.phoneLabel }}</span>
            <span class="bar-value">{{ contact.phone }}</span>
          </a>
          <a :href="`mailto:${contact.email}`" class="bar-item">
            <span class="bar-label">{{ text.emailLabel }}</span>
            <span class="bar-value">{{ contact.email }}</span>
          </a>
        </div>
      </div>
    </header>

    <div class="dealer-body">
      <nav class="series-nav">
        <button
          v-for="s in dealerSeries"
          :key="s.id"
          class="series-link"
          :class="{ active: s.id === activeId }"
          @click="select(s.id)"
        >{{ seriesName(s) }}</button>
      </nav>

      <main class="product-panel">
        <h2 class="panel-title">{{ activeSeries ? seriesName(activeSeries) : '' }}</h2>
        <div v-if="activeSeries && activeSeries.models.length" class="card-grid">
          <article v-for="m in activeSeries.models" :key="m.id" class="product-card">
            <div class="card-img">
              <img v-if="m.image" :src="m.image" :alt="m.model" loading="lazy" />
            </div>
            <div class="card-info">
              <h3 class="card-model">{{ m.model }}</h3>
              <p class="card-name">{{ modelName(m) }}</p>
              <ul class="card-specs">
                <li v-for="(sp, i) in m.specs" :key="i">
                  <span class="spec-label">{{ lang === 'cn' ? sp.labelCn : sp.labelMic }}</span>
                  <span class="spec-value">{{ sp.value }}</span>
                </li>
              </ul>
            </div>
          </article>
        </div>
        <p v-else class="empty">{{ text.empty }}</p>
      </main>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.dealer-page {
  min-height: 100vh;
  background: #f5f5f4;
  font-family: inherit;
}

.dealer-bar {
  background: #FF6B35;
  color: #fff;
  position: sticky;
  top: 0;
  z-index: 10;
  width: 100%;
}

.bar-inner {
  width: 100%;
  padding: 12px 32px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.bar-brand {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.bar-name-cn {
  font-size: 20px;
  font-weight: 700;
  letter-spacing: 1px;
}

.bar-name-en {
  font-size: 11px;
  letter-spacing: 0.5px;
  color: rgba(255, 255, 255, 0.85);
}

.bar-contact {
  display: flex;
  gap: 28px;
  flex-wrap: wrap;
}

.bar-item {
  display: flex;
  flex-direction: column;
  text-decoration: none;
  color: #fff;
}

.bar-label {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
}

.bar-value {
  font-size: 15px;
  font-weight: 600;
}

.dealer-body {
  width: 100%;
  padding: 24px 32px;
  display: grid;
  grid-template-columns: 200px 1fr;
  gap: 32px;
}

.series-nav {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.series-link {
  background: none;
  border: none;
  text-align: left;
  padding: 8px 0;
  font-size: 15px;
  color: #555;
  text-decoration: underline;
  text-underline-offset: 4px;
  text-decoration-color: #ccc;
  cursor: pointer;
  transition: color 0.15s, text-decoration-color 0.15s;

  &:hover { color: #111; }
  &.active {
    color: #111;
    font-weight: 600;
    text-decoration-color: #b8860b;
    text-decoration-thickness: 2px;
  }
}

.product-panel {
  background: #fff;
  border-radius: 8px;
  padding: 24px;
  min-height: 400px;
}

.panel-title {
  margin: 0 0 20px;
  font-size: 20px;
  color: #111;
}

.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 20px;
}

.product-card {
  border: 1px solid #e5e5e3;
  border-radius: 8px;
  overflow: hidden;
  background: #fff;
}

.card-img {
  aspect-ratio: 1 / 1;
  background: #fafafa;
  display: flex;
  align-items: center;
  justify-content: center;

  img {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
  }
}

.card-info {
  padding: 14px 16px;
}

.card-model {
  margin: 0;
  font-size: 16px;
  color: #111;
}

.card-name {
  margin: 4px 0 10px;
  font-size: 13px;
  color: #777;
}

.card-specs {
  list-style: none;
  margin: 0;
  padding: 0;
  font-size: 13px;

  li {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    padding: 4px 0;
    border-top: 1px dashed #eee;
  }
}

.spec-label { color: #888; flex-shrink: 0; }
.spec-value { color: #222; text-align: right; }

.empty {
  color: #999;
  font-size: 14px;
  padding: 60px 0;
  text-align: center;
}

@media (max-width: 768px) {
  .dealer-body {
    grid-template-columns: 1fr;
    gap: 16px;
    padding: 16px;
  }
  .series-nav {
    flex-direction: row;
    flex-wrap: wrap;
    gap: 12px 20px;
  }
  .bar-inner { padding: 10px 16px; }
  .bar-name-cn { font-size: 16px; }
}
</style>
