<template>
  <div class="container-loading-view">
    <!-- 紧凑 hero：工具页需要尽量大的工作区 -->
    <section class="cl-hero">
      <div class="container">
        <h1>{{ t('装柜模拟器', 'Container Loading Simulator', 'Mô phỏng xếp container', 'Симулятор загрузки контейнера') }}</h1>
        <p class="subtitle">{{ t('拖拽摆货，自动算体积利用率与限重', 'Drag & stack cargo in 3D, check volume utilization and weight limits', 'Kéo thả xếp hàng 3D, kiểm tra tỷ lệ lấp đầy và tải trọng', '3D-расстановка грузов: заполнение объёма и лимит веса') }}</p>
      </div>
    </section>

    <div class="cl-scroll">
      <div class="cl-app">
        <!-- 左侧：货柜类型 -->
        <div class="cl-sidebar">
          <h3>{{ t('货柜类型', 'Container Type', 'Loại container', 'Тип контейнера') }}</h3>
          <button
            v-for="c in containerList" :key="c.type"
            class="btn-container" :class="{ active: curType === c.type }"
            @click="requestSwitch(c.type)"
          >{{ c.label }}</button>
          <div class="cl-spacer"></div>
          <button class="cl-btn-reset" @click="clearAll(t('已清空货柜', 'Container cleared', 'Đã xoá container', 'Контейнер очищен'))">{{ t('清空货柜', 'Clear Container', 'Xoá container', 'Очистить контейнер') }}</button>
        </div>

        <!-- 中间：3D 画布 -->
        <div class="cl-viewport" ref="viewportEl">
          <div v-if="!ready" class="cl-loading">{{ t('正在初始化 3D 视图…', 'Initializing 3D view…', 'Đang khởi tạo chế độ xem 3D…', 'Инициализация 3D-вида…') }}</div>
          <div class="stat-bar">
            <div v-for="(s, i) in statChips" :key="i" class="stat-chip" :class="{ over: s.over }">
              {{ s.label }} <b>{{ s.value }}</b>
            </div>
          </div>
          <button class="cl-btn-view" @click="resetView">{{ t('复位视角', 'Reset View', 'Đặt lại góc nhìn', 'Сбросить вид') }}</button>
        </div>

        <!-- 待摆放区 -->
        <div class="cl-stage">
          <h3>{{ t('待摆放', 'Staging', 'Chờ xếp', 'К погрузке') }} <b>{{ stageItems.length }}</b></h3>
          <div class="cl-stageList">
            <div v-if="stageItems.length === 0" class="cl-stageEmpty">
              <span v-for="(line, i) in stageEmptyLinesDesktop" :key="'d' + i" class="hint-desktop">{{ line }}</span>
              <span v-for="(line, i) in stageEmptyLinesMobile" :key="'m' + i" class="hint-mobile">{{ line }}</span>
            </div>
            <div
              v-for="it in stageItems" :key="it.id"
              class="stage-chip"
              :class="{ armed: armedId === it.id }"
              :style="{ opacity: ghostId === it.id ? 0.45 : 1 }"
              @pointerdown="onStageChipPointerDown(it, $event)"
              @contextmenu.prevent="removeStageItem(it.id)"
              @touchstart.passive="onStageTouchStart(it)"
              @touchend="onStageTouchEnd(it)"
              @touchmove.passive="onStageTouchMove"
            >
              <div class="sc-name" :title="it.name">{{ it.name }}</div>
              <span class="sc-cube" v-html="miniCubeSVG(it.L, it.W, it.H, it.hex)"></span>
              <div class="sc-dim">{{ it.L }}×{{ it.W }}×{{ it.H }}mm</div>
            </div>
          </div>
        </div>

        <!-- 右侧：表单 + 已装列表 -->
        <div class="cl-panel">
          <h3 class="cl-panel-title">{{ t('添加货物', 'Add Cargo', 'Thêm hàng hoá', 'Добавить груз') }}</h3>
          <div class="form-area">
            <div class="form-row form-row-name">
              <input v-model="form.name" class="f-name" :placeholder="t('货物名称', 'Cargo name', 'Tên hàng', 'Название груза')">
            </div>
            <div class="form-row form-row-dims">
              <input v-model.number="form.L" class="dim-input" type="number" min="1" :placeholder="t('长', 'L', 'Dài', 'Дл')">
              <span class="dim-sep">×</span>
              <input v-model.number="form.W" class="dim-input" type="number" min="1" :placeholder="t('宽', 'W', 'Rộng', 'Шир')">
              <span class="dim-sep">×</span>
              <input v-model.number="form.H" class="dim-input" type="number" min="1" :placeholder="t('高', 'H', 'Cao', 'Выс')">
            </div>
            <div class="form-row form-row-qty">
              <input v-model.number="form.qty" class="dim-input f-qty" type="number" min="1">
              <span class="dim-sep">pcs</span>
              <span class="dim-sep">×</span>
              <input v-model.number="form.kg" class="f-kg" type="number" min="0" step="0.1" :placeholder="t('重量', 'Weight', 'KL', 'Масса')">
              <span class="dim-sep">kg</span>
              <div style="flex:1"></div>
            </div>
          </div>
          <button class="cl-btn-add" @click="onAddClick">{{ t('生成待摆放', 'Add to Staging', 'Thêm vào chờ xếp', 'В очередь погрузки') }}</button>

          <div v-if="presets.length" class="presets-box">
            <div class="ptitle">{{ t('最近使用（点击填入）', 'Recent (click to fill)', 'Gần đây (bấm để điền)', 'Недавние (нажмите, чтобы подставить)') }}</div>
            <div class="presets">
              <span v-for="p in presets" :key="p.name" class="preset" :title="`${p.L}×${p.W}×${p.H}mm`" @click="applyPreset(p)">{{ p.name }}</span>
            </div>
          </div>

          <h3 class="cargo-title">{{ t('已装货物', 'Loaded Cargo', 'Hàng đã xếp', 'Загружено') }}</h3>
          <div class="cargoList">
            <div
              v-for="cg in cargos" :key="cg.id"
              class="cargo-row" :class="{ selected: hoverId === cg.id || selId === cg.id }"
              @mouseenter="highlight(cg.id, true)" @mouseleave="highlight(cg.id, false)"
              @click="onRowClick(cg, $event)"
            >
              <div class="cargo-color" :style="{ background: '#' + colorHexStr(cg.hex) }"></div>
              <div class="cargo-info">
                <div class="cname">{{ cg.name }}</div>
                <div class="cdim">{{ cg.L }}×{{ cg.W }}×{{ cg.H }}mm · {{ fmtKg(cg.kg) }}</div>
              </div>
              <button class="btn-copy" @click.stop="duplicateToStage(cg)">+1</button>
              <button class="btn-del" @click.stop="removeCargo(cg.id)">{{ t('删', 'Del', 'Xoá', 'Удал.') }}</button>
            </div>
          </div>
          <div class="panel-actions">
            <button class="cl-btn-copyall" @click="copyAll">{{ t('复制全部', 'Copy All', 'Sao chép tất cả', 'Копировать всё') }}</button>
            <button class="cl-btn-clear" @click="clearAll(t('已清空', 'Cleared', 'Đã xoá', 'Очищено'))">{{ t('清空', 'Clear', 'Xoá', 'Очистить') }}</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 悬停信息卡 -->
    <div v-show="tip.show" class="cl-tooltip" :style="{ left: tip.x + 'px', top: tip.y + 'px' }">
      <b>{{ tip.name }}</b><br>{{ tip.dims }}
    </div>

    <!-- 切柜确认弹窗 -->
    <div v-if="modal.show" class="cl-modal-mask" @click.self="modalCancel">
      <div class="cl-modal">
        <p>{{ t('当前货柜已有', 'This container already has', 'Container hiện có', 'В контейнере уже есть') }} <b>{{ modal.count }}</b> {{ t('件货物。确认清空货物并切换到', ' item(s). Clear them and switch to', ' hàng. Xoá sạch và chuyển sang', ' груз(ов). Очистить и переключиться на') }} <b>{{ modal.label }}</b>？</p>
        <div class="cl-modal-btns">
          <button class="btn-cancel" @click="modalCancel">{{ t('取消', 'Cancel', 'Huỷ', 'Отмена') }}</button>
          <button class="btn-confirm" @click="modalConfirm">{{ t('清空并切换', 'Clear & Switch', 'Xoá và chuyển', 'Очистить и переключить') }}</button>
        </div>
      </div>
    </div>

    <!-- toast -->
    <div class="cl-toast" :class="{ show: toastShow }">{{ toastMsg }}</div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, onBeforeUnmount } from 'vue'
import * as THREE from 'three'
import { useLang } from '@/composables/useLang'

const { t } = useLang()

/* ================= 基础数据 ================= */
/* 坐标系：X=柜宽方向 Z=柜长方向 Y=高度，单位米；柜门端在 +Z */
const CONTAINERS = {
  '20GP': { L: 5898, W: 2352, H: 2393, maxKg: 21770 },
  '40GP': { L: 12032, W: 2352, H: 2393, maxKg: 26680 },
  '40HQ': { L: 12032, W: 2352, H: 2698, maxKg: 26580 },
  '45HQ': { L: 13556, W: 2450, H: 2696, maxKg: 25600 },
  '20OT': { L: 5898, W: 2352, H: 2352, maxKg: 21770 },
  '40OT': { L: 12032, W: 2352, H: 2352, maxKg: 26680 },
} as const
type CType = keyof typeof CONTAINERS

const typeWord = (type: CType) => {
  if (type.endsWith('OT')) return t('开顶柜', 'Open Top', 'Container mở nóc', 'С открытым верхом')
  const highCube = type.endsWith('HQ')
  return highCube ? t('高柜', 'High Cube', 'Container cao', 'Высокий') : t('普柜', 'Standard', 'Container tiêu chuẩn', 'Стандарт')
}
// computed：语言切换时按钮 label 实时重算
const containerList = computed(() => (Object.keys(CONTAINERS) as CType[]).map(type => ({
  type, label: `${type} ${typeWord(type)}`,
})))
const containerLabel = (type: CType) => `${type} ${typeWord(type)}`

const PRESET_KEY = 'zhuanggui_presets_v1'
const mm2u = (mm: number) => mm / 1000
const fmtKg = (kg: number) => (!kg || kg === 0) ? '0kg' : (kg % 1 === 0 ? kg + 'kg' : (+kg).toFixed(1) + 'kg')
const colorHexStr = (hex: number) => hex.toString(16).padStart(6, '0')

/* 固定色板（官网截图提取）：同名货物永远同色，新名字按出现顺序领色，8 色循环 */
const CARGO_PALETTE = [0xbd162c, 0xff791a, 0x773275, 0xce5b78, 0x80c544, 0x606daf, 0xf0e732, 0x87cdd0]
const cargoColorMap = new Map<string, number>()
let paletteCursor = 0

function colorFromName(name: string): number {
  const key = name.trim()
  if (!cargoColorMap.has(key)) {
    cargoColorMap.set(key, CARGO_PALETTE[paletteCursor % CARGO_PALETTE.length])
    paletteCursor++
  }
  return cargoColorMap.get(key)!
}

/* 卡片 mini 等轴测立方体 */
function miniCubeSVG(W: number, L: number, H: number, hex: number): string {
  const s = 26 / Math.max(W, L, H)
  const w = W * s, l = L * s, h = H * s
  const P = (x: number, y: number, z: number): [number, number] => [(x - z) * 0.866 + l * 0.866, (x + z) * 0.5 - y + h]
  const poly = (pts: [number, number][]) => pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')
  const base = new THREE.Color(hex)
  const topC = '#' + base.clone().lerp(new THREE.Color(0xffffff), 0.45).getHexString()
  const rightC = '#' + base.clone().lerp(new THREE.Color(0x000000), 0.28).getHexString()
  const frontC = '#' + base.getHexString()
  const vbW = (w + l) * 0.866, vbH = (w + l) * 0.5 + h
  return `<svg width="${vbW.toFixed(0)}" height="${vbH.toFixed(0)}" viewBox="0 0 ${vbW.toFixed(1)} ${vbH.toFixed(1)}">`
    + `<polygon points="${poly([P(0, 0, l), P(0, h, l), P(w, h, l), P(w, 0, l)])}" fill="${frontC}"/>`
    + `<polygon points="${poly([P(w, 0, 0), P(w, h, 0), P(w, h, l), P(w, 0, l)])}" fill="${rightC}"/>`
    + `<polygon points="${poly([P(0, h, 0), P(w, h, 0), P(w, h, l), P(0, h, l)])}" fill="${topC}"/>`
    + `</svg>`
}

/* ================= 响应式状态 ================= */
const curType = ref<CType>('20GP')
interface Cargo { id: number; name: string; L: number; W: number; H: number; kg: number; x: number; y: number; z: number; hex: number }
interface StageItem { id: number; name: string; L: number; W: number; H: number; kg: number; hex: number }
const cargos = ref<Cargo[]>([])
const stageItems = ref<StageItem[]>([])
let uid = 1

const form = reactive({ name: '', L: undefined as number | undefined, W: undefined as number | undefined, H: undefined as number | undefined, kg: undefined as number | undefined, qty: 1 })
const presets = ref<{ name: string; L: number; W: number; H: number; kg: number; qty: number }[]>([])

const ready = ref(false)
const hoverId = ref<number | null>(null)
const selId = ref<number | null>(null)
const ghostId = ref<number | null>(null)
const armedId = ref<number | null>(null)
const tip = reactive({ show: false, x: 0, y: 0, name: '', dims: '' })
const modal = reactive({ show: false, count: 0, label: '', target: null as CType | null })
const toastShow = ref(false)
const toastMsg = ref('')
let toastTimer: ReturnType<typeof setTimeout> | null = null
function showToast(msg: string) {
  toastMsg.value = msg
  toastShow.value = true
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { toastShow.value = false }, 1800)
}

const stageEmptyLinesDesktop = computed(() => [
  t('在右侧填写货物，点「生成待摆放」', 'Fill the form on the right, click "Add to Staging"', 'Điền form bên phải, bấm "Thêm vào chờ xếp"', 'Заполните форму справа, нажмите «В очередь»'),
  t('生成后拖进柜内摆放', 'Then drag items into the container', 'Sau đó kéo vào trong container', 'Затем перетащите в контейнер'),
])
const stageEmptyLinesMobile = computed(() => [
  t('在下方填写货物，点「生成待摆放」', 'Fill the form below, tap "Add to Staging"', 'Điền form bên dưới, bấm "Thêm vào chờ xếp"', 'Заполните форму ниже, нажмите «В очередь»'),
  t('轻点货物卡片，再点画布放置；长按卡片可删除', 'Tap a cargo card, then tap the 3D view to place; long-press a card to delete', 'Chạm thẻ hàng, rồi chạm vùng 3D để đặt; giữ thẻ để xoá', 'Коснитесь карточки, затем 3D-вида для размещения; долгое нажатие — удалить'),
])

const statChips = computed(() => {
  const c = CONTAINERS[curType.value]
  let totalV = 0, totalKg = 0
  cargos.value.forEach(cg => { totalV += cg.L * cg.W * cg.H / 1e9; totalKg += cg.kg })
  const capV = c.L * c.W * c.H / 1e9
  const vPct = capV > 0 ? totalV / capV * 100 : 0
  return [
    { label: t('件数', 'Pieces', 'Số kiện', 'Кол-во'), value: String(cargos.value.length), over: false },
    { label: t('体积', 'Volume', 'Thể tích', 'Объём'), value: `${totalV.toFixed(2)}m³ / ${capV.toFixed(1)}m³`, over: vPct > 100 },
    { label: t('利用率', 'Utilization', 'Tỷ lệ lấp đầy', 'Заполнение'), value: vPct.toFixed(1) + '%', over: vPct > 100 },
    { label: t('重量', 'Weight', 'Trọng lượng', 'Масса'), value: `${fmtKg(totalKg)} / ${c.maxKg}kg`, over: totalKg > c.maxKg },
  ]
})

/* ================= three.js 场景（非响应式） ================= */
let scene: THREE.Scene | null = null
let camera: THREE.PerspectiveCamera | null = null
let renderer: THREE.WebGLRenderer | null = null
let raycaster: THREE.Raycaster | null = null
let boxGroup: THREE.Group | null = null
let decorGroup: THREE.Group | null = null
const mouseV = new THREE.Vector2()
const meshMap = new Map<number, THREE.Mesh>()
let rafId = 0
const orbitState = { theta: 0, phi: 0, radius: 10, target: new THREE.Vector3() }
const viewportEl = ref<HTMLDivElement | null>(null)

function makeTextCanvas(text: string, color: string): HTMLCanvasElement {
  const pad = 12, fs = 44
  const c = document.createElement('canvas')
  let ctx = c.getContext('2d')!
  ctx.font = `bold ${fs}px sans-serif`
  const w = ctx.measureText(text).width
  c.width = Math.ceil(w + pad * 2); c.height = fs + pad * 2
  ctx = c.getContext('2d')!
  ctx.font = `bold ${fs}px sans-serif`
  ctx.fillStyle = color
  ctx.textBaseline = 'middle'; ctx.textAlign = 'center'
  ctx.strokeStyle = 'rgba(247,248,250,0.9)'
  ctx.lineWidth = 6
  ctx.strokeText(text, c.width / 2, c.height / 2)
  ctx.fillText(text, c.width / 2, c.height / 2)
  return c
}
function sprite(text: string, color: string, height: number, pos?: THREE.Vector3): THREE.Sprite {
  const c = makeTextCanvas(text, color)
  const tex = new THREE.CanvasTexture(c)
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }))
  sp.scale.set(height * c.width / c.height, height, 1)
  if (pos) sp.position.copy(pos)
  return sp
}

function resetView() {
  const c = CONTAINERS[curType.value]
  const d = Math.max(mm2u(c.L), mm2u(c.W), mm2u(c.H))
  orbitState.target.set(0, mm2u(c.H) * 0.35, 0)
  orbitState.radius = d * 1.55
  orbitState.theta = Math.PI / 4
  orbitState.phi = Math.PI / 4
  applyOrbit()
}
function applyOrbit() {
  if (!camera) return
  const s = orbitState
  const sinp = Math.sin(s.phi)
  camera.position.set(
    s.target.x + s.radius * sinp * Math.sin(s.theta),
    s.target.y + s.radius * Math.cos(s.phi),
    s.target.z + s.radius * sinp * Math.cos(s.theta),
  )
  camera.lookAt(s.target)
}

function buildContainer(type: CType) {
  if (!scene) return
  if (decorGroup) {
    scene.remove(decorGroup)
    decorGroup.traverse(o => {
      const anyO = o as any
      if (anyO.geometry) anyO.geometry.dispose()
      if (anyO.material) { if (anyO.material.map) anyO.material.map.dispose(); anyO.material.dispose() }
    })
  }
  decorGroup = new THREE.Group()
  const c = CONTAINERS[type]
  const L = mm2u(c.L), W = mm2u(c.W), H = mm2u(c.H)
  const xHalf = W / 2, zHalf = L / 2

  const wallMat = new THREE.MeshLambertMaterial({ color: 0x9fb8d8, transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false })
  const geoZ = new THREE.PlaneGeometry(W, H)
  const w1 = new THREE.Mesh(geoZ, wallMat); w1.position.set(0, H / 2, -zHalf); decorGroup.add(w1)
  const w2 = new THREE.Mesh(geoZ, wallMat); w2.position.set(0, H / 2, zHalf); decorGroup.add(w2)
  const geoX = new THREE.PlaneGeometry(L, H)
  const w3 = new THREE.Mesh(geoX, wallMat); w3.position.set(-xHalf, H / 2, 0); w3.rotation.y = Math.PI / 2; decorGroup.add(w3)
  const w4 = new THREE.Mesh(geoX, wallMat); w4.position.set(xHalf, H / 2, 0); w4.rotation.y = Math.PI / 2; decorGroup.add(w4)

  const lineMat = new THREE.LineBasicMaterial({ color: 0x5f7fa8 })
  const loop = (pts: THREE.Vector3[]) => new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat)
  decorGroup.add(loop([
    new THREE.Vector3(-xHalf, 0, -zHalf), new THREE.Vector3(xHalf, 0, -zHalf),
    new THREE.Vector3(xHalf, 0, zHalf), new THREE.Vector3(-xHalf, 0, zHalf), new THREE.Vector3(-xHalf, 0, -zHalf),
  ]))
  // 开顶柜：顶框虚线，示意可拆篷布顶；普通柜实线
  const isOT = type.endsWith('OT')
  if (isOT) {
    const dashedMat = new THREE.LineDashedMaterial({ color: 0x5f7fa8, dashSize: 0.14, gapSize: 0.09 })
    const topLoop = new THREE.Line(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-xHalf, H, -zHalf), new THREE.Vector3(xHalf, H, -zHalf),
      new THREE.Vector3(xHalf, H, zHalf), new THREE.Vector3(-xHalf, H, zHalf), new THREE.Vector3(-xHalf, H, -zHalf),
    ]), dashedMat)
    topLoop.computeLineDistances()
    decorGroup.add(topLoop)
  } else {
    decorGroup.add(loop([
      new THREE.Vector3(-xHalf, H, -zHalf), new THREE.Vector3(xHalf, H, -zHalf),
      new THREE.Vector3(xHalf, H, zHalf), new THREE.Vector3(-xHalf, H, zHalf), new THREE.Vector3(-xHalf, H, -zHalf),
    ]))
  }
  ;([-xHalf, xHalf]).forEach(x => {
    ;([-zHalf, zHalf]).forEach(z => {
      decorGroup!.add(loop([new THREE.Vector3(x, 0, z), new THREE.Vector3(x, H, z)]))
    })
  })

  // 门端标记（+Z 端双开门，橙色门框）
  const doorMat = new THREE.LineBasicMaterial({ color: 0xff6b35 })
  const dLoop = (x1: number, x2: number) => decorGroup!.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(x1, 0, zHalf), new THREE.Vector3(x2, 0, zHalf),
    new THREE.Vector3(x2, H, zHalf), new THREE.Vector3(x1, H, zHalf), new THREE.Vector3(x1, 0, zHalf),
  ]), doorMat))
  dLoop(-xHalf, 0); dLoop(0, xHalf)

  const plate = new THREE.Mesh(new THREE.PlaneGeometry(W, L), new THREE.MeshLambertMaterial({ color: 0xbfd0e6, transparent: true, opacity: 0.35 }))
  plate.rotation.x = -Math.PI / 2
  plate.position.y = -0.004
  decorGroup.add(plate)

  decorGroup.add(sprite(`L ${c.L}mm`, '#5a6b7f', 0.5, new THREE.Vector3(0, -0.1, zHalf + 0.45)))
  decorGroup.add(sprite(`W ${c.W}mm`, '#5a6b7f', 0.5, new THREE.Vector3(xHalf + 0.55, -0.1, 0)))
  decorGroup.add(sprite(`H ${c.H}mm`, '#5a6b7f', 0.5, new THREE.Vector3(-xHalf - 0.55, H / 2, 0)))
  if (isOT) decorGroup.add(sprite(t('开顶', 'Open Top', 'Mở nóc', 'Откр. верх'), '#a86a1f', 0.5, new THREE.Vector3(0, H + 0.35, 0)))

  scene.add(decorGroup)
}

/* ================= 重力落点（拖拽 / 塌落共用） ================= */
function dropAt(x: number, z: number, w: number, l: number, ignoreId?: number, h?: number) {
  const c = CONTAINERS[curType.value]
  const xMin = -mm2u(c.W) / 2 + w / 2, xMax = mm2u(c.W) / 2 - w / 2
  const zMin = -mm2u(c.L) / 2 + l / 2, zMax = mm2u(c.L) / 2 - l / 2
  const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi)
  let cx = clamp(x, xMin, xMax)
  let cz = clamp(z, zMin, zMax)
  const STACK = 0.5   // XZ 重叠面积 >= 箱底 50% 才判堆叠；轻微搭边挤开贴边并排
  let y = 0
  for (let iter = 0; iter < 10; iter++) {
    let resolved = true
    // 支撑面：只踩「箱底不高于当前支撑面」的箱子逐层抬高，防止与顶上箱子互相踩踏爬出柜顶
    y = 0
    for (let guard = 0; guard < 20; guard++) {
      let next = y
      for (const cg of cargos.value) {
        if (cg.id === ignoreId) continue
        if (cg.y > y + 0.02) continue
        const gw = mm2u(cg.W), gl = mm2u(cg.L)
        const ox = (w + gw) / 2 - Math.abs(cx - cg.x)
        const oz = (l + gl) / 2 - Math.abs(cz - cg.z)
        if (ox <= 0.004 || oz <= 0.004) continue
        if (ox * oz >= w * l * STACK) next = Math.max(next, cg.y + mm2u(cg.H))
      }
      if (next <= y + 0.0005) break
      y = next
    }
    // 挤开：只处理与 [y, y+h] 竖向相交的箱子；支撑箱跳过
    for (const cg of cargos.value) {
      if (cg.id === ignoreId) continue
      const gw = mm2u(cg.W), gl = mm2u(cg.L), gh = mm2u(cg.H)
      if (h != null && (cg.y >= y + h - 0.004 || cg.y + gh <= y + 0.004)) continue
      const ox = (w + gw) / 2 - Math.abs(cx - cg.x)
      const oz = (l + gl) / 2 - Math.abs(cz - cg.z)
      if (ox <= 0.004 || oz <= 0.004) continue
      if (ox * oz >= w * l * STACK && cg.y <= y + 0.02) continue  // 支撑箱
      resolved = false
      const halfW = w / 2, halfL = l / 2
      if (ox <= oz) {
        const c1 = clamp(cg.x + (halfW + gw / 2) + 0.002, xMin, xMax)
        const c2 = clamp(cg.x - (halfW + gw / 2) - 0.002, xMin, xMax)
        const v1 = Math.abs(c1 - cg.x) >= halfW + gw / 2
        const v2 = Math.abs(c2 - cg.x) >= halfW + gw / 2
        if (v1 && (!v2 || cx >= cg.x)) cx = c1
        else if (v2) cx = c2
        else cx = Math.abs(c1 - cg.x) >= Math.abs(c2 - cg.x) ? c1 : c2
      } else {
        const c1 = clamp(cg.z + (halfL + gl / 2) + 0.002, zMin, zMax)
        const c2 = clamp(cg.z - (halfL + gl / 2) - 0.002, zMin, zMax)
        const v1 = Math.abs(c1 - cg.z) >= halfL + gl / 2
        const v2 = Math.abs(c2 - cg.z) >= halfL + gl / 2
        if (v1 && (!v2 || cz >= cg.z)) cz = c1
        else if (v2) cz = c2
        else cz = Math.abs(c1 - cg.z) >= Math.abs(c2 - cg.z) ? c1 : c2
      }
    }
    if (resolved) break
  }
  // 最终重叠检测：合法接触只有贴边、下方堆叠（对方箱顶不高于落底）、上方悬空；其余竖向相交即重叠
  let overlap = false
  for (const cg of cargos.value) {
    if (cg.id === ignoreId) continue
    const gw = mm2u(cg.W), gl = mm2u(cg.L), gh = mm2u(cg.H)
    const ox = (w + gw) / 2 - Math.abs(cx - cg.x)
    const oz = (l + gl) / 2 - Math.abs(cz - cg.z)
    if (ox <= 0.004 || oz <= 0.004) continue
    if (cg.y + gh > y + 0.02 && cg.y < y + (h != null ? h : 1e9) - 0.004) { overlap = true; break }
  }
  return { x: cx, z: cz, y, overlap }
}

/* ================= 货物 mesh ================= */
function buildCargoMesh(cg: Cargo) {
  if (!boxGroup) return
  const w = mm2u(cg.W), l = mm2u(cg.L), h = mm2u(cg.H)
  const mat = new THREE.MeshLambertMaterial({ color: cg.hex, transparent: true, opacity: 0.92 })
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), mat)
  mesh.position.set(cg.x, cg.y + h / 2, cg.z)
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), new THREE.LineBasicMaterial({ color: 0x24353f }))
  mesh.add(edges)
  mesh.userData.cargoId = cg.id
  boxGroup.add(mesh)
  meshMap.set(cg.id, mesh)
}
function syncMesh(cg: Cargo) {
  const mesh = meshMap.get(cg.id)
  if (mesh) mesh.position.set(cg.x, cg.y + mm2u(cg.H) / 2, cg.z)
}
function disposeMesh(id: number) {
  const mesh = meshMap.get(id)
  if (!mesh || !boxGroup) return
  boxGroup.remove(mesh)
  mesh.geometry.dispose()
  const m: any = mesh.material
  if (m) m.dispose()
  meshMap.delete(id)
}

/* ================= 高亮 / 选中 ================= */
function highlight(id: number, on: boolean) {
  const mesh = meshMap.get(id)
  if (mesh) {
    const m = mesh.material as THREE.MeshLambertMaterial
    m.emissive = new THREE.Color(on ? 0x1a6fd4 : 0x000000)
  }
  if (on) hoverId.value = id
  else if (hoverId.value === id) hoverId.value = null
}
function selectCargo(id: number) {
  cargos.value.forEach(c => {
    const mesh = meshMap.get(c.id)
    if (mesh) (mesh.material as THREE.MeshLambertMaterial).emissive = new THREE.Color(c.id === id ? 0x1a6fd4 : 0x000000)
  })
  selId.value = id === -1 ? null : id
}

/* ================= 增删 ================= */
function addCargo() {
  const c = CONTAINERS[curType.value]
  const name = form.name.trim()
  if (!name) { showToast(t('请填写货物名称', 'Please enter a cargo name', 'Vui lòng nhập tên hàng', 'Укажите название груза')); return }
  if (!(form.L! > 0) || !(form.W! > 0) || !(form.H! > 0)) { showToast(t('请填写有效尺寸（长宽高）', 'Please enter valid dimensions (L/W/H)', 'Vui lòng nhập kích thước hợp lệ (Dài/Rộng/Cao)', 'Введите корректные размеры (Д×Ш×В)')); return }
  if (form.L! > c.L || form.W! > c.W || form.H! > c.H) {
    showToast(`${t('货物超出', 'Item exceeds the internal dimensions of', 'Hàng vượt kích thước trong của', 'Груз превышает внутренние размеры')} ${containerLabel(curType.value)}，${t('装不下', 'cannot fit', 'không vừa', 'не помещается')}`)
    return
  }
  const qty = form.qty && form.qty > 0 ? Math.floor(form.qty) : 1
  const kg = form.kg && form.kg >= 0 ? form.kg : 0
  const hex = colorFromName(name)
  for (let q = 0; q < qty; q++) {
    stageItems.value.push({ id: uid++, name, L: form.L!, W: form.W!, H: form.H!, kg, hex })
  }
  savePreset({ name, L: form.L!, W: form.W!, H: form.H!, kg, qty })
}

function duplicateToStage(cg: Cargo) {
  stageItems.value.push({ id: uid++, name: cg.name, L: cg.L, W: cg.W, H: cg.H, kg: cg.kg, hex: colorFromName(cg.name) })
  showToast(t('已在待摆放区 +1', '+1 added to staging', 'Đã thêm +1 vào chờ xếp', '+1 добавлено в очередь'))
}

function removeStageItem(id: number) {
  stageItems.value = stageItems.value.filter(s => s.id !== id)
  if (armedId.value === id) armedId.value = null
}

function removeCargo(id: number) {
  const idx = cargos.value.findIndex(c => c.id === id)
  if (idx < 0) return
  const name = cargos.value[idx].name
  disposeMesh(id)
  cargos.value.splice(idx, 1)
  resettleAll()
  if (selId.value === id) selId.value = null
  showToast(`${t('已删除', 'Removed', 'Đã xoá', 'Удалено')}「${name}」`)
}

function clearAll(msg?: string) {
  if (cargos.value.length === 0) return
  cargos.value.forEach(cg => disposeMesh(cg.id))
  cargos.value = []
  selId.value = null
  if (msg) showToast(msg)
}

/* 全场按重力重落：低层先落，恢复原顺序 */
function resettleAll() {
  const idx = new Map(cargos.value.map((c, i) => [c.id, i]))
  const sorted = [...cargos.value].sort((a, b) => a.y - b.y)
  const result: Cargo[] = []
  sorted.forEach(cg => {
    const d = dropAt(cg.x, cg.z, mm2u(cg.W), mm2u(cg.L), cg.id, mm2u(cg.H))
    cg.x = d.x; cg.z = d.z; cg.y = d.y
    syncMesh(cg)
    result.push(cg)
  })
  result.sort((a, b) => idx.get(a.id)! - idx.get(b.id)!)
  cargos.value = result
}

/* ================= 幽灵箱：从待摆放拖入柜内 ================= */
interface GhostState { item: StageItem; mesh: THREE.Mesh; valid: boolean; cur: { x: number; y: number; z: number } | null; pointerId: number; moved: boolean }
let ghostState: GhostState | null = null
let ghostMoveH: ((ev: PointerEvent) => void) | null = null
let ghostUpH: ((ev: PointerEvent) => void) | null = null

function startGhostDrag(item: StageItem, e: PointerEvent) {
  if (!scene) return
  const w = mm2u(item.W), l = mm2u(item.L), h = mm2u(item.H)
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, l),
    new THREE.MeshLambertMaterial({ color: 0x1a6fd4, transparent: true, opacity: 0.4 }),
  )
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), new THREE.LineBasicMaterial({ color: 0x1a6fd4 }))
  mesh.add(edges)
  mesh.visible = false
  scene.add(mesh)
  ghostState = { item, mesh, valid: false, cur: null, pointerId: e.pointerId, moved: false }
  ghostPointerType = e.pointerType
  ghostId.value = item.id
  ghostStartX = e.clientX
  ghostStartY = e.clientY

  ghostMoveH = (ev: PointerEvent) => {
    if (ev.pointerId !== e.pointerId) return
    // 触屏：首次移动若为横向意图 → 中止拖拽，让浏览器横向滚动待摆放条
    if (e.pointerType === 'touch' && ghostState && !ghostState.moved) {
      const dx = ev.clientX - ghostStartX, dy = ev.clientY - ghostStartY
      if (Math.abs(dx) > Math.abs(dy) * 1.5 && Math.abs(dx) > 12) {
        abortGhost()
        return
      }
    }
    ghostMove(ev)
  }
  ghostUpH = (ev: PointerEvent) => {
    if (ev.pointerId !== e.pointerId) return
    detachGhostListeners()
    ghostDrop()
  }
  window.addEventListener('pointermove', ghostMoveH)
  window.addEventListener('pointerup', ghostUpH)
  // 触屏拖拽：横向意图让浏览器滚动待摆放条；竖向/斜向意图接管为拖箱入柜
  ghostTouchMoveH = (ev: TouchEvent) => {
    if (ev.touches.length !== 1 || !ghostState) return
    const t0 = ev.touches[0]
    const dx = t0.clientX - ghostStartX, dy = t0.clientY - ghostStartY
    if (!ghostState.moved) {
      if (Math.abs(dx) + Math.abs(dy) < 8) return  // 微动，先不表态
      if (Math.abs(dx) > Math.abs(dy) * 1.5 && Math.abs(dx) > 12) {
        abortGhost()  // 横向滑动 → 交还原生滚动
        return
      }
    }
    ghostMove(t0 as unknown as PointerEvent)
    ev.preventDefault()
  }
  ghostTouchEndH = () => {
    if (!ghostState) { return }
    detachGhostListeners()
    ghostDrop()
  }
  ghostCancelH = () => {
    abortGhost()
  }
  window.addEventListener('touchmove', ghostTouchMoveH, { passive: false })
  window.addEventListener('touchend', ghostTouchEndH)
  window.addEventListener('pointercancel', ghostCancelH)
}
let ghostTouchMoveH: ((ev: TouchEvent) => void) | null = null
let ghostTouchEndH: ((ev: TouchEvent) => void) | null = null
let ghostCancelH: (() => void) | null = null
let ghostStartX = 0, ghostStartY = 0
let ghostPointerType = 'mouse'
function detachGhostListeners() {
  if (ghostMoveH) window.removeEventListener('pointermove', ghostMoveH)
  if (ghostUpH) window.removeEventListener('pointerup', ghostUpH)
  if (ghostTouchMoveH) window.removeEventListener('touchmove', ghostTouchMoveH)
  if (ghostTouchEndH) window.removeEventListener('touchend', ghostTouchEndH)
  if (ghostCancelH) window.removeEventListener('pointercancel', ghostCancelH)
  ghostMoveH = null; ghostUpH = null; ghostTouchMoveH = null; ghostTouchEndH = null; ghostCancelH = null
}

function ghostMove(e: PointerEvent) {
  if (!ghostState || !raycaster || !camera) return
  updateMouse(e)
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
  raycaster.setFromCamera(mouseV, camera)
  const pt = new THREE.Vector3()
  if (raycaster.ray.intersectPlane(plane, pt)) {
    const it = ghostState.item
    const c = CONTAINERS[curType.value]
    const d = dropAt(pt.x, pt.z, mm2u(it.W), mm2u(it.L), -1, mm2u(it.H))
    const overH = d.y + mm2u(it.H) > mm2u(c.H) + 0.002
    ghostState.cur = d
    ghostState.valid = !overH && !d.overlap
    ghostState.moved = true
    ghostState.mesh.visible = true
    ghostState.mesh.position.set(d.x, d.y + mm2u(it.H) / 2, d.z)
    const col = (overH || d.overlap) ? 0xff6b35 : 0x1a6fd4
    ;(ghostState.mesh.material as THREE.MeshLambertMaterial).color.setHex(col)
    ;((ghostState.mesh.children[0] as THREE.LineSegments).material as THREE.LineBasicMaterial).color.setHex(col)
    e.preventDefault && e.preventDefault()
  }
}

function ghostDrop() {
  if (!ghostState || !scene) return
  const g = ghostState
  scene.remove(g.mesh)
  g.mesh.geometry.dispose()
  const m: any = g.mesh.material
  if (m) m.dispose()
  ghostId.value = null
  const it = g.item
  if (g.moved && g.cur && g.valid) {
    const cg: Cargo = { id: uid++, name: it.name, L: it.L, W: it.W, H: it.H, kg: it.kg, x: g.cur.x, y: g.cur.y, z: g.cur.z, hex: it.hex }
    buildCargoMesh(cg)
    cargos.value.push(cg)
    stageItems.value = stageItems.value.filter(s => s.id !== it.id)
    selectCargo(cg.id)
  } else if (g.moved && !g.valid) {
    showToast(t('此处放不下，货物会重叠或超高', 'Cannot place here: overlap or over height', 'Không đặt được: chồng lấn hoặc vượt cao', 'Не поставить: пересечение или превышение высоты'))
  } else if (!g.moved && ghostPointerType === 'touch') {
    // 轻点待摆放卡片（仅触屏）：武装模式，下一步点画布放置；桌面点卡片保持无反应
    armedId.value = armedId.value === it.id ? null : it.id
    if (armedId.value != null) showToast(t('已选中，点击画布放置', 'Selected — tap the 3D view to place', 'Đã chọn — chạm vào vùng 3D để đặt', 'Выбрано — нажмите на 3D-вид для размещения'))
  }
  ghostState = null
}

function abortGhost() {
  if (!ghostState || !scene) return
  const g = ghostState
  scene.remove(g.mesh)
  g.mesh.geometry.dispose()
  const m: any = g.mesh.material
  if (m) m.dispose()
  ghostId.value = null
  detachGhostListeners()
  ghostState = null
}

/* ================= 指针交互 ================= */
interface DragState { id: number | null; lastX: number; lastY: number; moved: boolean; valid?: { x: number; y: number; z: number } }
let dragState: DragState | null = null
const mouseRaw = { x: 0, y: 0 }

function updateMouse(e: { clientX: number; clientY: number }) {
  mouseRaw.x = e.clientX; mouseRaw.y = e.clientY
  if (!renderer) return
  const r = renderer.domElement.getBoundingClientRect()
  mouseV.x = ((e.clientX - r.left) / r.width) * 2 - 1
  mouseV.y = -((e.clientY - r.top) / r.height) * 2 + 1
}

function onPointerDown(e: PointerEvent) {
  if (e.button === 1) {
    e.preventDefault()
    dragState = { id: null, lastX: e.clientX, lastY: e.clientY, moved: false }
    renderer!.domElement.setPointerCapture(e.pointerId)
    return
  }
  if (e.button !== 0 || !raycaster || !camera) return
  hideTooltip()
  updateMouse(e)
  raycaster.setFromCamera(mouseV, camera)
  const hits = raycaster.intersectObjects(boxGroup!.children, false)
  if (hits.length) {
    const cg = cargos.value.find(c => c.id === hits[0].object.userData.cargoId)
    if (cg) {
      selectCargo(cg.id)
      dragState = { id: cg.id, lastX: e.clientX, lastY: e.clientY, moved: false, valid: { x: cg.x, y: cg.y, z: cg.z } }
      renderer!.domElement.setPointerCapture(e.pointerId)
      e.preventDefault()
      return
    }
  }
  dragState = { id: null, lastX: e.clientX, lastY: e.clientY, moved: false }
  renderer!.domElement.setPointerCapture(e.pointerId)
}

function onContextMenu(e: MouseEvent) {
  e.preventDefault()
  if (!raycaster || !camera) return
  updateMouse(e)
  raycaster.setFromCamera(mouseV, camera)
  const hits = raycaster.intersectObjects(boxGroup!.children, false)
  if (hits.length) {
    const cg = cargos.value.find(c => c.id === hits[0].object.userData.cargoId)
    if (cg) {
      removeCargo(cg.id)
      return
    }
  }
  selectCargo(-1)
}

function onPointerMove(e: PointerEvent) {
  updateMouse(e)
  if (dragState) {
    if (dragState.id != null) {
      const cg = cargos.value.find(c => c.id === dragState!.id)
      if (cg && raycaster && camera) {
        const planeY = cg.y + mm2u(cg.H) / 2
        const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -planeY)
        raycaster.setFromCamera(mouseV, camera)
        const pt = new THREE.Vector3()
        if (raycaster.ray.intersectPlane(plane, pt)) {
          dragState.moved = true
          const d = dropAt(pt.x, pt.z, mm2u(cg.W), mm2u(cg.L), cg.id, mm2u(cg.H))
          const cbx = CONTAINERS[curType.value]
          if (d.y + mm2u(cg.H) > mm2u(cbx.H) + 0.002) {
            // 超高：拒绝落点，回弹到本次拖拽中最后一个合法位置
            cg.x = dragState.valid!.x; cg.y = dragState.valid!.y; cg.z = dragState.valid!.z
            showToast(t('此处超高，放不下', 'Too tall here, cannot fit', 'Vượt chiều cao, không đặt được', 'Слишком высоко, не помещается'))
          } else if (d.overlap) {
            // 水平方向放不下：回弹 + 提示
            cg.x = dragState.valid!.x; cg.y = dragState.valid!.y; cg.z = dragState.valid!.z
            showToast(t('此处空间不足，放不下', 'Not enough space here, cannot fit', 'Không đủ chỗ, không đặt được', 'Недостаточно места, не помещается'))
          } else {
            cg.x = d.x; cg.z = d.z; cg.y = d.y
            dragState.valid = { x: d.x, y: d.y, z: d.z }
          }
          syncMesh(cg)
        }
      }
    } else {
      const dx = e.clientX - dragState.lastX, dy = e.clientY - dragState.lastY
      dragState.lastX = e.clientX; dragState.lastY = e.clientY
      orbitState.theta -= dx * 0.006
      orbitState.phi = Math.min(Math.max(orbitState.phi - dy * 0.006, 0.12), Math.PI / 2 - 0.04)
      applyOrbit()
    }
    return
  }
  hoverRay()
}

function onPointerUp(e: PointerEvent) {
  if (dragState && dragState.moved) {
    resettleAll()
    if (dragState.id != null) selectCargo(dragState.id)
  } else if (dragState && !dragState.moved && armedId.value != null) {
    placeArmed(e)
  }
  dragState = null
}

/* 武装模式：轻点卡片后，点画布任意位置放置 */
function placeArmed(e: PointerEvent) {
  const it = stageItems.value.find(s => s.id === armedId.value)
  if (!it) { armedId.value = null; return }
  if (!raycaster || !camera) return
  updateMouse(e)
  raycaster.setFromCamera(mouseV, camera)
  const pt = new THREE.Vector3()
  if (!raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), pt)) return
  const d = dropAt(pt.x, pt.z, mm2u(it.W), mm2u(it.L), -1, mm2u(it.H))
  const c = CONTAINERS[curType.value]
  const overH = d.y + mm2u(it.H) > mm2u(c.H) + 0.002
  if (overH || d.overlap) {
    showToast(t('此处放不下，货物会重叠或超高', 'Cannot place here: overlap or over height', 'Không đặt được: chồng lấn hoặc vượt cao', 'Не поставить: пересечение или превышение высоты'))
    return
  }
  const cg: Cargo = { id: uid++, name: it.name, L: it.L, W: it.W, H: it.H, kg: it.kg, x: d.x, y: d.y, z: d.z, hex: it.hex }
  buildCargoMesh(cg)
  cargos.value.push(cg)
  stageItems.value = stageItems.value.filter(s => s.id !== it.id)
  armedId.value = null
  selectCargo(cg.id)
}

function onWheel(e: WheelEvent) {
  e.preventDefault()
  const c = CONTAINERS[curType.value]
  const d = Math.max(mm2u(c.L), mm2u(c.W), mm2u(c.H))
  orbitState.radius = Math.min(Math.max(orbitState.radius * (e.deltaY > 0 ? 1.1 : 0.9), d * 0.35), d * 6)
  applyOrbit()
}

let hoverMeshId: number | null = null
function hoverRay() {
  if (!raycaster || !camera) return
  raycaster.setFromCamera(mouseV, camera)
  const hits = raycaster.intersectObjects(boxGroup!.children, false)
  if (hits.length) {
    const cg = cargos.value.find(c => c.id === hits[0].object.userData.cargoId)
    if (cg) {
      if (hoverMeshId !== cg.id) {
        if (hoverMeshId != null) highlight(hoverMeshId, false)
        highlight(cg.id, true)
        hoverMeshId = cg.id
      }
      tip.show = true
      tip.name = cg.name
      tip.dims = `${cg.L}×${cg.W}×${cg.H}mm · ${fmtKg(cg.kg)}`
      tip.x = Math.min(mouseRaw.x + 14, window.innerWidth - 300)
      tip.y = mouseRaw.y + 14
      return
    }
  }
  hideTooltip()
}
function hideTooltip() {
  if (hoverMeshId != null) { highlight(hoverMeshId, false); hoverMeshId = null }
  tip.show = false
}

/* ================= 切柜 ================= */
function requestSwitch(type: CType) {
  if (type === curType.value) return
  if (cargos.value.length > 0) {
    modal.count = cargos.value.length
    modal.label = containerLabel(type)
    modal.target = type
    modal.show = true
  } else {
    switchTo(type)
  }
}
function modalCancel() {
  modal.show = false
  modal.target = null
}
function modalConfirm() {
  modal.show = false
  if (modal.target) { switchTo(modal.target); modal.target = null }
}
function switchTo(type: CType) {
  curType.value = type
  cargos.value.forEach(cg => disposeMesh(cg.id))
  cargos.value = []
  selId.value = null
  buildContainer(type)
  resetView()
}

/* ================= 复制导出 ================= */
function cargoText(cg: Cargo) {
  return `${cg.name}\t${cg.L}×${cg.W}×${cg.H}mm\t${fmtKg(cg.kg)}`
}
function allText() {
  const c = CONTAINERS[curType.value]
  let totalV = 0, totalKg = 0
  cargos.value.forEach(cg => { totalV += cg.L * cg.W * cg.H / 1e9; totalKg += cg.kg })
  const capV = c.L * c.W * c.H / 1e9
  const vPct = capV > 0 ? (totalV / capV * 100).toFixed(1) : '0.0'
  const lines = cargos.value.map(cg => cargoText(cg))
  lines.push('')
  lines.push(`${t('货柜', 'Container', 'Container', 'Контейнер')}：${containerLabel(curType.value)} (${t('内尺寸', 'internal', 'kích thước trong', 'внутр.')} ${c.L}×${c.W}×${c.H}mm, ${t('限重', 'max load', 'tải trọng tối đa', 'макс. загрузка')} ${c.maxKg}kg)`)
  lines.push(`${t('总件数', 'Total pieces', 'Tổng số kiện', 'Всего единиц')}：${cargos.value.length}`)
  lines.push(`${t('总体积', 'Total volume', 'Tổng thể tích', 'Общий объём')}：${totalV.toFixed(2)} m³ (${t('利用率', 'Utilization', 'Tỷ lệ lấp đầy', 'Заполнение')} ${vPct}%)`)
  lines.push(`${t('总重量', 'Total weight', 'Tổng khối lượng', 'Общая масса')}：${fmtKg(totalKg)}`)
  return lines.join('\n')
}
function copyText(text: string, msg: string) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => showToast(msg)).catch(() => fallbackCopy(text, msg))
  } else fallbackCopy(text, msg)
}
function fallbackCopy(text: string, msg: string) {
  const ta = document.createElement('textarea')
  ta.value = text
  document.body.appendChild(ta)
  ta.select()
  try { document.execCommand('copy'); showToast(msg) } catch (e) { showToast(t('复制失败，请手动复制', 'Copy failed, please copy manually', 'Sao chép thất bại, vui lòng sao chép thủ công', 'Не удалось скопировать, скопируйте вручную')) }
  document.body.removeChild(ta)
}
function copyAll() {
  if (cargos.value.length === 0) { showToast(t('没有货物可复制', 'Nothing to copy', 'Không có gì để sao chép', 'Нечего копировать')); return }
  copyText(allText(), t('已复制全部货物 + 汇总', 'Copied all items + summary', 'Đã sao chép tất cả + tổng hợp', 'Скопировано всё + сводка'))
}

/* ================= 预设 ================= */
function getPresetList(): { name: string; L: number; W: number; H: number; kg: number; qty: number }[] {
  try { return JSON.parse(localStorage.getItem(PRESET_KEY) || '[]') } catch (e) { return [] }
}
function savePreset(d: { name: string; L: number; W: number; H: number; kg: number; qty: number }) {
  try {
    const list = getPresetList().filter(p => p.name !== d.name)
    list.unshift(d)
    localStorage.setItem(PRESET_KEY, JSON.stringify(list.slice(0, 10)))
  } catch (e) {}
  presets.value = getPresetList()
}
function applyPreset(p: { name: string; L: number; W: number; H: number; kg: number; qty: number }) {
  form.name = p.name; form.L = p.L; form.W = p.W; form.H = p.H; form.kg = p.kg; form.qty = p.qty
}

function onAddClick() { addCargo() }
function onRowClick(cg: Cargo, e: MouseEvent) {
  const el = e.target as HTMLElement
  if (el.closest('button')) return
  selectCargo(cg.id)
}
function onStageChipPointerDown(it: StageItem, e: PointerEvent) {
  if (e.button !== 0) return
  startGhostDrag(it, e)
}

/* ================= 触屏：待摆放长按删除 / 3D 双指缩放 ================= */
let stageLongPressTimer: ReturnType<typeof setTimeout> | null = null
let stageLongPressId: number | null = null
let stageTouchMoved = false
let pinchStart: { dist: number; radius: number } | null = null

function onStageTouchStart(it: StageItem) {
  stageLongPressId = it.id
  stageTouchMoved = false
  if (stageLongPressTimer) clearTimeout(stageLongPressTimer)
  stageLongPressTimer = setTimeout(() => {
    // 长按 550ms 未动：中止 ghost 拖拽并删除该卡片
    if (!stageTouchMoved && stageLongPressId != null) {
      abortGhost()
      removeStageItem(stageLongPressId)
      stageLongPressId = null
    }
  }, 550)
}
function onStageTouchMove() {
  stageTouchMoved = true
  if (stageLongPressTimer) { clearTimeout(stageLongPressTimer); stageLongPressTimer = null }
}
function onStageTouchEnd(it: StageItem) {
  if (stageLongPressTimer) { clearTimeout(stageLongPressTimer); stageLongPressTimer = null }
  // 长按已删除则不进拖拽
  if (stageLongPressId == null) return
  stageLongPressId = null
  void it
}

function onTouchStart(e: TouchEvent) {
  if (e.touches.length === 2 && renderer) {
    cancelCanvasPress()
    const dx = e.touches[0].clientX - e.touches[1].clientX
    const dy = e.touches[0].clientY - e.touches[1].clientY
    pinchStart = { dist: Math.hypot(dx, dy), radius: orbitState.radius }
    return
  }
  // 单指：启动画布长按删除（550ms 内未动且指下有货物 → 删除）
  startCanvasPress(e)
}
function onTouchMove(e: TouchEvent) {
  cancelCanvasPress()
  if (e.touches.length === 2 && pinchStart && renderer) {
    e.preventDefault()
    const dx = e.touches[0].clientX - e.touches[1].clientX
    const dy = e.touches[0].clientY - e.touches[1].clientY
    const c = CONTAINERS[curType.value]
    const d = Math.max(mm2u(c.L), mm2u(c.W), mm2u(c.H))
    const ratio = pinchStart.dist / Math.max(Math.hypot(dx, dy), 20)
    orbitState.radius = Math.min(Math.max(pinchStart.radius * ratio, d * 0.35), d * 6)
    applyOrbit()
  }
}
function onTouchEnd() {
  cancelCanvasPress()
  pinchStart = null
}

/* 画布长按删除 */
let canvasPressTimer: ReturnType<typeof setTimeout> | null = null
let canvasPressPos = { x: 0, y: 0 }
function startCanvasPress(e: TouchEvent) {
  const t0 = e.touches[0]
  canvasPressPos = { x: t0.clientX, y: t0.clientY }
  if (canvasPressTimer) clearTimeout(canvasPressTimer)
  canvasPressTimer = setTimeout(() => {
    canvasPressTimer = null
    if (!scene || !raycaster || !camera || dragState?.moved) return
    updateMouse({ clientX: canvasPressPos.x, clientY: canvasPressPos.y })
    raycaster.setFromCamera(mouseV, camera)
    const hits = raycaster.intersectObjects(boxGroup!.children, false)
    if (hits.length) {
      const cg = cargos.value.find(c => c.id === hits[0].object.userData.cargoId)
      if (cg) {
        removeCargo(cg.id)
        if (navigator.vibrate) navigator.vibrate(30)
      }
    }
  }, 550)
}
function cancelCanvasPress() {
  if (canvasPressTimer) { clearTimeout(canvasPressTimer); canvasPressTimer = null }
}

/* ================= 生命周期 ================= */
function onResize() {
  if (!camera || !renderer || !viewportEl.value) return
  camera.aspect = viewportEl.value.clientWidth / viewportEl.value.clientHeight
  camera.updateProjectionMatrix()
  renderer.setSize(viewportEl.value.clientWidth, viewportEl.value.clientHeight)
}

function animate() {
  rafId = requestAnimationFrame(animate)
  if (renderer && scene && camera) renderer.render(scene, camera)
}

onMounted(() => {
  const vp = viewportEl.value
  if (!vp) return
  scene = new THREE.Scene()
  scene.background = new THREE.Color(0xf7f8fa)
  camera = new THREE.PerspectiveCamera(45, vp.clientWidth / vp.clientHeight, 0.1, 500)
  renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setSize(vp.clientWidth, vp.clientHeight)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  vp.appendChild(renderer.domElement)
  raycaster = new THREE.Raycaster()

  scene.add(new THREE.AmbientLight(0xffffff, 0.55))
  const dir = new THREE.DirectionalLight(0xffffff, 0.9)
  dir.position.set(5, 10, 7)
  scene.add(dir)
  const dir2 = new THREE.DirectionalLight(0xffffff, 0.35)
  dir2.position.set(-6, 4, -8)
  scene.add(dir2)

  boxGroup = new THREE.Group()
  scene.add(boxGroup)

  buildContainer(curType.value)
  resetView()

  window.addEventListener('resize', onResize)
  const cv = renderer.domElement
  cv.addEventListener('pointerdown', onPointerDown)
  cv.addEventListener('pointermove', onPointerMove)
  cv.addEventListener('pointerup', onPointerUp)
  cv.addEventListener('wheel', onWheel, { passive: false })
  cv.addEventListener('contextmenu', onContextMenu)
  cv.addEventListener('touchstart', onTouchStart, { passive: true })
  cv.addEventListener('touchmove', onTouchMove, { passive: false })
  cv.addEventListener('touchend', onTouchEnd)
  animate()

  presets.value = getPresetList()
  ready.value = true
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  detachGhostListeners()
  if (renderer) {
    const cv = renderer.domElement
    cv.removeEventListener('pointerdown', onPointerDown)
    cv.removeEventListener('pointermove', onPointerMove)
    cv.removeEventListener('pointerup', onPointerUp)
    cv.removeEventListener('wheel', onWheel)
    cv.removeEventListener('contextmenu', onContextMenu)
    cv.removeEventListener('touchstart', onTouchStart)
    cv.removeEventListener('touchmove', onTouchMove)
    cv.removeEventListener('touchend', onTouchEnd)
  }
  if (rafId) cancelAnimationFrame(rafId)
  if (stageLongPressTimer) clearTimeout(stageLongPressTimer)
  if (canvasPressTimer) clearTimeout(canvasPressTimer)
  stageLongPressId = null
  cargos.value.forEach(cg => disposeMesh(cg.id))
  if (scene && decorGroup) scene.remove(decorGroup)
  if (renderer) {
    renderer.dispose()
    if (renderer.domElement.parentElement) renderer.domElement.parentElement.removeChild(renderer.domElement)
  }
  scene = null; camera = null; renderer = null; raycaster = null; boxGroup = null; decorGroup = null
  meshMap.clear()
})
</script>

<style lang="scss" scoped>
.container-loading-view {
  min-height: 100vh;
  background: $c-bg-primary;
  padding-bottom: $s-2xl;
}

.cl-hero {
  background: $c-accent;
  color: #ffffff;
  padding: $s-2xl 0 $s-xl;
  padding-top: calc($s-2xl + 90px);  // Extra space for fixed header
  text-align: center;
  h1 { font-size: $fs-2xl; font-weight: $fw-extrabold; color: #ffffff; margin-bottom: $s-sm; }
  .subtitle { color: #ffffff; opacity: 0.85; font-size: $fs-base; margin: 0; }
}

.cl-scroll { overflow-x: auto; }
.cl-app {
  display: flex;
  height: calc(100vh - 80px - 160px);
  min-height: 560px;
  min-width: 1080px;
  border-top: 1px solid #dde3ea;
  background: #f7f8fa;
  user-select: none;
}

/* ---- 左侧 ---- */
.cl-sidebar {
  width: 190px; background: #fff; border-right: 1px solid #dde3ea;
  padding: 14px 10px; flex-shrink: 0; display: flex; flex-direction: column; gap: 6px; overflow-y: auto;
  h3 { font-size: 16px; font-weight: 700; text-align: center; color: #1a2744; padding: 0 6px 10px; letter-spacing: 2px; }
}
.btn-container {
  text-align: left; padding: 14px 12px; border: 1px solid #d4dce5; border-radius: 8px;
  background: #fff; cursor: pointer; font-size: 16px; font-weight: 600; color: #33475b; transition: all 0.15s;
  &:hover { border-color: #1a6fd4; background: #f0f5ff; }
  &.active { border-color: #1a6fd4; background: #f0f5ff; color: #1a6fd4; }
}
.cl-btn-reset {
  margin-top: 14px; padding: 12px; border: 1px dashed #b8c4d0; border-radius: 8px;
  background: #fff; cursor: pointer; font-size: 15px; font-weight: 600; color: #5a6b7f;
  &:hover { border-color: #ff6b35; color: #ff6b35; }
}

/* ---- 中间 ---- */
.cl-viewport { flex: 1; position: relative; min-width: 0; }
.cl-loading {
  position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
  background: #f7f8fa; z-index: 10; font-size: 14px; color: #5a6b7f;
}
.stat-bar { position: absolute; bottom: 12px; left: 12px; right: 190px; display: flex; gap: 8px; flex-wrap: wrap; pointer-events: none; }
.stat-chip {
  background: rgba(255, 255, 255, 0.93); border: 1px solid #d4dce5; border-radius: 6px;
  padding: 6px 14px; font-size: 15px; color: #33475b; box-shadow: 0 1px 4px rgba(20, 40, 80, 0.08);
  b { color: #111; }
  &.over { background: #fff0e8; border-color: #ff6b35; color: #c2490f; b { color: #d9500f; } }
}
.cl-btn-view {
  position: absolute; bottom: 12px; right: 12px; padding: 10px 22px;
  border: 1px solid #1a6fd4; border-radius: 8px; background: rgba(255, 255, 255, 0.95);
  cursor: pointer; font-size: 16px; font-weight: 600; color: #1a6fd4; box-shadow: 0 1px 4px rgba(20, 40, 80, 0.08);
  &:hover { background: #f0f5ff; }
}

/* ---- 待摆放 ---- */
.cl-stage {
  width: 152px; background: #fbfcfe; border-left: 1px solid #dde3ea; flex-shrink: 0;
  display: flex; flex-direction: column; overflow: hidden;
  h3 { font-size: 16px; font-weight: 700; text-align: center; color: #1a2744; padding: 12px 8px 8px; letter-spacing: 2px; b { color: #1a6fd4; } }
}
.cl-stageList { flex: 1; overflow-y: auto; padding: 4px 6px; display: flex; flex-direction: column; gap: 6px; }
.stage-chip {
  display: flex; flex-direction: column; align-items: center; gap: 5px;
  border: 1px solid #d4dce5; border-radius: 8px;
  background: #fff; padding: 9px 6px 7px; cursor: grab;
  &:hover { border-color: #1a6fd4; background: #f0f5ff; }
  &:active { cursor: grabbing; }
  &.armed { border-color: #1a6fd4; background: #f0f5ff; box-shadow: 0 0 0 2px rgba(26, 111, 212, 0.22); }
}
.cl-viewport canvas { touch-action: none; -webkit-touch-callout: none; }
.sc-cube { flex-shrink: 0; line-height: 0; svg { width: 56px; height: auto; } }
.sc-name { max-width: 100%; font-weight: 600; font-size: 12px; color: #1a2744; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sc-dim { max-width: 100%; color: #8896a5; font-size: 10px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-align: center; }
.cl-stageEmpty { font-size: 11px; color: #b8c4d0; text-align: center; padding: 20px 4px; line-height: 1.9; }
.cl-stageEmpty span { display: block; }
.hint-mobile { display: none; }

/* ---- 右侧 ---- */
.cl-panel {
  width: 490px; background: #fff; border-left: 1px solid #dde3ea; flex-shrink: 0;
  display: flex; flex-direction: column; overflow: hidden;
  h3 { font-size: 16px; font-weight: 700; text-align: center; color: #1a2744; padding: 12px 14px 8px; letter-spacing: 2px; }
}
/* 桌面：三个 form-row 透传（display:contents）成一行，视觉等同旧版单行表单 */
.form-area { display: flex; align-items: center; gap: 5px; padding: 0 14px; margin-bottom: 8px; }
.form-row { display: contents; }
.f-name { flex: 1; min-width: 90px; }
.dim-input { width: 52px; text-align: center; flex-shrink: 0; }
.f-qty { width: 44px !important; }
.f-kg { width: 56px !important; text-align: center; }
.dim-sep { color: #8896a5; font-size: 12px; flex-shrink: 0; }
.form-row input {
  padding: 6px 6px; border: 1px solid #d4dce5; border-radius: 6px; font-size: 13px; outline: none;
  &:focus { border-color: #1a6fd4; }
}
input[type='number'] { -moz-appearance: textfield; appearance: textfield; }
input[type='number']::-webkit-outer-spin-button,
input[type='number']::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
.cl-btn-add {
  display: block; width: calc(100% - 28px); margin: 0 14px 4px; padding: 8px;
  border: none; border-radius: 8px; background: #1a6fd4; color: #fff; font-size: 14px; font-weight: 600; cursor: pointer;
  &:hover { background: #1558b0; }
}
.presets-box { padding: 10px 14px 0; }
.ptitle { font-size: 11px; color: #8896a5; margin-bottom: 4px; }
.presets { display: flex; flex-wrap: wrap; gap: 5px; }
.preset {
  padding: 3px 10px; border: 1px solid #d4dce5; border-radius: 12px; background: #f7fafd;
  font-size: 12px; color: #33475b; cursor: pointer;
  &:hover { border-color: #1a6fd4; color: #1a6fd4; background: #f0f5ff; }
}
.cargo-title { margin-top: 10px; padding-bottom: 6px; border-bottom: 1px solid #ececec; margin-left: 14px; margin-right: 14px; }
.cargoList { flex: 1; overflow-y: auto; padding: 6px 14px; }
.cargo-row {
  display: flex; align-items: center; gap: 8px; padding: 7px 8px; border-radius: 8px; border: 1px solid transparent;
  &:hover { background: #f0f5fb; border-color: #d4e2f7; }
  &.selected { background: #f0f5ff; border-color: #1a6fd4; }
}
.cargo-color { width: 14px; height: 14px; border-radius: 4px; flex-shrink: 0; border: 1px solid rgba(0, 0, 0, 0.15); }
.cargo-info { flex: 1; min-width: 0; font-size: 12px; color: #33475b; }
.cname { font-weight: 600; color: #1a2744; font-size: 13px; }
.cdim { color: #8896a5; font-size: 11px; margin-top: 1px; }
.btn-copy, .btn-del {
  border: 1px solid #d4dce5; background: #fff; border-radius: 5px; padding: 2px 8px;
  font-size: 11px; cursor: pointer; color: #5a6b7f; flex-shrink: 0;
}
.btn-copy:hover { border-color: #1a6fd4; color: #1a6fd4; }
.btn-del:hover { border-color: #ff6b35; color: #ff6b35; }
.panel-actions { padding: 10px 14px; border-top: 1px solid #ececec; display: flex; gap: 8px; }
.cl-btn-copyall {
  flex: 1; padding: 8px; border: 1px solid #1a6fd4; border-radius: 8px; background: #f0f5ff;
  color: #1a6fd4; font-size: 13px; font-weight: 600; cursor: pointer;
  &:hover { background: #d9e8ff; }
}
.cl-btn-clear {
  padding: 8px 14px; border: 1px dashed #b8c4d0; border-radius: 8px; background: #fff;
  color: #8896a5; font-size: 13px; cursor: pointer;
  &:hover { border-color: #ff6b35; color: #ff6b35; }
}

/* ---- 悬浮层 ---- */
.cl-tooltip {
  position: fixed; z-index: 30; background: rgba(20, 35, 60, 0.92); color: #fff;
  padding: 7px 11px; border-radius: 8px; font-size: 12px; line-height: 1.6;
  pointer-events: none; max-width: 280px; white-space: nowrap;
}
@supports (height: 100dvh) {
  @media (max-width: 900px) {
    .cl-viewport { height: 52dvh; min-height: 320px; max-height: 60dvh; }
  }
}
.cl-modal-mask {
  position: fixed; inset: 0; background: rgba(15, 25, 40, 0.45); z-index: 40;
  display: flex; align-items: center; justify-content: center;
}
.cl-modal {
  background: #fff; border-radius: 12px; padding: 22px 26px; width: 360px; box-shadow: 0 12px 40px rgba(10, 25, 50, 0.25);
  p { font-size: 14px; color: #1a2744; line-height: 1.7; margin: 0 0 18px; }
}
.cl-modal-btns { display: flex; gap: 10px; justify-content: flex-end; }
.btn-confirm {
  padding: 7px 22px; border: none; border-radius: 8px; background: #ff6b35; color: #fff; font-size: 13px; cursor: pointer;
  &:hover { background: #e5561f; }
}
.btn-cancel {
  padding: 7px 22px; border: 1px solid #d4dce5; border-radius: 8px; background: #fff; color: #33475b; font-size: 13px; cursor: pointer;
  &:hover { background: #f7f8fa; }
}
.cl-toast {
  position: fixed; top: 92px; left: 50%; transform: translateX(-50%) translateY(-12px);
  background: rgba(20, 35, 60, 0.92); color: #fff; padding: 9px 20px; border-radius: 8px;
  font-size: 13px; z-index: 1500; transition: transform 0.25s, opacity 0.25s, visibility 0.25s;
  opacity: 0; visibility: hidden;
  &.show { transform: translateX(-50%) translateY(0); opacity: 1; visibility: visible; }
}

@media (max-width: 900px) {
  .cl-hero { padding: 20px 0 12px; padding-top: calc(20px + 64px); }

  /* ---- 手机：竖向单列，页面整体纵向滚 ---- */
  .cl-scroll { overflow-x: hidden; }
  .container-loading-view { padding-bottom: 0; }
  .cl-app {
    display: flex; flex-direction: column;
    height: auto; min-height: 0; min-width: 0;
    border-top: none;
  }
  .cl-spacer { display: none; }

  /* 货柜类型：横滑胶囊条 */
  .cl-sidebar {
    width: 100%; box-sizing: border-box; flex-direction: row;
    overflow-x: auto; overflow-y: hidden; -webkit-overflow-scrolling: touch;
    gap: 8px; padding: 10px 12px; border-right: none; border-bottom: 1px solid #dde3ea;
    h3 { display: none; }
  }
  .btn-container {
    flex-shrink: 0; white-space: nowrap; padding: 9px 14px; font-size: 14px;
    border-radius: 20px; text-align: center;
  }
  .cl-btn-reset { margin: 0; flex-shrink: 0; padding: 9px 14px; font-size: 14px; border-radius: 20px; }

  /* 3D 画布：主视觉区 */
  .cl-viewport { flex: none; height: 52vh; min-height: 320px; max-height: 60vh; width: 100%; }
  .cl-loading { font-size: 13px; }
  .stat-bar { right: 8px; left: 8px; bottom: 54px; gap: 5px; }
  .stat-chip { padding: 4px 9px; font-size: 12px; border-radius: 5px; }
  .cl-btn-view { bottom: 8px; right: 8px; padding: 7px 14px; font-size: 13px; }

  /* 待摆放：横滑一行 */
  .cl-stage {
    width: 100%; box-sizing: border-box; border-left: none; border-bottom: 1px solid #dde3ea;
    order: 3;
  }
  .cl-stageList {
    flex-direction: row; overflow-x: auto; overflow-y: hidden; -webkit-overflow-scrolling: touch;
    padding: 6px 10px; gap: 8px;
  }
  .stage-chip { flex-shrink: 0; min-width: 92px; padding: 8px 6px 6px; -webkit-touch-callout: none; }
  .cl-stage h3 { text-align: left; padding: 10px 12px 6px; letter-spacing: 1px; font-size: 14px; }
  .cl-stageEmpty { white-space: nowrap; padding: 14px 12px; }
  .hint-desktop { display: none; }
  .hint-mobile { display: block; }

  /* 表单 + 已装清单 */
  .cl-panel {
    width: 100%; box-sizing: border-box; border-left: none; order: 4;
  }
  .cl-panel h3 { font-size: 15px; }
  .form-area { display: block; padding: 0; margin: 0; }
  .form-row { display: flex; flex-wrap: wrap; padding: 0 12px; margin-bottom: 8px; }
  .form-row-name .f-name { min-width: 0; width: 100%; }
  .f-name { flex: 1 1 100%; }
  .form-row-dims { justify-content: flex-start; }
  .dim-input { width: 0; flex: 1 1 26%; min-width: 64px; }
  .form-row-qty { justify-content: flex-start; }
  .form-row-qty .f-qty { flex: 1 1 20%; min-width: 56px; }
  .form-row-qty .f-kg { width: 0; flex: 1 1 28%; min-width: 70px; }
  .form-row input { padding: 9px 8px; font-size: 15px; }  // ≥15px：iOS 不自动放大输入框
  .cl-btn-add { width: calc(100% - 24px); margin: 0 12px 6px; padding: 11px; font-size: 15px; }
  .presets-box { padding: 8px 12px 0; }
  .cargo-title { margin-top: 8px; margin-left: 12px; margin-right: 12px; }
  .cargoList { padding: 6px 12px; }
  .panel-actions { padding: 10px 12px 16px; }

  /* 弹窗 / toast 适配 */
  .cl-modal { width: min(88vw, 360px); padding: 18px 18px; }
  .cl-toast { top: 70px; font-size: 12px; padding: 8px 14px; max-width: 86vw; white-space: normal; }
  .cl-tooltip { display: none; }
}
</style>
