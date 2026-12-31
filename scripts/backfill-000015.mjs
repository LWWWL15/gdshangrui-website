// backfill-000015.mjs
// 把 MiniMax 2026-11-18《多片锯锯片配置指南·四语言博客包》回填到 articles.ts 的
// slug multi-rip-saw-blade-configuration-000015。
// 用法：node scripts/backfill-000015.mjs          → dry-run（只打印统计）
//       node scripts/backfill-000015.mjs --write  → 实际写回 articles.ts（先备份 .bak）
import { readFileSync, writeFileSync, copyFileSync } from 'node:fs'

const SRC = 'D:/workbuddy/20-素材库/10-AI产出/minimax/2026-11-18-多片锯锯片配置指南-四语言博客包.md'
const DST = 'D:/workbuddy/website/gdshangrui/src/data/articles.ts'
const SLUG = 'multi-rip-saw-blade-configuration-000015'
const WRITE = process.argv.includes('--write')

let md = readFileSync(SRC, 'utf8').replace(/\r\n/g, '\n')

// ============ 1. 源文修正（死链 / 机器错字 / ru 联系渠道规则） ============
const FIX = [
  // cn：000018 未发布、000012 已被冷压吨位文占用 → 去链接保文字
  ['[木工设备验收检查项目](/cn/blog/woodworking-machine-acceptance-checklist-000018)', '木工设备验收检查项目'],
  ['[单片锯与多片锯的工艺区别](/cn/blog/single-blade-saw-vs-multi-blade-saw-000012)', '单片锯与多片锯的工艺区别'],
  // mic：自引 000028（本站 slug 是 000015）→ 整句删除
  ['General saw-blade knowledge varies with the actual process and the blade supplier\u2019s data sheet, but the site provides a separate [guide to multi-blade saw blade configuration](/mic/blog/multi-blade-saw-blade-configuration-000028) for reference when reviewing the full configuration.\n\n', ''],
  // vn：自引 000028 → 删后半句
  [', hoặc đối chiếu thêm [hướng dẫn cấu hình lưỡi cưa nhiều lưỡi](/vn/blog/multi-blade-saw-blade-configuration-000028).', '.'],
  // ru：自引 000028 列表项 → 删除
  ['- [Как выбрать пилу для многопильного станка](/ru/blog/multi-blade-saw-blade-configuration-000028)\n', ''],
  // ru：JD1300 笔误 + 源文自带的纠错段（页面不该挂「此处有笔误」）
  ['JD1300-XD5', 'MJ1300-XD5'],
  ['Здесь в первой строке опечатка: корректное обозначение модели — **MJ1300-XD5**. На вывод это не влияет, но в спецификации и заказе модель должна быть записана без ошибок.\n\n', ''],
  // ru：英俄混杂残留
  ['и material с качественной', 'и материала с качественной'],
  ['важнееrobustness полотна', 'важнее прочность полотна'],
  ['возможнаarrangement пробы', 'возможно проведение пробы'],
  // ru：联系渠道规则（ru 页禁 WhatsApp，电话以纯文本 Телефон 形式出现）
  ['Связаться с техническим менеджером можно через WhatsApp **+86 139-2915-1908**, время работы **8:00–22:00, UTC+8**.', 'Связаться с техническим менеджером можно по телефону **+86 139-2915-1908**, время работы **8:00–22:00, UTC+8**.'],
  ['Связаться с техническим менеджером: **WhatsApp +86 139-2915-1908**, **8:00–22:00, UTC+8**.', 'Телефон технического менеджера: **+86 139-2915-1908**, время работы **8:00–22:00, UTC+8**.'],
  // vn：机器错字
  ['kiểm tra lỗ lỗ, rãnh then', 'kiểm tra lỗ, rãnh then'],
  ['vết bằn', 'vết bầm'],
  ['mặt trục bằn', 'mặt trục bẩn'],
  ['sau mừa hoặc theo lô', 'sau mỗi ca hoặc theo lô'],
  ['tiêu hau', 'tiêu hao'],
]
for (const [a, b] of FIX) {
  if (!md.includes(a)) throw new Error('FIX 未命中: ' + a.slice(0, 50))
  md = md.split(a).join(b)
}
console.log('[fix] ' + FIX.length + ' 处修正全部命中')

// ============ 2. 按语言切分 ============
const LANG_MARKS = [
  ['cn', '# 多片锯锯片配置指南 · 中文'],
  ['mic', '# 多片锯锯片配置指南 · 英文'],
  ['vn', '# 多片锯锯片配置指南 · 越南语'],
  ['ru', '# 多片锯锯片配置指南 · 俄语'],
]
const secs = {}
for (let i = 0; i < LANG_MARKS.length; i++) {
  const [lang, mark] = LANG_MARKS[i]
  const start = md.indexOf(mark)
  if (start < 0) throw new Error('语言块未找到: ' + lang)
  const next = i + 1 < LANG_MARKS.length ? md.indexOf(LANG_MARKS[i + 1][1], start) : md.length
  secs[lang] = md.slice(start, next)
}

const CHAPTERS = {
  cn: { bg: '## 背景', sol: '## 解决方案', res: '## 结果', faq: '## FAQ', fb: '## 客户反馈' },
  mic: { bg: '## Background', sol: '## Solution', res: '## Results', faq: '## FAQ', fb: '## Customer Feedback' },
  vn: { bg: '## Bối cảnh', sol: '## Giải pháp', res: '## Kết quả', faq: '## FAQ', fb: '## Phản hồi khách hàng' },
  ru: { bg: '## Описание', sol: '## Решение', res: '## Результат', faq: '## FAQ', fb: '## Отзыв клиента' },
}

// ============ 3. mini Markdown → HTML（针对本源文结构：标题/段落/表格/列表/引用/粗体/链接） ============
function inline(s) {
  return s
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
}

function tableCells(row) {
  return row.replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => inline(c.trim()))
}

function renderTable(rows) {
  const head = tableCells(rows[0])
  const body = rows.slice(2).map(tableCells)
  return '<div class="table-scroll"><table><tr>' + head.map(c => '<th>' + c + '</th>').join('')
    + '</tr>' + body.map(r => '<tr>' + r.map(c => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</table></div>'
}

function collectListItem(lines, i) {
  const m = lines[i].match(/^([-*]|\d+[.)])\s+(.*)$/)
  let text = m[2]
  let j = i + 1
  while (j < lines.length && /^\s+\S/.test(lines[j]) && !/^\s*$/.test(lines[j])) {
    text += ' ' + lines[j].trim()
    j++
  }
  return [text, j]
}

function mdToHtml(text) {
  const lines = text.split('\n')
  const out = []
  let i = 0
  const isSpecial = l => /^(#{1,6}\s|>\s?|\||[-*]\s|\d+[.)]\s|---+\s*$)/.test(l)
  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim() || /^---+\s*$/.test(line.trim() ? line : '')) { i++; continue }
    if (/^---+$/.test(line.trim())) { i++; continue }
    const h = line.match(/^#{3,6}\s+(.+)$/)
    if (h) { out.push('<h5>' + inline(h[1].trim()) + '</h5>'); i++; continue }
    if (line.startsWith('>')) {
      const buf = []
      while (i < lines.length && lines[i].startsWith('>')) { buf.push(lines[i].replace(/^>\s?/, '')); i++ }
      out.push('<blockquote>' + inline(buf.join(' ')) + '</blockquote>')
      continue
    }
    if (line.trim().startsWith('|')) {
      const rows = []
      while (i < lines.length && lines[i].trim().startsWith('|')) { rows.push(lines[i].trim()); i++ }
      if (rows.length >= 2 && /^\|[\s:|-]+\|?$/.test(rows[1])) out.push(renderTable(rows))
      else out.push('<p>' + inline(rows.join(' ')) + '</p>')
      continue
    }
    const ul = line.match(/^[-*]\s+/)
    if (ul) {
      const items = []
      while (i < lines.length && /^[-*]\s+/.test(lines[i])) {
        const [t, ni] = collectListItem(lines, i); items.push(t); i = ni
      }
      out.push('<ul>' + items.map(x => '<li>' + inline(x) + '</li>').join('') + '</ul>')
      continue
    }
    const ol = line.match(/^\d+[.)]\s+/)
    if (ol) {
      const items = []
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i])) {
        const [t, ni] = collectListItem(lines, i); items.push(t); i = ni
      }
      out.push('<ol>' + items.map(x => '<li>' + inline(x) + '</li>').join('') + '</ol>')
      continue
    }
    // 段落聚合
    const buf = []
    while (i < lines.length && lines[i].trim() && !isSpecial(lines[i])) { buf.push(lines[i].trim()); i++ }
    if (buf.length) out.push('<p>' + inline(buf.join(' ')) + '</p>')
    else i++
  }
  return out.join('')
}

// ============ 4. 章节切分与字段生成 ============
function splitChapters(body, marks) {
  const idx = {}
  for (const k of ['bg', 'sol', 'res', 'faq', 'fb']) {
    const p = body.indexOf(marks[k])
    if (p < 0) throw new Error('章节未找到: ' + k + ' / ' + marks[k])
    idx[k] = { start: p, end: p + marks[k].length }
  }
  const get = (a, b) => body.slice(idx[a].end, b ? idx[b].start : body.length)
  return {
    lead: body.slice(0, idx.bg.start).replace(/^\s*#[^\n]*\n/, ''),
    bg: get('bg', 'sol'),
    sol: get('sol', 'res'),
    res: get('res', 'faq'),
    faq: get('faq', 'fb'),
    fb: get('fb', null),
  }
}

const F = {}
for (const lang of ['cn', 'mic', 'vn', 'ru']) {
  const sec = secs[lang]
  const di = sec.indexOf('\n---\n')
  if (di < 0) throw new Error(lang + ': 元数据分隔 --- 未找到')
  const body = sec.slice(di + 5)
  const ch = splitChapters(body, CHAPTERS[lang])
  const S = { cn: 'Cn', mic: 'Mic', vn: 'Vn', ru: 'Ru' }[lang]
  F['content' + S] = mdToHtml(ch.lead) + mdToHtml(ch.bg)
  F['solution' + S] = mdToHtml(ch.sol)
  F['results' + S] = mdToHtml(ch.res) + '<h4>FAQ</h4>' + mdToHtml(ch.faq)
  F['feedback' + S] = mdToHtml(ch.fb)
}

// summary 四语（纯文本，供 meta description 补句；事实全部来自源文）
F.summaryCn = '多片锯锯片随机不含、需按开料方案另配。选片第一步认刀轴：MJ1300-XD5 用直径 255×3.0×85mm、48T、带双键槽锯片（主轴 85mm、加工厚 5-50mm）；MJ1300-XD3 用 205×2.2×74mm、60T（主轴 74mm、加工厚 5-30mm）。齿距才是决策变量（齿距=π×直径÷齿数）：XD5 约 16.69mm、XD3 约 10.73mm。1220mm 宽料开 4 条，3.0mm 锯路损耗 9.0mm、2.2mm 损耗 6.6mm。装刀按清洁、键槽、轴向串动、对称紧固、试切五步走，换片按累计裁切长度与板材状态，不按固定天数。'
F.summaryMic = 'Saw blades are not included with MJ1300 multi-blade saws and must be ordered separately against the spindle specification. The MJ1300-XD5 takes 255\u00d73.0\u00d785mm 48T double-keyway blades (85mm spindle, 5-50mm thickness); the MJ1300-XD3 takes 205\u00d72.2\u00d774mm 60T blades (74mm spindle, 5-30mm). Tooth pitch \u2014 \u03c0\u00d7diameter\u00f7teeth, 16.69mm on the XD5 and 10.73mm on the XD3 \u2014 is the real decision variable, not tooth count. On 1220mm stock ripped into 4 strips, a 3.0mm kerf loses 9.0mm of width versus 6.6mm for 2.2mm. Install in five steps \u2014 clean, check keyway, check axial play, tighten symmetrically, test cut \u2014 and replace blades by accumulated cutting length and material condition, not calendar days.'
F.summaryRu = 'Пилы не входят в комплект станков MJ1300 и заказываются отдельно под параметры шпинделя. MJ1300-XD5 работает с пилами 255\u00d73,0\u00d785 мм 48T с двумя шпоночными пазами (шпиндель 85 мм, толщина реза 5-50 мм); MJ1300-XD3 \u2014 205\u00d72,2\u00d774 мм 60T (шпиндель 74 мм, 5-30 мм). Решающий параметр \u2014 шаг зуба (\u03c0\u00d7диаметр\u00f7число зубьев): 16,69 мм у XD5 и 10,73 мм у XD3, а не число зубьев. При роспуске заготовки 1220 мм на 4 полосы пропил 3,0 мм теряет 9,0 мм ширины против 6,6 мм у 2,2 мм. Установка \u2014 в пять шагов: очистка, проверка шпонки, осевой люфт, симметричная затяжка, пробный рез; замену ведут по наработке и состоянию материала, а не по календарю.'
F.summaryVn = 'Lưỡi cưa không đi kèm máy MJ1300 và phải mua riêng theo thông số trục. MJ1300-XD5 dùng lưỡi 255\u00d73,0\u00d785mm 48T hai rãnh then (trục 85mm, cắt dày 5-50mm); MJ1300-XD3 dùng 205\u00d72,2\u00d774mm 60T (trục 74mm, 5-30mm). Khoảng cách răng (\u03c0\u00d7đường kính\u00f7số răng) mới là biến số quyết định: XD5 khoảng 16,69mm, XD3 khoảng 10,73mm. Cắt ván 1220mm thành 4 dải, kerf 3,0mm mất 9,0mm bề rộng so với 6,6mm của lưỡi 2,2mm. Lắp lưỡi theo năm bước: vệ sinh, kiểm tra rãnh then, độ vênh trục, siết đối xứng, cắt thử; thay lưỡi theo chiều dài cắt tích lũy và tình trạng vật liệu, không theo số ngày.'

// ============ 5. 自检 ============
const hrefs = []
for (const k of Object.keys(F)) {
  const v = F[k]
  if (!v) throw new Error(k + ': 渲染结果为空')
  if (!k.startsWith('summary') && !v.includes('<p>')) throw new Error(k + ': 渲染结果异常')
  for (const m of v.matchAll(/href="([^"]+)"/g)) hrefs.push(k + ' -> ' + m[1])
  if (/000028|woodworking-machine-acceptance|single-blade-saw-vs/.test(v)) throw new Error(k + ': 残留死链')
  if (k.endsWith('Ru') && /WhatsApp|wa\.me/.test(v)) throw new Error(k + ': ru 段残留 WhatsApp')
}
console.log('\n[字段长度]')
for (const k of ['contentCn', 'contentMic', 'contentRu', 'contentVn', 'solutionCn', 'solutionMic', 'solutionRu', 'solutionVn', 'resultsCn', 'resultsMic', 'resultsRu', 'resultsVn', 'feedbackCn', 'feedbackMic', 'feedbackRu', 'feedbackVn', 'summaryCn', 'summaryMic', 'summaryRu', 'summaryVn']) {
  const v = F[k]
  console.log('  ' + k + ': ' + v.length + ' chars, p=' + (v.match(/<p>/g) || []).length + ' table=' + (v.match(/<table>/g) || []).length + ' h5=' + (v.match(/<h5>/g) || []).length)
}
console.log('\n[站内/外链接]')
hrefs.forEach(h => console.log('  ' + h))

// ============ 6. 写回 articles.ts ============
function tsq(s) { return "'" + s.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'" }

const art = readFileSync(DST, 'utf8')
const lines = art.split('\n')
const out = []
let active = false, inserted = false, replaced = []
const FIELD_RE = /^    (contentCn|contentMic|contentRu|contentVn|solutionCn|solutionMic|solutionRu|solutionVn|resultsCn|resultsMic|resultsRu|resultsVn|feedbackCn|feedbackMic|feedbackRu|feedbackVn): '.*',$/
const NOTE_OLD = '    // 2026-12-01 入库：MiniMax 11-18 草稿（多片锯锯片配置）。MJ1300-XD5/XD3 全参数与 products.ts 逐项一致，齿距算例核算无误。'
for (const ln of lines) {
  if (ln.includes("slug: '" + SLUG + "'")) active = true
  if (active && ln === '  },') active = false
  if (active && ln.startsWith(NOTE_OLD)) {
    out.push(NOTE_OLD)
    out.push('    // 2026-12-31 回填四语完整正文（scripts/backfill-000015.mjs）：content/solution/results/feedback ×4 存 HTML 长文，')
    out.push('    // 补 summaryXxx×4 供 meta description 补句；cn 去两条未发布死链（000018 / 000012 借位），mic/vn/ru 去自引 000028 死链；')
    out.push('    // ru 按联系渠道规则改 Телефон，修 JD1300 笔误与英俄混杂残留。')
    continue
  }
  const m = ln.match(FIELD_RE)
  if (active && m) { out.push('    ' + m[1] + ': ' + tsq(F[m[1]]) + ','); replaced.push(m[1]); continue }
  out.push(ln)
  if (active && /^    descVn: /.test(ln) && !inserted) {
    inserted = true
    out.push('    summaryCn: ' + tsq(F.summaryCn) + ',')
    out.push('    summaryMic: ' + tsq(F.summaryMic) + ',')
    out.push('    summaryRu: ' + tsq(F.summaryRu) + ',')
    out.push('    summaryVn: ' + tsq(F.summaryVn) + ',')
  }
}
if (replaced.length !== 16) throw new Error('字段替换数=' + replaced.length + '（应为 16）')
if (!inserted) throw new Error('summary 未插入')

if (WRITE) {
  copyFileSync(DST, DST + '.bak-000015')
  writeFileSync(DST, out.join('\n'), 'utf8')
  console.log('\n[write] 已写回 ' + DST + '（备份 ' + DST + '.bak-000015），替换 16 字段 + 插入 4 条 summary + 更新注释')
} else {
  console.log('\n[dry-run] 以上为预览；加 --write 参数实际写回')
}
