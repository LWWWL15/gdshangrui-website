<template>
  <LoadingScreen />
  <AppHeader />
  <main>
    <RouterView />
  </main>
  <AppFooter />
</template>

<script setup lang="ts">
import { computed, watch, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useHead } from '@unhead/vue'
import AppHeader from '@/components/layout/AppHeader.vue'
import AppFooter from '@/components/layout/AppFooter.vue'
import LoadingScreen from '@/components/LoadingScreen.vue'
import { useLang } from '@/composables/useLang'
import { getSeriesById, getModelById, productSeries } from '@/data/products'
import { getSeoPack } from '@/data/seo'
import {
  toolItems,
  toolName,
  toolDesc,
  pressureCalculatorFaq,
  groundPressureCalculatorFaq,
  faqFor,
} from '@/data/tools'
import { certificates, certificateHolder } from '@/data/certifications'
import { blogArticles } from '@/data/articles'
import {
  seriesPageSchemas,
  seriesIndexPageSchemas,
  calculatorPageSchemas,
  certificationPageSchemas,
  webPageSchemas,
  toolListPageSchemas,
  pick as pickLang,
} from '@/data/schema'

const route = useRoute()
const router = useRouter()
const { lang, setLang } = useLang()

// Sync lang from URL before any computed properties (including htmlLang) run.
// This fixes /zh/* pages getting lang="en" because useHead ran before lang was synced.
// In the new useLang(), lang is a computed derived directly from route.params.lang,
// so no extra sync call is required.

// Guard flag to prevent watch firing during initial mount (avoids redirect loops)
const isLangMounted = ref(false)

// Hardcode site URL to avoid SSR window undefined issues
const SITE_URL = 'https://gdshangrui.com'
// canonical 统一去掉尾斜杠：/cn/ 与 /cn 只能有一个自指，否则是 canonical 冲突
const canonicalUrl = computed(() => {
  const p = route.fullPath.replace(/\/+$/, '')
  return `${SITE_URL}${p || '/'}`
})

// Page-specific titles (static pages only; product model pages are generated dynamically below)
const pageTitleMap: Record<string, { cn: string; mic: string; vn: string; ru: string }> = {
  '/': {
    cn: '木工机械制造商 | 热压机、冷压机 | 上锐机械 (ISO9001 & CE)',
    mic: 'Woodworking Machinery Manufacturer | Hot Press, Cold Press | Shang Rui (ISO9001 & CE)',
    vn: 'Nhà sản xuất Máy móc Gỗ | Máy ép nóng, Máy ép lạnh | Shang Rui (ISO9001 & CE)',
    ru: 'Производитель деревообрабатывающих станков | Горячий пресс, Холодный пресс | Shang Rui (ISO9001 & CE)',
  },
  '/about': {
    cn: '关于上锐机械 - 10+ 年木工设备出口商，成立于2013年',
    mic: 'About Shang Rui Machinery - 10+ Years Woodworking Equipment Exporter Since 2013',
    vn: 'Về Shang Rui Machinery - 10+ Năm Xuất Khẩu Thiết Bị Gỗ, Thành Lập 2013',
    ru: 'О компании Shang Rui Machinery - 10+ лет экспорта деревообрабатывающего оборудования, основана в 2013 году',
  },
  '/products': {
    cn: '木工机械产品 | 热压机、冷压机、多片锯 | 上锐机械',
    mic: 'Woodworking Machinery Products | Hot Press, Cold Press, Multi-blade Saw | Shang Rui',
    vn: 'Sản phẩm Máy móc Gỗ | Máy ép nóng, Máy ép lạnh, Máy cưa đa lưỡi | Shang Rui',
    ru: 'Продукция деревообрабатывающих станков | Горячий пресс, Холодный пресс, Многопильный станок | Shang Rui',
  },
  '/blog': {
    cn: '木工机械技术博客 | 热压机工艺、选型计算与故障排查 | 上锐机械',
    mic: 'Woodworking Machinery Technical Blog | Hot Press Process, Sizing & Troubleshooting | Shang Rui',
    vn: 'Blog kỹ thuật máy móc gỗ | Quy trình máy ép nóng, tính toán chọn máy & xử lý sự cố | Shang Rui',
    ru: 'Технический блог о деревообработке | Технология горячего пресса, подбор и диагностика | Shang Rui',
  },
  '/contact': {
    cn: '联系上锐机械获取木工机械报价 | 电话/WhatsApp +86 139-2915-1908',
    mic: 'Contact Shang Rui Machinery for Woodworking Machine Quotes | Phone/WhatsApp +86 139-2915-1908',
    vn: 'Liên hệ Shang Rui nhận báo giá máy móc gỗ | Điện thoại/WhatsApp +86 139-2915-1908',
    ru: 'Свяжитесь с Shang Rui для расчёта деревообрабатывающего оборудования | Телефон +86 139-2915-1908',
  },
  '/tools': {
    cn: '木工机械在线工具中心 | 热压机压力计算器与地面承重计算器 | 上锐机械',
    mic: 'Woodworking Machinery Online Tools | Hot Press Pressure & Floor Load Calculators | Shang Rui',
    vn: 'Công cụ trực tuyến máy móc gỗ | Máy tính áp lực ép nóng và tải trọng nền | Shang Rui',
    ru: 'Онлайн-инструменты для деревообработки | Калькуляторы давления пресса и нагрузки на пол | Shang Rui',
  },
  '/gallery': {
    cn: '上锐机械出货现场 | 木工机械打包装柜与全球发运实拍',
    mic: 'Shang Rui Machinery Delivery Gallery | Packing, Container Loading & Global Shipping Photos',
    vn: 'Hình ảnh xuất hàng Shang Rui | Đóng gói, đóng container và vận chuyển toàn cầu',
    ru: 'Отгрузка оборудования Shang Rui | Фото упаковки, погрузки в контейнер и мировой доставки',
  },
  // 以下路径原来缺失，会 fallback 到首页标题，导致 TDH 重复
  '/products/series': {
    cn: '全部产品系列 | 热压机、冷压机、多片锯、拼板机 | 上锐机械',
    mic: 'All Product Series | Hot Press, Cold Press, Multi-blade Saw, Splicing | Shang Rui',
    vn: 'Tất cả dòng sản phẩm | Máy ép nóng, ép lạnh, cưa đa lưỡi, ghép ván | Shang Rui',
    ru: 'Все серии продукции | Горячий пресс, Холодный пресс, Многопильный станок | Shang Rui',
  },
  '/tools/pressure-calculator': {
    cn: '热压机压力计算器在线工具 | 按幅面层数估算压合力 | 上锐机械',
    mic: 'Hot Press Pressure Calculator Online | Estimate Press Force by Platen Size & Layers | Shang Rui',
    vn: 'Máy tính áp lực máy ép nóng trực tuyến | Ước tính lực ép theo khổ ván và số lớp | Shang Rui',
    ru: 'Онлайн-калькулятор давления горячего пресса | Расчёт усилия по формату и слоям | Shang Rui',
  },
  '/tools/ground-pressure-calculator': {
    cn: '冷压机地面承重计算器 | 按机重与台面估算地面承载力 | 上锐机械',
    mic: 'Cold Press Floor Load Calculator | Estimate Floor Bearing by Machine Weight & Platen Size | Shang Rui',
    vn: 'Máy tính tải trọng nền máy ép lạnh | Ước tính sức nền theo khối lượng máy | Shang Rui',
    ru: 'Калькулятор нагрузки на пол холодного пресса | Расчёт по массе станка и размеру плиты | Shang Rui',
  },
  '/tools/container-loading': {
    cn: '装柜模拟器 | 集装箱装柜方案 3D 可视化工具 | 上锐机械',
    mic: 'Container Loading Simulator | 3D Cargo Loading Planner for Export Machinery | Shang Rui',
    vn: 'Mô phỏng xếp container | Công cụ lập kế hoạch xếp hàng 3D | Shang Rui',
    ru: 'Симулятор загрузки контейнера | 3D-планировщик размещения грузов | Shang Rui',
  },
  '/privacy': {
    cn: '隐私政策 | 信息收集、使用与用户权利说明 | 上锐机械',
    mic: 'Privacy Policy | Data Collection, Usage & Your Rights Explained | Shang Rui Machinery',
    vn: 'Chính sách bảo mật | Thu thập, sử dụng dữ liệu và quyền của bạn | Shang Rui',
    ru: 'Политика конфиденциальности | Сбор данных, использование и ваши права | Shang Rui',
  },
  '/terms': {
    cn: '服务条款 | 报价付款、交货验收与质保范围说明 | 上锐机械',
    mic: 'Terms of Service | Quotations, Payment, Delivery & Warranty Scope | Shang Rui Machinery',
    vn: 'Điều khoản dịch vụ | Báo giá, thanh toán, giao hàng và bảo hành | Shang Rui',
    ru: 'Условия обслуживания | Предложения, оплата, поставка и гарантия | Shang Rui',
  },
  '/certification': {
    cn: 'CE 认证与 ISO 9001 质量管理体系 | 上锐机械',
    mic: 'CE Certification & ISO 9001 Quality Management | Shang Rui',
    vn: 'Chứng nhận CE và ISO 9001 | Shang Rui',
    ru: 'Сертификация CE и ISO 9001 | Shang Rui',
  },
  '/privacy': {
    cn: '隐私政策 | 信息收集、使用与用户权利说明 | 上锐机械',
    mic: 'Privacy Policy | Data Collection, Usage & Your Rights Explained | Shang Rui Machinery',
    vn: 'Chính sách bảo mật | Thu thập, sử dụng dữ liệu và quyền của bạn | Shang Rui',
    ru: 'Политика конфиденциальности | Сбор данных, использование и ваши права | Shang Rui',
  },
  '/terms': {
    cn: '服务条款 | 报价付款、交货验收与质保范围说明 | 上锐机械',
    mic: 'Terms of Service | Quotations, Payment, Delivery & Warranty Scope | Shang Rui Machinery',
    vn: 'Điều khoản dịch vụ | Báo giá, thanh toán, giao hàng và bảo hành | Shang Rui',
    ru: 'Условия обслуживания | Предложения, оплата, поставка и гарантия | Shang Rui',
  },
  '/404': {
    cn: '页面未找到 | 返回上锐机械木工机械官网首页',
    mic: 'Page Not Found | Return to Shang Rui Woodworking Machinery Homepage',
    vn: 'Không tìm thấy trang | Quay lại trang chủ máy móc gỗ Shang Rui',
    ru: 'Страница не найдена | Вернуться на сайт деревообрабатывающего оборудования Shang Rui',
  },
}

// ============================================
// Description 长度保底（2026-12-24 Bing Webmaster "too short" 一次改到位）
// 拉丁语系 >=170 字符，中文 >=110 字符（中文信息密度约为英文 1.5 倍）
// 优先从页面已有真实内容（SEO 内容包详述 / 文章正文 / 系列介绍）补句，
// 不足再用按语言与场景定制的站点既有口径补足，不编造参数。
// ============================================
const DESC_MIN_LEN: Record<'cn' | 'mic' | 'vn' | 'ru', number> = {
  cn: 110, mic: 170, vn: 170, ru: 170,
}

const DESC_TAIL: Record<'cn' | 'mic' | 'vn' | 'ru', Record<'model' | 'static' | 'blog', string>> = {
  cn: {
    model: ' 上锐机械可按您的板材幅面、日产量与工艺要求定制吨位、层数及台面尺寸，CE 与 ISO9001 认证齐全，提供选型建议与产能测算。',
    static: ' 上锐机械 2009 年投产、2013 年注册，累计交付超 10000 台套，CE 与 ISO9001 认证齐全，支持按板材幅面与日产量定制整线方案。',
    blog: ' 上锐机械技术文章均来自一线生产与出口实践，如需按您的板材幅面、胶种与日产量核对参数，欢迎联系获取选型建议与产能测算。',
  },
  mic: {
    model: ' Shang Rui Machinery customizes pressing force, layers and table size to your panel format and daily output. CE and ISO9001 certified, with sizing recommendations and output estimates based on real production conditions.',
    static: ' Producing since 2009 and registered in 2013, Shang Rui Machinery has delivered over 10,000 machines worldwide with CE and ISO9001 certification, offering customized panel line solutions to your panel format and output.',
    blog: ' All Shang Rui technical articles come from real shop-floor and export practice. Send us your panel size, glue type and daily output for a tailored sizing recommendation and capacity estimate.',
  },
  vn: {
    model: ' Shang Rui Machinery tùy chỉnh lực ép, số lớp và kích thước bàn theo khổ ván, sản lượng ngày và yêu cầu công nghệ của bạn. Chứng nhận CE và ISO9001, tư vấn chọn máy và ước tính năng suất theo điều kiện thực tế.',
    static: ' Sản xuất từ 2009, thành lập 2013, Shang Rui Machinery đã giao hơn 10.000 thiết bị trên toàn cầu với chứng nhận CE và ISO9001, cung cấp giải pháp dây chuyền gỗ tấm tùy chỉnh theo khổ ván và sản lượng.',
    blog: ' Các bài kỹ thuật Shang Rui đều đến từ thực tế sản xuất và xuất khẩu. Gửi khổ ván, loại keo và sản lượng ngày của bạn để nhận tư vấn chọn máy và ước tính năng suất phù hợp.',
  },
  ru: {
    model: ' Shang Rui Machinery подбирает усилие, число этажей и размер стола под формат плит и дневную производительность. Сертификаты CE и ISO9001, рекомендация по подбору и расчёт производительности по вашим условиям.',
    static: ' Производство с 2009 года, регистрация в 2013 году: Shang Rui Machinery поставила более 10 000 единиц оборудования по всему миру, сертификаты CE и ISO9001, индивидуальные решения для линий плитной мебели.',
    blog: ' Технические статьи Shang Rui основаны на реальном производстве и экспорте. Пришлите формат плит, тип клея и дневную производительность для подбора оборудования и расчёта мощности.',
  },
}

// 文章正文改为 HTML 存储后（2026-12-27 回填四语正文），description 补句的来源
// 会带上 <h3>/<p>/<table> 等标签。meta description 必须是纯文本，
// 标签混进去会被搜索引擎截断在第一个 ">" 处，因此先剥标签再取句。
function stripHtml(text: string): string {
  return text
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/(p|div|li|tr|h[1-6]|blockquote)>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
}

function splitSentences(text: string): string[] {
  const clean = stripHtml(text).replace(/\s+/g, ' ').trim()
  return (clean.match(/[^。！？.!?；;]+[。！？.!?；;]?/g) || [])
    .map(s => s.trim())
    .filter(s => s.length >= 18)
}

function extendDesc(
  desc: string,
  routeLang: 'cn' | 'mic' | 'vn' | 'ru',
  scene: 'model' | 'static' | 'blog',
  sources: string[] = [],
): string {
  const min = DESC_MIN_LEN[routeLang]
  let out = desc.replace(/\s+/g, ' ').trim()
  if (out.length >= min) return out
  for (const src of sources) {
    if (out.length >= min) break
    for (const sent of splitSentences(src)) {
      if (out.includes(sent)) continue
      const sep = routeLang === 'cn'
        ? (/[。！？；;]$/.test(out) ? '' : '。')
        : ' '
      out = out + sep + sent
      if (out.length >= min) break
    }
  }
  if (out.length < min) {
    const tail = DESC_TAIL[routeLang][scene]
    if (!out.includes(tail.trim())) {
      out = out + (routeLang === 'cn' && !/[。！？；;]$/.test(out) ? '。' : routeLang === 'cn' ? '' : ' ') + tail
    }
  }
  return out.length > 340 ? out.slice(0, 340).trim() : out
}

// Page-specific descriptions (static pages only; product model pages are generated dynamically below)
const pageDescMap: Record<string, { cn: string; mic: string; vn: string; ru: string }> = {
  '/': {
    cn: '上锐机械是专业的木工机械制造商和出口商，2009年投产、2013年注册，累计交付超10000台套，ISO9001与CE认证齐全。主营MH3848热压机、MH3248冷压机、多片锯、拼板机等板式家具设备，远销东南亚、中东、南美等全球市场，支持按板材幅面与日产量定制。',
    mic: 'Shang Rui Machinery is a professional woodworking machinery manufacturer and exporter, producing since 2009 and registered in 2013, with over 10,000 machines delivered worldwide. CE and ISO9001 certified. Main products: MH3848 hot press, MH3248 cold press, multi-blade saw and splicing machine for panel furniture lines, exported to Southeast Asia, the Middle East and South America, customizable to your panel size and daily output.',
    vn: 'Shang Rui Machinery là nhà sản xuất và xuất khẩu máy móc gỗ chuyên nghiệp, sản xuất từ 2009, thành lập 2013, đã giao hơn 10.000 thiết bị trên toàn cầu. Chứng nhận CE và ISO9001. Sản phẩm chính: máy ép nóng MH3848, máy ép lạnh MH3248, cưa đa lưỡi, máy ghép ván cho dây chuyền gỗ tấm, xuất khẩu sang Đông Nam Á, Trung Đông và Nam Mỹ, tùy chỉnh theo khổ ván và sản lượng.',
    ru: 'Shang Rui Machinery — профессиональный производитель и экспортёр деревообрабатывающих станков: производство с 2009 года, регистрация в 2013, поставлено более 10 000 единиц оборудования по всему миру. Сертификаты CE и ISO9001. Основная продукция: горячие прессы MH3848, холодные прессы MH3248, многопильные станки и линии сращивания для плитной мебели; поставки в Юго-Восточную Азию, на Ближний Восток и в Южную Америку, конфигурация под ваши задачи.',
  },
  '/about': {
    cn: '了解上锐机械：2009年投产、2013年注册成立的中国木工机械制造商，累计交付超10000台套，ISO9001与CE认证齐全。工厂自有5吨内磅秤，出口设备入仓前逐一称重；主营热压机、冷压机、多片锯、拼板机等板式家具整线设备。',
    mic: 'About Shang Rui Machinery: producing since 2009 and registered in 2013, a Chinese woodworking machinery manufacturer with over 10,000 machines delivered, CE and ISO9001 certified. Every export machine is weighed before container loading on our in-house scale (up to 5t). Main products: hot press, cold press, multi-blade saw, splicing machine and complete panel furniture lines.',
    vn: 'Về Shang Rui Machinery: sản xuất từ 2009, thành lập 2013, nhà sản xuất máy móc gỗ Trung Quốc đã giao hơn 10.000 thiết bị, chứng nhận CE và ISO9001 đầy đủ. Mỗi máy xuất khẩu đều được cân trước khi đóng container trên cân riêng của nhà máy (tải trọng 5 tấn). Sản phẩm chính: máy ép nóng, ép lạnh, cưa đa lưỡi, máy ghép ván và dây chuyền gỗ tấm hoàn chỉnh.',
    ru: 'О компании Shang Rui Machinery: производство с 2009 года, регистрация в 2013 году, китайский производитель деревообрабатывающих станков, поставивший более 10 000 единиц оборудования, сертификаты CE и ISO9001. Каждый экспортный станок взвешивается перед загрузкой в контейнер на собственных весах завода (до 5 т). Основная продукция: горячие и холодные прессы, многопильные станки, линии сращивания и комплектные линии для плитной мебели.',
  },
  '/products': {
    cn: '上锐机械木工机械产品全览：热压机（MH3848系列，3000×1500mm压板）、冷压机（MH3248系列，30T-250T）、板式多片锯、拼板机、升降平台、门框组合机与原厂备件。每个系列提供型号参数对比表，支持按板材幅面与日产量定制吨位与层数，一站式配套板式家具整线。',
    mic: 'Shang Rui Machinery full product range: hot press (MH3848 series, 3000×1500mm platens), cold press (MH3248 series, 30T-250T), panel multi-blade saw, splicing machine, hydraulic lifting platform, door frame assembly machine and original spare parts. Each series offers a model comparison table; pressing force and layers can be customized to your panel size and daily output for complete panel furniture lines.',
    vn: 'Toàn bộ sản phẩm máy móc gỗ Shang Rui: máy ép nóng (dòng MH3848, tấm ép 3000×1500mm), máy ép lạnh (dòng MH3248, 30T-250T), cưa đa lưỡi, máy ghép ván, bàn nâng thủy lực, máy ráp khung cửa và phụ tùng chính hãng. Mỗi dòng có bảng so sánh thông số các model; lực ép và số lớp tùy chỉnh theo khổ ván và sản lượng ngày.',
    ru: 'Полная линейка оборудования Shang Rui: горячие прессы (серия MH3848, плиты 3000×1500 мм), холодные прессы (серия MH3248, 30-250 т), многопильные станки, линии сращивания, гидравлические подъёмные столы, станки сборки дверных коробок и оригинальные запчасти. Для каждой серии — таблица сравнения моделей; усилие и число этажей подбираются под формат плит и дневную производительность.',
  },
  '/blog': {
    cn: '上锐机械技术博客：热压机、冷压机、多片锯、拼板机的工艺参数、吨位与层数选型计算、加热方式对比、故障排查与日常维护经验，全部来自一线生产与出口实践。每篇给出可直接落地的参数、对照表与检查步骤，帮助板式家具与胶合板厂少走选型弯路、降低能耗与废品率。',
    mic: 'SHANGRUI technical blog: process parameters, sizing calculations, troubleshooting and maintenance know-how for hot press, cold press, multi-blade saw and splicing machine. Every article comes from real production practice with actionable numbers and checklists to help panel furniture plants avoid costly mistakes.',
    vn: 'Blog kỹ thuật SHANGRUI: thông số công nghệ, tính toán chọn máy, xử lý sự cố và bảo trì máy ép nóng, ép lạnh, cưa đa lưỡi, máy ghép ván. Mỗi bài viết đều từ thực tế sản xuất với số liệu và checklist có thể áp dụng ngay.',
    ru: 'Технический блог SHANGRUI: параметры процессов, расчёты подбора, диагностика и обслуживание горячих и холодных прессов, многопильных станков и линий сращивания. Каждая статья основана на реальной практике производства с конкретными цифрами и чек-листами.',
  },
  '/contact': {
    cn: '联系上锐机械获取木工机械报价与技术支持：电话/WhatsApp +86 139-2915-1908，邮箱、厂区地址与询盘表单一站式可达。告诉我们您的板材幅面、日产量与工艺要求，我们按实际工况出配置方案和产能测算，而不是通用报价单。',
    mic: 'Contact Shang Rui Machinery for woodworking machinery quotations and technical support: phone/WhatsApp +86 139-2915-1908, email, factory address and inquiry form in one place. Tell us your panel size, daily output and process requirements, and we will provide a configuration proposal with output estimates based on your actual production conditions - not a generic quotation.',
    vn: 'Liên hệ Shang Rui Machinery để nhận báo giá và hỗ trợ kỹ thuật máy móc gỗ: điện thoại/WhatsApp +86 139-2915-1908, email, địa chỉ nhà máy và biểu mẫu tư vấn. Cho chúng tôi biết khổ ván, sản lượng ngày và yêu cầu công nghệ của bạn để nhận phương án cấu hình phù hợp với điều kiện sản xuất thực tế.',
    ru: 'Свяжитесь с Shang Rui Machinery для расчёта деревообрабатывающего оборудования и технической поддержки: телефон +86 139-2915-1908, email, адрес фабрики и форма запроса в одном месте. Опишите формат плит, дневную производительность и требования процесса — мы подготовим конфигурацию под ваши реальные условия.',
  },
  '/tools': {
    cn: '上锐机械在线工具中心：热压机压力计算器按板材幅面、层数与单位压力估算所需总压合力与电机功率；冷压机地面承重计算器按压机重量、台面尺寸与地基条件估算所需地面承载力。两个工具免费使用，计算逻辑来自真实选型与安装经验，结果供初步评估，最终配置请结合工艺条件复核。',
    mic: 'SHANGRUI online tools center: the hot press pressure calculator estimates total press force and motor power from panel size, layer count and unit pressure; the floor load calculator estimates required floor bearing capacity from machine weight and platen size. Both are free to use, with logic built from real sizing experience.',
    vn: 'Trung tâm công cụ trực tuyến SHANGRUI: máy tính áp lực ép nóng ước tính tổng lực ép và công suất động cơ theo khổ ván, số lớp và áp suất đơn vị; máy tính tải nền ước tính sức chịu của nền theo khối lượng máy và kích thước bàn. Miễn phí, logic dựa trên kinh nghiệm chọn máy thực tế.',
    ru: 'Центр онлайн-инструментов SHANGRUI: калькулятор давления горячего пресса рассчитывает общее усилие и мощность привода по формату плит, числу слоёв и удельному давлению; калькулятор нагрузки на пол — несущую способность пола по массе станка и размеру плиты. Бесплатно, на основе реального опыта подбора оборудования.',
  },
  '/gallery': {
    cn: '上锐机械出货现场实拍：记录每台木工机械的车间检验、防锈打包装柜、集装箱装车、物流发运与客户签收全过程。热压机、冷压机、多片锯、拼板机等设备持续发往东南亚、中东、南美与欧洲市场，真实影像可供查验机身外观、包装标准与装柜固定方式，也欢迎预约到厂看机。',
    mic: 'Shang Rui Machinery delivery gallery: full photo records of packing, container loading, logistics and customer sign-off for every woodworking machine shipped. Hot presses, cold presses and multi-blade saws heading to Southeast Asia, the Middle East and South America - real photos you can check for machine condition and packing standards.',
    vn: 'Thư viện ảnh xuất hàng Shang Rui: ghi lại toàn bộ quá trình đóng gói, đóng container, vận chuyển và ký nhận của từng máy móc gỗ. Máy ép nóng, ép lạnh, cưa đa lưỡi vận chuyển đến Đông Nam Á, Trung Đông và Nam Mỹ - hình ảnh thực tế để khách hàng kiểm tra.',
    ru: 'Фотогалерея отгрузок Shang Rui Machinery: полные фотоотчёты об упаковке, загрузке в контейнеры, логистике и приёмке каждого станка. Горячие и холодные прессы, многопильные станки отправляются в Юго-Восточную Азию, на Ближний Восток и в Южную Америку — реальные фото для проверки состояния и упаковки.',
  },
  // 以下路径原来缺失，description 会 fallback 到首页描述
  '/products/series': {
    cn: '上锐机械全部产品系列：MH3848 热压机、MH3248 冷压机（30T-250T）、板式多片锯、拼板机、升降平台、门框组合机及原厂备件。各系列附型号参数对照与选型要点，支持按板材幅面、胶种与日产量定制吨位、行程和台面尺寸，一站式配套板式家具整线，CE 与 ISO9001 认证齐全。',
    mic: 'Shang Rui Machinery full range: hot press, cold press, multi-blade saw, splicing machine, lifting platform, door frame assembly machine and spare parts for panel furniture lines.',
    vn: 'Đầy đủ dòng máy Shang Rui: máy ép nóng, ép lạnh, cưa đa lưỡi, ghép ván, bàn nâng, ráp khung cửa và phụ tùng cho dây chuyền gỗ tấm.',
    ru: 'Полный ряд оборудования Shang Rui: горячие и холодные прессы, многопильные станки, линии сращивания, подъёмные столы, станки сборки дверных коробок и запасные части.',
  },
  '/tools/pressure-calculator': {
    cn: '热压机选型计算器：按板材幅面、层数、单位压力与压板尺寸估算所需总压合力、液压缸配置及电机功率，快速缩小 MH3848 系列可选型号范围。参数逻辑来自上锐机械一线选型经验，结果供初步选型参考，最终配置请结合胶种、压板开距与日产量由工程师复核。',
    mic: 'Hot press sizing calculator: estimate required press force and motor power from panel size, layer count and process, to pick the right hot press model.',
    vn: 'Máy tính chọn máy ép nóng: ước tính lực ép và công suất động cơ theo khổ ván, số lớp và yêu cầu công nghệ, giúp xác định nhanh model máy ép nóng phù hợp với sản lượng và định mức khuôn của xưởng.',
    ru: 'Калькулятор подбора горячего пресса: расчёт усилия прессования и мощности привода по формату плиты, числу слоёв и технологии.',
  },
  '/tools/ground-pressure-calculator': {
    cn: '冷压机地面承重计算器：按设备自重、台面尺寸、支腿数量与地基条件估算安装所需的地面承载力，帮助提前排查车间地坪开裂与下沉风险，尤其适用于 100T 以上大吨位 MH3248 冷压机。计算结果供初步评估，正式安装前请结合厂房地坪结构与当地规范复核。',
    mic: 'Cold press floor load calculator: estimate required floor bearing capacity from machine weight, platen size and ground condition to avoid cracking after installation.',
    vn: 'Máy tính tải nền máy ép lạnh: ước tính sức chịu của nền theo trọng lượng máy, kích thước bàn và điều kiện nền để tránh nứt nền sau lắp đặt.',
    ru: 'Калькулятор нагрузки на пол для холодного пресса: расчёт требуемой несущей способности пола по массе пресса, размеру плиты и состоянию основания.',
  },
  '/tools/container-loading': {
    cn: '装柜模拟器：输入货物名称、尺寸、重量与件数，在 20GP/40GP/40HQ/45HQ 集装箱三维模型中拖拽摆放、自由堆叠，实时统计体积利用率与总重量是否超限，一键导出装柜清单。适用于热压机、冷压机、板式多片锯等木工机械整线出口的装柜方案规划与客户报价沟通。',
    mic: 'Container loading simulator: enter cargo names, dimensions, weights and quantities, then drag and stack items inside 20GP/40GP/40HQ/45HQ containers in 3D. Volume utilization and weight limits are calculated in real time, and the final loading list can be exported in one click — plan full container shipments for hot presses, cold presses, multi-blade saws and complete woodworking production lines.',
    vn: 'Mô phỏng xếp container: nhập tên, kích thước, trọng lượng và số lượng hàng, kéo thả xếp trong container 20GP/40GP/40HQ/45HQ dưới dạng 3D. Tỷ lệ lấp đầy thể tích và giới hạn tải trọng được tính thời gian thực, xuất danh sách xếp container một cú nhấp — lập kế hoạch xếp hàng xuất khẩu máy ép nóng, ép lạnh, cưa đa lưỡi và dây chuyền chế biến gỗ.',
    ru: 'Симулятор загрузки контейнера: введите название, размеры, вес и количество грузов, затем расставьте их мышью в 3D-модели контейнеров 20GP/40GP/40HQ/45HQ. Заполнение объёма и лимит веса рассчитываются в реальном времени, итоговый список погрузки экспортируется одним нажатием — планируйте полную загрузку контейнеров горячими прессами, холодными прессами, многопильными станками и комплектными линиями для деревообработки.',
  },
  '/certification': {
    cn: '上锐机械持有 CE 认证与 ISO 9001:2015 质量管理体系认证，证书编号、发证机构与覆盖产品系列公开可查，热压机、冷压机、板式多片锯、拼板机、门框组合机与升降平台六大系列在列。出口设备按对应标准配齐安全防护、铭牌与随机文件，可索取证书扫描件用于投标、验厂与清关核验。',
    mic: 'Shang Rui Machinery holds CE certification and ISO 9001:2015 quality management certification. Certificate numbers, issuing bodies and the covered product series — hot press, cold press, multi-blade saw, splicing machine, door frame assembly and hydraulic lifting platform — are published for verification.',
    vn: 'Shang Rui Machinery có chứng nhận CE và hệ thống quản lý chất lượng ISO 9001:2015. Số chứng nhận, cơ quan cấp và các dòng sản phẩm được chứng nhận — máy ép nóng, ép lạnh, cưa đa lưỡi, ghép ván, ráp khung cửa, bàn nâng — đều công khai để tra cứu.',
    ru: 'Shang Rui Machinery имеет сертификаты CE и системы менеджмента качества ISO 9001:2015. Номера сертификатов, выдавшие органы и охваченные серии — горячий пресс, холодный пресс, многопильный станок, пресс для сращивания, станок сборки дверных коробок и гидравлический подъёмный стол — опубликованы для проверки.',
  },
  '/privacy': {
    cn: '上锐机械隐私政策：说明我们收集哪些信息（询盘表单、电话与邮箱、访问日志及 Cookie）、如何使用与保留多久，是否与物流及服务方共享，以及您在 GDPR 与中国个人信息保护法下的查询、更正、删除、复制与撤回同意权利。如需行使权利或联系我们，请按页面所列电话、WhatsApp 与邮箱提交请求。',
    mic: 'Shang Rui Machinery privacy policy: what we collect (inquiry forms, server logs), how we use and retain it, and your rights to access, correct, delete or copy your data under GDPR and local data protection laws.',
    vn: 'Chính sách bảo mật của Shang Rui: chúng tôi thu thập gì (biểu mẫu tư vấn, nhật ký máy chủ), sử dụng và lưu giữ ra sao, cùng quyền truy cập, sửa, xóa hoặc sao chép dữ liệu của bạn theo GDPR và luật bảo vệ dữ liệu địa phương.',
    ru: 'Политика конфиденциальности Shang Rui: что мы собираем (формы запросов, журналы сервера), как используем и храним, и ваши права на доступ, исправление, удаление или копирование данных согласно GDPR и местным законам о защите данных.',
  },
  '/terms': {
    cn: '上锐机械服务条款：说明报价单与订单的效力及有效期、付款方式与币种、交货周期与装柜验收、质保范围（整机 12 个月、液压系统 18 个月）、非标定制与备件供应规则、知识产权归属、责任限制与适用法律。下单前请核对型号参数、电压频率与验收标准，如需调整以双方书面确认为准。',
    mic: 'Shang Rui Machinery terms of service: quotation and order validity, payment terms, delivery and acceptance, warranty scope (12 months on the machine, 18 months on hydraulics), intellectual property, liability limits and governing law.',
    vn: 'Điều khoản dịch vụ của Shang Rui: hiệu lực báo giá và đơn hàng, phương thức thanh toán, giao hàng và nghiệm thu, phạm vi bảo hành (12 tháng máy, 18 tháng thủy lực), quyền sở hữu trí tuệ, giới hạn trách nhiệm và luật áp dụng.',
    ru: 'Условия использования Shang Rui: действительность предложений и заказов, способы оплаты, поставка и приёмка, объём гарантии (12 месяцев на машину, 18 на гидравлику), интеллектуальная собственность, ограничение ответственности и применимое право.',
  },
  '/404': {
    cn: '您访问的页面不存在或已移动。请返回首页，或通过产品分类查找热压机、冷压机、多片锯等设备。',
    mic: 'The page you requested does not exist or has moved. Return to the homepage, or browse our product categories for hot press, cold press and multi-blade saw.',
    vn: 'Trang bạn truy cập không tồn tại hoặc đã chuyển. Quay lại trang chủ, hoặc xem các danh mục máy ép nóng, ép lạnh, cưa đa lưỡi.',
    ru: 'Запрашиваемая страница не существует или была перемещена. Вернитесь на главную или посмотрите категории: горячие прессы, холодные прессы, многопильные станки.',
  },
}

// ============================================
// Dynamic Title / Description for Product Pages
// ============================================

// Helper: get spec value by key (tries cn, mic, vn variants)
function getSpecValue(routeLang: 'cn' | 'mic' | 'vn' | 'ru', specs: any[], cnKey: string, micKey: string, vnKey?: string): string | null {
  const spec = specs.find(s => s.keyCn === cnKey || s.keyMic === micKey)
  if (!spec) return null
  if (routeLang === 'cn') return spec.valueCn
  if (routeLang === 'vn') return vnKey ? spec[vnKey] ?? spec.valueMic : spec.valueMic
  if (routeLang === 'ru') return spec.valueRu ?? spec.valueMic
  return spec.valueMic
}

// Build product model page title: "MH3848X120T 热压机 | 上锐机械"
// Priority: SEO content pack (src/data/seo/<modelId>/<lang>.json) → auto-generated fallback.
// Content packs hold independently-researched keywords per language, so they win when present.
function buildProductModelTitle(routeLang: 'cn' | 'mic' | 'vn' | 'ru', series: any, model: any): string {
  const pack = getSeoPack(model.id, routeLang)
  if (pack?.seoTitle) return pack.seoTitle

  const seriesName = routeLang === 'cn' ? series.cn
    : routeLang === 'vn' ? (series.vn || series.mic)
    : routeLang === 'ru' ? (series.ru || series.mic)
    : series.mic
  const modelName = model.model
  // 2026-11-22：无 SEO 内容包的型号页标题过短（Bing 提示 <30 字符），补充参数/报价词与厂商全称
  if (routeLang === 'cn') return `${modelName} ${seriesName} | 参数与报价 | 上锐机械木工机械`
  if (routeLang === 'vn') return `${modelName} ${seriesName} | Thông số & Báo giá | Shang Rui Vietnam`
  if (routeLang === 'ru') return `${modelName} ${seriesName} | Характеристики и цена | Shang Rui Machinery`
  return `${modelName} ${seriesName} | Specs & Quote | Shang Rui Woodworking Machinery`
}

// Build product model page description
// Priority: series description + key specs (table size, pressure, power, layers)
// Only includes specs that actually exist in the model data
function buildProductModelDesc(routeLang: 'cn' | 'mic' | 'vn' | 'ru', series: any, model: any): string {
  const seriesDesc = routeLang === 'cn' ? series.descCn
    : routeLang === 'vn' ? (series.descVn || series.descMic)
    : routeLang === 'ru' ? (series.descRu || series.descMic)
    : series.descMic
  const pack = getSeoPack(model.id, routeLang)
  if (pack?.metaDesc) return extendDesc(pack.metaDesc, routeLang, 'model', [pack.description, seriesDesc])

  const specs = model.specs || []
  const parts: string[] = []

  // Series description first
  if (seriesDesc) parts.push(seriesDesc)

  // Table size (try multiple possible key names)
  const tableSize =
    getSpecValue(routeLang, specs, '台面尺寸', 'Table Size') ||
    getSpecValue(routeLang, specs, '工作台尺寸', 'Table Size') ||
    getSpecValue(routeLang, specs, '压板尺寸', 'Press Plate Size')
  if (tableSize) parts.push(routeLang === 'cn' ? `台面尺寸${tableSize}` : `Table: ${tableSize}`)

  // Max pressure
  const pressure = getSpecValue(routeLang, specs, '最大压力', 'Max Pressure')
  if (pressure) parts.push(routeLang === 'cn' ? `最大压力${pressure}` : `Max Pressure: ${pressure}`)

  // Power (try multiple possible key names)
  const power =
    getSpecValue(routeLang, specs, '功率', 'Power') ||
    getSpecValue(routeLang, specs, '电机功率', 'Motor Power') ||
    getSpecValue(routeLang, specs, '液压电机功率', 'Hydraulic Motor Power') ||
    getSpecValue(routeLang, specs, '发热管功率', 'Heating Tube Power')
  if (power) parts.push(routeLang === 'cn' ? `功率${power}` : `Power: ${power}`)

  // Layers / specification (try multiple possible key names)
  const layers =
    getSpecValue(routeLang, specs, '层数', 'Layers') ||
    getSpecValue(routeLang, specs, '规格', 'Specification') ||
    getSpecValue(routeLang, specs, '层', 'Layers')
  if (layers) parts.push(routeLang === 'cn' ? layers : `(${layers})`)

  return extendDesc(parts.join(' | '), routeLang, 'model', [seriesDesc])
}

// Build product series page title: "热压机系列 | 参数与选型 | 上锐机械木工机械"
// 2026-11-22：Bing SEO 分析器提示标题过短（<30 字符），补充系列关键参数与用途词
function buildProductSeriesTitle(routeLang: 'cn' | 'mic' | 'vn' | 'ru', series: any): string {
  const seriesName = routeLang === 'cn' ? series.cn
    : routeLang === 'vn' ? (series.vn || series.mic)
    : routeLang === 'ru' ? (series.ru || series.mic)
    : series.mic
  // 系列核心卖点短语（按系列 id 映射，全部来自 products.ts 已有参数，不编造）
  const hooks: Record<string, { cn: string; mic: string; vn: string; ru: string }> = {
    'hot-press': {
      cn: '3000×1500mm 压板 单层多层可选',
      mic: '3000×1500mm Platens, Single & Multi-Layer',
      vn: 'Tấm ép 3000×1500mm, một hoặc nhiều lớp',
      ru: 'Плиты 3000×1500 мм, одно- и многоэтажные',
    },
    'cold-press': {
      cn: '30T-250T 长行程液压定型',
      mic: '30T-250T Long-Stroke Hydraulic Pressing',
      vn: '30T-250T ép thủy lực hành trình dài',
      ru: '30-250 т, длинноходный гидропресс',
    },
    'multi-blade-saw': {
      cn: '一次进给多片开料 5-50mm',
      mic: 'Multi-Blade Rip Sawing in One Pass, 5-50mm',
      vn: 'Cưa đa lưỡi một lần cấp, 5-50mm',
      ru: 'Многопильный раскрой за один проход, 5-50 мм',
    },
    'splicing-machine': {
      cn: '自动齐边涂胶拼接成整张',
      mic: 'Auto Edge-Trim, Gluing & Panel Splicing',
      vn: 'Tự động chỉnh biên, phủ keo, ghép ván',
      ru: 'Автоматическая торцовка, нанесение клея, сращивание',
    },
    'lifting-platform': {
      cn: 'E型台面 液压升降150-1000mm',
      mic: 'E-Type Table, Hydraulic Lifting 150-1000mm',
      vn: 'Bàn chữ E, nâng thủy lực 150-1000mm',
      ru: 'Стол E-типа, гидроподъём 150-1000 мм',
    },
    'door-frame-machine': {
      cn: '一次循环压合 1220×2440mm',
      mic: 'One-Cycle Pressing up to 1220×2440mm',
      vn: 'Ép một chu kỳ tới 1220×2440mm',
      ru: 'Прессование за один цикл до 1220×2440 мм',
    },
    'parts': {
      cn: '原厂备件 按机型编码快速匹配',
      mic: 'Original Spare Parts Matched by Model Code',
      vn: 'Phụ tùng chính hãng theo mã máy',
      ru: 'Оригинальные запчасти по коду модели',
    },
    'other': {
      cn: '推板机抓板机圆盘锯整线配套',
      mic: 'Push Feeders, Panel Grabbers & Saws for Complete Lines',
      vn: 'Máy đẩy ván, kẹp ván, cưa đĩa cho dây chuyền',
      ru: 'Столы подачи, захваты плит и пилы для комплектных линий',
    },
  }
  const hook = hooks[series.id]
  if (routeLang === 'cn') return hook ? `${seriesName}系列 | ${hook.cn} | 上锐机械` : `${seriesName}系列 | 上锐机械木工机械`
  if (routeLang === 'vn') return hook ? `${seriesName} - ${hook.vn} | Shang Rui Vietnam` : `${seriesName} | Shang Rui Vietnam`
  if (routeLang === 'ru') return hook ? `${seriesName} — ${hook.ru} | Shang Rui Machinery` : `${seriesName} | Shang Rui Machinery`
  return hook ? `${seriesName} Series | ${hook.mic} | Shang Rui Woodworking Machinery` : `${seriesName} Series | Shang Rui Woodworking Machinery`
}

// Build product series page description: series.desc + 选型要点（不足 120 字符时补亮点/定制说明）
function buildProductSeriesDesc(routeLang: 'cn' | 'mic' | 'vn' | 'ru', series: any): string {
  const desc = routeLang === 'cn' ? series.descCn
    : routeLang === 'vn' ? (series.descVn || series.descMic)
    : routeLang === 'ru' ? (series.descRu || series.descMic)
    : series.descMic
  if (desc && desc.length >= DESC_MIN_LEN[routeLang]) return desc
  // 短描述补通用选型/定制话术（全部来自 products.ts intro 字段的既有口径）
  const tail: Record<string, { cn: string; mic: string; vn: string; ru: string }> = {
    cn: ' 吨位、台面尺寸与层数按您的板材幅面和日产量定制，CE 与 ISO9001 认证齐全，发往全球市场，支持非标定制与整线配套。把您的板材规格与产量要求发给我们，我们按实际工况给出选型建议和产能测算。',
    mic: ' Pressing force, table size and number of layers are customized to your panel format and daily output. CE and ISO9001 certified, shipped worldwide. Send us your panel specs and output requirements for a sizing recommendation with output estimates.',
    vn: ' Lực ép, kích thước bàn và số lớp tùy chỉnh theo khổ ván và sản lượng ngày của bạn. Chứng nhận CE và ISO9001, xuất khẩu toàn cầu. Gửi thông số ván và yêu cầu sản lượng để nhận tư vấn chọn máy phù hợp.',
    ru: ' Усилие, размер стола и число этажей подбираются под формат ваших плит и дневную производительность. Сертификаты CE и ISO9001, поставки по всему миру. Пришлите характеристики плит и требуемую производительность для рекомендации по подбору.',
  }
  return desc ? desc + tail[routeLang] : tail[routeLang]
}

// Route path helper: strip leading /:lang segment and trailing slash
function getStrippedPath(): string {
  return route.path.replace(/^\/(cn|mic|vn|ru)/, '').replace(/\/$/, '') || '/'
}

// 语言根（/cn、/mic…）的 URL 后缀：根路径用空串，避免出现 /cn/ 与 /cn 两种写法
function getLangSuffix(): string {
  const s = getStrippedPath()
  return s === '/' ? '' : s
}

// Route-level language: use route.params.lang directly (not lang.value)
// This avoids composable timing issues during SSR
function getRouteLang(): 'cn' | 'mic' | 'vn' | 'ru' {
  const l = route.params.lang as string
  if (l === 'cn') return 'cn'
  if (l === 'vn') return 'vn'
  if (l === 'ru') return 'ru'
  return 'mic'
}

// Organization.sameAs —— 按语言过滤（2026-12-29 主人规则）
//   俄语页：WhatsApp / Facebook / Instagram / YouTube / Telegram 在俄罗斯全部封禁
//   → sameAs 里一个都不能留（爬虫与 AI 会把俄语站关联到俄罗斯用户打不开的身份页）。
//   目前没有俄区可用渠道（VK 无法注册），故 ru 返回空数组。
//   其他三语不变。
function sameAsForLang(routeLang: 'cn' | 'mic' | 'vn' | 'ru'): string[] {
  if (routeLang === 'ru') return []
  return [
    'https://www.instagram.com/shangruijx?igsh=Z2YxYnRuN3ljYnBj&utm_source=qr',
    'https://youtube.com/@shangrui-machinery?si=StEF7rJoldH0kP0K',
    'https://wa.me/8613929151908',
  ]
}

// ============================================
// Title and Description computed properties
// ============================================

const currentTitle = computed(() => {
  const routeLang = getRouteLang()

  // Product model page: /zh/products/hot-press/mh3848x120t
  if (route.params.seriesId && route.params.modelId) {
    const series = getSeriesById(route.params.seriesId as string)
    const model = getModelById(route.params.seriesId as string, route.params.modelId as string)
    if (series && model) {
      return buildProductModelTitle(routeLang, series, model)
    }
  }

  // Product series page: /zh/products/hot-press (no modelId)
  if (route.params.seriesId && route.path.includes('/products/')) {
    const series = getSeriesById(route.params.seriesId as string)
    if (series) {
      return buildProductSeriesTitle(routeLang, series)
    }
  }

  // Blog list & detail pages: independent TDH (11-17 摘壳配套，避免 28 页与首页抢标题)
  const strippedEarly = getStrippedPath()
  if (strippedEarly === '/blog') {
    const bt = {
      cn: '技术博客 - 木工机械工艺、选型与维护 | 上锐机械',
      mic: 'Technical Blog - Woodworking Machinery Process, Selection & Maintenance | SHANGRUI',
      vn: 'Blog kỹ thuật - Quy trình, lựa chọn và bảo trì máy gỗ | SHANGRUI',
      ru: 'Технический блог - Технология, подбор и обслуживание деревообрабатывающего оборудования | SHANGRUI',
    }
    return routeLang === 'cn' ? bt.cn : routeLang === 'vn' ? bt.vn : routeLang === 'ru' ? bt.ru : bt.mic
  }
  const blogMatch = strippedEarly.match(/^\/blog\/([a-z0-9-]+)$/)
  if (blogMatch) {
    const art = blogArticles.find(a => a.slug === blogMatch[1])
    if (art) {
      const t = routeLang === 'cn' ? art.titleCn : routeLang === 'vn' ? (art.titleVn || art.titleMic) : routeLang === 'ru' ? (art.titleRu || art.titleMic) : art.titleMic
      return `${t} | SHANGRUI`
    }
  }

  // Static page fallback
  const path = getStrippedPath()
  const titleObj = pageTitleMap[path] || pageTitleMap['/']
  if (routeLang === 'cn') return titleObj.cn
  if (routeLang === 'vn') return titleObj.vn
  if (routeLang === 'ru') return titleObj.ru
  return titleObj.mic
})

const currentDesc = computed(() => {
  const routeLang = getRouteLang()

  // Product model page
  if (route.params.seriesId && route.params.modelId) {
    const series = getSeriesById(route.params.seriesId as string)
    const model = getModelById(route.params.seriesId as string, route.params.modelId as string)
    if (series && model) {
      return buildProductModelDesc(routeLang, series, model)
    }
  }

  // Product series page
  if (route.params.seriesId && route.path.includes('/products/')) {
    const series = getSeriesById(route.params.seriesId as string)
    if (series) {
      return buildProductSeriesDesc(getRouteLang(), series)
    }
  }

  // Blog list & detail: independent descriptions
  const strippedDesc = getStrippedPath()
  if (strippedDesc === '/blog') {
    const bd = {
      cn: '上锐机械技术博客：热压机、冷压机、多片锯、拼板机的工艺参数、吨位与层数选型计算、加热方式对比、故障排查与日常维护经验，全部来自一线生产与出口实践。每篇给出可直接落地的参数、对照表与检查步骤，帮助板式家具与胶合板厂少走选型弯路、降低能耗与废品率。',
      mic: 'SHANGRUI technical blog: process parameters, sizing calculations, troubleshooting and maintenance know-how for hot press, cold press, multi-blade saw and splicing machine. Every article comes from real production practice with actionable numbers and checklists to help panel furniture plants avoid costly mistakes.',
      vn: 'Blog kỹ thuật SHANGRUI: thông số công nghệ, tính toán chọn máy, xử lý sự cố và bảo trì máy ép nóng, ép lạnh, cưa đa lưỡi, máy ghép ván. Mỗi bài viết đều từ thực tế sản xuất với số liệu và checklist có thể áp dụng ngay.',
      ru: 'Технический блог SHANGRUI: параметры процессов, расчёты подбора, диагностика и обслуживание горячих и холодных прессов, многопильных станков и линий сращивания. Каждая статья основана на реальной практике производства с конкретными цифрами и чек-листами.',
    }
    return extendDesc(routeLang === 'cn' ? bd.cn : routeLang === 'vn' ? bd.vn : routeLang === 'ru' ? bd.ru : bd.mic, routeLang, 'blog')
  }
  const blogMatchDesc = strippedDesc.match(/^\/blog\/([a-z0-9-]+)$/)
  if (blogMatchDesc) {
    const art = blogArticles.find(a => a.slug === blogMatchDesc[1])
    if (art) {
      const raw = routeLang === 'cn' ? art.descCn : routeLang === 'vn' ? (art.descVn || art.descMic) : routeLang === 'ru' ? (art.descRu || art.descMic) : art.descMic
      // 补句来源优先用纯文本摘要 summaryXxx（2026-12-27 正文改存 HTML 后新增），
      // 其次退回正文（正文已改 HTML，会带标签，extendDesc 内部会 stripHtml）。
      const summary = routeLang === 'cn' ? art.summaryCn : routeLang === 'vn' ? art.summaryVn : routeLang === 'ru' ? art.summaryRu : art.summaryMic
      const body = routeLang === 'cn' ? art.contentCn : routeLang === 'vn' ? (art.contentVn || art.contentMic) : routeLang === 'ru' ? (art.contentRu || art.contentMic) : art.contentMic
      return extendDesc(raw, routeLang, 'blog', summary ? [summary, body] : [body])
    }
  }

  // Static page fallback
  const path = getStrippedPath()
  const descObj = pageDescMap[path] || pageDescMap['/']
  const raw = routeLang === 'cn' ? descObj.cn : routeLang === 'vn' ? descObj.vn : routeLang === 'ru' ? descObj.ru : descObj.mic
  return extendDesc(raw, routeLang, 'static')
})

const ogImage = computed(() => `${SITE_URL}/og-image.jpg`)

// SEO 内容包里的 keywords（该语言为这个型号页独立找的词）
const currentKeywords = computed(() => {
  if (route.params.seriesId && route.params.modelId) {
    const model = getModelById(route.params.seriesId as string, route.params.modelId as string)
    if (model) {
      const pack = getSeoPack(model.id, getRouteLang())
      if (pack?.keywords?.length) return pack.keywords.join(', ')
    }
  }
  return undefined
})

// Organization Schema (for homepage)
const organizationSchema = computed(() => {
  const routeLang = getRouteLang()
  return {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Foshan Shunde SHANGRUI Machinery Co., Ltd.',
  alternateName: '上锐机械',
  url: canonicalUrl.value,
  logo: `${SITE_URL}/logo.png`,
  description: routeLang === 'cn'
    ? '上锐机械是专业的木工机械制造商和出口商，13年行业经验，ISO9001认证'
    : 'Shang Rui Machinery is a professional woodworking machinery manufacturer and exporter with 13 years of experience, ISO9001 certified.',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'No. 6, Shilong Avenue, Xintang Industrial Zone, Lunjiao Sub-district, Shunde District',
    addressLocality: 'Foshan',
    addressRegion: 'Guangdong',
    postalCode: '528308',
    addressCountry: 'CN',
  },
  contactPoint: {
    '@type': 'ContactPoint',
    telephone: '+86-139-2915-1908',
    email: 'caya15@qq.com',
    availableLanguage: ['Chinese', 'English', 'Vietnamese', 'Russian'],
  },
  sameAs: sameAsForLang(getRouteLang()),
}
})

// ContactPage Schema (for contact page)
const contactPageSchema = computed(() => {
  const routeLang = getRouteLang()
  return {
  '@context': 'https://schema.org',
  '@type': ['Organization', 'WebPage'],
  name: 'Foshan Shunde SHANGRUI Machinery Co., Ltd. - Contact',
  description: routeLang === 'cn'
    ? '联系上锐机械，获取木工机械产品报价和技术支持'
    : 'Contact Shang Rui Machinery for woodworking machinery quotes and technical support.',
  url: canonicalUrl.value,
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'No. 6, Shilong Avenue, Xintang Industrial Zone, Lunjiao Sub-district, Shunde District',
    addressLocality: 'Foshan',
    addressRegion: 'Guangdong',
    postalCode: '528308',
    addressCountry: 'CN',
  },
  contactPoint: {
    '@type': 'ContactPoint',
    telephone: '+86-139-2915-1908',
    email: 'caya15@qq.com',
    availableLanguage: ['Chinese', 'English', 'Vietnamese', 'Russian'],
    areaServed: 'Worldwide',
  },
  sameAs: sameAsForLang(getRouteLang()),
}
})

// AboutPage Schema (for about page)
const aboutPageSchema = computed(() => {
  const routeLang = getRouteLang()
  return {
  '@context': 'https://schema.org',
  '@type': 'AboutPage',
  mainEntity: {
    '@type': 'Organization',
    name: 'Foshan Shunde SHANGRUI Machinery Co., Ltd.',
    alternateName: '上锐机械',
    url: canonicalUrl.value,
    logo: `${SITE_URL}/favicon.jpg`,
    foundingDate: '2013',
    description: routeLang === 'cn'
      ? '了解上锐机械的发展历程，我们是拥有10年以上经验的中国木工机械出口商，专业生产热压机、冷压机等设备'
      : 'Shang Rui Machinery is a Chinese woodworking machinery exporter with 10+ years of experience, specializing in hot press and cold press machines.',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'No. 6, Shilong Avenue, Xintang Industrial Zone, Lunjiao Sub-district, Shunde District',
      addressLocality: 'Foshan',
      addressRegion: 'Guangdong',
      postalCode: '528308',
      addressCountry: 'CN',
    },
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+86-139-2915-1908',
      email: 'caya15@qq.com',
      availableLanguage: ['Chinese', 'English', 'Vietnamese', 'Russian'],
    },
    openingHoursSpecification: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      opens: '08:00',
      closes: '18:00',
    },
    sameAs: sameAsForLang(getRouteLang()),
  },
}
})

// Product Schema (for products page)
const productSchema = computed(() => {
  const routeLang = getRouteLang()
  const langPrefix = routeLang === 'cn' ? '/cn' : routeLang === 'vn' ? '/vn' : routeLang === 'ru' ? '/ru' : '/mic'
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: routeLang === 'cn' ? '木工机械产品' : routeLang === 'vn' ? 'Sản phẩm máy móc gỗ' : 'Woodworking Machinery Products',
    description: currentDesc.value,
    url: canonicalUrl.value,
    itemListElement: [
      { '@type': 'Product', name: 'Hot Press Machine', url: `${SITE_URL}${langPrefix}/products/hot-press` },
      { '@type': 'Product', name: 'Cold Press Machine', url: `${SITE_URL}${langPrefix}/products/cold-press` },
      { '@type': 'Product', name: 'Multi-blade Saw', url: `${SITE_URL}${langPrefix}/products/multi-blade-saw` },
      { '@type': 'Product', name: 'Lifting Platform', url: `${SITE_URL}${langPrefix}/products/lifting-platform` },
    ],
  }
})

// Route-based JSON-LD
const jsonLdSchema = computed(() => {
  const path = getStrippedPath()
  const routeLang = getRouteLang()

  if (path === '/') {
    return organizationSchema.value
  } else if (path === '/about') {
    return aboutPageSchema.value
  } else if (path === '/contact') {
    return contactPageSchema.value
  } else if (path === '/products') {
    return productSchema.value
  }
  return null
})

// ============================================
// 补齐其余页型的 JSON-LD（2026-11-10 第 7 轮）
// ============================================
//
// ⚠️ 本段只产出 script 标签里的结构化数据。
//    Title / Description / H1 / keywords 一律不动 —— 那是上面 currentTitle /
//    currentDesc / currentKeywords 的职责，观察期（11-08 ~ 11-22）冻结。
//
// 覆盖的页型（其余页型见 jsonLdSchema）：
//   /products/series          → CollectionPage + ItemList + BreadcrumbList
//   /products/:seriesId       → CollectionPage + ItemList + BreadcrumbList
//   /tools                    → CollectionPage + ItemList + BreadcrumbList
//   /tools/pressure-calculator→ WebApplication + FAQPage + BreadcrumbList
//   /tools/ground-pressure-…  → WebApplication + FAQPage + BreadcrumbList
//   /certification            → Organization(含证书凭据) + BreadcrumbList
//   /privacy /terms           → WebPage + BreadcrumbList
//   /gallery                  → WebPage + BreadcrumbList
//
// 不覆盖的页型及原因：
//   /blog   → 11-17 起 noindex 已摘除，BlogView 自带 schema，此处暂不加
//   /404    → 同上（noindex）
const extraSchemas = computed<Record<string, unknown>[]>(() => {
  const path = getStrippedPath()
  const routeLang = getRouteLang()
  const url = canonicalUrl.value
  const lp = '/' + routeLang

  // ---- 产品系列页 ----
  // /products/series 是「全部系列」总览，/products/:seriesId 是单个系列
  if (path === '/products/series') {
    return seriesIndexPageSchemas(routeLang, url, {
      name: pickLang(routeLang, '主要产品系列', 'Our Product Lines', 'Dòng sản phẩm chính', 'Основные серии продукции'),
      description: pickLang(
        routeLang,
        '上锐机械全部产品系列：热压机、冷压机、板式多片锯、拼板机、升降平台、门框组合机及备件，一站配套板式家具整线。',
        'Shang Rui Machinery full range: hot press, cold press, multi-blade saw, splicing machine, lifting platform, door frame assembly machine and spare parts for panel furniture lines.',
        'Đầy đủ dòng máy Shang Rui: máy ép nóng, ép lạnh, cưa đa lưỡi, ghép ván, bàn nâng, ráp khung cửa và phụ tùng cho dây chuyền gỗ tấm.',
        'Полный ряд оборудования Shang Rui: горячие и холодные прессы, многопильные станки, линии сращивания, подъёмные столы, станки сборки дверных коробок и запасные части.'
      ),
      series: productSeries.map(s => ({
        id: s.id,
        name: pickLang(routeLang, s.cn, s.mic, s.vn, s.ru),
        description: pickLang(routeLang, s.descCn, s.descMic, s.descVn, s.descRu),
      })),
    })
  }

  // 单个系列页（不含型号页 —— 型号页的 schema 在 ProductModelView 里）
  if (route.params.seriesId && !route.params.modelId && path.startsWith('/products/')) {
    const series = getSeriesById(route.params.seriesId as string)
    if (series) {
      return seriesPageSchemas(routeLang, url, series)
    }
  }

  // ---- 工具列表页 ----
  if (path === '/tools') {
    return toolListPageSchemas(routeLang, url, {
      name: pickLang(routeLang, '实用工具集', 'Collection of useful tools', 'Bộ công cụ hữ ích', 'Набор полезных инструментов'),
      description: pickLang(
        routeLang,
        '上锐机械在线工具：压力计算器等实用工具',
        'Shang Rui Machinery online tools: pressure calculator and other useful tools.',
        'Công cụ trực tuyến của Shang Rui: máy tính áp suất và các công cụ hữu ích khác.',
        'Онлайн-инструменты Shang Rui Machinery: калькулятор давления и другие полезные утилиты.'
      ),
      tools: toolItems.map(t => ({
        name: toolName(t, routeLang),
        description: toolDesc(t, routeLang),
        path: t.path,
      })),
    })
  }

  // ---- 计算器子页 ----
  if (path === '/tools/pressure-calculator') {
    return calculatorPageSchemas(routeLang, url, {
      name: pickLang(routeLang, '压力换算表', 'Pressure Calculator', 'Bảng chuyển đổi áp suất', 'Таблица перевода давления'),
      description: pickLang(
        routeLang,
        '热压机选型计算器：按板材幅面、层数与工艺要求估算所需压合力与电机功率，快速确定热压机规格。',
        'Hot press sizing calculator: estimate required press force and motor power from panel size, layer count and process, to pick the right hot press model.',
        'Máy tính chọn máy ép nóng: ước tính lực ép và công suất động cơ theo khổ ván, số lớp và yêu cầu công nghệ.',
        'Калькулятор подбора горячего пресса: расчёт усилия прессования и мощности привода по формату плиты, числу слоёв и технологии.'
      ),
      faq: faqFor(pressureCalculatorFaq, routeLang),
    })
  }

  if (path === '/tools/ground-pressure-calculator') {
    return calculatorPageSchemas(routeLang, url, {
      name: pickLang(routeLang, '地面承重计算器', 'Ground Pressure Calculator', 'Máy tính áp suất mặt đất', 'Калькулятор давления на грунт'),
      description: pickLang(
        routeLang,
        '冷压机地面承重计算器：按压机重量、台面尺寸与地基条件估算所需地面承载力，避免安装后地面开裂。',
        'Cold press floor load calculator: estimate required floor bearing capacity from machine weight, platen size and ground condition to avoid cracking after installation.',
        'Máy tính tải nền máy ép lạnh: ước tính sức chịu của nền theo trọng lượng máy, kích thước bàn và điều kiện nền để tránh nứt nền sau lắp đặt.',
        'Калькулятор нагрузки на пол для холодного пресса: расчёт требуемой несущей способности пола по массе пресса, размеру плиты и состоянию основания.'
      ),
      faq: faqFor(groundPressureCalculatorFaq, routeLang),
    })
  }

  // ---- 认证页 ----
  if (path === '/certification') {
    return certificationPageSchemas(routeLang, url, {
      organizationName: pickLang(routeLang, certificateHolder.cn, certificateHolder.mic, certificateHolder.vn, certificateHolder.ru),
      pageName: pickLang(routeLang, 'CE 认证与 ISO 9001 质量管理体系', 'CE Certification & ISO 9001 Quality Management', 'Chứng nhận CE và ISO 9001', 'Сертификация CE и ISO 9001'),
      certificates: certificates.map(c => ({
        name: c.name,
        identifier: c.identifier,
        issuedBy: c.issuedBy,
        standards: c.standards,
        // scope / covers 传四语对象，由 certificationPageSchemas 按当前语言取
        scope: c.scope,
        covers: c.covers,
      })),
    })
  }

  // ---- 法务页 ----
  if (path === '/privacy' || path === '/terms') {
    const isPrivacy = path === '/privacy'
    return webPageSchemas(routeLang, url, {
      name: isPrivacy
        ? pickLang(routeLang, '隐私政策', 'Privacy Policy', 'Chính sách bảo mật', 'Политика конфиденциальности')
        : pickLang(routeLang, '服务条款', 'Terms of Service', 'Điều khoản dịch vụ', 'Условия использования'),
      description: isPrivacy
        ? pickLang(
            routeLang,
            '上锐机械隐私政策：说明我们收集哪些信息（询盘表单、访问日志）、如何使用、保留多久，以及您在GDPR与个人信息保护法下的查询、更正、删除与复制权利。',
            'Shang Rui Machinery privacy policy: what we collect (inquiry forms, server logs), how we use and retain it, and your rights to access, correct, delete or copy your data under GDPR and local data protection laws.',
            'Chính sách bảo mật của Shang Rui: chúng tôi thu thập gì (biểu mẫu tư vấn, nhật ký máy chủ), sử dụng và lưu giữ ra sao, cùng quyền truy cập, sửa, xóa hoặc sao chép dữ liệu của bạn theo GDPR và luật bảo vệ dữ liệu địa phương.',
            'Политика конфиденциальности Shang Rui: что мы собираем (формы запросов, журналы сервера), как используем и храним, и ваши права на доступ, исправление, удаление или копирование данных согласно GDPR и местным законам о защите данных.'
          )
        : pickLang(
            routeLang,
            '上锐机械服务条款：报价与订单效力、付款方式、交货与验收、质保范围（整机12个月、液压18个月）、知识产权、责任限制与适用法律。',
            'Shang Rui Machinery terms of service: quotation and order validity, payment terms, delivery and acceptance, warranty scope (12 months on the machine, 18 months on hydraulics), intellectual property, liability limits and governing law.',
            'Điều khoản dịch vụ của Shang Rui: hiệu lực báo giá và đơn hàng, phương thức thanh toán, giao hàng và nghiệm thu, phạm vi bảo hành (12 tháng máy, 18 tháng thủy lực), quyền sở hữu trí tuệ, giới hạn trách nhiệm và luật áp dụng.',
            'Условия использования Shang Rui: действительность предложений и заказов, способы оплаты, поставка и приёмка, объём гарантии (12 месяцев на машину, 18 на гидравлику), интеллектуальная собственность, ограничение ответственности и применимое право.'
          ),
    })
  }

  // ---- 图库页 ----
  if (path === '/gallery') {
    return webPageSchemas(routeLang, url, {
      name: pickLang(routeLang, '出货现场', 'Delivery in Action', 'Hình ảnh xuất hàng', 'Фото отгрузок'),
      description: pickLang(
        routeLang,
        '上锐机械出货现场实拍：每一台设备的交付瞬间记录。见证产品打包、物流运输、客户签收。',
        'Shang Rui Machinery delivery gallery: real shots of every equipment shipment. Packing, logistics, customer sign-off.',
        'Thư viện ảnh xuất hàng Shang Rui: ghi lại khoảnh khắc giao hàng thực tế. Đóng gói, vận chuyển, khách hàng ký nhận.',
        'Фотогалерея отгрузок Shang Rui Machinery: реальные кадры каждой поставки. Упаковка, логистика, приёмка клиентом.'
      ),
    })
  }

  void lp
  return []
})

  // Also set html lang attribute via useHead htmlAttrs (works during SSR)
  // Use route.params.lang directly to bypass useLang() composable timing issues
  const htmlLang = computed(() => {
    const routeLang = route.params.lang as string
    return routeLang === 'cn' ? 'zh-CN' : routeLang === 'vn' ? 'vi' : routeLang === 'ru' ? 'ru' : 'en'
  })

  // og:locale —— 社交平台（Facebook / LinkedIn）按语言决定把分享推给哪类受众。
  // 11-12 第15轮补：此前 234 页全部缺失，四语站分享出去没有语言信号。
  // 取值为 OG 标准 locale 码；og:locale:alternate 列出另外三语。
  const ogLocales: Record<string, string> = {
    cn: 'zh_CN',
    mic: 'en_US',
    vn: 'vi_VN',
    ru: 'ru_RU',
  }
  const ogLocale = computed(() => ogLocales[getRouteLang()] || 'en_US')
  const ogLocaleAlternates = computed(() =>
    ['cn', 'mic', 'vn', 'ru'].filter(l => l !== getRouteLang()).map(l => ogLocales[l])
  )

useHead(() => {
  const stripped = getStrippedPath()
  // 博客栏目 noindex 已于 11-17 摘除（观察期 11-12~11-22 提前结束，主人批准）：
  // 9 篇文章均为真实干货且通过内容自查，放开后配合 IndexNow 推送促收录。
  // robots meta 不在 TDH 冻结范围内。
  const isNoIndex = false
  const isRoot = stripped === '/' && route.path === '/'
  const headConfig: any = {
    htmlAttrs: { lang: htmlLang.value },
    title: currentTitle.value,
    meta: [
      { name: 'description', content: currentDesc.value },
      { name: 'keywords', content: currentKeywords.value },
      { name: 'robots', content: isNoIndex ? 'noindex, follow' : undefined },
      { property: 'og:title', content: currentTitle.value },
      { property: 'og:description', content: currentDesc.value },
      { property: 'og:image', content: ogImage.value },
      // 11-12 第15轮补：og:image 实际尺寸 1200×630（已核实 og-image.jpg 像素），
      // 社交平台据此预留版面，避免分享卡片抖动。
      { property: 'og:image:width', content: '1200' },
      { property: 'og:image:height', content: '630' },
      { property: 'og:image:alt', content: 'Shang Rui Machinery' },
      { property: 'og:url', content: canonicalUrl.value },
      { property: 'og:type', content: 'website' },
      // 11-12 第15轮补：og:site_name 用站内既有品牌名（四语 footer.copyright 一致）
      { property: 'og:site_name', content: 'Shang Rui Machinery' },
      // 11-12 第15轮补：og:locale 声明本页语言 + 另外三语，社交平台按语言分发给对应受众
      { property: 'og:locale', content: ogLocale.value },
      ...ogLocaleAlternates.value.map(loc => ({ property: 'og:locale:alternate', content: loc })),
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:title', content: currentTitle.value },
      { name: 'twitter:description', content: currentDesc.value },
      { name: 'twitter:image', content: ogImage.value },
    ],
    link: [
      // canonical: self-referencing，统一不带尾斜杠（/cn 而非 /cn/）
      { rel: 'canonical', href: canonicalUrl.value },
      // hreflang 四语互指，格式与 canonical / sitemap 完全一致
      ...(isRoot ? [
        { rel: 'alternate', hreflang: 'zh-CN', href: `${SITE_URL}/cn` },
        { rel: 'alternate', hreflang: 'en', href: `${SITE_URL}/mic` },
        { rel: 'alternate', hreflang: 'vi', href: `${SITE_URL}/vn` },
        { rel: 'alternate', hreflang: 'ru', href: `${SITE_URL}/ru` },
        { rel: 'alternate', hreflang: 'x-default', href: `${SITE_URL}/mic` },
      ] : [
        {
          rel: 'alternate',
          hreflang: 'zh-CN',
          href: `${SITE_URL}/cn${getLangSuffix()}`,
        },
        {
          rel: 'alternate',
          hreflang: 'en',
          href: `${SITE_URL}/mic${getLangSuffix()}`,
        },
        {
          rel: 'alternate',
          hreflang: 'vi',
          href: `${SITE_URL}/vn${getLangSuffix()}`,
        },
        {
          rel: 'alternate',
          hreflang: 'ru',
          href: `${SITE_URL}/ru${getLangSuffix()}`,
        },
        {
          rel: 'alternate',
          hreflang: 'x-default',
          href: `${SITE_URL}/mic${getLangSuffix()}`,
        },
      ]),
    ],
    script: [
      ...(jsonLdSchema.value
        ? [{ type: 'application/ld+json', children: JSON.stringify(jsonLdSchema.value) }]
        : []),
      // 其余页型的结构化数据（2026-11-10 第 7 轮补齐）
      ...extraSchemas.value.map(s => ({
        type: 'application/ld+json',
        children: JSON.stringify(s),
      })),
    ],
  }
  return headConfig
})

// Sync lang from URL to store AND force update <html lang> attribute
// This fixes /en/ pages incorrectly showing <html lang="zh-CN">
onMounted(() => {
  document.documentElement.lang = lang.value === 'cn' ? 'zh-CN' : lang.value === 'vn' ? 'vi' : 'en'
  isLangMounted.value = true
})

watch(() => lang.value, (newLang) => {
  if (!isLangMounted.value) return
  document.documentElement.lang = newLang === 'cn' ? 'zh-CN' : newLang === 'vn' ? 'vi' : 'en'
  if (newLang === 'cn' || newLang === 'mic' || newLang === 'vn') {
    setLang(newLang)
  }
})

watch(() => route.params.lang, (newLang) => {
  if (!isLangMounted.value) return
  if (newLang === 'cn' || newLang === 'mic' || newLang === 'vn') {
    setLang(newLang)
  }
})

// Scroll to top on navigation
router.afterEach(() => {
  window.scrollTo({ top: 0 })
})
</script>