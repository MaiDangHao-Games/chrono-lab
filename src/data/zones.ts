export type ZoneId = 'mechanics' | 'optics' | 'quantum';

export interface LevelSummary {
  id: string;
  zoneId: ZoneId;
  code: string;
  name: string;
  stemFocus: string;
  maxClones: number;
  maxPhysicsShifts: number;
  parTimeSec: number;
  bestTimeSec: number | null;
  starsEarned: number;
}

export interface ZoneSummary {
  id: ZoneId;
  order: number;
  era: string;
  name: string;
  ribbonClass: 'ribbon-wood' | 'ribbon-optics' | 'ribbon-quantum';
  accent: string;
  description: string;
  levels: LevelSummary[];
}

export const ZONES: ZoneSummary[] = [
  {
    id: 'mechanics',
    order: 1,
    era: 'Vùng 1 · Cơ Học Cổ Đại',
    name: 'Xưởng Cơ Học Archimedes',
    ribbonClass: 'ribbon-wood',
    accent: '#f59e0b',
    description: 'Trọng lực g, Ma sát μ, Khối lượng & Cân bằng lực.',
    levels: [
      {
        id: 'm-1',
        zoneId: 'mechanics',
        code: '1-1',
        name: 'Cân Thủy Lực 100kg',
        stemFocus: 'm = 50 + 50kg & Bản sao 10s',
        maxClones: 2,
        maxPhysicsShifts: 2,
        parTimeSec: 45,
        bestTimeSec: null,
        starsEarned: 0,
      },
      {
        id: 'm-2',
        zoneId: 'mechanics',
        code: '1-2',
        name: 'Bước Nhảy Mặt Trăng',
        stemFocus: 'Trọng lực g = 1.6 m/s²',
        maxClones: 2,
        maxPhysicsShifts: 3,
        parTimeSec: 55,
        bestTimeSec: null,
        starsEarned: 0,
      },
      {
        id: 'm-3',
        zoneId: 'mechanics',
        code: '1-3',
        name: 'Đường Trượt Băng',
        stemFocus: 'Ma sát thấp μ = 0.05',
        maxClones: 3,
        maxPhysicsShifts: 3,
        parTimeSec: 60,
        bestTimeSec: null,
        starsEarned: 0,
      },
      {
        id: 'm-4',
        zoneId: 'mechanics',
        code: '1-4',
        name: 'Đối Trọng 130kg',
        stemFocus: 'Tổng khối lượng 50 + 30 + 50kg',
        maxClones: 3,
        maxPhysicsShifts: 3,
        parTimeSec: 65,
        bestTimeSec: null,
        starsEarned: 0,
      },
      {
        id: 'm-5',
        zoneId: 'mechanics',
        code: '1-5',
        name: 'Quán Tính & Vực Sâu',
        stemFocus: 'Kết hợp g = 1.6 & μ = 0.05',
        maxClones: 3,
        maxPhysicsShifts: 4,
        parTimeSec: 70,
        bestTimeSec: null,
        starsEarned: 0,
      },
    ],
  },
  {
    id: 'optics',
    order: 2,
    era: 'Vùng 2 · Quang Học Phục Hưng',
    name: 'Đỉnh Cao Quang Học',
    ribbonClass: 'ribbon-optics',
    accent: '#0ea5e9',
    description: 'Định luật truyền thẳng & phản xạ ánh sáng i = i′.',
    levels: [
      {
        id: 'o-1',
        zoneId: 'optics',
        code: '2-1',
        name: 'Góc Phản Xạ 45°',
        stemFocus: 'Định luật i = i′ (45°)',
        maxClones: 2,
        maxPhysicsShifts: 3,
        parTimeSec: 50,
        bestTimeSec: null,
        starsEarned: 0,
      },
      {
        id: 'o-2',
        zoneId: 'optics',
        code: '2-2',
        name: 'Lá Chắn Bóng Đen',
        stemFocus: 'Truyền thẳng ánh sáng',
        maxClones: 3,
        maxPhysicsShifts: 3,
        parTimeSec: 60,
        bestTimeSec: null,
        starsEarned: 0,
      },
      {
        id: 'o-3',
        zoneId: 'optics',
        code: '2-3',
        name: 'Kính Tiềm Vọng',
        stemFocus: 'Phản xạ kép qua 2 gương 45°',
        maxClones: 3,
        maxPhysicsShifts: 4,
        parTimeSec: 70,
        bestTimeSec: null,
        starsEarned: 0,
      },
      {
        id: 'o-4',
        zoneId: 'optics',
        code: '2-4',
        name: 'Góc Lệch 30° / 60°',
        stemFocus: 'Góc nghiêng 30° → tia lệch 60°',
        maxClones: 3,
        maxPhysicsShifts: 3,
        parTimeSec: 60,
        bestTimeSec: null,
        starsEarned: 0,
      },
      {
        id: 'o-5',
        zoneId: 'optics',
        code: '2-5',
        name: 'Quang Học Song Hành',
        stemFocus: 'Gương mở cửa + Bản sao chắn bẫy',
        maxClones: 3,
        maxPhysicsShifts: 4,
        parTimeSec: 75,
        bestTimeSec: null,
        starsEarned: 0,
      },
    ],
  },
  {
    id: 'quantum',
    order: 3,
    era: 'Vùng 3 · Lượng Tử & Toán Học',
    name: 'Tháp Lượng Tử',
    ribbonClass: 'ribbon-quantum',
    accent: '#a855f7',
    description: 'Đảo trọng lực âm & Toán quy luật (Fibonacci, Nguyên tố, Lũy thừa).',
    levels: [
      {
        id: 'q-1',
        zoneId: 'quantum',
        code: '3-1',
        name: 'Trần Nhà Trọng Lực Âm',
        stemFocus: 'Vector trọng lực g = -9.8 m/s²',
        maxClones: 3,
        maxPhysicsShifts: 4,
        parTimeSec: 65,
        bestTimeSec: null,
        starsEarned: 0,
      },
      {
        id: 'q-2',
        zoneId: 'quantum',
        code: '3-2',
        name: 'Mật Mã Fibonacci',
        stemFocus: 'Dãy 1 → 2 → 3 → 5',
        maxClones: 3,
        maxPhysicsShifts: 4,
        parTimeSec: 70,
        bestTimeSec: null,
        starsEarned: 0,
      },
      {
        id: 'q-3',
        zoneId: 'quantum',
        code: '3-3',
        name: 'Bệ Đá Số Nguyên Tố',
        stemFocus: 'Chọn 2 → 3 → 5 → 7 (tránh hợp số)',
        maxClones: 3,
        maxPhysicsShifts: 4,
        parTimeSec: 75,
        bestTimeSec: null,
        starsEarned: 0,
      },
      {
        id: 'q-4',
        zoneId: 'quantum',
        code: '3-4',
        name: 'Lũy Thừa Cơ Số 2',
        stemFocus: 'Cấp số nhân 2 → 4 → 8 → 16 & g < 0',
        maxClones: 3,
        maxPhysicsShifts: 4,
        parTimeSec: 80,
        bestTimeSec: null,
        starsEarned: 0,
      },
      {
        id: 'q-5',
        zoneId: 'quantum',
        code: '3-5',
        name: 'Lõi Thời Gian Tối Thượng',
        stemFocus: 'Tổng hợp Cơ học + Quang học + Toán',
        maxClones: 4,
        maxPhysicsShifts: 5,
        parTimeSec: 95,
        bestTimeSec: null,
        starsEarned: 0,
      },
    ],
  },
];

export function findLevelById(levelId: string): { zone: ZoneSummary; level: LevelSummary } {
  for (const zone of ZONES) {
    const found = zone.levels.find((lvl) => lvl.id === levelId);
    if (found) return { zone, level: found };
  }
  return { zone: ZONES[0], level: ZONES[0].levels[0] };
}
