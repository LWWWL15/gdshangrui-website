// backfill-seo-packs.mjs
// 把 MiniMax 2026-11-16《多语言SEO文案·回填补丁》回填到 src/data/seo/<modelId>/<lang>.json
//
// 用法：
//   node scripts/backfill-seo-packs.mjs            → 干跑：只打印统计与将改动清单
//   node scripts/backfill-seo-packs.mjs --write    → 实际写回（先自动备份）
//   node scripts/backfill-seo-packs.mjs --write --vn-map
//                                                → 同时按内置映射表回填 products.ts 的 valueVn
//                                                （不加 --vn-map 时，valueVn 一律挂起不写）
//
// 落盘顺序（与主人 2026-12-31 确认的顺序一致）：
//   ① 型号键修正   mh3248-30t-20260429 → mh3248x30t-20260429（补丁少写了一个 x）
//   ② 型号字符串修正 MH3248*30T → MH3248x30T（补丁把 x 写成了 *）
//   ③ mic 包市场标记 market/languageCode 回写 mic/mic（补丁写成 us/en）
//   ④ 内容包覆写（13 字段，字段顺序与现网一致）
//   ⑤ products.ts 的 valueVn 回填（仅 --vn-map）
//   ⑥ sitemap lastmod 清单同步（104 条 URL）
import { readFileSync, writeFileSync, copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve, join } from 'node:path'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(HERE, '..')                               // D:/workbuddy/website/gdshangrui
const ROOM = resolve(ROOT, '..', '..')                        // D:/workbuddy
const PATCH = join(ROOM, '20-素材库', '10-AI产出', 'minimax', '2026-11-16-多语言SEO文案-回填补丁.json')
const SEO_DIR = join(ROOT, 'src', 'data', 'seo')
const PRODUCTS = join(ROOT, 'src', 'data', 'products.ts')
const LASTMOD = join(ROOT, 'src', 'data', 'sitemapLastmod.json')

const WRITE = process.argv.includes('--write')
const VN_MAP = process.argv.includes('--vn-map')
const LANGS = ['cn', 'mic', 'vn', 'ru']

// ============================================================
// 修正表
// ============================================================

// ① 补丁型号键写错：少了 x，且不是 products.ts 里的 id
const MODEL_KEY_FIX = { 'mh3248-30t-20260429': 'mh3248x30t-20260429' }

// ② 型号字符串把 x 写成了 *（含小写关键词形态）
const MODEL_STR_FIX = [
  ['MH3248*30T', 'MH3248x30T'],
  ['mh3248*30t', 'mh3248x30t'],
]

// ③ mic 包市场标记漂移（补丁写 us/en，全站约定是 mic/mic）
const MIC_MARKET_FIX = { market: 'mic', languageCode: 'mic' }

// ⑤ valueVn 手工映射表（--vn-map 才启用）。
//    只收录「补丁键与现网 keyMic 名字不同、但参数语义与现网 valueCn 完全一致」的条目，
//    逐条比对过现网 valueCn 原文后确认。语义对不上的（如 mh3248-50t-20260207 的
//    6 条滚轮参数只存在于一条长文本规格里）不进这张表，保持挂起。
const VN_KEY_MAP = {
  'mh3848x120t-20260428': { 'Table Size': 'Press Plate Size', 'Max Pressure': 'Max Working Pressure', 'Hydraulic Motor': 'Hydraulic Motor Power', 'Hot Oil Pump': 'Hot Oil Pump Power', 'Heating Tubes': 'Heating Tube Power' },
  'mh3848x120t-20240810': { 'Table Size': 'Press Plate Size', 'Max Pressure': 'Max Working Pressure' },
  'mh3848x160t': { 'Layer Spacing': 'Opening Distance' },
  'mh3248x200t-20251020': { 'Opening Distance': 'Stroke Height', 'Power': 'Hydraulic Motor Power' },
  'mh3248x100t-20260425': { 'Power': 'Hydraulic Motor Power', 'Max Processing Height': 'Stroke Height' },
  'mh3248x100t-20260509': { 'Hydraulic Motor': 'Hydraulic Motor Power', 'Feeding Motor': 'Feed Motor Power', 'Max Processing Height': 'Stroke Height' },
  'mh3248x30t-20260429': { 'Max Processing Height': 'Stroke Height', 'Power': 'Hydraulic Motor Power' },
  'mh3248x50t-20260604': { 'Plate Opening Distance': 'Stroke Height', 'Lower Table Load Capacity': 'Load Capacity', 'Power': 'Total Power' },
  'mh3248x50t-20260414': { 'Stroke': 'Stroke Height', 'Power': 'Hydraulic Motor Power' },
  'mj1300-xd5-20240716': { 'Overall Dimensions': 'Overall Dimensions (Approx.)' },
  'mh1325-20260608': { 'Overall Dimensions': 'Overall Dimensions (Approx.)' },
}

// ⑤b 越南语值归一化表。
//     补丁 valueVnPatch 给的值有时不是越语写法，直接写进去会让 vn 与 cn/mic/ru 三语对不上。
//     逐条核对后在此显式指定「这个键最终该写成什么」：
//     · mh3248x50t-20260604 的 Power：补丁写 '7.5kW+2.2kW'（液压 7.5 + 送料 2.2 的分项式），
//       全站其余 Total Power 行（79.7kW / 80.5kW / 32.2kW …）一律用合计值 → 合计 9.7kW，
//       越语按本站习惯用逗号小数 → '9,7 kW'（与 cn/mic 的 '9.7kW' 对应）。
//     · 同理 Flatness：补丁 '0.15mm/m' → 越语 '0,15 mm/m'（俄语行已是 '0,15 мм/м'）。
//     key = '<model>|<补丁键>'
const VN_VALUE_NORMALIZE = {
  'mh3248x50t-20260604|Power': '9,7 kW',
  'mh3248x50t-20260604|Flatness': '0,15 mm/m',
}

// ============================================================
// 工具
// ============================================================
function tsq(s) {
  return "'" + s.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'"
}
function die(msg) {
  console.error('[FATAL] ' + msg)
  process.exit(1)
}
function readJson(p) {
  return JSON.parse(readFileSync(p, 'utf8'))
}
function writeJson(p, obj) {
  writeFileSync(p, JSON.stringify(obj, null, 2) + '\n', 'utf8')
}
function deepEq(a, b) {
  return JSON.stringify(a) === JSON.stringify(b)
}

// ============================================================
// 载入补丁 + 应用修正
// ============================================================
if (!existsSync(PATCH)) die('补丁文件不存在: ' + PATCH)
const patch = readJson(PATCH)
if (!patch.seoPacks) die('补丁缺 seoPacks 字段')

const packs = {}
const keyFixLog = []
for (const [rawKey, pack] of Object.entries(patch.seoPacks)) {
  const key = MODEL_KEY_FIX[rawKey] || rawKey
  if (key !== rawKey) keyFixLog.push(`${rawKey} → ${key}`)

  const fixed = {}
  for (const lang of LANGS) {
    if (!pack[lang]) die(`补丁 ${rawKey} 缺语言 ${lang}`)
    const p = { ...pack[lang] }

    // ② 型号字符串修正（遍历所有字符串值）
    const walk = (v) => {
      if (typeof v === 'string') {
        let out = v
        for (const [a, b] of MODEL_STR_FIX) out = out.split(a).join(b)
        return out
      }
      if (Array.isArray(v)) return v.map(walk)
      if (v && typeof v === 'object') {
        const o = {}
        for (const [k, val] of Object.entries(v)) o[k] = walk(val)
        return o
      }
      return v
    }
    const walked = walk(p)

    // ① 型号键修正后，productId 也要跟着改
    walked.productId = key

    // ③ mic 包市场标记回写
    if (lang === 'mic') {
      if (walked.market !== MIC_MARKET_FIX.market) walked.market = MIC_MARKET_FIX.market
      if (walked.languageCode !== MIC_MARKET_FIX.languageCode) walked.languageCode = MIC_MARKET_FIX.languageCode
    }
    fixed[lang] = walked
  }
  packs[key] = fixed
}

// 字段顺序：与现网包一致
const FIELD_ORDER = ['market', 'language', 'languageCode', 'productId', 'productSeries', 'productSeriesName', 'seoTitle', 'metaDesc', 'keywords', 'description', 'faq', 'altTexts', 'urlSlug']
function orderPack(p) {
  const o = {}
  for (const f of FIELD_ORDER) if (f in p) o[f] = p[f]
  for (const f of Object.keys(p)) if (!(f in o)) o[f] = p[f]
  return o
}

// ============================================================
// products.ts 解析
// ============================================================
const prodSrc = readFileSync(PRODUCTS, 'utf8')
// 注意：products.ts 是 CRLF 行尾。拆行时保留 \r，写回时 join('\n') 才能原样还原。
const prodLines = prodSrc.split('\n')

// model id → 行区间 + 所属 series id
const modelBlocks = {}
{
  const idx = []
  prodLines.forEach((l, i) => {
    const m = l.match(/^ {8}id: '([^']+)',\r?$/)
    if (m) idx.push({ i, id: m[1] })
  })
  let curSeries = null
  const seriesIdx = []
  prodLines.forEach((l, i) => {
    const m = l.match(/^ {4}id: '([^']+)',\r?$/)
    if (m) seriesIdx.push({ i, id: m[1] })
  })
  for (let n = 0; n < idx.length; n++) {
    const start = idx[n].i
    const end = n + 1 < idx.length ? idx[n + 1].i : prodLines.length
    // 往上找最近的 series id
    let series = null
    for (const s of seriesIdx) {
      if (s.i < start && (!series || s.i > series.i)) series = s
    }
    modelBlocks[idx[n].id] = { start, end, series: series ? series.id : null }
  }
}

// ============================================================
// ①~④ 内容包干跑
// ============================================================
const FIELDS = FIELD_ORDER
const stat = { same: {}, changed: {}, new: {} }
for (const f of FIELDS) { stat.same[f] = 0; stat.changed[f] = 0; stat.new[f] = 0 }

const fileChanges = []   // {path, rel, model, lang, isNew, fields:[], alt:{mod,add,del}}
const altTotals = { mod: 0, add: 0, del: 0 }
const perLang = {}
for (const lang of LANGS) perLang[lang] = { changed: 0, new: 0, fields: {}, alt: { mod: 0, add: 0, del: 0 } }

console.log('='.repeat(72))
console.log('MiniMax 2026-11-16 多语言 SEO 回填补丁 · 干跑')
console.log('='.repeat(72))
if (keyFixLog.length) {
  console.log('\n[修正①] 型号键修正:')
  keyFixLog.forEach(k => console.log('   ' + k))
}

for (const [model, byLang] of Object.entries(packs)) {
  const mb = modelBlocks[model]
  if (!mb) {
    console.log(`\n!! 型号 ${model} 不在 products.ts 里 —— 跳过（不新建孤儿目录）`)
    continue
  }
  for (const lang of LANGS) {
    const newPack = orderPack(byLang[lang])
    const file = join(SEO_DIR, model, lang + '.json')
    const rel = `src/data/seo/${model}/${lang}.json`
    const isNew = !existsSync(file)
    const rec = { path: file, rel, model, lang, isNew, fields: [], alt: { mod: 0, add: 0, del: 0 } }

    if (isNew) {
      for (const f of FIELDS) { stat.new[f]++; rec.fields.push(f); perLang[lang].fields[f] = (perLang[lang].fields[f] || 0) + 1 }
      perLang[lang].new++
      rec.alt.add = Object.keys(newPack.altTexts || {}).length
      perLang[lang].alt.add += rec.alt.add
      altTotals.add += rec.alt.add
      fileChanges.push(rec)
      continue
    }

    const oldPack = readJson(file)
    for (const f of FIELDS) {
      if (deepEq(oldPack[f], newPack[f])) stat.same[f]++
      else { stat.changed[f]++; rec.fields.push(f) }
    }
    const oa = oldPack.altTexts || {}
    const na = newPack.altTexts || {}
    for (const img of new Set([...Object.keys(oa), ...Object.keys(na)])) {
      if (oa[img] === na[img]) continue
      if (!(img in oa)) { rec.alt.add++; altTotals.add++ }
      else if (!(img in na)) { rec.alt.del++; altTotals.del++ }
      else { rec.alt.mod++; altTotals.mod++ }
    }
    perLang[lang].changed++
    for (const f of rec.fields) perLang[lang].fields[f] = (perLang[lang].fields[f] || 0) + 1
    perLang[lang].alt.mod += rec.alt.mod
    perLang[lang].alt.add += rec.alt.add
    perLang[lang].alt.del += rec.alt.del
    fileChanges.push(rec)
  }
}

console.log('\n[字段改动条数] 文件级')
console.log('  ' + 'field'.padEnd(16) + ['cn', 'mic', 'vn', 'ru'].map(l => l.padStart(6)).join('') + '   合计')
for (const f of FIELDS) {
  const cells = LANGS.map(l => String(perLang[l].fields[f] || 0).padStart(6))
  console.log('  ' + f.padEnd(16) + cells.join('') + String(stat.changed[f] + stat.new[f]).padStart(8))
}
console.log('\n[文件级汇总]')
console.log(`  覆写 ${fileChanges.filter(r => !r.isNew).length} 个 / 新建 ${fileChanges.filter(r => r.isNew).length} 个`)
console.log(`  alt 图片条目：MOD ${altTotals.mod} / ADD ${altTotals.add} / DEL ${altTotals.del}`)

console.log('\n[分语言]')
for (const lang of LANGS) {
  const p = perLang[lang]
  console.log(`  ${lang}: 覆写 ${p.changed} 新建 ${p.new} | alt MOD ${p.alt.mod} ADD ${p.alt.add} DEL ${p.alt.del}`)
}

console.log('\n[逐文件明细]')
for (const r of fileChanges) {
  const tag = r.isNew ? 'NEW ' : 'MOD '
  console.log(`  ${tag}${r.rel}  → ${r.fields.length ? r.fields.join(',') : '(无字段变化)'}` +
    (r.alt.mod || r.alt.add || r.alt.del ? `  [alt mod${r.alt.mod} add${r.alt.add} del${r.alt.del}]` : ''))
}

// ============================================================
// ⑤ valueVn → products.ts
// ============================================================
const vp = patch.valueVnPatch || {}
const vnPlan = { hitSame: 0, hitChange: 0, hitNew: 0, mapped: 0, normalized: 0, held: [] }
const vnEdits = []   // {line, oldVal, newVal, keyMic, model}

for (const [rawModel, vals] of Object.entries(vp)) {
  const model = MODEL_KEY_FIX[rawModel] || rawModel
  const mb = modelBlocks[model]
  if (!mb) { vnPlan.held.push({ model, key: '*', val: '*', reason: '型号不在 products.ts' }); continue }

  const specs = []
  for (let i = mb.start; i < mb.end; i++) {
    const l = prodLines[i]
    if (!l.includes('keyMic:')) continue
    const d = {}
    for (const f of ['keyCn', 'keyMic', 'keyVn', 'keyRu', 'valueCn', 'valueMic', 'valueVn', 'valueRu']) {
      const mm = l.match(new RegExp(f + ": '((?:[^'\\\\]|\\\\.)*)'"))
      if (mm) d[f] = mm[1]
    }
    if (d.keyMic) specs.push({ line: i, ...d })
  }
  const byMic = new Map(specs.map(s => [s.keyMic, s]))
  const mapFor = VN_KEY_MAP[model] || {}

  for (const [patchKey, patchVal] of Object.entries(vals)) {
    // ⑤b 值归一化：补丁给分项表达式时折算成全站惯例的合计值
    const newVal = VN_VALUE_NORMALIZE[`${model}|${patchKey}`] ?? patchVal
    let spec = byMic.get(patchKey)
    let via = 'exact'
    if (!spec && mapFor[patchKey]) {
      spec = byMic.get(mapFor[patchKey])
      via = 'map'
    }
    if (!spec) {
      vnPlan.held.push({ model, key: patchKey, val: newVal, reason: '现网无对应 keyMic' })
      continue
    }
    if (via === 'map') vnPlan.mapped++
    if (VN_VALUE_NORMALIZE[`${model}|${patchKey}`]) vnPlan.normalized++
    if (spec.valueVn === undefined) { vnPlan.hitNew++; vnEdits.push({ ...spec, newVal, model, keyMic: spec.keyMic, via, add: true }) }
    else if (spec.valueVn === newVal) { vnPlan.hitSame++; }
    else { vnPlan.hitChange++; vnEdits.push({ ...spec, newVal, model, keyMic: spec.keyMic, via, add: false }) }
  }
}

console.log('\n[⑤ valueVn 回填计划]')
console.log(`  可命中 ${vnPlan.hitSame + vnPlan.hitChange + vnPlan.hitNew} 条 = 值相同 ${vnPlan.hitSame} + 值将改 ${vnPlan.hitChange} + 新增字段 ${vnPlan.hitNew}`)
console.log(`  其中走内置映射表 ${vnPlan.mapped} 条${VN_MAP ? '' : '（映射表已定义，但当前未启用 --vn-map）'}`)
console.log(`  值归一化 ${vnPlan.normalized} 条（补丁给分项表达式 → 折算成合计值）`)
console.log(`  挂起 ${vnPlan.held.length} 条（现网 keyMic 对不上，语义无法确认）`)
for (const h of vnPlan.held) console.log(`    - ${h.model} | ${h.key} = ${h.val}  (${h.reason})`)
if (vnEdits.length) {
  console.log('  将被改动的 valueVn:')
  for (const e of vnEdits) {
    console.log(`    ${e.model} | ${e.keyMic} | ${JSON.stringify(e.valueVn)} → ${JSON.stringify(e.newVal)}${e.via === 'map' ? '  [映射]' : ''}`)
  }
}

// ============================================================
// ⑥ sitemap lastmod
// ============================================================
const lm = readJson(LASTMOD)
const today = new Date().toISOString().split('T')[0]
const lmHits = []
const lmMiss = []
for (const [model, byLang] of Object.entries(packs)) {
  const mb = modelBlocks[model]
  if (!mb) continue
  for (const lang of LANGS) {
    const key = `/${lang}/products/${mb.series}/${model}`
    if (lm.entries[key]) lmHits.push(key)
    else lmMiss.push(key)
  }
}
console.log('\n[⑥ sitemap lastmod 计划]')
console.log(`  命中清单 ${lmHits.length} 条 / 未命中 ${lmMiss.length} 条`)
lmMiss.forEach(k => console.log('    缺: ' + k))
console.log(`  将更新为 ${today}`)

// ============================================================
// 落盘
// ============================================================
if (!WRITE) {
  console.log('\n' + '='.repeat(72))
  console.log('[干跑] 未写入任何文件。确认无误后加 --write 执行。')
  console.log('='.repeat(72))
  process.exit(0)
}

// ---------- 备份 ----------
const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
const backupDir = join(ROOT, '.backups', 'seo-backfill-' + stamp)
mkdirSync(backupDir, { recursive: true })
copyFileSync(PRODUCTS, join(backupDir, 'products.ts'))
copyFileSync(LASTMOD, join(backupDir, 'sitemapLastmod.json'))
for (const r of fileChanges) {
  if (r.isNew) continue
  const dest = join(backupDir, 'seo', r.model, r.lang + '.json')
  mkdirSync(dirname(dest), { recursive: true })
  copyFileSync(r.path, dest)
}
console.log('\n[备份] ' + backupDir)
console.log('       注意：.backups/ 目前不在 .gitignore 里，记得自己加一行或定期清理。')

// ---------- 写内容包 ----------
let wrote = 0, created = 0
for (const r of fileChanges) {
  const newPack = orderPack(packs[r.model][r.lang])
  if (r.isNew) {
    mkdirSync(dirname(r.path), { recursive: true })
    created++
  } else wrote++
  writeJson(r.path, newPack)
}
console.log(`[④] 内容包：覆写 ${wrote} 个，新建 ${created} 个`)

// ---------- 写 products.ts ----------
if (VN_MAP && vnEdits.length) {
  const lines = [...prodLines]
  // 倒序改，避免行号位移
  for (const e of [...vnEdits].sort((a, b) => b.line - a.line)) {
    const l = lines[e.line]
    if (e.add) {
      const replaced = l.replace(/valueCn: '((?:[^'\\]|\\.)*)'/, (m, v) => `valueCn: ${tsq(v)}, valueVn: ${tsq(e.newVal)}`)
      if (replaced === l) die(`valueVn 新增失败：行 ${e.line + 1} ${e.model}/${e.keyMic}`)
      lines[e.line] = replaced
    } else {
      const replaced = l.replace(/valueVn: '((?:[^'\\]|\\.)*)'/, () => `valueVn: ${tsq(e.newVal)}`)
      if (replaced === l) die(`valueVn 替换失败：行 ${e.line + 1} ${e.model}/${e.keyMic}`)
      lines[e.line] = replaced
    }
  }
  writeFileSync(PRODUCTS, lines.join('\n'), 'utf8')
  console.log(`[⑤] products.ts：写入 ${vnEdits.length} 条 valueVn`)
} else {
  console.log('[⑤] products.ts：跳过（未加 --vn-map 或无可写条目）')
}

// ---------- 写 sitemap lastmod ----------
{
  const entries = { ...lm.entries }
  let n = 0
  for (const key of lmHits) { if (entries[key] !== today) { entries[key] = today; n++ } }
  writeJson(LASTMOD, { ...lm, entries })
  console.log(`[⑥] sitemapLastmod：更新 ${n} 条为 ${today}`)
}

console.log('\n[完成] 未提交 git。请自行检查 diff 后再提交。')
