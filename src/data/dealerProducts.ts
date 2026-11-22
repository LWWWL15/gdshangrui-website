// 经销商报价单页数据（/cn/v2026 等独立页面，与官网 products.ts 完全隔离）
// 此页面仅经销商可见，不进 sitemap、noindex。
// images 字段为白底图路径，待主人提供后填入。

export interface DealerSeries {
  id: string
  nameCn: string
  nameMic: string
  nameVn: string
  nameRu: string
  models: DealerModel[]
}

export interface DealerModel {
  id: string
  model: string            // 型号
  nameCn: string
  nameMic: string
  nameVn?: string
  nameRu?: string
  image: string            // 白底图（空 = 待提供）
  specs: { labelCn: string; labelMic: string; value: string }[]
}

// 系列按主推顺序排列：热压 → 冷压 → 多片锯 → 拼板 → 升降平台 → 门框组合 → 零件 → 其他
export const dealerSeries: DealerSeries[] = [
  {
    id: 'hot-press',
    nameCn: '热压机',
    nameMic: 'Hot Press',
    nameVn: 'Máy ép nóng',
    nameRu: 'Горячий пресс',
    models: [],
  },
  {
    id: 'cold-press',
    nameCn: '冷压机',
    nameMic: 'Cold Press',
    nameVn: 'Máy ép lạnh',
    nameRu: 'Холодный пресс',
    models: [],
  },
  {
    id: 'multi-blade-saw',
    nameCn: '多片锯',
    nameMic: 'Multi-Blade Saw',
    nameVn: 'Cưa đa phiến',
    nameRu: 'Многопильный станок',
    models: [],
  },
  {
    id: 'splicing-machine',
    nameCn: '拼板机',
    nameMic: 'Splicing Machine',
    nameVn: 'Máy ghép ván',
    nameRu: 'Станок для сращивания',
    models: [],
  },
  {
    id: 'lifting-platform',
    nameCn: '升降平台',
    nameMic: 'Lifting Platform',
    nameVn: 'Bàn nâng',
    nameRu: 'Подъёмная платформа',
    models: [],
  },
  {
    id: 'door-frame-machine',
    nameCn: '门框组合机',
    nameMic: 'Door Frame Machine',
    nameVn: 'Máy ghép khung cửa',
    nameRu: 'Станок для рам дверей',
    models: [],
  },
  {
    id: 'parts',
    nameCn: '零件',
    nameMic: 'Spare Parts',
    nameVn: 'Phụ tùng',
    nameRu: 'Запчасти',
    models: [],
  },
  {
    id: 'other',
    nameCn: '其他',
    nameMic: 'Others',
    nameVn: 'Khác',
    nameRu: 'Другое',
    models: [],
  },
]
