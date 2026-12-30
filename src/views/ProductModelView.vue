<template>
  <div class="product-detail-page">
    <!-- Marquee Banner -->
    <div
      class="ticker-banner"
      :aria-label="t('滚动公告', 'Announcement ticker', 'Thông báo cuộn', 'Бегущая строка объявлений')"
    >
      <div class="ticker-track">
        <span
          v-for="n in 5"
          :key="n"
          class="ticker-item"
        >
          {{ t('所有产品出厂前均可提供试机视频和图片，也支持寄样品试机，如有需要请提前联系', 'All products can provide trial machine videos and photos before delivery. We also support sending samples for trial testing. Please contact us in advance if needed.', 'Tất cả sản phẩm có thể cung cấp video và hình ảnh chạy thử trước khi giao hàng. Chúng tôi cũng hỗ trợ gửi mẫu để chạy thử. Vui lòng liên hệ trước nếu cần.', 'Перед отгрузкой по любой модели может быть предоставлено видео и фото пробного запуска; также возможна отправка образцов для тестирования — при необходимости просим связаться с нами заранее.') }}
          <span class="dot">●</span>
        </span>
      </div>
    </div>

    <section class="page-hero" :style="{ background: heroBackground }">
      <div class="container">
        <nav class="breadcrumb">
          <router-link :to="`/${lang}/products`">{{ t('产品', 'Products', 'Sản phẩm', 'Продукция') }}</router-link>
          <span class="separator">/</span>
          <router-link :to="`/${lang}/products/${seriesId}`">{{ t(series?.cn, series?.mic,  series?.vn,  series?.ru) }}</router-link>
          <span class="separator">/</span>
          <span class="current">{{ model?.model }}</span>
        </nav>
        <h1>{{ model?.model?.replace(/立铣$/, '') }}</h1>
        <p v-if="model?.cn || model?.mic" class="model-title">{{ t(model?.cn, model?.mic,  model?.vn,  model?.ru) }}</p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="detail-grid">
          <!-- 产品图片 + 缩略图（左侧） -->
          <div class="product-image-wrap">
            <div class="product-image" :style="{ background: series?.color }">
              <span v-if="!currentImage" class="placeholder-icon">{{ series?.icon }}</span>
              <template v-else>
                <img :src="currentImage" :alt="altFor(currentImage, model?.model || '')" />
                <!-- 左右箭头 -->
                <template v-if="images.length > 1">
                  <button class="img-nav-btn img-prev" @click="prevImage" :aria-label="t('上一张图片', 'Previous image', 'Ảnh trước', 'Предыдущее изображение')">&lt;</button>
                  <button class="img-nav-btn img-next" @click="nextImage" :aria-label="t('下一张图片', 'Next image', 'Ảnh tiếp theo', 'Следующее изображение')">&gt;</button>
                </template>
              </template>
            </div>
            <!-- 缩略图条（在图片下方） -->
            <div v-if="images.length > 1" class="image-thumbnails">
              <button
                v-for="(img, idx) in images"
                :key="idx"
                class="thumb-btn"
                :class="{ active: idx === imageIndex }"
                @click="imageIndex = idx"
              >
                <img :src="img" :alt="altFor(img, `${model?.model || ''} - ${idx + 1}`)" loading="lazy" />
              </button>
            </div>
          </div>

          <!-- 产品信息（右侧） -->
          <div class="product-info">
            <!-- 产品参数 -->
            <div v-if="model?.specs && model.specs.length > 0" class="specs-section">
              <h2>{{ t('技术参数', 'Technical Specifications', 'Thông số kỹ thuật', 'Технические характеристики') }}</h2>
              <table class="specs-table">
                <tr v-for="spec in model.specs" :key="spec.keyCn">
                  <td class="spec-key">{{ t(spec.keyCn, spec.keyMic,  spec.keyVn,  spec.keyRu) }}</td>
                  <td class="spec-value">{{ t(spec.valueCn, spec.valueMic,  spec.valueVn,  spec.valueRu) }}</td>
                </tr>
              </table>
            </div>

            <!-- 复制链接 + 复制参数按钮（在规格有内容时显示） -->
            <div v-if="model?.specs && model.specs.length > 0" class="copy-link-wrap">
              <button class="btn btn-copy-link" @click="copyLink" :class="{ copied }">
                <svg v-if="!copied" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
                  <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
                </svg>
                <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
                {{ copied ? t('链接已复制', 'Link Copied', 'Đã sao chép liên kết', 'Ссылка скопирована') : t('复制产品链接', 'Copy Product Link', 'Sao chép liên kết sản phẩm', 'Скопировать ссылку на товар') }}
              </button>
              <button class="btn btn-copy-link" @click="copySpecs" :class="{ copied: specsCopied }">
                <svg v-if="!specsCopied" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                  <polyline points="14 2 14 8 20 8"/>
                  <line x1="16" y1="13" x2="8" y2="13"/>
                  <line x1="16" y1="17" x2="8" y2="17"/>
                  <polyline points="10 9 9 9 8 9"/>
                </svg>
                <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
                {{ specsCopied ? t('参数已复制', 'Specs Copied', 'Đã sao chép thông số', 'Характеристики скопированы') : t('复制产品参数', 'Copy Product Specs', 'Sao chép thông số sản phẩm', 'Скопировать характеристики товара') }}
              </button>
            </div>

            <!-- 待补充提示 -->
            <div v-else class="specs-placeholder">
              <p>{{ t('产品参数待补充，请联系我们获取详细信息。', 'Specifications to be updated. Please contact us for details.', 'Thông số sản phẩm đang được cập nhật. Vui lòng liên hệ với chúng tôi để biết chi tiết.', 'Технические характеристики уточняются. Пожалуйста, свяжитесь с нами для получения подробной информации.') }}</p>
            </div>

            <!-- 产品特点 -->
            <div v-if="model?.features && model.features.length > 0" class="features-section">
              <h2>{{ t('产品特点', 'Features', 'Tính năng', 'Особенности') }}</h2>
              <ul class="features-list">
                <li v-for="(feature, idx) in model.features" :key="idx">
                  {{ t(feature.cn, feature.mic,  feature.vn,  feature.ru) }}
                </li>
              </ul>
            </div>

            <!-- 询价按钮 -->
            <div class="cta-buttons">
              <router-link :to="`/${lang}/contact`" class="btn btn-primary btn-lg">
                {{ t('立即询价', 'Get a Quote', 'Nhận báo giá', 'Запросить цену') }}
              </router-link>
              <!-- 俄语页：WhatsApp 在俄罗斯被封禁 → 改成电话直达（2026-12-29 主人规则） -->
              <a v-if="isRu" href="tel:+8613929151908" class="btn btn-whatsapp btn-lg">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/>
                </svg>
              </a>
              <a v-else :href="`https://wa.me/8613929151908?text=${whatsappText}`" target="_blank" class="btn btn-whatsapp btn-lg">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.363z"/>
                </svg>
              </a>
            </div>
          </div>
        </div>

        <!-- 产品详述横版区块（SEO 内容包，各语言独立撰写） -->
        <div v-if="seoPack?.description || (seoPack?.faq && seoPack.faq.length > 0)" class="detail-banner">
          <div class="detail-banner-inner">
            <div v-if="seoPack?.description" class="detail-desc">
              <h2>{{ t('产品详述', 'Product Description', 'Mô tả sản phẩm', 'Описание продукции') }}</h2>
              <p class="detail-desc-text">{{ seoPack.description }}</p>
            </div>
            <div v-if="seoPack?.faq && seoPack.faq.length > 0" class="detail-faq">
              <h2>{{ t('常见问题', 'FAQ', 'Câu hỏi thường gặp', 'Часто задаваемые вопросы') }}</h2>
              <dl class="faq-list">
                <div v-for="(item, idx) in seoPack.faq" :key="idx" class="faq-item">
                  <dt>{{ item.q }}</dt>
                  <dd>{{ item.a }}</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>

        <!-- 同系列参数对比表（2026-11-19：真 HTML 表格，利于 AI 摘引与收录） -->
        <div v-if="compareTable" class="compare-table-wrap">
          <h2>{{ t('同系列型号参数对比', 'Compare Models in This Series', 'So sánh các mẫu trong dòng', 'Сравнение моделей серии') }}</h2>
          <div class="compare-scroll">
            <table class="compare-table">
              <thead>
                <tr>
                  <th class="compare-key">{{ t('参数', 'Specification', 'Thông số', 'Параметр') }}</th>
                  <th
                    v-for="(name, i) in compareTable.models"
                    :key="i"
                    :class="{ 'is-current': i === compareTable.currentIdx }"
                  >
                    <router-link
                      v-if="i !== compareTable.currentIdx"
                      :to="`/${lang}/products/${seriesId}/${series!.models.filter(m => m.specs && m.specs.length > 0)[i].id}`"
                    >{{ name }}</router-link>
                    <template v-else>{{ name }}</template>
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in compareTable.rows" :key="row.key">
                  <td class="compare-key">{{ row.key }}</td>
                  <td
                    v-for="(v, i) in row.values"
                    :key="i"
                    :class="{ 'is-current': i === compareTable.currentIdx }"
                  >{{ v }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- 同系列其他型号 -->
        <div v-if="otherModels.length > 0" class="other-models">
          <h2>{{ t('同系列其他型号', 'Other Models in This Series', 'Các mẫu khác trong dòng này', 'Другие модели в этой серии') }}</h2>
          <div class="models-row">
            <router-link
              v-for="m in otherModels"
              :key="m.id"
              :to="`/${lang}/products/${seriesId}/${m.id}`"
              class="other-model-card"
              :class="{ active: m.id === modelId }"
            >
              <span class="model-name">{{ m.model.replace(/立铣$/, '') }}</span>
            </router-link>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import { useLang } from '@/composables/useLang'
import { getSeriesById, getModelById } from '@/data/products'
import { getSeoPack, getAltText } from '@/data/seo'

const { t, lang } = useLang()
const isZh = computed(() => lang.value === 'cn')
// 俄语页：WhatsApp 在俄罗斯被封禁 → 询价按钮改电话（2026-12-29 主人规则）
const isRu = computed(() => lang.value === 'ru')
const route = useRoute()

const seriesId = computed(() => route.params.seriesId as string)
const modelId = computed(() => route.params.modelId as string)

const series = computed(() => getSeriesById(seriesId.value))
const model = computed(() => getModelById(seriesId.value, modelId.value))
const images = computed(() => model.value?.images || [])
const currentImage = computed(() => images.value[imageIndex.value] || null)
const imageIndex = ref(0)
watch(modelId, () => { imageIndex.value = 0 })

// SEO 内容包（当前型号 + 当前语言）
const seoPack = computed(() => getSeoPack(model.value?.id, lang.value))

// 图片 alt：优先用内容包里写好的描述性 alt，没有就用型号名
const altFor = (src: string | undefined, fallback: string) => {
  const a = getAltText(seoPack.value, src)
  return a || fallback
}

const prevImage = () => {
  if (imageIndex.value > 0) imageIndex.value--
}
const nextImage = () => {
  if (imageIndex.value < images.value.length - 1) imageIndex.value++
}

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'ArrowLeft') prevImage()
  if (e.key === 'ArrowRight') nextImage()
}

onMounted(() => window.addEventListener('keydown', handleKeydown))
onUnmounted(() => window.removeEventListener('keydown', handleKeydown))

// 同系列其他型号
const otherModels = computed(() => {
  if (!series.value) return []
  return series.value.models.filter(m => m.id !== modelId.value)
})

// 2026-11-19 SEO：同系列参数对比表（真 HTML 表格，AI 引用高价值源）。
// 行 = 参数键（同 keyCn 归并），列 = 同系列全部型号（含当前型号）。
// 全部数据来自 products.ts 已有 specs，不编造；只有 ≥2 个型号且有 specs 时渲染。
// 语言 → spec 字段后缀（specs 数据结构里 keyCn/keyMic/keyVn/keyRu）
const specLangKey = computed(() =>
  lang.value === 'cn' ? 'Cn' : lang.value === 'vn' ? 'Vn' : lang.value === 'ru' ? 'Ru' : 'Mic'
)

const compareTable = computed(() => {
  if (!series.value || series.value.models.length < 2) return null
  const models = series.value.models.filter(m => m.specs && m.specs.length > 0)
  if (models.length < 2) return null
  // 归并所有参数键（按首次出现顺序）
  const keyOrder: string[] = []
  for (const m of models) for (const s of m.specs!) if (!keyOrder.includes(s.keyCn)) keyOrder.push(s.keyCn)
  const rows = keyOrder.map(keyCn => {
    const first = models.flatMap(m => m.specs!).find(s => s.keyCn === keyCn)! as any
    const keyText = first[`key${specLangKey.value}`] || first.keyMic || keyCn
    const values = models.map(m => {
      const s = m.specs!.find(x => x.keyCn === keyCn) as any
      if (!s) return '—'
      return s[`value${specLangKey.value}`] || s.valueMic || s.valueCn || '—'
    })
    return { key: keyText, values }
  })
  // 2026-11-20：填充该参数的型号数多的行排前面（稳定排序，同数量保持原顺序）
  rows.sort((a, b) => {
    const filled = (r: typeof a) => r.values.filter(v => v !== '—').length
    return filled(b) - filled(a)
  })
  return {
    models: models.map(m => m.model.replace(/立铣$/, '')),
    currentIdx: models.findIndex(m => m.id === modelId.value),
    rows,
  }
})

// WhatsApp 询价文本
// 11-12 第15轮核查结论：**保持英文，不做四语化**。
// 理由：这条消息的收件人是工厂（中文方），预填英文对工厂最好读；
// 改成俄语/越南语反而可能让工厂读不懂 → 是「给买家方便」还是「给工厂方便」的问题，
// 英文是跨境工厂询盘的行业惯例（跨境询盘通用语言）。
// 11-12 已核实：站内没有该句的四语既有译法，改四语 = 新造 = 违反「不编造」铁律。
const whatsappText = computed(() => {
  const modelName = model.value?.model || ''
  const seriesName = series.value?.mic || ''
  return encodeURIComponent(`Hi, I'm interested in ${modelName} ${seriesName}. Please send me more details.`)
})

const heroBackground = computed(() => {
  return ''
})

// BreadcrumbList Schema
const breadcrumbSchema = computed(() => {
  if (!series.value || !model.value) return null
  const langPrefix = `/${lang.value}`
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://gdshangrui.com'
  const crumbNames: Record<string, string> = {
    cn: { home: '首页', products: '产品' },
    mic: { home: 'Home', products: 'Products' },
    vn: { home: 'Trang chủ', products: 'Sản phẩm' },
    ru: { home: 'Главная', products: 'Продукция' },
  }
  const names = crumbNames[lang.value] ?? crumbNames.mic
  const seriesName = lang.value === 'cn' ? series.value.cn
    : lang.value === 'vn' ? (series.value.vn || series.value.mic)
    : lang.value === 'ru' ? (series.value.ru || series.value.mic)
    : series.value.mic
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: names.home,
        item: `${origin}${langPrefix}/`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: names.products,
        item: `${origin}${langPrefix}/products`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: seriesName,
        item: `${origin}${langPrefix}/products/${seriesId.value}`,
      },
      {
        '@type': 'ListItem',
        position: 4,
        name: model.value.model,
        item: typeof window !== 'undefined' ? window.location.href : `${origin}${langPrefix}/products/${seriesId.value}/${modelId.value}`,
      },
    ],
  }
})

// Product Schema
const productSchema = computed(() => {
  if (!series.value || !model.value) return null
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://gdshangrui.com'
  const specs: Record<string, string> = {}
  if (model.value.specs) {
    model.value.specs.forEach(spec => {
      const key = lang.value === 'cn' ? spec.keyCn
        : lang.value === 'vn' ? (spec.keyVn || spec.keyMic)
        : lang.value === 'ru' ? (spec.keyRu || spec.keyMic)
        : spec.keyMic
      const value = lang.value === 'cn' ? spec.valueCn
        : lang.value === 'vn' ? (spec.valueVn || spec.valueMic)
        : lang.value === 'ru' ? (spec.valueRu || spec.valueMic)
        : spec.valueMic
      specs[key] = value
    })
  }
  const description = lang.value === 'cn' ? series.value.descCn
    : lang.value === 'vn' ? (series.value.descVn || series.value.descMic)
    : lang.value === 'ru' ? (series.value.descRu || series.value.descMic)
    : series.value.descMic
  // 图片必须是绝对 URL —— schema.org 的 image 字段只接受绝对地址，
  // 相对路径（/xxx.webp）Google 取不到，商品富媒体结果就废了。
  const rawImage = images.value[0]
  const image = rawImage
    ? (rawImage.startsWith('http') ? rawImage : `${origin}${rawImage.startsWith('/') ? '' : '/'}${rawImage}`)
    : undefined
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: model.value.model,
    description,
    ...(image ? { image } : {}),
    // 指向本页 —— 没有 url 的 Product 实体无法与页面关联
    url: `${origin}/${lang.value}/products/${seriesId.value}/${modelId.value}`,
    brand: {
      '@type': 'Brand',
      name: 'SHANGRUIJX',
    },
    manufacturer: {
      '@type': 'Organization',
      name: 'Foshan Shunde SHANGRUI Machinery Co., Ltd.',
      url: origin,
    },
    countryOfOrigin: 'CN',
    ...(Object.keys(specs).length > 0 ? { additionalProperty: Object.entries(specs).map(([key, value]) => ({ '@type': 'PropertyValue', name: key, value })) } : {}),
  }
})

import { useHead } from '@unhead/vue'

// FAQPage 结构化数据（内容包里写了 FAQ 才有）
const faqSchema = computed(() => {
  const pack = seoPack.value
  if (!pack?.faq || pack.faq.length === 0) return null
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://gdshangrui.com'
  // url 必须指向本页（FAQ 所在页）。SSR 时 window 未定义，不能用 location.pathname，
  // 否则会退化成根域 —— 用路由参数拼，与面包屑末级保持一致。
  const pageUrl = typeof window !== 'undefined'
    ? `${window.location.origin}${window.location.pathname}`
    : `${origin}/${lang.value}/products/${seriesId.value}/${modelId.value}`
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: pack.faq.map(item => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
    url: pageUrl,
  }
})

useHead({
  script: [
    ...(breadcrumbSchema.value ? [{ type: 'application/ld+json', children: JSON.stringify(breadcrumbSchema.value) }] : []),
    ...(productSchema.value ? [{ type: 'application/ld+json', children: JSON.stringify(productSchema.value) }] : []),
    ...(faqSchema.value ? [{ type: 'application/ld+json', children: JSON.stringify(faqSchema.value) }] : []),
  ],
})

// 复制链接
const copied = ref(false)
const copyLink = async () => {
  try {
    await navigator.clipboard.writeText(window.location.href)
    copied.value = true
    setTimeout(() => { copied.value = false }, 2000)
  } catch {
    // Fallback for older browsers
    const input = document.createElement('input')
    input.value = window.location.href
    document.body.appendChild(input)
    input.select()
    document.execCommand('copy')
    document.body.removeChild(input)
    copied.value = true
    setTimeout(() => { copied.value = false }, 2000)
  }
}

// 复制产品参数（按当前语言自适应）
const specsCopied = ref(false)
const copySpecs = async () => {
  if (!model.value?.specs) return
  const lines = model.value.specs.map(spec => {
    const key = lang.value === 'cn' ? spec.keyCn
      : lang.value === 'vn' ? (spec.keyVn || spec.keyMic)
      : lang.value === 'ru' ? (spec.keyRu || spec.keyMic)
      : spec.keyMic
    const value = lang.value === 'cn' ? spec.valueCn
      : lang.value === 'vn' ? (spec.valueVn || spec.valueMic)
      : lang.value === 'ru' ? (spec.valueRu || spec.valueMic)
      : spec.valueMic
    return `${key}: ${value}`
  })
  const text = lines.join('\n')
  try {
    await navigator.clipboard.writeText(text)
    specsCopied.value = true
    setTimeout(() => { specsCopied.value = false }, 2000)
  } catch {
    // Fallback for older browsers
    const input = document.createElement('input')
    input.value = text
    document.body.appendChild(input)
    input.select()
    document.execCommand('copy')
    document.body.removeChild(input)
    specsCopied.value = true
    setTimeout(() => { specsCopied.value = false }, 2000)
  }
}
</script>

<style lang="scss" scoped>
@use 'sass:color';

.ticker-banner {
  background: #ffffff;
  overflow: hidden;
  display: flex;
  align-items: center;
  height: 40px;
  margin-top: 120px;
}

.ticker-track {
  display: flex;
  align-items: center;
  height: 100%;
  will-change: transform;
  animation: ticker 16s linear infinite;

  &:hover {
    animation-play-state: paused;
  }
}

.ticker-item {
  display: inline-flex;
  align-items: center;
  gap: 24px;
  font-weight: bold;
  color: #000000;
  font-size: 20px;
  white-space: nowrap;
  padding: 0 24px;

  &:first-child {
    padding-left: 0;
  }

  .dot {
    color: #000000;
    font-size: 10px;
    opacity: 0.5;
    margin-left: 24px;
  }
}

@keyframes ticker {
  0% { transform: translateX(0); }
  100% { transform: translateX(-16.6667%); }
}

.section {
  padding-top: $s-xl;
}

.page-hero {
  padding: 40px 0 0;
  background: white;

  @media (max-width: $bp-sm) {
    padding: 80px 0 40px;
  }

  .breadcrumb {
    font-size: $fs-sm;
    margin-bottom: $s-md;

    a {
      color: $c-text-muted;
      text-decoration: none;
      transition: color $t-fast;

      &:hover { color: $c-accent; }
    }

    .separator {
      margin: 0 $s-sm;
      color: $c-text-muted;
    }

    .current {
      color: $c-text-primary;
      font-weight: $fw-semibold;
    }
  }

  h1 {
    color: $c-accent;
    font-weight: $fw-bold;
    margin-bottom: $s-xs;
  }

  .model-title {
    color: $c-text-secondary;
    font-size: $fs-lg;
  }
}

.detail-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: $s-3xl;
  align-items: start;

  @media (max-width: $bp-md) {
    grid-template-columns: 1fr;
  }
}

.product-image-wrap {
  display: flex;
  flex-direction: column;
}

.product-image {
  aspect-ratio: 1 / 1;
  border-radius: $r-xl;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  position: relative;

  img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    background: #f5f5f5;
  }

  .placeholder-icon {
    font-size: 120px;
  }
}

.img-nav-btn {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  background: rgba(0, 0, 0, 0.45);
  color: #fff;
  border: none;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  font-size: 20px;
  cursor: pointer;
  z-index: 2;
  transition: background $t-fast;

  &:hover { background: rgba(0, 0, 0, 0.7); }

  &.img-prev { left: $s-md; }
  &.img-next { right: $s-md; }
}

.image-thumbnails {
  display: flex;
  gap: $s-sm;
  margin-top: $s-md;
  overflow-x: auto;
  padding-bottom: $s-xs;

  &::-webkit-scrollbar { height: 4px; }
  &::-webkit-scrollbar-thumb { background: $c-border; border-radius: 2px; }
}

.thumb-btn {
  flex-shrink: 0;
  width: 64px;
  height: 64px;
  border-radius: $r-md;
  overflow: hidden;
  border: 2px solid transparent;
  padding: 0;
  cursor: pointer;
  transition: border-color $t-fast;

  &.active { border-color: $c-accent; }
  &:hover { border-color: rgba($c-accent, 0.5); }

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

.product-info {
  h2 {
    font-size: $fs-xl;
    font-weight: $fw-bold;
    margin-bottom: $s-md;
    color: $c-text-primary;
  }
}

.specs-section {
  margin-bottom: $s-xl;
}

.specs-table {
  width: 100%;
  border-collapse: collapse;

  tr {
    border-bottom: 1px solid $c-border;

    &:last-child { border-bottom: none; }
  }

  td {
    padding: $s-md 0;

    &.spec-key {
      color: $c-text-muted;
      width: 40%;
    }

    &.spec-value {
      color: $c-text-primary;
      font-weight: $fw-semibold;
    }
  }
}

// 2026-11-19 同系列参数对比表
.compare-table-wrap {
  margin-top: $s-xl;

  h2 {
    font-size: $fs-lg;
    margin-bottom: $s-md;
  }
}

.compare-scroll {
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}

.compare-table {
  width: 100%;
  min-width: 560px;
  border-collapse: collapse;
  border: 1px solid $c-border;

  th, td {
    padding: $s-sm $s-md;
    border-bottom: 1px solid $c-border;
    text-align: left;
    font-size: $fs-sm;
    word-break: break-word;
    white-space: normal;
  }

  thead th {
    background: $c-bg-secondary;
    font-weight: $fw-semibold;
  }

  td.compare-key, th.compare-key {
    color: $c-text-muted;
    font-weight: 400;
    width: 140px;
    min-width: 140px;
    white-space: nowrap;
  }

  td:not(.compare-key) {
    width: 220px;
    min-width: 220px;
    max-width: 220px;
  }

  .is-current {
    background: rgba(26, 111, 212, 0.06);
    font-weight: $fw-semibold;
  }
}

.specs-placeholder {
  padding: $s-xl;
  background: $c-bg-secondary;
  border-radius: $r-lg;
  margin-bottom: $s-xl;

  p {
    color: $c-text-secondary;
    margin: 0;
  }
}

.features-section {
  margin-bottom: $s-xl;
}

.features-list {
  list-style: none;
  padding: 0;
  margin: 0;

  li {
    position: relative;
    padding-left: $s-lg;
    margin-bottom: $s-sm;
    color: $c-text-primary;
    line-height: 1.6;

    &::before {
      content: '✓';
      position: absolute;
      left: 0;
      color: $c-accent;
      font-weight: $fw-bold;
    }
  }
}

.copy-link-wrap {
  margin-bottom: $s-xl;
  display: flex;
  gap: $s-sm;
  flex-wrap: wrap;
}

.btn-copy-link {
  display: inline-flex;
  align-items: center;
  gap: $s-sm;
  padding: $s-sm $s-lg;
  background: $c-bg-secondary;
  border: 1px solid $c-border;
  border-radius: $r-md;
  color: $c-text-secondary;
  font-size: $fs-sm;
  cursor: pointer;
  transition: all $t-fast;

  &:hover {
    border-color: $c-accent;
    color: $c-accent;
  }

  &.copied {
    background: rgba($c-accent, 0.1);
    border-color: $c-accent;
    color: $c-accent;
  }
}

.cta-buttons {
  display: flex;
  gap: $s-md;
  flex-wrap: wrap;

  .btn-whatsapp {
    background: #25D366;
    color: white;
    display: inline-flex;
    align-items: center;
    gap: $s-sm;

    &:hover {
      background: color.adjust(#25D366, $lightness: -10%);
    }
  }
}

.detail-banner {
  margin-top: $s-3xl;
  background: #f7f8fa;
  border: 1px solid $c-border;
  border-radius: 12px;
  padding: $s-2xl $s-2xl;
}

.detail-banner-inner {
  max-width: 1200px;
  margin: 0 auto;
}

.detail-desc {
  h2 {
    font-size: 1.3rem;
    margin-bottom: $s-md;
  }
}

.detail-desc-text {
  white-space: pre-line;
  line-height: 1.9;
  color: #333;
}

.detail-faq {
  margin-top: $s-xl;

  h2 {
    font-size: 1.3rem;
    margin-bottom: $s-md;
  }
}

.detail-faq .faq-list {
  display: block;
}

.detail-faq .faq-item {
  dt {
    font-weight: 600;
    margin-bottom: $s-xs;
  }

  dd {
    color: #555;
    line-height: 1.8;
    margin: 0;
  }
}

.other-models {
  margin-top: $s-3xl;
  padding-top: $s-2xl;
  border-top: 1px solid $c-border;
  h2 {
    font-size: $fs-lg;
    font-weight: $fw-bold;
    margin-bottom: $s-lg;
  }
}

.models-row {
  display: flex;
  flex-wrap: wrap;
  gap: $s-sm;
}

.other-model-card {
  display: inline-block;
  padding: $s-sm $s-lg;
  background: $c-bg-secondary;
  border: 1px solid $c-border;
  border-radius: $r-sm;
  text-decoration: none;
  color: $c-text-primary;
  font-size: $fs-sm;
  transition: all $t-fast;

  &:hover {
    border-color: $c-accent;
    color: $c-accent;
  }

  &.active {
    background: $c-accent;
    border-color: $c-accent;
    color: white;
    pointer-events: none;
  }
}
</style>
