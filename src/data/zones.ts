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
    description:
      'Tháp gỗ bánh răng, thác nước chạy guồng quay — đẩy hộp 30kg/50kg lên cân thủy lực, bật trọng lực Mặt Trăng và nhân bản 10 giây!',
    levels: [
      {
        id: 'm-1',
        zoneId: 'mechanics',
        code: '1-1',
        name: 'Khởi Động Cân Thủy Lực',
        stemFocus: 'Khối lượng 50kg & Time-Clone 10s',
        maxClones: 2,
        maxPhysicsShifts: 2,
        parTimeSec: 45,
        bestTimeSec: 34.2,
        starsEarned: 3,
      },
      {
        id: 'm-2',
        zoneId: 'mechanics',
        code: '1-2',
        name: 'Bước Nhảy Mặt Trăng',
        stemFocus: 'Trọng lực g = 1.6 m/s² & Bục cao',
        maxClones: 2,
        maxPhysicsShifts: 3,
        parTimeSec: 55,
        bestTimeSec: 49.8,
        starsEarned: 2,
      },
      {
        id: 'm-3',
        zoneId: 'mechanics',
        code: '1-3',
        name: 'Đường Trượt Băng Ma Sát',
        stemFocus: 'Ma sát μ = 0.05 & Hộp trượt xa',
        maxClones: 3,
        maxPhysicsShifts: 3,
        parTimeSec: 60,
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
    description:
      'Đài quan sát đá trắng dưới bầu trời sao lung linh — xoay gương 30°/45°/60° dẫn tia laser rực sáng theo định luật i = i′.',
    levels: [
      {
        id: 'o-1',
        zoneId: 'optics',
        code: '2-1',
        name: 'Góc Phản Xạ Đầu Tiên',
        stemFocus: 'Định luật i = i′ & Gương 45°',
        maxClones: 2,
        maxPhysicsShifts: 3,
        parTimeSec: 55,
        bestTimeSec: null,
        starsEarned: 0,
      },
      {
        id: 'o-2',
        zoneId: 'optics',
        code: '2-2',
        name: 'Lá Chắn Hologram',
        stemFocus: 'Bản sao 10s chắn tia laser bẫy',
        maxClones: 3,
        maxPhysicsShifts: 3,
        parTimeSec: 65,
        bestTimeSec: null,
        starsEarned: 0,
      },
      {
        id: 'o-3',
        zoneId: 'optics',
        code: '2-3',
        name: 'Mê Cung Lăng Kính',
        stemFocus: 'Chuỗi gương 30°/60° & Cảm biến kép',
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
    era: 'Vùng 3 · Lượng Tử Tương Lai',
    name: 'Tháp Lượng Tử',
    ribbonClass: 'ribbon-quantum',
    accent: '#a855f7',
    description:
      'Phòng thí nghiệm pha lê với ống năng lượng bong bóng — đảo trọng lực -9.8 m/s², giải mật mã Fibonacci và mở Lõi Thời Gian!',
    levels: [
      {
        id: 'q-1',
        zoneId: 'quantum',
        code: '3-1',
        name: 'Trần Nhà Trọng Lực Âm',
        stemFocus: 'Đảo trọng lực g = -9.8 m/s²',
        maxClones: 3,
        maxPhysicsShifts: 4,
        parTimeSec: 70,
        bestTimeSec: null,
        starsEarned: 0,
      },
      {
        id: 'q-2',
        zoneId: 'quantum',
        code: '3-2',
        name: 'Bệ Đá Dãy Fibonacci',
        stemFocus: 'Toán quy luật & Bản sao đồng bộ',
        maxClones: 3,
        maxPhysicsShifts: 4,
        parTimeSec: 80,
        bestTimeSec: null,
        starsEarned: 0,
      },
      {
        id: 'q-3',
        zoneId: 'quantum',
        code: '3-3',
        name: 'Lõi Thời Gian Tối Thượng',
        stemFocus: 'Tổng hợp Cơ học + Quang học + Lượng tử',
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
