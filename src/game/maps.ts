import {
  CampaignSector,
  FactionId,
  MapTerrain,
  NodeBlueprint,
  NodeKind,
  SkirmishConfig,
} from './types';
import {
  buildArchipelagoTerrain,
  buildPlanetTerrain,
  buildSeaTerrain,
  buildSeededRiverTerrain,
  buildSpaceTerrain,
  buildUrbanTerrain,
  generateConquestSectors,
  generateExtraCampaignSectors,
  generateExtraRiverSectors,
  generateExtraWorldSectors,
  generateTacticalTerrainZones,
} from './mapGenerator';

export const WORLD_WIDTH = 1200;
export const WORLD_HEIGHT = 680;

export const CAMPAIGN_SECTORS: CampaignSector[] = [
  {
    id: 'sector-01',
    index: 1,
    category: 'campaign',
    nameEn: 'Border Crossing',
    nameVi: 'Cửa Khẩu Biên Giới',
    subtitleEn: 'Seize the central houses before the red flank advances.',
    subtitleVi: 'Chiếm các căn cứ trung tâm trước khi quân Đỏ tiến công.',
    difficulty: 'easy',
    parTimeSec: 42,
    factionsCount: 2,
    nodes: [
      { x: 190, y: 340, owner: 'player', units: 26, kind: 'outpost' },
      { x: 1010, y: 340, owner: 'crimson', units: 22, kind: 'outpost' },
      { x: 400, y: 205, owner: 'neutral', units: 8, kind: 'outpost' },
      { x: 400, y: 475, owner: 'neutral', units: 8, kind: 'outpost' },
      { x: 600, y: 340, owner: 'neutral', units: 14, kind: 'forge' },
      { x: 800, y: 205, owner: 'neutral', units: 10, kind: 'outpost' },
      { x: 800, y: 475, owner: 'neutral', units: 10, kind: 'outpost' },
    ],
  },
  {
    id: 'sector-02',
    index: 2,
    category: 'campaign',
    nameEn: 'Twin Forges',
    nameVi: 'Song Xưởng Thép',
    subtitleEn: 'Control the upper and lower forges to overwhelm enemy production.',
    subtitleVi: 'Kiểm soát hai xưởng quân bắc-nam để áp đảo tốc độ sinh quân.',
    difficulty: 'easy',
    parTimeSec: 52,
    factionsCount: 2,
    nodes: [
      { x: 165, y: 240, owner: 'player', units: 24, kind: 'outpost' },
      { x: 165, y: 440, owner: 'player', units: 16, kind: 'outpost' },
      { x: 1035, y: 240, owner: 'crimson', units: 22, kind: 'outpost' },
      { x: 1035, y: 440, owner: 'crimson', units: 16, kind: 'outpost' },
      { x: 410, y: 340, owner: 'neutral', units: 10, kind: 'outpost' },
      { x: 790, y: 340, owner: 'neutral', units: 10, kind: 'outpost' },
      { x: 600, y: 165, owner: 'neutral', units: 16, kind: 'forge' },
      { x: 600, y: 515, owner: 'neutral', units: 16, kind: 'forge' },
      { x: 600, y: 340, owner: 'neutral', units: 18, kind: 'spire' },
    ],
  },
  {
    id: 'sector-03',
    index: 3,
    category: 'campaign',
    nameEn: 'Iron Citadel',
    nameVi: 'Pháo Đài Sắt',
    subtitleEn: 'Break the central armored citadel or starve it from the flanks.',
    subtitleVi: 'Đánh chiếm pháo đài trung tâm hoặc bao vây từ hai cánh.',
    difficulty: 'normal',
    parTimeSec: 60,
    factionsCount: 2,
    nodes: [
      { x: 170, y: 340, owner: 'player', units: 28, kind: 'outpost' },
      { x: 1030, y: 340, owner: 'crimson', units: 28, kind: 'outpost' },
      { x: 600, y: 340, owner: 'neutral', units: 26, kind: 'citadel' },
      { x: 380, y: 175, owner: 'neutral', units: 10, kind: 'spire' },
      { x: 380, y: 505, owner: 'neutral', units: 10, kind: 'outpost' },
      { x: 820, y: 175, owner: 'neutral', units: 10, kind: 'outpost' },
      { x: 820, y: 505, owner: 'neutral', units: 10, kind: 'spire' },
      { x: 600, y: 135, owner: 'neutral', units: 15, kind: 'forge' },
      { x: 600, y: 545, owner: 'neutral', units: 15, kind: 'forge' },
      { x: 350, y: 340, owner: 'neutral', units: 8, kind: 'outpost' },
      { x: 850, y: 340, owner: 'neutral', units: 8, kind: 'outpost' },
    ],
  },
  {
    id: 'sector-04',
    index: 4,
    category: 'campaign',
    nameEn: 'Three-Front Valley',
    nameVi: 'Thung Lũng Tam Hùng',
    subtitleEn: 'Three factions collide. Let Crimson and Amber bleed before striking.',
    subtitleVi: 'Ba phe giao tranh. Chờ Đỏ và Vàng hao tổn rồi tung đòn quyết định.',
    difficulty: 'normal',
    parTimeSec: 70,
    factionsCount: 3,
    nodes: [
      { x: 185, y: 505, owner: 'player', units: 28, kind: 'outpost' },
      { x: 1015, y: 505, owner: 'crimson', units: 28, kind: 'outpost' },
      { x: 600, y: 125, owner: 'amber', units: 28, kind: 'outpost' },
      { x: 600, y: 365, owner: 'neutral', units: 22, kind: 'artillery' },
      { x: 390, y: 310, owner: 'neutral', units: 12, kind: 'forge' },
      { x: 810, y: 310, owner: 'neutral', units: 12, kind: 'forge' },
      { x: 600, y: 540, owner: 'neutral', units: 14, kind: 'forge' },
      { x: 240, y: 290, owner: 'neutral', units: 9, kind: 'outpost' },
      { x: 960, y: 290, owner: 'neutral', units: 9, kind: 'outpost' },
      { x: 420, y: 165, owner: 'neutral', units: 10, kind: 'spire' },
      { x: 780, y: 165, owner: 'neutral', units: 10, kind: 'spire' },
      { x: 410, y: 515, owner: 'neutral', units: 9, kind: 'outpost' },
      { x: 790, y: 515, owner: 'neutral', units: 9, kind: 'outpost' },
    ],
  },
  {
    id: 'sector-05',
    index: 5,
    category: 'campaign',
    nameEn: 'Spire Corridor',
    nameVi: 'Hành Lang Tốc Chiến',
    subtitleEn: 'High-velocity relay spires let you strike deep behind enemy lines.',
    subtitleVi: 'Các trạm tốc độ giúp thọc sâu chớp nhoáng vào hậu phương địch.',
    difficulty: 'normal',
    parTimeSec: 58,
    factionsCount: 2,
    nodes: [
      { x: 150, y: 190, owner: 'player', units: 26, kind: 'spire' },
      { x: 150, y: 490, owner: 'player', units: 20, kind: 'outpost' },
      { x: 1050, y: 190, owner: 'crimson', units: 20, kind: 'outpost' },
      { x: 1050, y: 490, owner: 'crimson', units: 28, kind: 'spire' },
      { x: 375, y: 225, owner: 'neutral', units: 11, kind: 'spire' },
      { x: 375, y: 455, owner: 'neutral', units: 12, kind: 'forge' },
      { x: 600, y: 165, owner: 'neutral', units: 15, kind: 'outpost' },
      { x: 600, y: 340, owner: 'neutral', units: 20, kind: 'spire' },
      { x: 600, y: 515, owner: 'neutral', units: 15, kind: 'outpost' },
      { x: 825, y: 225, owner: 'neutral', units: 12, kind: 'forge' },
      { x: 825, y: 455, owner: 'neutral', units: 11, kind: 'spire' },
    ],
  },
  {
    id: 'sector-06',
    index: 6,
    category: 'campaign',
    nameEn: 'Crossroads Siege',
    nameVi: 'Ngã Tư Vây Hãm',
    subtitleEn: 'Twin fortresses guard the central intersection across three rivals.',
    subtitleVi: 'Hai pháo đài chắn giữ giao lộ giữa cuộc chiến ba phe.',
    difficulty: 'hard',
    parTimeSec: 78,
    factionsCount: 3,
    nodes: [
      { x: 160, y: 340, owner: 'player', units: 30, kind: 'outpost' },
      { x: 960, y: 165, owner: 'crimson', units: 30, kind: 'outpost' },
      { x: 960, y: 515, owner: 'amber', units: 30, kind: 'outpost' },
      { x: 460, y: 265, owner: 'neutral', units: 20, kind: 'artillery' },
      { x: 460, y: 415, owner: 'neutral', units: 20, kind: 'citadel' },
      { x: 295, y: 175, owner: 'neutral', units: 10, kind: 'forge' },
      { x: 295, y: 505, owner: 'neutral', units: 10, kind: 'forge' },
      { x: 685, y: 340, owner: 'neutral', units: 24, kind: 'artillery' },
      { x: 685, y: 150, owner: 'neutral', units: 12, kind: 'spire' },
      { x: 685, y: 530, owner: 'neutral', units: 12, kind: 'spire' },
      { x: 880, y: 340, owner: 'neutral', units: 15, kind: 'outpost' },
      { x: 1045, y: 340, owner: 'neutral', units: 16, kind: 'citadel' },
      { x: 310, y: 340, owner: 'neutral', units: 9, kind: 'outpost' },
    ],
  },
  {
    id: 'sector-07',
    index: 7,
    category: 'campaign',
    nameEn: 'Quad Sector',
    nameVi: 'Tứ Phương Đại Chiến',
    subtitleEn: 'Four commanders vie for the central citadel ring.',
    subtitleVi: 'Bốn thế lực cùng tranh đoạt vòng pháo đài trung tâm.',
    difficulty: 'hard',
    parTimeSec: 88,
    factionsCount: 4,
    nodes: [
      { x: 165, y: 145, owner: 'player', units: 30, kind: 'outpost' },
      { x: 1035, y: 145, owner: 'crimson', units: 30, kind: 'outpost' },
      { x: 165, y: 535, owner: 'amber', units: 30, kind: 'outpost' },
      { x: 1035, y: 535, owner: 'emerald', units: 30, kind: 'outpost' },
      { x: 380, y: 185, owner: 'neutral', units: 10, kind: 'outpost' },
      { x: 820, y: 185, owner: 'neutral', units: 10, kind: 'outpost' },
      { x: 380, y: 495, owner: 'neutral', units: 10, kind: 'outpost' },
      { x: 820, y: 495, owner: 'neutral', units: 10, kind: 'outpost' },
      { x: 215, y: 340, owner: 'neutral', units: 14, kind: 'forge' },
      { x: 985, y: 340, owner: 'neutral', units: 14, kind: 'forge' },
      { x: 600, y: 150, owner: 'neutral', units: 14, kind: 'spire' },
      { x: 600, y: 530, owner: 'neutral', units: 14, kind: 'spire' },
      { x: 475, y: 340, owner: 'neutral', units: 18, kind: 'outpost' },
      { x: 725, y: 340, owner: 'neutral', units: 18, kind: 'outpost' },
      { x: 600, y: 340, owner: 'neutral', units: 30, kind: 'citadel' },
    ],
  },
  {
    id: 'sector-08',
    index: 8,
    category: 'campaign',
    nameEn: 'Shattered Bridge',
    nameVi: 'Cầu Gãy Chiến Tuyến',
    subtitleEn: 'A fortified red wall holds the east river bank. Cross the twin bridges.',
    subtitleVi: 'Phòng tuyến Đỏ giữ chặt bờ đông con sông. Vượt hai cây cầu để xuyên thủng.',
    difficulty: 'hard',
    parTimeSec: 74,
    factionsCount: 2,
    terrain: {
      theme: 'river',
      rivers: [
        {
          width: 68,
          points: [
            { x: 690, y: -30 },
            { x: 650, y: 180 },
            { x: 675, y: 340 },
            { x: 645, y: 510 },
            { x: 680, y: 710 },
          ],
        },
      ],
      bridges: [
        { x1: 600, y1: 215, x2: 720, y2: 215, width: 32 },
        { x1: 600, y1: 465, x2: 720, y2: 465, width: 32 },
      ],
    },
    nodes: [
      { x: 145, y: 200, owner: 'player', units: 28, kind: 'outpost' },
      { x: 145, y: 480, owner: 'player', units: 28, kind: 'outpost' },
      { x: 1055, y: 185, owner: 'crimson', units: 30, kind: 'forge' },
      { x: 1055, y: 340, owner: 'crimson', units: 34, kind: 'citadel' },
      { x: 1055, y: 495, owner: 'crimson', units: 30, kind: 'forge' },
      { x: 340, y: 340, owner: 'neutral', units: 12, kind: 'forge' },
      { x: 350, y: 155, owner: 'neutral', units: 11, kind: 'outpost' },
      { x: 350, y: 525, owner: 'neutral', units: 11, kind: 'outpost' },
      { x: 545, y: 215, owner: 'neutral', units: 16, kind: 'artillery' },
      { x: 545, y: 465, owner: 'neutral', units: 16, kind: 'citadel' },
      { x: 805, y: 215, owner: 'neutral', units: 18, kind: 'spire' },
      { x: 805, y: 465, owner: 'neutral', units: 18, kind: 'artillery' },
      { x: 895, y: 340, owner: 'neutral', units: 16, kind: 'outpost' },
    ],
  },
  {
    id: 'sector-09',
    index: 9,
    category: 'campaign',
    nameEn: 'Obsidian Ring',
    nameVi: 'Vòng Cung Hắc Diện',
    subtitleEn: 'Ringed forges orbit a massive Level-2 Citadel at the center.',
    subtitleVi: 'Vòng xưởng quân bao quanh đại pháo đài cấp 2 ở tâm bản đồ.',
    difficulty: 'hard',
    parTimeSec: 84,
    factionsCount: 3,
    nodes: [
      { x: 170, y: 340, owner: 'player', units: 32, kind: 'outpost' },
      { x: 960, y: 155, owner: 'crimson', units: 34, kind: 'outpost' },
      { x: 960, y: 525, owner: 'emerald', units: 34, kind: 'outpost' },
      { x: 600, y: 340, owner: 'neutral', units: 38, kind: 'citadel', level: 2 },
      { x: 600, y: 145, owner: 'neutral', units: 15, kind: 'forge' },
      { x: 600, y: 535, owner: 'neutral', units: 15, kind: 'forge' },
      { x: 400, y: 215, owner: 'neutral', units: 13, kind: 'spire' },
      { x: 400, y: 465, owner: 'neutral', units: 13, kind: 'spire' },
      { x: 800, y: 215, owner: 'neutral', units: 13, kind: 'outpost' },
      { x: 800, y: 465, owner: 'neutral', units: 13, kind: 'outpost' },
      { x: 250, y: 165, owner: 'neutral', units: 10, kind: 'outpost' },
      { x: 250, y: 515, owner: 'neutral', units: 10, kind: 'outpost' },
      { x: 995, y: 340, owner: 'neutral', units: 18, kind: 'forge' },
      { x: 375, y: 340, owner: 'neutral', units: 12, kind: 'outpost' },
      { x: 825, y: 340, owner: 'neutral', units: 12, kind: 'outpost' },
    ],
  },
  {
    id: 'sector-10',
    index: 10,
    category: 'campaign',
    nameEn: 'Blitzkrieg Grid',
    nameVi: 'Lưới Tốc Chiến',
    subtitleEn: 'High-speed spires and forges trigger relentless four-way blitzes.',
    subtitleVi: 'Mạng lưới trạm tốc độ và xưởng quân tạo thế trận chớp nhoáng 4 phe.',
    difficulty: 'grandmaster',
    parTimeSec: 90,
    factionsCount: 4,
    nodes: [
      { x: 165, y: 160, owner: 'player', units: 34, kind: 'spire' },
      { x: 1035, y: 160, owner: 'crimson', units: 34, kind: 'spire' },
      { x: 165, y: 520, owner: 'amber', units: 34, kind: 'spire' },
      { x: 1035, y: 520, owner: 'emerald', units: 34, kind: 'spire' },
      { x: 380, y: 160, owner: 'neutral', units: 12, kind: 'forge' },
      { x: 600, y: 160, owner: 'neutral', units: 16, kind: 'outpost' },
      { x: 820, y: 160, owner: 'neutral', units: 12, kind: 'forge' },
      { x: 165, y: 340, owner: 'neutral', units: 14, kind: 'outpost' },
      { x: 380, y: 340, owner: 'neutral', units: 18, kind: 'spire' },
      { x: 600, y: 340, owner: 'neutral', units: 28, kind: 'forge', level: 2 },
      { x: 820, y: 340, owner: 'neutral', units: 18, kind: 'spire' },
      { x: 1035, y: 340, owner: 'neutral', units: 14, kind: 'outpost' },
      { x: 380, y: 520, owner: 'neutral', units: 12, kind: 'forge' },
      { x: 600, y: 520, owner: 'neutral', units: 16, kind: 'outpost' },
      { x: 820, y: 520, owner: 'neutral', units: 12, kind: 'forge' },
    ],
  },
  {
    id: 'sector-11',
    index: 11,
    category: 'campaign',
    nameEn: 'Grand Bastion',
    nameVi: 'Đại Thành Lũy',
    subtitleEn: 'Outnumbered at the start. Chain-attack flanks and upgrade your home citadels.',
    subtitleVi: 'Khởi đầu bất lợi. Tấn công liên hoàn hai cánh và nâng cấp pháo đài chủ lực.',
    difficulty: 'grandmaster',
    parTimeSec: 96,
    factionsCount: 3,
    nodes: [
      { x: 165, y: 340, owner: 'player', units: 38, kind: 'citadel' },
      { x: 315, y: 205, owner: 'player', units: 16, kind: 'outpost' },
      { x: 1030, y: 170, owner: 'crimson', units: 36, kind: 'citadel' },
      { x: 880, y: 265, owner: 'crimson', units: 20, kind: 'forge' },
      { x: 1030, y: 510, owner: 'amber', units: 36, kind: 'citadel' },
      { x: 880, y: 415, owner: 'amber', units: 20, kind: 'forge' },
      { x: 315, y: 475, owner: 'neutral', units: 10, kind: 'forge' },
      { x: 510, y: 145, owner: 'neutral', units: 14, kind: 'spire' },
      { x: 510, y: 340, owner: 'neutral', units: 24, kind: 'citadel' },
      { x: 510, y: 535, owner: 'neutral', units: 14, kind: 'spire' },
      { x: 700, y: 165, owner: 'neutral', units: 16, kind: 'outpost' },
      { x: 700, y: 340, owner: 'neutral', units: 26, kind: 'forge', level: 2 },
      { x: 700, y: 515, owner: 'neutral', units: 16, kind: 'outpost' },
      { x: 1045, y: 340, owner: 'neutral', units: 22, kind: 'spire' },
      { x: 345, y: 340, owner: 'neutral', units: 12, kind: 'outpost' },
    ],
  },
  {
    id: 'sector-12',
    index: 12,
    category: 'campaign',
    nameEn: 'Apex Command',
    nameVi: 'Tổng Hành Dinh Tối Thượng',
    subtitleEn: 'The ultimate four-faction Point War finale. Claim the crown.',
    subtitleVi: 'Trận quyết chiến cuối cùng giữa 4 đại quân đoàn. Khẳng định ngôi vương.',
    difficulty: 'grandmaster',
    parTimeSec: 112,
    factionsCount: 4,
    nodes: [
      { x: 145, y: 150, owner: 'player', units: 36, kind: 'citadel' },
      { x: 280, y: 240, owner: 'player', units: 18, kind: 'spire' },
      { x: 1055, y: 150, owner: 'crimson', units: 38, kind: 'citadel' },
      { x: 920, y: 240, owner: 'crimson', units: 20, kind: 'forge' },
      { x: 145, y: 530, owner: 'amber', units: 38, kind: 'citadel' },
      { x: 280, y: 440, owner: 'amber', units: 20, kind: 'forge' },
      { x: 1055, y: 530, owner: 'emerald', units: 38, kind: 'citadel' },
      { x: 920, y: 440, owner: 'emerald', units: 20, kind: 'spire' },
      { x: 600, y: 340, owner: 'neutral', units: 42, kind: 'citadel', level: 2 },
      { x: 455, y: 340, owner: 'neutral', units: 18, kind: 'forge' },
      { x: 745, y: 340, owner: 'neutral', units: 18, kind: 'forge' },
      { x: 600, y: 170, owner: 'neutral', units: 20, kind: 'forge' },
      { x: 600, y: 510, owner: 'neutral', units: 20, kind: 'forge' },
      { x: 430, y: 145, owner: 'neutral', units: 13, kind: 'outpost' },
      { x: 770, y: 145, owner: 'neutral', units: 13, kind: 'outpost' },
      { x: 430, y: 535, owner: 'neutral', units: 13, kind: 'outpost' },
      { x: 770, y: 535, owner: 'neutral', units: 13, kind: 'outpost' },
      { x: 155, y: 340, owner: 'neutral', units: 16, kind: 'spire' },
      { x: 1045, y: 340, owner: 'neutral', units: 16, kind: 'spire' },
    ],
  },
  {
    id: 'sector-13',
    index: 13,
    category: 'campaign',
    nameEn: 'Artillery Triangle',
    nameVi: 'Tam Giác Pháo Binh',
    subtitleEn: 'Three interlocking artillery batteries dominate the center. Claim two to crush the map.',
    subtitleVi: 'Ba pháo đài tầm xa tạo thế chân vạc giữa bản đồ. Chiếm được hai điểm sẽ khống chế cục diện.',
    difficulty: 'hard',
    parTimeSec: 74,
    factionsCount: 3,
    nodes: [
      { x: 165, y: 525, owner: 'player', units: 34, kind: 'citadel' },
      { x: 1035, y: 525, owner: 'crimson', units: 34, kind: 'citadel' },
      { x: 600, y: 110, owner: 'amber', units: 34, kind: 'citadel' },
      { x: 600, y: 260, owner: 'neutral', units: 17, kind: 'artillery' },
      { x: 465, y: 425, owner: 'neutral', units: 17, kind: 'artillery' },
      { x: 735, y: 425, owner: 'neutral', units: 17, kind: 'artillery' },
      { x: 320, y: 315, owner: 'neutral', units: 12, kind: 'forge' },
      { x: 880, y: 315, owner: 'neutral', units: 12, kind: 'forge' },
      { x: 600, y: 545, owner: 'neutral', units: 14, kind: 'forge' },
      { x: 375, y: 175, owner: 'neutral', units: 10, kind: 'spire' },
      { x: 825, y: 175, owner: 'neutral', units: 10, kind: 'spire' },
      { x: 600, y: 365, owner: 'neutral', units: 26, kind: 'citadel', level: 2 },
    ],
  },
  {
    id: 'sector-14',
    index: 14,
    category: 'campaign',
    nameEn: 'Crescent Siege',
    nameVi: 'Vòng Cung Đổ Bộ',
    subtitleEn: 'Break through a curved defensive arc lined with citadels and long-range cannons.',
    subtitleVi: 'Chọc thủng phòng tuyến hình vòng cung gồm các pháo đài bọc thép và pháo tầm xa.',
    difficulty: 'hard',
    parTimeSec: 78,
    factionsCount: 3,
    nodes: [
      { x: 145, y: 340, owner: 'player', units: 36, kind: 'citadel' },
      { x: 240, y: 205, owner: 'player', units: 16, kind: 'spire' },
      { x: 240, y: 475, owner: 'player', units: 16, kind: 'forge' },
      { x: 960, y: 155, owner: 'crimson', units: 34, kind: 'citadel' },
      { x: 1035, y: 340, owner: 'crimson', units: 24, kind: 'artillery' },
      { x: 960, y: 525, owner: 'amber', units: 36, kind: 'citadel' },
      { x: 790, y: 555, owner: 'amber', units: 18, kind: 'forge' },
      { x: 465, y: 135, owner: 'neutral', units: 13, kind: 'outpost' },
      { x: 540, y: 265, owner: 'neutral', units: 18, kind: 'citadel' },
      { x: 540, y: 415, owner: 'neutral', units: 18, kind: 'citadel' },
      { x: 465, y: 545, owner: 'neutral', units: 13, kind: 'outpost' },
      { x: 705, y: 215, owner: 'neutral', units: 16, kind: 'artillery' },
      { x: 705, y: 465, owner: 'neutral', units: 16, kind: 'artillery' },
      { x: 770, y: 340, owner: 'neutral', units: 22, kind: 'forge' },
    ],
  },
  {
    id: 'sector-15',
    index: 15,
    category: 'campaign',
    nameEn: 'Iron Chessboard',
    nameVi: 'Bàn Cờ Thiết Giáp',
    subtitleEn: 'A 4x4 tactical grid where every row alternates forges, spires, and cannons.',
    subtitleVi: 'Bàn cờ chiến thuật 16 ô đan xen xưởng quân, trạm tốc độ và pháo tầm xa.',
    difficulty: 'grandmaster',
    parTimeSec: 92,
    factionsCount: 4,
    nodes: [
      { x: 210, y: 135, owner: 'player', units: 34, kind: 'citadel' },
      { x: 470, y: 135, owner: 'neutral', units: 12, kind: 'spire' },
      { x: 730, y: 135, owner: 'neutral', units: 12, kind: 'forge' },
      { x: 990, y: 135, owner: 'crimson', units: 34, kind: 'citadel' },
      { x: 210, y: 272, owner: 'neutral', units: 12, kind: 'forge' },
      { x: 470, y: 272, owner: 'neutral', units: 18, kind: 'artillery' },
      { x: 730, y: 272, owner: 'neutral', units: 18, kind: 'artillery' },
      { x: 990, y: 272, owner: 'neutral', units: 12, kind: 'spire' },
      { x: 210, y: 408, owner: 'neutral', units: 12, kind: 'spire' },
      { x: 470, y: 408, owner: 'neutral', units: 18, kind: 'artillery' },
      { x: 730, y: 408, owner: 'neutral', units: 18, kind: 'artillery' },
      { x: 990, y: 408, owner: 'neutral', units: 12, kind: 'forge' },
      { x: 210, y: 545, owner: 'amber', units: 34, kind: 'citadel' },
      { x: 470, y: 545, owner: 'neutral', units: 12, kind: 'forge' },
      { x: 730, y: 545, owner: 'neutral', units: 12, kind: 'spire' },
      { x: 990, y: 545, owner: 'emerald', units: 34, kind: 'citadel' },
    ],
  },
  {
    id: 'sector-16',
    index: 16,
    category: 'campaign',
    nameEn: 'Imperial Endgame',
    nameVi: 'Đại Chiến Đế Chế',
    subtitleEn: 'Four superpower coalitions collide across 18 fortified nodes around the Grand Citadel.',
    subtitleVi: 'Bốn đế chế quyết chiến trên 18 căn cứ bao quanh Hoàng Thành cấp 3 ở trung tâm.',
    difficulty: 'grandmaster',
    parTimeSec: 105,
    factionsCount: 4,
    nodes: [
      { x: 135, y: 135, owner: 'player', units: 42, kind: 'citadel', level: 2 },
      { x: 275, y: 190, owner: 'player', units: 20, kind: 'forge' },
      { x: 1065, y: 135, owner: 'crimson', units: 42, kind: 'citadel', level: 2 },
      { x: 925, y: 190, owner: 'crimson', units: 20, kind: 'forge' },
      { x: 135, y: 545, owner: 'amber', units: 42, kind: 'citadel', level: 2 },
      { x: 275, y: 490, owner: 'amber', units: 20, kind: 'spire' },
      { x: 1065, y: 545, owner: 'emerald', units: 42, kind: 'citadel', level: 2 },
      { x: 925, y: 490, owner: 'emerald', units: 20, kind: 'spire' },
      { x: 600, y: 340, owner: 'neutral', units: 52, kind: 'citadel', level: 3 },
      { x: 450, y: 265, owner: 'neutral', units: 20, kind: 'artillery' },
      { x: 750, y: 265, owner: 'neutral', units: 20, kind: 'artillery' },
      { x: 450, y: 415, owner: 'neutral', units: 20, kind: 'artillery' },
      { x: 750, y: 415, owner: 'neutral', units: 20, kind: 'artillery' },
      { x: 600, y: 120, owner: 'neutral', units: 18, kind: 'forge' },
      { x: 600, y: 560, owner: 'neutral', units: 18, kind: 'forge' },
      { x: 165, y: 340, owner: 'neutral', units: 16, kind: 'outpost' },
      { x: 1035, y: 340, owner: 'neutral', units: 16, kind: 'outpost' },
      { x: 600, y: 220, owner: 'neutral', units: 15, kind: 'spire' },
    ],
  },
  {
    id: 'sector-17',
    index: 17,
    category: 'campaign',
    nameEn: 'Crescent Shrine',
    nameVi: 'Nguyệt Các Tranh Hùng',
    subtitleEn: 'Battle for Moon Sanctuaries (Crescent troops) and Shock Arsenals (Triangle raiders).',
    subtitleVi: 'Tranh đoạt Nguyệt Các (quân Bán Nguyệt) và Trại Đột Kích (quân Tam Giác) ở hai cánh.',
    difficulty: 'hard',
    parTimeSec: 78,
    factionsCount: 3,
    nodes: [
      { x: 165, y: 515, owner: 'player', units: 36, kind: 'sanctuary' },
      { x: 1035, y: 515, owner: 'crimson', units: 36, kind: 'bastion' },
      { x: 600, y: 120, owner: 'amber', units: 36, kind: 'arsenal' },
      { x: 600, y: 345, owner: 'neutral', units: 28, kind: 'sanctuary', level: 2 },
      { x: 375, y: 270, owner: 'neutral', units: 14, kind: 'arsenal' },
      { x: 825, y: 270, owner: 'neutral', units: 14, kind: 'arsenal' },
      { x: 380, y: 495, owner: 'neutral', units: 16, kind: 'bastion' },
      { x: 820, y: 495, owner: 'neutral', units: 16, kind: 'bastion' },
      { x: 600, y: 545, owner: 'neutral', units: 14, kind: 'forge' },
      { x: 215, y: 210, owner: 'neutral', units: 12, kind: 'spire' },
      { x: 985, y: 210, owner: 'neutral', units: 12, kind: 'spire' },
    ],
  },
  {
    id: 'sector-18',
    index: 18,
    category: 'campaign',
    nameEn: 'Diamond Bastion Line',
    nameVi: 'Phòng Tuyến Lũy Thép',
    subtitleEn: 'Heavy Diamond Bastions anchor a dual-wing siege supported by Artillery batteries.',
    subtitleVi: 'Lũy Thép (quân Hình Thoi) án ngữ tuyến giữa cùng pháo đài và Trại Đột Kích.',
    difficulty: 'hard',
    parTimeSec: 84,
    factionsCount: 3,
    nodes: [
      { x: 145, y: 340, owner: 'player', units: 38, kind: 'bastion' },
      { x: 1055, y: 205, owner: 'crimson', units: 36, kind: 'bastion' },
      { x: 1055, y: 475, owner: 'amber', units: 36, kind: 'arsenal' },
      { x: 420, y: 165, owner: 'neutral', units: 16, kind: 'sanctuary' },
      { x: 420, y: 515, owner: 'neutral', units: 16, kind: 'sanctuary' },
      { x: 600, y: 340, owner: 'neutral', units: 30, kind: 'bastion', level: 2 },
      { x: 600, y: 145, owner: 'neutral', units: 18, kind: 'artillery' },
      { x: 600, y: 535, owner: 'neutral', units: 18, kind: 'artillery' },
      { x: 805, y: 245, owner: 'neutral', units: 14, kind: 'arsenal' },
      { x: 805, y: 435, owner: 'neutral', units: 14, kind: 'forge' },
      { x: 295, y: 340, owner: 'neutral', units: 13, kind: 'spire' },
    ],
  },
  {
    id: 'sector-19',
    index: 19,
    category: 'campaign',
    nameEn: 'Fourfold Geometry',
    nameVi: 'Tứ Trận Hình Học',
    subtitleEn: 'Four commanders deploy Circle, Triangle, Diamond, and Crescent legions simultaneously.',
    subtitleVi: 'Bốn thế lực xuất quân Tròn, Tam Giác, Hình Thoi và Bán Nguyệt giao tranh khốc liệt.',
    difficulty: 'grandmaster',
    parTimeSec: 94,
    factionsCount: 4,
    nodes: [
      { x: 155, y: 145, owner: 'player', units: 38, kind: 'sanctuary' },
      { x: 1045, y: 145, owner: 'crimson', units: 38, kind: 'bastion' },
      { x: 155, y: 535, owner: 'amber', units: 38, kind: 'arsenal' },
      { x: 1045, y: 535, owner: 'emerald', units: 38, kind: 'forge' },
      { x: 400, y: 185, owner: 'neutral', units: 14, kind: 'arsenal' },
      { x: 800, y: 185, owner: 'neutral', units: 14, kind: 'sanctuary' },
      { x: 400, y: 495, owner: 'neutral', units: 14, kind: 'bastion' },
      { x: 800, y: 495, owner: 'neutral', units: 14, kind: 'spire' },
      { x: 600, y: 340, owner: 'neutral', units: 40, kind: 'citadel', level: 2 },
      { x: 250, y: 340, owner: 'neutral', units: 17, kind: 'artillery' },
      { x: 950, y: 340, owner: 'neutral', units: 17, kind: 'artillery' },
      { x: 600, y: 125, owner: 'neutral', units: 16, kind: 'bastion' },
      { x: 600, y: 555, owner: 'neutral', units: 16, kind: 'sanctuary' },
    ],
  },
  {
    id: 'sector-20',
    index: 20,
    category: 'campaign',
    nameEn: 'Apex Sovereign',
    nameVi: 'Đỉnh Cao Bá Chủ',
    subtitleEn: 'The ultimate 18-node grand theater featuring every fortress class and elite unit shape.',
    subtitleVi: 'Chiến trường tối thượng 18 cứ điểm hội tụ đủ mọi loại nhà và binh chủng hình học.',
    difficulty: 'grandmaster',
    parTimeSec: 110,
    factionsCount: 4,
    nodes: [
      { x: 140, y: 140, owner: 'player', units: 44, kind: 'bastion', level: 2 },
      { x: 285, y: 175, owner: 'player', units: 20, kind: 'sanctuary' },
      { x: 1060, y: 140, owner: 'crimson', units: 44, kind: 'bastion', level: 2 },
      { x: 915, y: 175, owner: 'crimson', units: 20, kind: 'arsenal' },
      { x: 140, y: 540, owner: 'amber', units: 44, kind: 'sanctuary', level: 2 },
      { x: 285, y: 505, owner: 'amber', units: 20, kind: 'arsenal' },
      { x: 1060, y: 540, owner: 'emerald', units: 44, kind: 'citadel', level: 2 },
      { x: 915, y: 505, owner: 'emerald', units: 20, kind: 'sanctuary' },
      { x: 600, y: 340, owner: 'neutral', units: 54, kind: 'bastion', level: 3 },
      { x: 435, y: 270, owner: 'neutral', units: 22, kind: 'artillery' },
      { x: 765, y: 270, owner: 'neutral', units: 22, kind: 'artillery' },
      { x: 435, y: 410, owner: 'neutral', units: 22, kind: 'artillery' },
      { x: 765, y: 410, owner: 'neutral', units: 22, kind: 'artillery' },
      { x: 600, y: 120, owner: 'neutral', units: 20, kind: 'arsenal' },
      { x: 600, y: 560, owner: 'neutral', units: 20, kind: 'sanctuary' },
      { x: 165, y: 340, owner: 'neutral', units: 16, kind: 'forge' },
      { x: 1035, y: 340, owner: 'neutral', units: 16, kind: 'forge' },
    ],
  },
  ...generateExtraCampaignSectors(),
];

// ==================== SPECIAL RIVER & BRIDGE MAPS ====================
export const RIVER_SECTORS: CampaignSector[] = [
  {
    id: 'river-01',
    index: 1,
    category: 'river',
    nameEn: 'Twin Rivers',
    nameVi: 'Song Giang Chiến Tuyến',
    subtitleEn: 'Two parallel rivers carve a rich middle island. Control the 4 bridges.',
    subtitleVi: 'Hai con sông lớn chia cắt đảo trung tâm trù phú. Làm chủ 4 cây cầu huyết mạch.',
    difficulty: 'normal',
    parTimeSec: 65,
    factionsCount: 2,
    terrain: {
      theme: 'river',
      rivers: [
        {
          width: 62,
          points: [
            { x: 420, y: -30 },
            { x: 390, y: 170 },
            { x: 435, y: 340 },
            { x: 395, y: 510 },
            { x: 430, y: 710 },
          ],
        },
        {
          width: 62,
          points: [
            { x: 780, y: -30 },
            { x: 810, y: 170 },
            { x: 765, y: 340 },
            { x: 805, y: 510 },
            { x: 770, y: 710 },
          ],
        },
      ],
      bridges: [
        { x1: 350, y1: 195, x2: 455, y2: 195, width: 34 },
        { x1: 350, y1: 485, x2: 455, y2: 485, width: 34 },
        { x1: 745, y1: 195, x2: 850, y2: 195, width: 34 },
        { x1: 745, y1: 485, x2: 850, y2: 485, width: 34 },
      ],
    },
    nodes: [
      { x: 160, y: 340, owner: 'player', units: 30, kind: 'outpost' },
      { x: 280, y: 195, owner: 'neutral', units: 9, kind: 'outpost' },
      { x: 280, y: 485, owner: 'neutral', units: 9, kind: 'spire' },
      { x: 600, y: 195, owner: 'neutral', units: 16, kind: 'forge' },
      { x: 600, y: 340, owner: 'neutral', units: 24, kind: 'citadel' },
      { x: 600, y: 485, owner: 'neutral', units: 16, kind: 'forge' },
      { x: 920, y: 195, owner: 'neutral', units: 9, kind: 'spire' },
      { x: 920, y: 485, owner: 'neutral', units: 9, kind: 'outpost' },
      { x: 1040, y: 340, owner: 'crimson', units: 30, kind: 'outpost' },
    ],
  },
  {
    id: 'river-02',
    index: 2,
    category: 'river',
    nameEn: 'Mekong River Delta',
    nameVi: 'Đồng Bằng Châu Thổ',
    subtitleEn: 'Three river branches divide three commanders around a central delta forge.',
    subtitleVi: 'Ngã ba sông chia cắt ba quân đoàn quanh cù lao trung tâm.',
    difficulty: 'normal',
    parTimeSec: 76,
    factionsCount: 3,
    terrain: {
      theme: 'river',
      rivers: [
        {
          width: 60,
          points: [
            { x: 600, y: 340 },
            { x: 560, y: 200 },
            { x: 460, y: 110 },
            { x: 350, y: -30 },
          ],
        },
        {
          width: 60,
          points: [
            { x: 600, y: 340 },
            { x: 650, y: 205 },
            { x: 760, y: 115 },
            { x: 870, y: -30 },
          ],
        },
        {
          width: 66,
          points: [
            { x: 600, y: 340 },
            { x: 615, y: 485 },
            { x: 585, y: 710 },
          ],
        },
      ],
      bridges: [
        { x1: 425, y1: 185, x2: 530, y2: 145, width: 32 },
        { x1: 675, y1: 145, x2: 785, y2: 185, width: 32 },
        { x1: 550, y1: 490, x2: 670, y2: 490, width: 34 },
      ],
    },
    nodes: [
      { x: 195, y: 495, owner: 'player', units: 30, kind: 'outpost' },
      { x: 1005, y: 495, owner: 'crimson', units: 30, kind: 'outpost' },
      { x: 600, y: 120, owner: 'amber', units: 30, kind: 'citadel' },
      { x: 365, y: 215, owner: 'neutral', units: 12, kind: 'forge' },
      { x: 835, y: 215, owner: 'neutral', units: 12, kind: 'forge' },
      { x: 255, y: 325, owner: 'neutral', units: 10, kind: 'spire' },
      { x: 945, y: 325, owner: 'neutral', units: 10, kind: 'spire' },
      { x: 455, y: 490, owner: 'neutral', units: 14, kind: 'outpost' },
      { x: 745, y: 490, owner: 'neutral', units: 14, kind: 'outpost' },
      { x: 600, y: 250, owner: 'neutral', units: 16, kind: 'artillery' },
      { x: 430, y: 350, owner: 'neutral', units: 13, kind: 'outpost' },
      { x: 770, y: 350, owner: 'neutral', units: 13, kind: 'outpost' },
    ],
  },
  {
    id: 'river-03',
    index: 3,
    category: 'river',
    nameEn: 'Canyon Rapid',
    nameVi: 'Hẻm Núi Dòng Xoáy',
    subtitleEn: 'A roaring diagonal river splits the valley. Fight over the Grand Center Bridge.',
    subtitleVi: 'Dòng sông xiết chéo thung lũng. Tranh đoạt Đại Cầu trung tâm để tổng công.',
    difficulty: 'hard',
    parTimeSec: 72,
    factionsCount: 2,
    terrain: {
      theme: 'river',
      rivers: [
        {
          width: 78,
          points: [
            { x: 900, y: -30 },
            { x: 760, y: 165 },
            { x: 600, y: 340 },
            { x: 435, y: 515 },
            { x: 290, y: 710 },
          ],
        },
      ],
      bridges: [
        { x1: 540, y1: 280, x2: 660, y2: 400, width: 42 },
        { x1: 710, y1: 115, x2: 815, y2: 215, width: 30 },
        { x1: 385, y1: 465, x2: 490, y2: 565, width: 30 },
      ],
    },
    nodes: [
      { x: 165, y: 170, owner: 'player', units: 32, kind: 'citadel' },
      { x: 265, y: 335, owner: 'player', units: 16, kind: 'outpost' },
      { x: 1035, y: 510, owner: 'crimson', units: 32, kind: 'citadel' },
      { x: 935, y: 345, owner: 'crimson', units: 16, kind: 'outpost' },
      { x: 455, y: 175, owner: 'neutral', units: 12, kind: 'forge' },
      { x: 650, y: 125, owner: 'neutral', units: 14, kind: 'spire' },
      { x: 490, y: 300, owner: 'neutral', units: 18, kind: 'artillery' },
      { x: 710, y: 380, owner: 'neutral', units: 18, kind: 'artillery' },
      { x: 745, y: 505, owner: 'neutral', units: 12, kind: 'forge' },
      { x: 550, y: 555, owner: 'neutral', units: 14, kind: 'spire' },
      { x: 180, y: 500, owner: 'neutral', units: 11, kind: 'forge' },
      { x: 1020, y: 180, owner: 'neutral', units: 11, kind: 'forge' },
    ],
  },
  {
    id: 'river-04',
    index: 4,
    category: 'river',
    nameEn: 'Moat Citadel',
    nameVi: 'Vòng Sông Pháo Đài',
    subtitleEn: 'A circular moat shields the Imperial Island. Four factions rush the 4 bridges.',
    subtitleVi: 'Hào nước tròn bảo vệ đảo Pháo Đài Hoàng Gia. Bốn phe tranh chiếm 4 cây cầu.',
    difficulty: 'grandmaster',
    parTimeSec: 94,
    factionsCount: 4,
    terrain: {
      theme: 'river',
      rivers: [
        {
          width: 58,
          points: [
            { x: 600, y: 138 },
            { x: 755, y: 175 },
            { x: 830, y: 340 },
            { x: 755, y: 505 },
            { x: 600, y: 542 },
            { x: 445, y: 505 },
            { x: 370, y: 340 },
            { x: 445, y: 175 },
            { x: 600, y: 138 },
          ],
        },
      ],
      bridges: [
        { x1: 600, y1: 100, x2: 600, y2: 185, width: 34 },
        { x1: 600, y1: 495, x2: 600, y2: 580, width: 34 },
        { x1: 325, y1: 340, x2: 418, y2: 340, width: 34 },
        { x1: 782, y1: 340, x2: 875, y2: 340, width: 34 },
      ],
    },
    nodes: [
      { x: 160, y: 140, owner: 'player', units: 32, kind: 'outpost' },
      { x: 1040, y: 140, owner: 'crimson', units: 32, kind: 'outpost' },
      { x: 160, y: 540, owner: 'amber', units: 32, kind: 'outpost' },
      { x: 1040, y: 540, owner: 'emerald', units: 32, kind: 'outpost' },
      { x: 275, y: 340, owner: 'neutral', units: 12, kind: 'spire' },
      { x: 925, y: 340, owner: 'neutral', units: 12, kind: 'spire' },
      { x: 600, y: 66, owner: 'neutral', units: 14, kind: 'forge' },
      { x: 600, y: 614, owner: 'neutral', units: 14, kind: 'forge' },
      { x: 482, y: 340, owner: 'neutral', units: 18, kind: 'forge' },
      { x: 718, y: 340, owner: 'neutral', units: 18, kind: 'forge' },
      { x: 600, y: 235, owner: 'neutral', units: 15, kind: 'artillery' },
      { x: 600, y: 445, owner: 'neutral', units: 15, kind: 'artillery' },
      { x: 600, y: 340, owner: 'neutral', units: 36, kind: 'citadel', level: 2 },
    ],
  },
  {
    id: 'river-05',
    index: 5,
    category: 'river',
    nameEn: 'Five Bridges Crossing',
    nameVi: 'Song Hà Ngũ Cầu',
    subtitleEn: 'Two sweeping S-curve rivers carve three fronts linked by five strategic timber bridges.',
    subtitleVi: 'Hai con sông uốn lượn chia ba chiến tuyến kết nối qua 5 cây cầu gỗ chiến lược.',
    difficulty: 'normal',
    parTimeSec: 76,
    factionsCount: 3,
    terrain: {
      theme: 'river',
      rivers: [
        {
          width: 56,
          points: [
            { x: 370, y: -30 },
            { x: 435, y: 170 },
            { x: 350, y: 340 },
            { x: 435, y: 510 },
            { x: 365, y: 710 },
          ],
        },
        {
          width: 56,
          points: [
            { x: 830, y: -30 },
            { x: 765, y: 170 },
            { x: 850, y: 340 },
            { x: 765, y: 510 },
            { x: 835, y: 710 },
          ],
        },
      ],
      bridges: [
        { x1: 375, y1: 155, x2: 475, y2: 155, width: 30 },
        { x1: 305, y1: 340, x2: 405, y2: 340, width: 32 },
        { x1: 375, y1: 525, x2: 475, y2: 525, width: 30 },
        { x1: 725, y1: 195, x2: 825, y2: 195, width: 30 },
        { x1: 725, y1: 485, x2: 825, y2: 485, width: 30 },
      ],
    },
    nodes: [
      { x: 160, y: 340, owner: 'player', units: 32, kind: 'citadel' },
      { x: 245, y: 155, owner: 'neutral', units: 10, kind: 'spire' },
      { x: 245, y: 525, owner: 'neutral', units: 10, kind: 'forge' },
      { x: 600, y: 130, owner: 'amber', units: 30, kind: 'citadel' },
      { x: 545, y: 340, owner: 'neutral', units: 18, kind: 'artillery' },
      { x: 655, y: 340, owner: 'neutral', units: 18, kind: 'forge' },
      { x: 600, y: 550, owner: 'neutral', units: 15, kind: 'artillery' },
      { x: 955, y: 195, owner: 'neutral', units: 11, kind: 'forge' },
      { x: 955, y: 485, owner: 'neutral', units: 11, kind: 'spire' },
      { x: 1045, y: 340, owner: 'crimson', units: 32, kind: 'citadel' },
    ],
  },
  {
    id: 'river-06',
    index: 6,
    category: 'river',
    nameEn: 'River Fortress Island',
    nameVi: 'Đảo Ngọc Giữa Dòng',
    subtitleEn: 'A massive river forks around a fortified island packed with artillery and forges.',
    subtitleVi: 'Dòng sông lớn tách nhánh ôm trọn hòn đảo pháo đài giàu xưởng quân và pháo tầm xa.',
    difficulty: 'hard',
    parTimeSec: 82,
    factionsCount: 2,
    terrain: {
      theme: 'river',
      rivers: [
        {
          width: 58,
          points: [
            { x: -30, y: 340 },
            { x: 210, y: 340 },
            { x: 390, y: 170 },
            { x: 600, y: 135 },
            { x: 810, y: 170 },
            { x: 990, y: 340 },
            { x: 1230, y: 340 },
          ],
        },
        {
          width: 58,
          points: [
            { x: 210, y: 340 },
            { x: 390, y: 510 },
            { x: 600, y: 545 },
            { x: 810, y: 510 },
            { x: 990, y: 340 },
          ],
        },
      ],
      bridges: [
        { x1: 600, y1: 95, x2: 600, y2: 185, width: 34 },
        { x1: 600, y1: 495, x2: 600, y2: 585, width: 34 },
        { x1: 345, y1: 190, x2: 430, y2: 265, width: 30 },
        { x1: 770, y1: 415, x2: 855, y2: 490, width: 30 },
      ],
    },
    nodes: [
      { x: 230, y: 135, owner: 'player', units: 34, kind: 'citadel' },
      { x: 430, y: 95, owner: 'player', units: 14, kind: 'outpost' },
      { x: 970, y: 545, owner: 'crimson', units: 34, kind: 'citadel' },
      { x: 770, y: 585, owner: 'crimson', units: 14, kind: 'outpost' },
      { x: 230, y: 545, owner: 'neutral', units: 13, kind: 'forge' },
      { x: 970, y: 135, owner: 'neutral', units: 13, kind: 'forge' },
      { x: 445, y: 340, owner: 'neutral', units: 17, kind: 'artillery' },
      { x: 600, y: 238, owner: 'neutral', units: 16, kind: 'forge' },
      { x: 600, y: 442, owner: 'neutral', units: 16, kind: 'forge' },
      { x: 755, y: 340, owner: 'neutral', units: 17, kind: 'artillery' },
      { x: 600, y: 340, owner: 'neutral', units: 28, kind: 'citadel' },
    ],
  },
  {
    id: 'river-07',
    index: 7,
    category: 'river',
    nameEn: 'Crescent Bend',
    nameVi: 'Khúc Sông Nguyệt Thực',
    subtitleEn: 'A sweeping horseshoe river encircles the eastern peninsula. Hold the neck or storm the bridges.',
    subtitleVi: 'Khúc sông móng ngựa ôm sát bán đảo phía Đông. Chốt cổ chai hoặc đánh úp qua cầu.',
    difficulty: 'hard',
    parTimeSec: 84,
    factionsCount: 3,
    terrain: {
      theme: 'river',
      rivers: [
        {
          width: 64,
          points: [
            { x: 1230, y: 125 },
            { x: 830, y: 125 },
            { x: 520, y: 165 },
            { x: 380, y: 340 },
            { x: 520, y: 515 },
            { x: 830, y: 555 },
            { x: 1230, y: 555 },
          ],
        },
      ],
      bridges: [
        { x1: 335, y1: 340, x2: 435, y2: 340, width: 36 },
        { x1: 685, y1: 95, x2: 685, y2: 195, width: 32 },
        { x1: 685, y1: 485, x2: 685, y2: 585, width: 32 },
      ],
    },
    nodes: [
      { x: 155, y: 340, owner: 'player', units: 34, kind: 'citadel' },
      { x: 245, y: 155, owner: 'neutral', units: 11, kind: 'forge' },
      { x: 245, y: 525, owner: 'neutral', units: 11, kind: 'spire' },
      { x: 960, y: 70, owner: 'amber', units: 30, kind: 'outpost' },
      { x: 960, y: 610, owner: 'neutral', units: 14, kind: 'forge' },
      { x: 535, y: 340, owner: 'neutral', units: 18, kind: 'artillery' },
      { x: 685, y: 245, owner: 'neutral', units: 15, kind: 'forge' },
      { x: 685, y: 435, owner: 'neutral', units: 15, kind: 'forge' },
      { x: 865, y: 265, owner: 'neutral', units: 14, kind: 'spire' },
      { x: 865, y: 415, owner: 'neutral', units: 14, kind: 'artillery' },
      { x: 1035, y: 340, owner: 'crimson', units: 36, kind: 'citadel' },
    ],
  },
  {
    id: 'river-08',
    index: 8,
    category: 'river',
    nameEn: 'Grand Crossroads River',
    nameVi: 'Ngã Tư Đại Giang',
    subtitleEn: 'Two giant intersecting rivers split four kingdoms around a single crossroads citadel.',
    subtitleVi: 'Hai đại giang cắt nhau hình chữ thập chia bốn vương quốc quanh pháo đài ngã tư.',
    difficulty: 'grandmaster',
    parTimeSec: 98,
    factionsCount: 4,
    terrain: {
      theme: 'river',
      rivers: [
        {
          width: 60,
          points: [
            { x: 600, y: -30 },
            { x: 600, y: 340 },
            { x: 600, y: 710 },
          ],
        },
        {
          width: 60,
          points: [
            { x: -30, y: 340 },
            { x: 600, y: 340 },
            { x: 1230, y: 340 },
          ],
        },
      ],
      bridges: [
        { x1: 552, y1: 175, x2: 648, y2: 175, width: 32 },
        { x1: 552, y1: 505, x2: 648, y2: 505, width: 32 },
        { x1: 310, y1: 292, x2: 310, y2: 388, width: 32 },
        { x1: 890, y1: 292, x2: 890, y2: 388, width: 32 },
      ],
    },
    nodes: [
      { x: 175, y: 145, owner: 'player', units: 34, kind: 'citadel' },
      { x: 350, y: 175, owner: 'neutral', units: 12, kind: 'forge' },
      { x: 1025, y: 145, owner: 'crimson', units: 34, kind: 'citadel' },
      { x: 850, y: 175, owner: 'neutral', units: 12, kind: 'forge' },
      { x: 175, y: 535, owner: 'amber', units: 34, kind: 'citadel' },
      { x: 350, y: 505, owner: 'neutral', units: 12, kind: 'spire' },
      { x: 1025, y: 535, owner: 'emerald', units: 34, kind: 'citadel' },
      { x: 850, y: 505, owner: 'neutral', units: 12, kind: 'spire' },
      { x: 465, y: 235, owner: 'neutral', units: 16, kind: 'artillery' },
      { x: 735, y: 235, owner: 'neutral', units: 16, kind: 'artillery' },
      { x: 465, y: 445, owner: 'neutral', units: 16, kind: 'artillery' },
      { x: 735, y: 445, owner: 'neutral', units: 16, kind: 'artillery' },
      { x: 600, y: 340, owner: 'neutral', units: 38, kind: 'citadel', level: 2 },
    ],
  },
  {
    id: 'river-09',
    index: 9,
    category: 'river',
    nameEn: 'Crescent Estuary',
    nameVi: 'Cửa Sông Bán Nguyệt',
    subtitleEn: 'A sweeping estuary guards central Moon Sanctuaries behind three timber crossings.',
    subtitleVi: 'Cửa sông uốn lượn bao bọc Nguyệt Các trung tâm qua 3 cây cầu chiến lược.',
    difficulty: 'normal',
    parTimeSec: 74,
    factionsCount: 2,
    terrain: {
      theme: 'river',
      rivers: [
        {
          width: 64,
          points: [
            { x: 495, y: -30 },
            { x: 395, y: 185 },
            { x: 445, y: 345 },
            { x: 725, y: 445 },
            { x: 785, y: 710 },
          ],
        },
      ],
      bridges: [
        { x1: 350, y1: 185, x2: 460, y2: 185, width: 34 },
        { x1: 425, y1: 345, x2: 535, y2: 345, width: 34 },
        { x1: 680, y1: 495, x2: 800, y2: 495, width: 34 },
      ],
    },
    nodes: [
      { x: 165, y: 185, owner: 'player', units: 32, kind: 'sanctuary' },
      { x: 205, y: 495, owner: 'player', units: 20, kind: 'arsenal' },
      { x: 1020, y: 185, owner: 'crimson', units: 34, kind: 'bastion' },
      { x: 990, y: 505, owner: 'crimson', units: 22, kind: 'forge' },
      { x: 615, y: 175, owner: 'neutral', units: 16, kind: 'sanctuary' },
      { x: 605, y: 345, owner: 'neutral', units: 22, kind: 'bastion' },
      { x: 525, y: 525, owner: 'neutral', units: 15, kind: 'arsenal' },
      { x: 810, y: 300, owner: 'neutral', units: 16, kind: 'artillery' },
      { x: 265, y: 345, owner: 'neutral', units: 12, kind: 'spire' },
    ],
  },
  {
    id: 'river-10',
    index: 10,
    category: 'river',
    nameEn: 'Serpent Isles',
    nameVi: 'Quần Đảo Bạch Long',
    subtitleEn: 'Twin winding channels isolate central Bastion Islands. Bridge control decides the war.',
    subtitleVi: 'Hai nhánh sông quanh co chia tách cụm đảo Lũy Thép trung tâm.',
    difficulty: 'hard',
    parTimeSec: 84,
    factionsCount: 3,
    terrain: {
      theme: 'river',
      rivers: [
        {
          width: 56,
          points: [
            { x: 355, y: -30 },
            { x: 430, y: 180 },
            { x: 330, y: 400 },
            { x: 410, y: 710 },
          ],
        },
        {
          width: 56,
          points: [
            { x: 845, y: -30 },
            { x: 770, y: 180 },
            { x: 870, y: 400 },
            { x: 790, y: 710 },
          ],
        },
      ],
      bridges: [
        { x1: 350, y1: 180, x2: 470, y2: 180, width: 34 },
        { x1: 305, y1: 480, x2: 425, y2: 480, width: 34 },
        { x1: 730, y1: 180, x2: 850, y2: 180, width: 34 },
        { x1: 775, y1: 480, x2: 895, y2: 480, width: 34 },
      ],
    },
    nodes: [
      { x: 165, y: 335, owner: 'player', units: 36, kind: 'sanctuary' },
      { x: 1035, y: 335, owner: 'crimson', units: 36, kind: 'bastion' },
      { x: 600, y: 115, owner: 'amber', units: 36, kind: 'arsenal' },
      { x: 600, y: 335, owner: 'neutral', units: 28, kind: 'bastion', level: 2 },
      { x: 600, y: 550, owner: 'neutral', units: 18, kind: 'artillery' },
      { x: 205, y: 145, owner: 'neutral', units: 12, kind: 'forge' },
      { x: 205, y: 525, owner: 'neutral', units: 12, kind: 'spire' },
      { x: 995, y: 145, owner: 'neutral', units: 12, kind: 'forge' },
      { x: 995, y: 525, owner: 'neutral', units: 12, kind: 'spire' },
    ],
  },
  {
    id: 'river-11',
    index: 11,
    category: 'river',
    nameEn: 'Iron Delta Bridges',
    nameVi: 'Châu Thổ Cầu Sắt',
    subtitleEn: 'A massive Y-shaped river delta separates three fortified banks with Shock Arsenals.',
    subtitleVi: 'Châu thổ chữ Y khổng lồ chia ba bờ chiến tuyến với Trại Đột Kích và Pháo tầm xa.',
    difficulty: 'hard',
    parTimeSec: 88,
    factionsCount: 3,
    terrain: {
      theme: 'river',
      rivers: [
        {
          width: 58,
          points: [
            { x: 600, y: -30 },
            { x: 600, y: 320 },
            { x: 320, y: 710 },
          ],
        },
        {
          width: 58,
          points: [
            { x: 600, y: 320 },
            { x: 880, y: 710 },
          ],
        },
      ],
      bridges: [
        { x1: 545, y1: 170, x2: 655, y2: 170, width: 34 },
        { x1: 395, y1: 495, x2: 505, y2: 495, width: 34 },
        { x1: 695, y1: 495, x2: 805, y2: 495, width: 34 },
      ],
    },
    nodes: [
      { x: 175, y: 185, owner: 'player', units: 36, kind: 'arsenal' },
      { x: 1025, y: 185, owner: 'crimson', units: 36, kind: 'bastion' },
      { x: 600, y: 555, owner: 'amber', units: 38, kind: 'sanctuary' },
      { x: 430, y: 205, owner: 'neutral', units: 15, kind: 'forge' },
      { x: 770, y: 205, owner: 'neutral', units: 15, kind: 'forge' },
      { x: 245, y: 455, owner: 'neutral', units: 15, kind: 'sanctuary' },
      { x: 955, y: 455, owner: 'neutral', units: 15, kind: 'arsenal' },
      { x: 600, y: 395, owner: 'neutral', units: 20, kind: 'artillery' },
      { x: 430, y: 375, owner: 'neutral', units: 13, kind: 'spire' },
      { x: 770, y: 375, owner: 'neutral', units: 13, kind: 'spire' },
    ],
  },
  {
    id: 'river-12',
    index: 12,
    category: 'river',
    nameEn: 'Four Seas Citadel',
    nameVi: 'Tứ Hải Thành Trì',
    subtitleEn: 'Four river moats guard a colossal central island. Four factions clash across 4 bridges.',
    subtitleVi: 'Bốn nhánh hào sông bao bọc đảo thành trung tâm. Tứ hùng tranh bá qua 4 cây cầu.',
    difficulty: 'grandmaster',
    parTimeSec: 104,
    factionsCount: 4,
    terrain: {
      theme: 'river',
      rivers: [
        {
          width: 54,
          points: [
            { x: -30, y: 215 },
            { x: 410, y: 215 },
            { x: 410, y: 465 },
            { x: -30, y: 465 },
          ],
        },
        {
          width: 54,
          points: [
            { x: 1230, y: 215 },
            { x: 790, y: 215 },
            { x: 790, y: 465 },
            { x: 1230, y: 465 },
          ],
        },
      ],
      bridges: [
        { x1: 355, y1: 340, x2: 465, y2: 340, width: 34 },
        { x1: 735, y1: 340, x2: 845, y2: 340, width: 34 },
        { x1: 235, y1: 165, x2: 235, y2: 265, width: 32 },
        { x1: 965, y1: 415, x2: 965, y2: 515, width: 32 },
      ],
    },
    nodes: [
      { x: 145, y: 115, owner: 'player', units: 38, kind: 'bastion' },
      { x: 1055, y: 115, owner: 'crimson', units: 38, kind: 'arsenal' },
      { x: 145, y: 565, owner: 'amber', units: 38, kind: 'sanctuary' },
      { x: 1055, y: 565, owner: 'emerald', units: 38, kind: 'citadel' },
      { x: 600, y: 340, owner: 'neutral', units: 42, kind: 'bastion', level: 2 },
      { x: 600, y: 135, owner: 'neutral', units: 18, kind: 'sanctuary' },
      { x: 600, y: 545, owner: 'neutral', units: 18, kind: 'arsenal' },
      { x: 245, y: 340, owner: 'neutral', units: 17, kind: 'artillery' },
      { x: 955, y: 340, owner: 'neutral', units: 17, kind: 'artillery' },
      { x: 485, y: 235, owner: 'neutral', units: 14, kind: 'forge' },
      { x: 715, y: 445, owner: 'neutral', units: 14, kind: 'forge' },
    ],
  },
  ...generateExtraRiverSectors(),
];

// ==================== WORLD COUNTRY-SHAPED MAPS ====================
export const WORLD_SECTORS: CampaignSector[] = [
  {
    id: 'world-vietnam',
    index: 1,
    category: 'world',
    nameEn: 'Vietnam',
    nameVi: 'Việt Nam (Chữ S)',
    subtitleEn: 'Unite the S-shaped coast from Red River Delta through Central Highlands to Mekong.',
    subtitleVi: 'Thống nhất dải đất hình chữ S từ Bắc Bộ, miền Trung qua Tây Nguyên tới Đồng bằng Cửu Long.',
    difficulty: 'normal',
    parTimeSec: 78,
    factionsCount: 3,
    terrain: {
      theme: 'ocean',
      countryCode: 'VN',
      landmasses: [
        // Iconic S-shaped Vietnam coastline (scaled grandly & cleanly across 1200x680)
        {
          fill: '#eaeae2',
          points: [
            { x: 400, y: 55 },
            { x: 515, y: 48 },
            { x: 610, y: 78 },
            { x: 645, y: 128 },
            { x: 590, y: 170 },
            { x: 555, y: 218 },
            { x: 595, y: 270 },
            { x: 685, y: 322 },
            { x: 740, y: 382 },
            { x: 755, y: 448 },
            { x: 722, y: 505 },
            { x: 645, y: 542 },
            { x: 585, y: 595 },
            { x: 530, y: 632 },
            { x: 472, y: 615 },
            { x: 485, y: 558 },
            { x: 540, y: 518 },
            { x: 605, y: 475 },
            { x: 625, y: 412 },
            { x: 575, y: 350 },
            { x: 505, y: 295 },
            { x: 465, y: 235 },
            { x: 440, y: 175 },
            { x: 385, y: 125 },
          ],
        },
        // Phu Quoc Island (Southwest)
        {
          fill: '#efeee6',
          points: [
            { x: 358, y: 510 },
            { x: 402, y: 522 },
            { x: 394, y: 562 },
            { x: 350, y: 550 },
          ],
        },
        // Hoang Sa & Truong Sa strategic island outposts (East Sea)
        {
          fill: '#efeee6',
          points: [
            { x: 830, y: 245 },
            { x: 892, y: 252 },
            { x: 884, y: 298 },
            { x: 822, y: 290 },
          ],
        },
        {
          fill: '#efeee6',
          points: [
            { x: 880, y: 460 },
            { x: 948, y: 468 },
            { x: 938, y: 516 },
            { x: 872, y: 508 },
          ],
        },
      ],
      rivers: [
        // Red River (Song Hong)
        {
          width: 24,
          points: [
            { x: 415, y: 82 },
            { x: 510, y: 118 },
            { x: 608, y: 145 },
          ],
        },
        // Mekong River (Song Cuu Long)
        {
          width: 28,
          points: [
            { x: 520, y: 530 },
            { x: 585, y: 552 },
            { x: 650, y: 545 },
          ],
        },
      ],
      bridges: [
        { x1: 718, y1: 318, x2: 830, y2: 274, width: 24 },
        { x1: 735, y1: 482, x2: 880, y2: 488, width: 24 },
        { x1: 396, y1: 542, x2: 492, y2: 566, width: 24 },
      ],
    },
    nodes: [
      { x: 522, y: 112, owner: 'player', units: 32, kind: 'citadel' }, // Ha Noi
      { x: 425, y: 98, owner: 'neutral', units: 10, kind: 'outpost' }, // Tay Bac
      { x: 606, y: 146, owner: 'neutral', units: 12, kind: 'spire' }, // Hai Phong
      { x: 508, y: 218, owner: 'neutral', units: 12, kind: 'outpost' }, // Vinh
      { x: 575, y: 300, owner: 'neutral', units: 16, kind: 'artillery' }, // Hue / Da Nang
      { x: 672, y: 368, owner: 'amber', units: 28, kind: 'citadel' }, // Tay Nguyen
      { x: 706, y: 452, owner: 'neutral', units: 15, kind: 'spire' }, // Nha Trang
      { x: 618, y: 515, owner: 'crimson', units: 32, kind: 'citadel' }, // TP.HCM
      { x: 528, y: 584, owner: 'neutral', units: 14, kind: 'forge' }, // Can Tho
      { x: 376, y: 536, owner: 'neutral', units: 12, kind: 'spire' }, // Phu Quoc
      { x: 856, y: 272, owner: 'neutral', units: 15, kind: 'artillery' }, // Hoang Sa
      { x: 908, y: 488, owner: 'neutral', units: 15, kind: 'forge' }, // Truong Sa
    ],
  },
  {
    id: 'world-japan',
    index: 2,
    category: 'world',
    nameEn: 'Japan',
    nameVi: 'Nhật Bản (Quần Đảo)',
    subtitleEn: 'Island-hop across Hokkaido, Honshu, Shikoku, and Kyushu via sea bridges.',
    subtitleVi: 'Chinh chiến xuyên quần đảo Hokkaido, Honshu, Shikoku và Kyushu qua các cầu vượt biển.',
    difficulty: 'normal',
    parTimeSec: 74,
    factionsCount: 3,
    terrain: {
      theme: 'ocean',
      countryCode: 'JP',
      landmasses: [
        // Hokkaido (Northeast)
        {
          fill: '#ecece4',
          points: [
            { x: 825, y: 95 },
            { x: 935, y: 78 },
            { x: 1035, y: 125 },
            { x: 995, y: 198 },
            { x: 895, y: 218 },
            { x: 810, y: 185 },
          ],
        },
        // Honshu (Main curved island)
        {
          fill: '#e6e8df',
          points: [
            { x: 775, y: 220 },
            { x: 855, y: 245 },
            { x: 840, y: 345 },
            { x: 780, y: 445 },
            { x: 675, y: 488 },
            { x: 540, y: 495 },
            { x: 410, y: 472 },
            { x: 400, y: 412 },
            { x: 530, y: 408 },
            { x: 655, y: 382 },
            { x: 730, y: 305 },
          ],
        },
        // Shikoku
        {
          fill: '#efeee6',
          points: [
            { x: 438, y: 505 },
            { x: 552, y: 512 },
            { x: 540, y: 575 },
            { x: 435, y: 562 },
          ],
        },
        // Kyushu (Southwest)
        {
          fill: '#ecece4',
          points: [
            { x: 235, y: 448 },
            { x: 358, y: 458 },
            { x: 365, y: 558 },
            { x: 302, y: 615 },
            { x: 215, y: 575 },
            { x: 212, y: 495 },
          ],
        },
      ],
      bridges: [
        { x1: 838, y1: 186, x2: 815, y2: 242, width: 28 }, // Tsugaru Strait
        { x1: 495, y1: 472, x2: 495, y2: 525, width: 26 }, // Seto Bridge
        { x1: 345, y1: 480, x2: 420, y2: 452, width: 28 }, // Kanmon Strait
      ],
    },
    nodes: [
      { x: 295, y: 562, owner: 'player', units: 32, kind: 'citadel' }, // Kyushu
      { x: 495, y: 544, owner: 'neutral', units: 12, kind: 'forge' }, // Shikoku
      { x: 465, y: 442, owner: 'neutral', units: 14, kind: 'artillery' }, // Hiroshima
      { x: 590, y: 445, owner: 'neutral', units: 18, kind: 'forge' }, // Osaka / Kyoto
      { x: 722, y: 425, owner: 'amber', units: 30, kind: 'citadel' }, // Tokyo
      { x: 785, y: 332, owner: 'neutral', units: 15, kind: 'artillery' }, // Sendai
      { x: 814, y: 238, owner: 'neutral', units: 12, kind: 'outpost' }, // Aomori
      { x: 882, y: 152, owner: 'crimson', units: 32, kind: 'citadel' }, // Sapporo
      { x: 988, y: 138, owner: 'neutral', units: 14, kind: 'forge' }, // East Hokkaido
      { x: 272, y: 470, owner: 'neutral', units: 10, kind: 'spire' }, // Fukuoka
    ],
  },
  {
    id: 'world-italy',
    index: 3,
    category: 'world',
    nameEn: 'Italy',
    nameVi: 'Nước Ý (Hình Chiếc Ủng)',
    subtitleEn: 'Command the Italian Peninsula, Sardinia, and Sicily across the Mediterranean.',
    subtitleVi: 'Chinh phục bán đảo hình chiếc ủng cùng hai hòn đảo Sardinia và Sicily.',
    difficulty: 'normal',
    parTimeSec: 72,
    factionsCount: 3,
    terrain: {
      theme: 'ocean',
      countryCode: 'IT',
      landmasses: [
        // Italian Boot Peninsula
        {
          fill: '#ecebe2',
          points: [
            { x: 350, y: 85 },
            { x: 525, y: 72 },
            { x: 645, y: 112 },
            { x: 625, y: 185 },
            { x: 675, y: 268 },
            { x: 760, y: 345 },
            { x: 848, y: 405 },
            { x: 878, y: 452 },
            { x: 822, y: 472 },
            { x: 775, y: 432 },
            { x: 775, y: 505 },
            { x: 728, y: 558 },
            { x: 685, y: 528 },
            { x: 702, y: 448 },
            { x: 622, y: 365 },
            { x: 528, y: 288 },
            { x: 468, y: 215 },
            { x: 375, y: 205 },
            { x: 332, y: 148 },
          ],
        },
        // Sicily
        {
          fill: '#f1f0e8',
          points: [
            { x: 538, y: 545 },
            { x: 682, y: 548 },
            { x: 658, y: 628 },
            { x: 545, y: 595 },
          ],
        },
        // Sardinia
        {
          fill: '#f1f0e8',
          points: [
            { x: 328, y: 320 },
            { x: 416, y: 325 },
            { x: 408, y: 468 },
            { x: 322, y: 455 },
          ],
        },
      ],
      bridges: [
        { x1: 658, y1: 552, x2: 718, y2: 530, width: 28 }, // Messina Strait
        { x1: 410, y1: 360, x2: 555, y2: 330, width: 26 }, // Tyrrhenian Sea Crossing
      ],
    },
    nodes: [
      { x: 435, y: 142, owner: 'player', units: 32, kind: 'citadel' }, // Milan / Turin
      { x: 575, y: 140, owner: 'neutral', units: 13, kind: 'forge' }, // Venice
      { x: 545, y: 235, owner: 'neutral', units: 14, kind: 'artillery' }, // Florence
      { x: 618, y: 325, owner: 'amber', units: 30, kind: 'citadel' }, // Rome
      { x: 718, y: 398, owner: 'neutral', units: 15, kind: 'artillery' }, // Naples
      { x: 822, y: 438, owner: 'neutral', units: 12, kind: 'spire' }, // Bari (Heel)
      { x: 725, y: 515, owner: 'neutral', units: 13, kind: 'outpost' }, // Calabria (Toe)
      { x: 615, y: 582, owner: 'crimson', units: 32, kind: 'citadel' }, // Sicily
      { x: 368, y: 395, owner: 'neutral', units: 18, kind: 'forge' }, // Sardinia
    ],
  },
  {
    id: 'world-usa',
    index: 4,
    category: 'world',
    nameEn: 'United States',
    nameVi: 'Hoa Kỳ (Bờ Đông - Tây)',
    subtitleEn: 'Coast-to-coast continental war divided by the mighty Mississippi River.',
    subtitleVi: 'Đại chiến xuyên lục địa từ Bờ Tây sang Bờ Đông qua dòng sông Mississippi.',
    difficulty: 'hard',
    parTimeSec: 88,
    factionsCount: 4,
    terrain: {
      theme: 'ocean',
      countryCode: 'US',
      landmasses: [
        // Continental US Silhouette
        {
          fill: '#e8eae1',
          points: [
            { x: 125, y: 112 },
            { x: 350, y: 105 },
            { x: 600, y: 112 },
            { x: 775, y: 155 },
            { x: 925, y: 148 },
            { x: 1068, y: 112 },
            { x: 1102, y: 192 },
            { x: 1035, y: 295 },
            { x: 980, y: 405 },
            { x: 998, y: 555 },
            { x: 942, y: 572 },
            { x: 888, y: 472 },
            { x: 745, y: 482 },
            { x: 630, y: 525 },
            { x: 558, y: 595 },
            { x: 478, y: 515 },
            { x: 315, y: 482 },
            { x: 162, y: 438 },
            { x: 102, y: 302 },
          ],
        },
      ],
      rivers: [
        // Mississippi River cutting north-to-south
        {
          width: 46,
          points: [
            { x: 668, y: 120 },
            { x: 685, y: 245 },
            { x: 670, y: 365 },
            { x: 705, y: 495 },
          ],
        },
      ],
      bridges: [
        { x1: 625, y1: 230, x2: 735, y2: 230, width: 32 },
        { x1: 625, y1: 390, x2: 735, y2: 390, width: 32 },
      ],
    },
    nodes: [
      { x: 185, y: 345, owner: 'player', units: 34, kind: 'citadel' }, // California
      { x: 205, y: 175, owner: 'neutral', units: 12, kind: 'spire' }, // Seattle
      { x: 395, y: 285, owner: 'neutral', units: 16, kind: 'forge' }, // Denver
      { x: 545, y: 485, owner: 'amber', units: 32, kind: 'citadel' }, // Texas
      { x: 535, y: 205, owner: 'neutral', units: 14, kind: 'outpost' }, // Plains
      { x: 785, y: 225, owner: 'neutral', units: 18, kind: 'artillery' }, // Chicago
      { x: 810, y: 395, owner: 'neutral', units: 16, kind: 'outpost' }, // Atlanta
      { x: 1005, y: 215, owner: 'crimson', units: 34, kind: 'citadel' }, // New York
      { x: 960, y: 515, owner: 'emerald', units: 32, kind: 'spire' }, // Florida
      { x: 565, y: 340, owner: 'neutral', units: 16, kind: 'artillery' }, // Kansas
      { x: 915, y: 315, owner: 'neutral', units: 16, kind: 'citadel' }, // Washington DC
    ],
  },
  {
    id: 'world-uk',
    index: 5,
    category: 'world',
    nameEn: 'United Kingdom',
    nameVi: 'Vương Quốc Anh & Ireland',
    subtitleEn: 'Unite Great Britain and Ireland across the Irish Sea bridges.',
    subtitleVi: 'Tranh đoạt đảo Anh và đảo Ireland qua các tuyến cầu vượt biển.',
    difficulty: 'hard',
    parTimeSec: 76,
    factionsCount: 3,
    terrain: {
      theme: 'ocean',
      countryCode: 'UK',
      landmasses: [
        // Great Britain
        {
          fill: '#e9ebe2',
          points: [
            { x: 640, y: 58 },
            { x: 755, y: 68 },
            { x: 795, y: 158 },
            { x: 765, y: 255 },
            { x: 845, y: 348 },
            { x: 915, y: 448 },
            { x: 895, y: 548 },
            { x: 745, y: 585 },
            { x: 568, y: 608 },
            { x: 552, y: 545 },
            { x: 642, y: 488 },
            { x: 585, y: 412 },
            { x: 642, y: 332 },
            { x: 598, y: 245 },
            { x: 602, y: 145 },
          ],
        },
        // Ireland
        {
          fill: '#efeee6',
          points: [
            { x: 335, y: 245 },
            { x: 472, y: 255 },
            { x: 485, y: 395 },
            { x: 432, y: 505 },
            { x: 305, y: 492 },
            { x: 278, y: 358 },
          ],
        },
      ],
      bridges: [
        { x1: 465, y1: 300, x2: 615, y2: 275, width: 28 }, // North Channel
        { x1: 468, y1: 415, x2: 610, y2: 415, width: 28 }, // Irish Sea Bridge
      ],
    },
    nodes: [
      { x: 815, y: 512, owner: 'player', units: 32, kind: 'citadel' }, // London
      { x: 650, y: 545, owner: 'neutral', units: 12, kind: 'outpost' }, // Bristol
      { x: 650, y: 412, owner: 'neutral', units: 15, kind: 'artillery' }, // Wales / Midlands
      { x: 755, y: 372, owner: 'neutral', units: 16, kind: 'forge' }, // Manchester / York
      { x: 705, y: 255, owner: 'neutral', units: 15, kind: 'artillery' }, // Edinburgh
      { x: 695, y: 135, owner: 'crimson', units: 32, kind: 'citadel' }, // Highlands
      { x: 415, y: 305, owner: 'neutral', units: 14, kind: 'spire' }, // Belfast
      { x: 382, y: 425, owner: 'amber', units: 32, kind: 'citadel' }, // Dublin / Cork
      { x: 845, y: 435, owner: 'neutral', units: 12, kind: 'outpost' }, // East Anglia
    ],
  },
  {
    id: 'world-brazil',
    index: 6,
    category: 'world',
    nameEn: 'Brazil',
    nameVi: 'Brazil (Lưu Vực Amazon)',
    subtitleEn: 'Four factions clash across the sweeping Amazon basin and Atlantic coast.',
    subtitleVi: 'Bốn quân đoàn đại chiến dọc dòng sông Amazon và bờ biển Đại Tây Dương.',
    difficulty: 'grandmaster',
    parTimeSec: 96,
    factionsCount: 4,
    terrain: {
      theme: 'ocean',
      countryCode: 'BR',
      landmasses: [
        // Sweeping Brazil Silhouette
        {
          fill: '#e7eae0',
          points: [
            { x: 255, y: 125 },
            { x: 455, y: 78 },
            { x: 685, y: 125 },
            { x: 920, y: 195 },
            { x: 1005, y: 278 },
            { x: 945, y: 398 },
            { x: 845, y: 505 },
            { x: 720, y: 575 },
            { x: 635, y: 635 },
            { x: 545, y: 575 },
            { x: 495, y: 468 },
            { x: 355, y: 398 },
            { x: 215, y: 312 },
            { x: 185, y: 215 },
          ],
        },
      ],
      rivers: [
        // Mighty Amazon River flowing West -> East
        {
          width: 56,
          points: [
            { x: 200, y: 235 },
            { x: 425, y: 218 },
            { x: 645, y: 195 },
            { x: 825, y: 175 },
          ],
        },
      ],
      bridges: [
        { x1: 455, y1: 170, x2: 455, y2: 265, width: 32 },
        { x1: 685, y1: 145, x2: 685, y2: 245, width: 32 },
      ],
    },
    nodes: [
      { x: 765, y: 495, owner: 'player', units: 34, kind: 'citadel' }, // Rio / Sao Paulo
      { x: 625, y: 575, owner: 'neutral', units: 13, kind: 'spire' }, // Porto Alegre
      { x: 630, y: 385, owner: 'neutral', units: 24, kind: 'artillery' }, // Brasilia
      { x: 925, y: 285, owner: 'crimson', units: 34, kind: 'citadel' }, // Recife / Salvador
      { x: 845, y: 385, owner: 'neutral', units: 15, kind: 'forge' }, // Bahia
      { x: 455, y: 135, owner: 'amber', units: 32, kind: 'forge' }, // North Amazon
      { x: 685, y: 145, owner: 'neutral', units: 14, kind: 'outpost' }, // Belem
      { x: 295, y: 288, owner: 'emerald', units: 34, kind: 'citadel' }, // Manaus West
      { x: 465, y: 315, owner: 'neutral', units: 16, kind: 'artillery' }, // Central Basin
      { x: 545, y: 472, owner: 'neutral', units: 14, kind: 'outpost' }, // Pantanal
      { x: 755, y: 268, owner: 'neutral', units: 15, kind: 'spire' }, // Northeast
    ],
  },
  {
    id: 'world-france',
    index: 7,
    category: 'world',
    nameEn: 'France',
    nameVi: 'Nước Pháp (Lục Giác)',
    subtitleEn: 'Command the Hexagon across the Seine & Loire rivers plus Corsica Island.',
    subtitleVi: 'Tranh đoạt lãnh thổ hình lục giác qua sông Seine, sông Loire và đảo Corsica.',
    difficulty: 'normal',
    parTimeSec: 78,
    factionsCount: 3,
    terrain: {
      theme: 'ocean',
      countryCode: 'FR',
      landmasses: [
        // Iconic French Hexagon
        {
          fill: '#ebeae1',
          points: [
            { x: 540, y: 68 },
            { x: 695, y: 98 },
            { x: 865, y: 175 },
            { x: 845, y: 325 },
            { x: 880, y: 455 },
            { x: 775, y: 545 },
            { x: 635, y: 598 },
            { x: 435, y: 575 },
            { x: 375, y: 445 },
            { x: 325, y: 315 },
            { x: 225, y: 235 },
            { x: 275, y: 175 },
            { x: 425, y: 145 },
          ],
        },
        // Corsica Island (Southeast)
        {
          fill: '#f1f0e8',
          points: [
            { x: 955, y: 495 },
            { x: 1005, y: 515 },
            { x: 995, y: 615 },
            { x: 945, y: 595 },
          ],
        },
      ],
      rivers: [
        // Seine River
        {
          width: 30,
          points: [
            { x: 445, y: 145 },
            { x: 590, y: 205 },
            { x: 745, y: 265 },
          ],
        },
        // Loire River
        {
          width: 32,
          points: [
            { x: 335, y: 310 },
            { x: 520, y: 335 },
            { x: 685, y: 395 },
          ],
        },
      ],
      bridges: [
        { x1: 585, y1: 165, x2: 595, y2: 245, width: 28 },
        { x1: 515, y1: 295, x2: 525, y2: 375, width: 28 },
        { x1: 855, y1: 510, x2: 955, y2: 545, width: 24 },
      ],
    },
    nodes: [
      { x: 585, y: 195, owner: 'player', units: 34, kind: 'citadel' }, // Paris
      { x: 315, y: 220, owner: 'neutral', units: 12, kind: 'spire' }, // Brittany
      { x: 775, y: 205, owner: 'neutral', units: 15, kind: 'artillery' }, // Strasbourg
      { x: 435, y: 455, owner: 'amber', units: 32, kind: 'forge' }, // Bordeaux
      { x: 765, y: 465, owner: 'crimson', units: 34, kind: 'citadel' }, // Marseille / Nice
      { x: 735, y: 350, owner: 'neutral', units: 18, kind: 'artillery' }, // Lyon
      { x: 565, y: 495, owner: 'neutral', units: 14, kind: 'outpost' }, // Toulouse
      { x: 515, y: 325, owner: 'neutral', units: 14, kind: 'forge' }, // Tours
      { x: 975, y: 555, owner: 'neutral', units: 16, kind: 'spire' }, // Corsica
      { x: 615, y: 112, owner: 'neutral', units: 12, kind: 'outpost' }, // Lille
    ],
  },
  {
    id: 'world-korea',
    index: 8,
    category: 'world',
    nameEn: 'Korean Peninsula',
    nameVi: 'Bán Đảo Triều Tiên',
    subtitleEn: 'North-South mountain corridor clash with Han River bridges and Jeju Island.',
    subtitleVi: 'Đại chiến Bắc - Nam trên bán đảo núi non qua cầu sông Hán và đảo Jeju.',
    difficulty: 'normal',
    parTimeSec: 72,
    factionsCount: 2,
    terrain: {
      theme: 'ocean',
      countryCode: 'KR',
      landmasses: [
        // Korean Peninsula
        {
          fill: '#e8eae1',
          points: [
            { x: 435, y: 58 },
            { x: 615, y: 52 },
            { x: 735, y: 95 },
            { x: 665, y: 195 },
            { x: 685, y: 305 },
            { x: 755, y: 415 },
            { x: 735, y: 525 },
            { x: 615, y: 555 },
            { x: 485, y: 545 },
            { x: 445, y: 445 },
            { x: 465, y: 345 },
            { x: 425, y: 245 },
            { x: 465, y: 155 },
          ],
        },
        // Jeju Island (South)
        {
          fill: '#f1f0e8',
          points: [
            { x: 495, y: 605 },
            { x: 605, y: 602 },
            { x: 595, y: 652 },
            { x: 490, y: 648 },
          ],
        },
      ],
      rivers: [
        // Han River across central corridor
        {
          width: 38,
          points: [
            { x: 455, y: 340 },
            { x: 580, y: 325 },
            { x: 690, y: 345 },
          ],
        },
      ],
      bridges: [
        { x1: 530, y1: 295, x2: 530, y2: 375, width: 30 },
        { x1: 635, y1: 295, x2: 635, y2: 375, width: 30 },
        { x1: 548, y1: 540, x2: 548, y2: 610, width: 26 },
      ],
    },
    nodes: [
      { x: 645, y: 495, owner: 'player', units: 34, kind: 'citadel' }, // Busan
      { x: 515, y: 485, owner: 'player', units: 16, kind: 'forge' }, // Gwangju
      { x: 545, y: 628, owner: 'neutral', units: 14, kind: 'spire' }, // Jeju
      { x: 535, y: 385, owner: 'neutral', units: 16, kind: 'artillery' }, // Seoul South
      { x: 645, y: 405, owner: 'neutral', units: 14, kind: 'outpost' }, // Daegu
      { x: 535, y: 280, owner: 'neutral', units: 16, kind: 'artillery' }, // Central DMZ West
      { x: 635, y: 270, owner: 'neutral', units: 15, kind: 'forge' }, // East Ridge
      { x: 525, y: 185, owner: 'crimson', units: 34, kind: 'citadel' }, // Pyongyang
      { x: 645, y: 120, owner: 'crimson', units: 18, kind: 'forge' }, // North East
      { x: 515, y: 95, owner: 'neutral', units: 12, kind: 'spire' }, // North Border
    ],
  },
  {
    id: 'world-australia',
    index: 9,
    category: 'world',
    nameEn: 'Australia',
    nameVi: 'Nước Úc (Lục Địa Đảo)',
    subtitleEn: 'Sweep across the vast Outback continent and Tasmania across the Bass Strait.',
    subtitleVi: 'Chinh phục lục địa đảo rộng lớn từ Perth, Sydney tới đảo Tasmania.',
    difficulty: 'hard',
    parTimeSec: 84,
    factionsCount: 4,
    terrain: {
      theme: 'ocean',
      countryCode: 'AU',
      landmasses: [
        // Australia Continent
        {
          fill: '#edeae0',
          points: [
            { x: 255, y: 195 },
            { x: 435, y: 112 },
            { x: 545, y: 95 },
            { x: 625, y: 165 },
            { x: 745, y: 85 },
            { x: 875, y: 195 },
            { x: 965, y: 315 },
            { x: 925, y: 455 },
            { x: 795, y: 525 },
            { x: 645, y: 465 },
            { x: 465, y: 455 },
            { x: 275, y: 485 },
            { x: 185, y: 375 },
            { x: 175, y: 265 },
          ],
        },
        // Tasmania Island (Southeast)
        {
          fill: '#f1efe6',
          points: [
            { x: 775, y: 575 },
            { x: 865, y: 578 },
            { x: 835, y: 645 },
            { x: 785, y: 635 },
          ],
        },
      ],
      bridges: [
        { x1: 815, y1: 512, x2: 815, y2: 582, width: 28 }, // Bass Strait
      ],
    },
    nodes: [
      { x: 875, y: 425, owner: 'player', units: 34, kind: 'citadel' }, // Sydney
      { x: 785, y: 475, owner: 'neutral', units: 13, kind: 'forge' }, // Melbourne
      { x: 820, y: 610, owner: 'neutral', units: 15, kind: 'artillery' }, // Tasmania
      { x: 885, y: 285, owner: 'crimson', units: 34, kind: 'citadel' }, // Brisbane
      { x: 755, y: 155, owner: 'neutral', units: 13, kind: 'spire' }, // Cairns
      { x: 525, y: 155, owner: 'amber', units: 32, kind: 'citadel' }, // Darwin
      { x: 255, y: 395, owner: 'emerald', units: 34, kind: 'citadel' }, // Perth
      { x: 285, y: 265, owner: 'neutral', units: 12, kind: 'outpost' }, // Northwest
      { x: 575, y: 320, owner: 'neutral', units: 26, kind: 'artillery', level: 2 }, // Alice Springs (Center)
      { x: 675, y: 425, owner: 'neutral', units: 14, kind: 'forge' }, // Adelaide
      { x: 435, y: 365, owner: 'neutral', units: 14, kind: 'spire' }, // Outback West
    ],
  },
  {
    id: 'world-india',
    index: 10,
    category: 'world',
    nameEn: 'India',
    nameVi: 'Ấn Độ (Tiểu Lục Địa)',
    subtitleEn: 'Unite the Ganges plains, Deccan plateau, and Sri Lanka across the Palk Strait.',
    subtitleVi: 'Thống nhất đồng bằng sông Hằng, cao nguyên Deccan và đảo Sri Lanka.',
    difficulty: 'hard',
    parTimeSec: 86,
    factionsCount: 3,
    terrain: {
      theme: 'ocean',
      countryCode: 'IN',
      landmasses: [
        // Indian Subcontinent
        {
          fill: '#ebe9df',
          points: [
            { x: 475, y: 55 },
            { x: 615, y: 72 },
            { x: 735, y: 155 },
            { x: 925, y: 165 },
            { x: 975, y: 235 },
            { x: 845, y: 275 },
            { x: 785, y: 355 },
            { x: 685, y: 455 },
            { x: 615, y: 575 },
            { x: 555, y: 575 },
            { x: 485, y: 455 },
            { x: 425, y: 335 },
            { x: 325, y: 295 },
            { x: 355, y: 215 },
            { x: 435, y: 135 },
          ],
        },
        // Sri Lanka
        {
          fill: '#f2f0e6',
          points: [
            { x: 655, y: 565 },
            { x: 715, y: 585 },
            { x: 702, y: 648 },
            { x: 645, y: 635 },
          ],
        },
      ],
      rivers: [
        // Ganges River
        {
          width: 38,
          points: [
            { x: 535, y: 120 },
            { x: 675, y: 195 },
            { x: 835, y: 240 },
          ],
        },
      ],
      bridges: [
        { x1: 635, y1: 145, x2: 615, y2: 225, width: 30 },
        { x1: 755, y1: 185, x2: 745, y2: 265, width: 30 },
        { x1: 605, y1: 552, x2: 665, y2: 585, width: 26 },
      ],
    },
    nodes: [
      { x: 528, y: 182, owner: 'player', units: 34, kind: 'citadel' }, // Delhi
      { x: 400, y: 258, owner: 'neutral', units: 13, kind: 'spire' }, // Gujarat
      { x: 485, y: 360, owner: 'neutral', units: 17, kind: 'forge' }, // Mumbai
      { x: 815, y: 245, owner: 'crimson', units: 34, kind: 'citadel' }, // Kolkata
      { x: 912, y: 202, owner: 'neutral', units: 12, kind: 'outpost' }, // Assam
      { x: 605, y: 320, owner: 'neutral', units: 20, kind: 'artillery' }, // Central Deccan
      { x: 668, y: 398, owner: 'neutral', units: 16, kind: 'forge' }, // Hyderabad
      { x: 585, y: 500, owner: 'amber', units: 34, kind: 'citadel' }, // Bengaluru / Chennai
      { x: 678, y: 608, owner: 'neutral', units: 16, kind: 'artillery' }, // Sri Lanka
      { x: 545, y: 86, owner: 'neutral', units: 12, kind: 'outpost' }, // Kashmir
    ],
  },
  {
    id: 'world-germany',
    index: 11,
    category: 'world',
    nameEn: 'Germany',
    nameVi: 'Nước Đức (Sông Rhine & Elbe)',
    subtitleEn: 'Industrial heartland split by the Rhine and Elbe rivers with heavy artillery duels.',
    subtitleVi: 'Chiến trường công nghiệp chia cắt bởi sông Rhine và sông Elbe cùng các pháo đài hạng nặng.',
    difficulty: 'hard',
    parTimeSec: 82,
    factionsCount: 4,
    terrain: {
      theme: 'ocean',
      countryCode: 'DE',
      landmasses: [
        // Germany Silhouette
        {
          fill: '#e7eae1',
          points: [
            { x: 475, y: 62 },
            { x: 675, y: 78 },
            { x: 805, y: 145 },
            { x: 845, y: 275 },
            { x: 765, y: 375 },
            { x: 825, y: 505 },
            { x: 725, y: 605 },
            { x: 475, y: 615 },
            { x: 375, y: 515 },
            { x: 355, y: 345 },
            { x: 385, y: 185 },
          ],
        },
      ],
      rivers: [
        // Rhine River (West)
        {
          width: 34,
          points: [
            { x: 415, y: 195 },
            { x: 445, y: 355 },
            { x: 465, y: 555 },
          ],
        },
        // Elbe River (East)
        {
          width: 34,
          points: [
            { x: 545, y: 95 },
            { x: 665, y: 225 },
            { x: 755, y: 365 },
          ],
        },
      ],
      bridges: [
        { x1: 390, y1: 305, x2: 490, y2: 305, width: 28 },
        { x1: 410, y1: 475, x2: 510, y2: 475, width: 28 },
        { x1: 605, y1: 185, x2: 695, y2: 145, width: 28 },
        { x1: 675, y1: 295, x2: 765, y2: 265, width: 28 },
      ],
    },
    nodes: [
      { x: 745, y: 195, owner: 'crimson', units: 34, kind: 'citadel' }, // Berlin
      { x: 545, y: 125, owner: 'amber', units: 32, kind: 'spire' }, // Hamburg
      { x: 405, y: 305, owner: 'player', units: 34, kind: 'forge' }, // Cologne / Ruhr
      { x: 705, y: 535, owner: 'emerald', units: 34, kind: 'citadel' }, // Munich
      { x: 535, y: 385, owner: 'neutral', units: 20, kind: 'artillery' }, // Frankfurt
      { x: 635, y: 315, owner: 'neutral', units: 18, kind: 'forge' }, // Leipzig
      { x: 515, y: 525, owner: 'neutral', units: 15, kind: 'artillery' }, // Stuttgart
      { x: 665, y: 445, owner: 'neutral', units: 14, kind: 'outpost' }, // Nuremberg
      { x: 565, y: 235, owner: 'neutral', units: 14, kind: 'outpost' }, // Hanover
    ],
  },
  {
    id: 'world-egypt',
    index: 12,
    category: 'world',
    nameEn: 'Egypt',
    nameVi: 'Ai Cập (Sông Nile & Sinai)',
    subtitleEn: 'Battle along the legendary Nile River valley and across the Sinai Peninsula.',
    subtitleVi: 'Tranh đoạt thung lũng sông Nile huyền thoại và bán đảo Sinai qua cầu Suez.',
    difficulty: 'grandmaster',
    parTimeSec: 88,
    factionsCount: 3,
    terrain: {
      theme: 'ocean',
      countryCode: 'EG',
      landmasses: [
        // Mainland Egypt
        {
          fill: '#efeade',
          points: [
            { x: 245, y: 125 },
            { x: 495, y: 125 },
            { x: 665, y: 105 },
            { x: 765, y: 135 },
            { x: 775, y: 265 },
            { x: 865, y: 455 },
            { x: 925, y: 585 },
            { x: 255, y: 585 },
            { x: 235, y: 345 },
          ],
        },
        // Sinai Peninsula (Northeast)
        {
          fill: '#f2eee2',
          points: [
            { x: 815, y: 128 },
            { x: 965, y: 145 },
            { x: 935, y: 285 },
            { x: 885, y: 375 },
            { x: 825, y: 255 },
          ],
        },
      ],
      rivers: [
        // Mighty Nile River flowing South -> North
        {
          width: 48,
          points: [
            { x: 675, y: 585 },
            { x: 655, y: 445 },
            { x: 625, y: 305 },
            { x: 655, y: 115 },
          ],
        },
      ],
      bridges: [
        { x1: 585, y1: 215, x2: 695, y2: 215, width: 32 },
        { x1: 585, y1: 425, x2: 705, y2: 425, width: 32 },
        { x1: 755, y1: 205, x2: 835, y2: 205, width: 28 }, // Suez Canal Bridge
      ],
    },
    nodes: [
      { x: 545, y: 175, owner: 'player', units: 34, kind: 'citadel' }, // Alexandria
      { x: 705, y: 215, owner: 'neutral', units: 20, kind: 'citadel' }, // Cairo
      { x: 895, y: 215, owner: 'crimson', units: 34, kind: 'citadel' }, // Sinai Fortress
      { x: 355, y: 235, owner: 'neutral', units: 13, kind: 'spire' }, // Siwa Oasis
      { x: 365, y: 485, owner: 'amber', units: 34, kind: 'forge' }, // Western Desert
      { x: 545, y: 425, owner: 'neutral', units: 16, kind: 'artillery' }, // Luxor West
      { x: 745, y: 425, owner: 'neutral', units: 16, kind: 'artillery' }, // Luxor East
      { x: 745, y: 535, owner: 'neutral', units: 18, kind: 'forge' }, // Aswan
      { x: 515, y: 310, owner: 'neutral', units: 14, kind: 'outpost' }, // Fayoum
      { x: 835, y: 515, owner: 'neutral', units: 13, kind: 'spire' }, // Red Sea Coast
    ],
  },
  {
    id: 'world-spain',
    index: 13,
    category: 'world',
    nameEn: 'Spain & Iberia',
    nameVi: 'Tây Ban Nha (Iberia)',
    subtitleEn: 'Contest the Iberian plateau across Madrid, Andalusia, Catalonia, and Galicia.',
    subtitleVi: 'Chinh phục bán đảo Iberia qua cao nguyên Madrid, Andalusia và vùng duyên hải.',
    difficulty: 'normal',
    parTimeSec: 78,
    factionsCount: 3,
    terrain: {
      theme: 'ocean',
      countryCode: 'ES',
      landmasses: [
        {
          fill: '#efeade',
          points: [
            { x: 215, y: 120 },
            { x: 525, y: 105 },
            { x: 965, y: 145 },
            { x: 995, y: 245 },
            { x: 875, y: 415 },
            { x: 695, y: 565 },
            { x: 345, y: 585 },
            { x: 225, y: 465 },
            { x: 195, y: 275 },
          ],
        },
      ],
      rivers: [
        {
          width: 34,
          points: [
            { x: 645, y: 170 },
            { x: 465, y: 355 },
            { x: 205, y: 405 },
          ],
        },
      ],
      bridges: [
        { x1: 425, y1: 315, x2: 505, y2: 395, width: 28 },
      ],
    },
    nodes: [
      { x: 305, y: 205, owner: 'player', units: 34, kind: 'sanctuary' },
      { x: 885, y: 215, owner: 'crimson', units: 34, kind: 'arsenal' },
      { x: 525, y: 510, owner: 'amber', units: 34, kind: 'bastion' },
      { x: 585, y: 310, owner: 'neutral', units: 24, kind: 'citadel' },
      { x: 755, y: 385, owner: 'neutral', units: 16, kind: 'sanctuary' },
      { x: 335, y: 455, owner: 'neutral', units: 15, kind: 'forge' },
      { x: 645, y: 165, owner: 'neutral', units: 16, kind: 'artillery' },
      { x: 445, y: 215, owner: 'neutral', units: 13, kind: 'spire' },
    ],
  },
  {
    id: 'world-canada',
    index: 14,
    category: 'world',
    nameEn: 'Canada',
    nameVi: 'Canada (Bắc Mỹ)',
    subtitleEn: 'Command sweeping tundra provinces from Vancouver and Calgary to Toronto and Montreal.',
    subtitleVi: 'Điều quân xuyên lục địa từ bờ Tây Vancouver tới Ontario, Quebec và vịnh Hudson.',
    difficulty: 'hard',
    parTimeSec: 88,
    factionsCount: 4,
    terrain: {
      theme: 'ocean',
      countryCode: 'CA',
      landmasses: [
        {
          fill: '#eaebe3',
          points: [
            { x: 135, y: 225 },
            { x: 315, y: 115 },
            { x: 565, y: 145 },
            { x: 645, y: 295 },
            { x: 765, y: 275 },
            { x: 845, y: 125 },
            { x: 1055, y: 215 },
            { x: 1065, y: 395 },
            { x: 895, y: 545 },
            { x: 695, y: 565 },
            { x: 465, y: 505 },
            { x: 165, y: 495 },
          ],
        },
      ],
      rivers: [
        {
          width: 36,
          points: [
            { x: 685, y: 275 },
            { x: 735, y: 425 },
            { x: 825, y: 540 },
          ],
        },
      ],
      bridges: [
        { x1: 660, y1: 375, x2: 775, y2: 375, width: 30 },
      ],
    },
    nodes: [
      { x: 225, y: 415, owner: 'player', units: 36, kind: 'bastion' },
      { x: 965, y: 335, owner: 'crimson', units: 36, kind: 'arsenal' },
      { x: 395, y: 205, owner: 'amber', units: 34, kind: 'sanctuary' },
      { x: 835, y: 485, owner: 'emerald', units: 34, kind: 'forge' },
      { x: 565, y: 355, owner: 'neutral', units: 26, kind: 'bastion', level: 2 },
      { x: 395, y: 425, owner: 'neutral', units: 16, kind: 'artillery' },
      { x: 755, y: 265, owner: 'neutral', units: 15, kind: 'sanctuary' },
      { x: 615, y: 205, owner: 'neutral', units: 14, kind: 'spire' },
      { x: 925, y: 215, owner: 'neutral', units: 14, kind: 'outpost' },
    ],
  },
  {
    id: 'world-china',
    index: 15,
    category: 'world',
    nameEn: 'China',
    nameVi: 'Trung Hoa (Cửu Châu)',
    subtitleEn: 'Unite the Yangtze and Yellow River heartlands against three rival dynasties.',
    subtitleVi: 'Thống nhất Trường Giang và Hoàng Hà trước ba thế lực cát cứ tứ phương.',
    difficulty: 'grandmaster',
    parTimeSec: 96,
    factionsCount: 4,
    terrain: {
      theme: 'ocean',
      countryCode: 'CN',
      landmasses: [
        {
          fill: '#eeede4',
          points: [
            { x: 145, y: 225 },
            { x: 365, y: 145 },
            { x: 645, y: 125 },
            { x: 865, y: 75 },
            { x: 1035, y: 135 },
            { x: 945, y: 265 },
            { x: 995, y: 425 },
            { x: 845, y: 575 },
            { x: 545, y: 585 },
            { x: 265, y: 485 },
            { x: 135, y: 365 },
          ],
        },
      ],
      rivers: [
        {
          width: 38,
          points: [
            { x: 335, y: 375 },
            { x: 585, y: 395 },
            { x: 795, y: 365 },
            { x: 985, y: 385 },
          ],
        },
      ],
      bridges: [
        { x1: 565, y1: 340, x2: 565, y2: 445, width: 30 },
        { x1: 815, y1: 315, x2: 815, y2: 425, width: 30 },
      ],
    },
    nodes: [
      { x: 245, y: 335, owner: 'player', units: 38, kind: 'sanctuary' },
      { x: 915, y: 175, owner: 'crimson', units: 38, kind: 'bastion' },
      { x: 855, y: 515, owner: 'amber', units: 38, kind: 'arsenal' },
      { x: 515, y: 185, owner: 'emerald', units: 36, kind: 'forge' },
      { x: 685, y: 305, owner: 'neutral', units: 30, kind: 'bastion', level: 2 },
      { x: 465, y: 475, owner: 'neutral', units: 18, kind: 'artillery' },
      { x: 735, y: 475, owner: 'neutral', units: 16, kind: 'sanctuary' },
      { x: 885, y: 335, owner: 'neutral', units: 18, kind: 'arsenal' },
      { x: 365, y: 215, owner: 'neutral', units: 14, kind: 'spire' },
    ],
  },
  {
    id: 'world-indonesia',
    index: 16,
    category: 'world',
    nameEn: 'Indonesia Archipelago',
    nameVi: 'Quần Đảo Indonesia',
    subtitleEn: 'Island-hop across Sumatra, Java, Borneo, and Sulawesi with naval crossings.',
    subtitleVi: 'Vượt biển đổ bộ qua Sumatra, Java, Borneo và Sulawesi trên đại dương xanh.',
    difficulty: 'grandmaster',
    parTimeSec: 100,
    factionsCount: 4,
    terrain: {
      theme: 'ocean',
      countryCode: 'ID',
      landmasses: [
        // Sumatra
        {
          fill: '#eaeae2',
          points: [
            { x: 115, y: 145 },
            { x: 215, y: 125 },
            { x: 355, y: 315 },
            { x: 305, y: 445 },
            { x: 165, y: 305 },
          ],
        },
        // Java
        {
          fill: '#f1f0e8',
          points: [
            { x: 315, y: 475 },
            { x: 585, y: 495 },
            { x: 615, y: 575 },
            { x: 325, y: 565 },
          ],
        },
        // Borneo / Kalimantan
        {
          fill: '#ebeae1',
          points: [
            { x: 445, y: 125 },
            { x: 675, y: 115 },
            { x: 715, y: 275 },
            { x: 635, y: 385 },
            { x: 455, y: 365 },
            { x: 415, y: 235 },
          ],
        },
        // Sulawesi & Papua
        {
          fill: '#f1f0e8',
          points: [
            { x: 785, y: 175 },
            { x: 965, y: 195 },
            { x: 1055, y: 375 },
            { x: 995, y: 545 },
            { x: 805, y: 485 },
            { x: 765, y: 315 },
          ],
        },
      ],
    },
    nodes: [
      { x: 225, y: 265, owner: 'player', units: 38, kind: 'sanctuary' },
      { x: 925, y: 285, owner: 'crimson', units: 38, kind: 'arsenal' },
      { x: 465, y: 525, owner: 'amber', units: 36, kind: 'bastion' },
      { x: 905, y: 465, owner: 'emerald', units: 36, kind: 'forge' },
      { x: 565, y: 245, owner: 'neutral', units: 28, kind: 'bastion', level: 2 },
      { x: 565, y: 335, owner: 'neutral', units: 16, kind: 'artillery' },
      { x: 355, y: 515, owner: 'neutral', units: 14, kind: 'sanctuary' },
      { x: 815, y: 345, owner: 'neutral', units: 15, kind: 'spire' },
    ],
  },
  ...generateExtraWorldSectors(),
];

export const CONQUEST_SECTORS: CampaignSector[] = generateConquestSectors(1250);

export const ALL_SECTORS: CampaignSector[] = [
  ...CAMPAIGN_SECTORS,
  ...RIVER_SECTORS,
  ...WORLD_SECTORS,
  ...CONQUEST_SECTORS,
];

function pointToSegmentDistSq(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return (px - x1) * (px - x1) + (py - y1) * (py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  const cx = x1 + t * dx;
  const cy = y1 + t * dy;
  return (px - cx) * (px - cx) + (py - cy) * (py - cy);
}

export function generateSkirmishMap(config: SkirmishConfig): {
  nodes: NodeBlueprint[];
  parTimeSec: number;
  terrain?: MapTerrain;
} {
  const totalNodes =
    config.mapSize === 'small' ? 9 : config.mapSize === 'medium' ? 14 : 19;

  const activeFactions: FactionId[] =
    config.factionsCount === 2
      ? ['player', 'crimson']
      : config.factionsCount === 3
        ? ['player', 'crimson', 'amber']
        : ['player', 'crimson', 'amber', 'emerald'];

  const rawPreset = config.terrainPreset ?? (config.hasRiver ? 'river' : 'tactical');
  const preset =
    rawPreset === 'auto_flex'
      ? (['tactical', 'urban', 'river', 'sea', 'archipelago', 'space', 'planet', 'all'] as const)[
          Math.floor(Math.random() * 8)
        ]
      : rawPreset;

  const useRiver = preset === 'river' || preset === 'all';
  const useArchipelago = preset === 'archipelago';
  const useUrban = preset === 'urban';
  const useSea = preset === 'sea';
  const useSpace = preset === 'space';
  const usePlanet = preset === 'planet';
  const useZones = preset !== 'plains';

  let terrain: MapTerrain | undefined;
  const rng = Math.random;
  if (useUrban) {
    terrain = buildUrbanTerrain(rng, Math.floor(Math.random() * 10));
  } else if (useSea) {
    terrain = buildSeaTerrain(rng, Math.floor(Math.random() * 10));
  } else if (useArchipelago) {
    terrain = buildArchipelagoTerrain(rng, Math.floor(Math.random() * 10));
  } else if (useSpace) {
    terrain = buildSpaceTerrain(rng, Math.floor(Math.random() * 10));
  } else if (usePlanet) {
    terrain = buildPlanetTerrain(rng, Math.floor(Math.random() * 10));
  } else if (useRiver) {
    terrain = buildSeededRiverTerrain(rng, Math.floor(Math.random() * 10));
  } else if (useZones) {
    terrain = { theme: 'tactical' };
  }

  const isInsideLand = (x: number, y: number): boolean => {
    if (!terrain?.landmasses || terrain.landmasses.length === 0) return true;
    for (const land of terrain.landmasses) {
      let inside = false;
      const pts = land.points;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const xi = pts[i].x;
        const yi = pts[i].y;
        const xj = pts[j].x;
        const yj = pts[j].y;
        const intersect =
          yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi;
        if (intersect) inside = !inside;
      }
      if (inside) return true;
    }
    return false;
  };

  const isTooCloseToRiver = (x: number, y: number): boolean => {
    if (!terrain?.rivers) return false;
    for (const river of terrain.rivers) {
      const safeDist = river.width * 0.5 + 48;
      const safeDistSq = safeDist * safeDist;
      for (let i = 0; i < river.points.length - 1; i++) {
        const a = river.points[i];
        const b = river.points[i + 1];
        if (pointToSegmentDistSq(x, y, a.x, a.y, b.x, b.y) < safeDistSq) {
          return true;
        }
      }
    }
    return false;
  };

  const snapSafeAnchor = (idealX: number, idealY: number, existing: NodeBlueprint[]): { x: number; y: number } => {
    const valid = (tx: number, ty: number) =>
      tx >= 92 &&
      tx <= WORLD_WIDTH - 92 &&
      ty >= 82 &&
      ty <= WORLD_HEIGHT - 82 &&
      isInsideLand(tx, ty) &&
      !isTooCloseToRiver(tx, ty) &&
      !existing.some((n) => Math.hypot(n.x - tx, n.y - ty) < 118);

    if (valid(idealX, idealY)) return { x: Math.round(idealX), y: Math.round(idealY) };
    for (const r of [42, 82, 125, 170, 220]) {
      for (let step = 0; step < 14; step++) {
        const ang = (step / 14) * Math.PI * 2;
        const tx = idealX + Math.cos(ang) * r;
        const ty = idealY + Math.sin(ang) * r;
        if (valid(tx, ty)) return { x: Math.round(tx), y: Math.round(ty) };
      }
    }
    return { x: Math.round(idealX), y: Math.round(idealY) };
  };

  const nodes: NodeBlueprint[] = [];
  const jitter = () => (Math.random() - 0.5) * 40;
  const anchors: Record<number, { x: number; y: number }[]> = {
    2: [
      { x: 145 + jitter() * 0.4, y: 340 + jitter() * 1.3 },
      { x: 1055 + jitter() * 0.4, y: 340 + jitter() * 1.3 },
    ],
    3: [
      { x: 155 + jitter() * 0.4, y: 525 + jitter() * 0.4 },
      { x: 1045 + jitter() * 0.4, y: 525 + jitter() * 0.4 },
      {
        x:
          useRiver || useArchipelago || useUrban || useSea || useSpace || usePlanet
            ? 345
            : 600,
        y: 122,
      },
    ],
    4: [
      { x: 145 + jitter() * 0.4, y: 132 + jitter() * 0.4 },
      { x: 1055 + jitter() * 0.4, y: 132 + jitter() * 0.4 },
      { x: 145 + jitter() * 0.4, y: 545 + jitter() * 0.4 },
      { x: 1055 + jitter() * 0.4, y: 545 + jitter() * 0.4 },
    ],
  };

  const startPool: NodeKind[] =
    config.mapStyle === 'fortress'
      ? ['bastion', 'citadel', 'sanctuary']
      : config.mapStyle === 'blitz'
        ? ['arsenal', 'spire', 'sanctuary']
        : ['outpost', 'sanctuary', 'arsenal', 'bastion'];

  activeFactions.forEach((faction, idx) => {
    const rawPt = anchors[config.factionsCount][idx];
    const safePt = snapSafeAnchor(rawPt.x, rawPt.y, nodes);
    nodes.push({
      x: safePt.x,
      y: safePt.y,
      owner: faction,
      units: config.mapStyle === 'blitz' ? 32 : 28,
      kind: startPool[idx % startPool.length],
    });
  });

  if (isInsideLand(600, 340) && !isTooCloseToRiver(600, 340)) {
    const centerKind: NodeKind =
      config.mapStyle === 'fortress'
        ? 'bastion'
        : config.mapStyle === 'blitz'
          ? 'arsenal'
          : Math.random() > 0.5
            ? 'citadel'
            : 'sanctuary';
    const cx = 600 + Math.round((Math.random() - 0.5) * 32);
    const cy = 340 + Math.round((Math.random() - 0.5) * 28);
    if (isInsideLand(cx, cy) && !isTooCloseToRiver(cx, cy)) {
      nodes.push({
        x: cx,
        y: cy,
        owner: 'neutral',
        units: centerKind === 'citadel' || centerKind === 'bastion' ? 26 : 18,
        kind: centerKind,
      });
    }
  }

  const pickNeutralKind = (): NodeKind => {
    const r = Math.random();
    if (config.mapStyle === 'fortress') {
      if (r < 0.16) return 'bunker';
      if (r < 0.30) return 'bastion';
      if (r < 0.44) return 'citadel';
      if (r < 0.58) return 'mortar';
      if (r < 0.72) return 'artillery';
      if (r < 0.84) return 'laser';
      return 'radar';
    }
    if (config.mapStyle === 'blitz') {
      if (r < 0.24) return 'arsenal';
      if (r < 0.44) return 'spire';
      if (r < 0.62) return 'sanctuary';
      if (r < 0.78) return 'radar';
      if (r < 0.90) return 'laser';
      return 'forge';
    }
    if (r < 0.10) return 'outpost';
    if (r < 0.20) return 'forge';
    if (r < 0.30) return 'spire';
    if (r < 0.40) return 'sanctuary';
    if (r < 0.50) return 'arsenal';
    if (r < 0.60) return 'bastion';
    if (r < 0.68) return 'laser';
    if (r < 0.76) return 'mortar';
    if (r < 0.84) return 'radar';
    if (r < 0.92) return 'bunker';
    if (r < 0.96) return 'artillery';
    return 'citadel';
  };

  const hasIslandPlatforms = Boolean(terrain?.landmasses && terrain.landmasses.length > 0);
  const minSpacing = hasIslandPlatforms
    ? config.mapSize === 'large'
      ? 136
      : 152
    : config.mapSize === 'large'
      ? 156
      : 176;
  let attempts = 0;

  while (nodes.length < totalNodes && attempts < 2200) {
    attempts++;
    const x = 105 + Math.random() * (WORLD_WIDTH - 210);
    const y = 92 + Math.random() * (WORLD_HEIGHT - 184);

    if (isTooCloseToRiver(x, y)) continue;
    if (!isInsideLand(x, y)) continue;

    let ok = true;
    for (const existing of nodes) {
      const dx = existing.x - x;
      const dy = existing.y - y;
      if (dx * dx + dy * dy < minSpacing * minSpacing) {
        ok = false;
        break;
      }
    }
    if (!ok) continue;

    const kind = pickNeutralKind();
    const baseUnits =
      kind === 'citadel' || kind === 'bastion' || kind === 'bunker'
        ? 16 + Math.floor(Math.random() * 10)
        : kind === 'forge' || kind === 'sanctuary' || kind === 'radar'
          ? 11 + Math.floor(Math.random() * 8)
          : 7 + Math.floor(Math.random() * 8);

    nodes.push({
      x: Math.round(x),
      y: Math.round(y),
      owner: 'neutral',
      units: baseUnits,
      kind,
    });
  }

  if (terrain && useZones) {
    const skSeed = Math.floor(Math.random() * 1000000);
    terrain.zones = generateTacticalTerrainZones(
      skSeed,
      nodes,
      terrain,
      preset === 'all' ? 'dense' : 'normal'
    );
  }

  const basePar =
    (config.mapSize === 'small' ? 45 : config.mapSize === 'medium' ? 68 : 92) +
    (config.factionsCount - 2) * 14 +
    (useRiver || useArchipelago || useUrban || useSea || useSpace || usePlanet ? 8 : 0) +
    (useZones ? 6 : 0);

  return { nodes, parTimeSec: basePar, terrain };
}

export function generateTitleDemoMap(): NodeBlueprint[] {
  return [
    { x: 420, y: 120, owner: 'player', units: 32, kind: 'sanctuary' },
    { x: 1115, y: 130, owner: 'crimson', units: 32, kind: 'bastion' },
    { x: 455, y: 565, owner: 'amber', units: 32, kind: 'arsenal' },
    { x: 1105, y: 555, owner: 'emerald', units: 32, kind: 'mortar' },
    { x: 775, y: 340, owner: 'neutral', units: 22, kind: 'radar' },
    { x: 605, y: 245, owner: 'neutral', units: 10, kind: 'laser' },
    { x: 945, y: 240, owner: 'neutral', units: 12, kind: 'sanctuary' },
    { x: 605, y: 440, owner: 'neutral', units: 12, kind: 'arsenal' },
    { x: 945, y: 435, owner: 'neutral', units: 10, kind: 'bunker' },
    { x: 775, y: 125, owner: 'neutral', units: 11, kind: 'artillery' },
    { x: 775, y: 560, owner: 'neutral', units: 11, kind: 'outpost' },
    { x: 1140, y: 340, owner: 'neutral', units: 14, kind: 'spire' },
  ];
}
