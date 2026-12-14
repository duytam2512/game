import { useState } from 'react';
import {
  BookOpen,
  CloudRain,
  Coins,
  Compass,
  Crosshair,
  Film,
  Flame,
  Hand,
  Hash,
  Keyboard,
  Map as MapIcon,
  Mountain,
  Package,
  Plane,
  Shield,
  Sparkles,
  Swords,
  Waves,
  X,
  Zap,
} from 'lucide-react';
import { I18N } from '../game/i18n';
import {
  LEVEL_MULTIPLIER,
  Language,
  NODE_STATS,
  NodeKind,
  UPGRADE_COST,
  UnitShape,
  WEAPON_DEFS,
} from '../game/types';
import { NodeKindIcon } from './CommanderEmblem';

interface GuideModalProps {
  language: Language;
  onClose: () => void;
}

type GuideTab = 'controls' | 'units' | 'weapons' | 'tactics';

const ALL_NODE_KINDS: NodeKind[] = [
  'outpost',
  'citadel',
  'forge',
  'spire',
  'artillery',
  'bastion',
  'sanctuary',
  'arsenal',
  'laser',
  'mortar',
  'radar',
  'bunker',
];

function ShapeGlyph({ shape, color = '#2563eb' }: { shape: UnitShape; color?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true" className="shrink-0">
      {shape === 'circle' && (
        <circle cx="10" cy="10" r="6" fill={color} stroke="#1f2429" strokeWidth="1.5" />
      )}
      {shape === 'triangle' && (
        <polygon points="10,3 17,16 3,16" fill={color} stroke="#1f2429" strokeWidth="1.5" />
      )}
      {shape === 'diamond' && (
        <polygon points="10,2.5 17.5,10 10,17.5 2.5,10" fill={color} stroke="#1f2429" strokeWidth="1.5" />
      )}
      {shape === 'crescent' && (
        <path
          d="M13 3.5A6.8 6.8 0 1 0 13 16.5A5.2 5.2 0 1 1 13 3.5Z"
          fill={color}
          stroke="#1f2429"
          strokeWidth="1.4"
        />
      )}
    </svg>
  );
}

export function GuideModal({ language, onClose }: GuideModalProps) {
  const t = I18N[language];
  const isVi = language === 'vi';
  const [tab, setTab] = useState<GuideTab>('controls');

  const tabs: { id: GuideTab; label: string; icon: typeof Hand }[] = [
    { id: 'controls', label: isVi ? 'Điều Khiển' : 'Controls', icon: Hand },
    { id: 'units', label: isVi ? '12 Nhà & Quân' : 'Bases & Units', icon: Shield },
    { id: 'weapons', label: isVi ? 'Vũ Khí (6)' : 'Weapons (6)', icon: Crosshair },
    { id: 'tactics', label: isVi ? 'Địa Hình & Mẹo' : 'Terrain & Tips', icon: Compass },
  ];

  const shapeSummary: {
    shape: UnitShape;
    title: string;
    desc: string;
    color: string;
  }[] = isVi
    ? [
        {
          shape: 'circle',
          title: 'Quân Tròn (Cân bằng)',
          desc: 'Công thủ ổn định, sinh nhanh ở Xưởng Quân. Thích hợp giữ tuyến và chiếm nhà trung lập.',
          color: '#2563eb',
        },
        {
          shape: 'triangle',
          title: 'Quân Tam Giác (Xung kích)',
          desc: 'Di chuyển siêu nhanh (+26% đến +42%), cực mạnh để đánh úp nhà trống hoặc cắt cầu.',
          color: '#0891b2',
        },
        {
          shape: 'diamond',
          title: 'Quân Hình Thoi (Hạng nặng)',
          desc: 'Sức công phá +15% đến +32%, chuyên công phá Pháo Đài & Hầm Ngầm kiên cố.',
          color: '#d97706',
        },
        {
          shape: 'crescent',
          title: 'Quân Bán Nguyệt (Tinh nhuệ)',
          desc: 'Vừa chạy nhanh (+18–24%) vừa đánh khỏe (+18–22%), xuất hiện ở Nguyệt Các & Đài Chỉ Huy.',
          color: '#7c3aed',
        },
      ]
    : [
        {
          shape: 'circle',
          title: 'Circle (Balanced)',
          desc: 'Reliable all-round infantry with fast Forge production. Ideal for holding lanes and neutral grabs.',
          color: '#2563eb',
        },
        {
          shape: 'triangle',
          title: 'Triangle (Raiders)',
          desc: 'High movement speed (+26% to +42%), great for sniping unguarded nodes and rushing bridges.',
          color: '#0891b2',
        },
        {
          shape: 'diamond',
          title: 'Diamond (Heavy Shock)',
          desc: 'Deals +15% to +32% extra capture power, built to crack armored Citadels and Bunkers.',
          color: '#d97706',
        },
        {
          shape: 'crescent',
          title: 'Crescent (Elite Hybrid)',
          desc: 'Combines fast march (+18–24%) with high strike power (+18–22%) from Sanctuaries & Radars.',
          color: '#7c3aed',
        },
      ];

  const specialRoleVi: Partial<Record<NodeKind, string>> = {
    artillery: 'Tự động bắn đạn pháo nổ lan tầm xa về phía quân địch.',
    laser: 'Tự động phóng tia laser tiêu diệt nhanh lính địch áp sát.',
    mortar: 'Bắn đạn pháo cối hạng nặng sát thương diện rộng, phá đội hình đông.',
    radar: 'Tăng +25% tốc độ sinh quân cho toàn bộ nhà đồng minh trong vùng phủ sóng.',
    bunker: 'Giáp cực dày (+55% phòng thủ) và chứa tới 100 quân ở cấp 1.',
  };

  const specialRoleEn: Partial<Record<NodeKind, string>> = {
    artillery: 'Auto-fires long-range splash shells at enemy forces.',
    laser: 'Auto-zaps nearby hostile squads with high-precision beams.',
    mortar: 'Lobs heavy high-arc siege shells that shred clustered troops.',
    radar: 'Boosts troop production by +25% for nearby allied houses.',
    bunker: 'Ultra-fortified (+55% defense) with a massive 100-troop base cap.',
  };

  const shapeLabel = (shape: UnitShape) => {
    if (isVi) {
      return shape === 'circle'
        ? 'Tròn'
        : shape === 'triangle'
          ? 'Tam giác'
          : shape === 'diamond'
            ? 'Hình thoi'
            : 'Bán nguyệt';
    }
    return shape.charAt(0).toUpperCase() + shape.slice(1);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1f2429]/55 modal-backdrop-safe"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.guideBtn}
        onClick={(e) => e.stopPropagation()}
        className="surface-panel w-full max-w-4xl max-h-full sm:max-h-[90dvh] flex flex-col rounded-2xl sm:rounded-xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[#1f2429]/20 bg-[#ecebe3]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-[#f6f5ef] border border-[#1f2429] flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5 text-[#2563eb]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-2xl font-bold text-[#1f2429] truncate">
                {t.guideBtn}
              </h2>
              <p className="text-xs sm:text-sm text-[#4f5963] truncate">
                {isVi
                  ? 'Hướng dẫn từng bước từ cơ bản đến chiến thuật nâng cao trong Point War'
                  : 'Complete step-by-step tactical manual for Point War'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="btn-ink-paper min-h-[40px] min-w-[40px] sm:min-h-[44px] sm:min-w-[44px] flex items-center justify-center rounded-xl sm:rounded-lg text-[#1f2429] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 sm:px-6 py-2.5 bg-[#f2f1ea] border-b border-[#1f2429]/15 flex items-center gap-1.5 overflow-x-auto war-scroll">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`min-h-[38px] px-3 sm:px-3.5 rounded-lg text-xs sm:text-sm font-bold flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                  active
                    ? 'bg-[#1f2429] text-[#f5f4ee] shadow-[2px_2px_0_#2563eb]'
                    : 'bg-[#fcfbf7] border border-[#1f2429]/30 text-[#46505a] hover:text-[#1f2429]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto war-scroll p-4 sm:p-6 space-y-5 text-sm text-[#353d45]">
          {tab === 'controls' && (
            <>
              {/* Step-by-Step Core Gameplay */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="rounded-xl bg-[#f7f6f0] border-[1.5px] border-[#1f2429] p-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#2563eb]">
                    <span className="w-5 h-5 rounded-full bg-[#2563eb] text-white flex items-center justify-center text-[11px]">
                      1
                    </span>
                    <span>{isVi ? 'Kéo để xuất quân' : 'Drag to Dispatch'}</span>
                  </div>
                  <p className="text-xs sm:text-[13px] leading-relaxed text-[#353d45]">
                    {isVi
                      ? 'Chạm vào ngôi nhà của bạn rồi kéo sang mục tiêu và thả tay. Khi trỏ vào nhà đích sẽ hiện dự báo tương quan công thủ (⚔) hoặc quân tiếp viện (+).'
                      : 'Touch/click your house, drag to any target, and release. Hovering a target previews live capture odds (atk ⚔ def) or reinforcement (+).'}
                  </p>
                </div>

                <div className="rounded-xl bg-[#f7f6f0] border-[1.5px] border-[#1f2429] p-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#059669]">
                    <span className="w-5 h-5 rounded-full bg-[#059669] text-white flex items-center justify-center text-[11px]">
                      2
                    </span>
                    <span>{isVi ? 'Vuốt nối nhiều nhà' : 'Sweep Multi-Attack'}</span>
                  </div>
                  <p className="text-xs sm:text-[13px] leading-relaxed text-[#353d45]">
                    {isVi
                      ? 'Giữ tay kéo lướt qua nhiều nhà đồng minh liên tiếp rồi kéo tới cùng 1 mục tiêu để tổng lực tấn công từ nhiều hướng cùng lúc.'
                      : 'Swipe across several of your own houses before dragging onto a target to launch a synchronized multi-base wave.'}
                  </p>
                </div>

                <div className="rounded-xl bg-[#f7f6f0] border-[1.5px] border-[#1f2429] p-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#b45309]">
                    <span className="w-5 h-5 rounded-full bg-[#d97706] text-white flex items-center justify-center text-[11px]">
                      3
                    </span>
                    <span>{isVi ? 'Chạm đúp nâng cấp nhà' : 'Double-Tap Upgrade'}</span>
                  </div>
                  <p className="text-xs sm:text-[13px] leading-relaxed text-[#353d45]">
                    {isVi
                      ? `Chạm/nhấp đúp vào nhà bạn khi đủ quân để lên cấp (Cấp 2 cần ${UPGRADE_COST[1]} quân, Cấp 3 cần ${UPGRADE_COST[2]} quân). Mỗi cấp tăng mạnh sinh quân (+${Math.round((LEVEL_MULTIPLIER[2].rate - 1) * 100)}% / +${Math.round((LEVEL_MULTIPLIER[3].rate - 1) * 100)}%) và sức chứa.`
                      : `Double-tap/click your own base when stocked (Lv 2 costs ${UPGRADE_COST[1]} troops, Lv 3 costs ${UPGRADE_COST[2]}). Higher levels sharply raise production (+${Math.round((LEVEL_MULTIPLIER[2].rate - 1) * 100)}% / +${Math.round((LEVEL_MULTIPLIER[3].rate - 1) * 100)}%) and troop cap.`}
                  </p>
                </div>
              </div>

              {/* PC Numbered Bases Walkthrough */}
              <div className="rounded-xl bg-[#eef4ff] border-[1.5px] border-[#2563eb] p-4 space-y-2.5">
                <div className="flex items-center gap-2 font-bold text-[#1d4ed8] text-xs sm:text-sm">
                  <Hash className="w-4 h-4 shrink-0" />
                  <span>
                    {isVi
                      ? 'Cách chọn nhà & xuất quân bằng phím số trên PC (1–N)'
                      : 'How to Command Numbered Bases on PC (1–N)'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#1f2429] leading-relaxed">
                  <div className="rounded-lg bg-[#fcfbf7] border border-[#2563eb]/30 p-2.5">
                    <strong className="text-[#1d4ed8]">
                      {isVi ? '1. Bật số thứ tự nhà:' : '1. Toggle Base Numbers:'}
                    </strong>{' '}
                    {isVi
                      ? 'Mỗi căn cứ đều được đánh số (mặc định bật trên PC). Vào nút Bản đồ (góc trên phải) → "Số nhà (PC): Hiện/Ẩn" nếu muốn tắt.'
                      : 'Every base shows an index tag (enabled by default on PC). Open Map View (top-right) → "Base Numbers (PC)" to toggle.'}
                  </div>
                  <div className="rounded-lg bg-[#fcfbf7] border border-[#2563eb]/30 p-2.5">
                    <strong className="text-[#1d4ed8]">
                      {isVi ? '2. Chọn & đánh bằng phím số:' : '2. Select & Attack by Number:'}
                    </strong>{' '}
                    {isVi
                      ? 'Bấm số nhà xanh để chọn (vd: 1) → bấm tiếp số mục tiêu (vd: 4) để xuất quân ngay. Với nhà 2 chữ số (vd: 12), gõ 1 rồi 2 rồi bấm Enter hoặc đợi 0.4s.'
                      : 'Press a blue base number to select it (e.g. 1), then press target number (e.g. 4) to dispatch. For 2 digits (e.g. 12), type 1, 2 then Enter or pause 0.4s.'}
                  </div>
                  <div className="rounded-lg bg-[#fcfbf7] border border-[#2563eb]/30 p-2.5">
                    <strong className="text-[#1d4ed8]">
                      {isVi ? '3. Đánh tổng lực & Tiếp tế:' : '3. Surge, Rally & Cancel:'}
                    </strong>{' '}
                    {isVi
                      ? 'Nhấn A chọn toàn bộ nhà bạn · giữ Shift + số để ép gửi 100% quân · nhấn L (hoặc Alt + số) để lập tuyến tiếp tế tự động · nhấn Esc bỏ chọn.'
                      : 'Press A to select all owned bases · hold Shift + number for a 100% surge · press L (or Alt + number) to set an auto-rally · Esc clears selection.'}
                  </div>
                  <div className="rounded-lg bg-[#fcfbf7] border border-[#2563eb]/30 p-2.5">
                    <strong className="text-[#1d4ed8]">
                      {isVi ? '4. Chọn & bắn Vũ khí (Q–Y):' : '4. Select & Fire Weapons (Q–Y):'}
                    </strong>{' '}
                    {isVi
                      ? 'Nhấn Q–Y để ngắm vũ khí, sau đó bấm chuột hoặc gõ số nhà mục tiêu để bắn chính xác. Nhấn lại phím đó lần 2 (hoặc Shift + Q–Y) để bắn ngay tại trỏ chuột.'
                      : 'Press Q–Y to arm a weapon, then click or type a base number to strike it directly. Press the key twice (or Shift + Q–Y) to cast at cursor.'}
                  </div>
                </div>
              </div>

              {/* Dispatch Ratio & Full Hotkeys */}
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-3">
                <div className="lg:col-span-2 rounded-xl bg-[#fcfbf7] border border-[#1f2429]/30 p-4 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-[#1f2429] text-xs sm:text-sm">
                    <Swords className="w-4 h-4 text-[#2563eb]" />
                    <span>{isVi ? 'Tỉ lệ xuất quân (Z · X · V)' : 'Dispatch Ratio (Z · X · V)'}</span>
                  </div>
                  <ul className="space-y-1.5 text-xs text-[#46505a] leading-relaxed">
                    <li>
                      <strong className="text-[#1f2429]">50% (Z):</strong>{' '}
                      {isVi
                        ? 'Mặc định cân bằng — luôn giữ lại một nửa quân để thủ nhà.'
                        : 'Balanced default — always leaves half your garrison behind to defend.'}
                    </li>
                    <li>
                      <strong className="text-[#1f2429]">75% (X):</strong>{' '}
                      {isVi
                        ? 'Ép sân nhanh khi quân địch yếu hoặc đang chiếm nhà trung lập.'
                        : 'Strong push when pressing weak rivals or rushing neutral sectors.'}
                    </li>
                    <li>
                      <strong className="text-[#1f2429]">100% (V / Shift):</strong>{' '}
                      {isVi
                        ? 'Dốc toàn lực từ tuyến sau (tránh dùng ở nhà tiền tuyến dễ bị phản công).'
                        : 'All-in surge from safe rear houses (avoid using on exposed frontlines).'}
                    </li>
                  </ul>
                </div>

                <div className="lg:col-span-3 rounded-xl bg-[#fcfbf7] border border-[#1f2429]/30 p-4 space-y-2.5">
                  <div className="flex items-center gap-2 font-bold text-[#1f2429] text-xs sm:text-sm">
                    <Keyboard className="w-4 h-4 text-[#2563eb]" />
                    <span>{isVi ? 'Bảng Phím Tắt Đầy Đủ (PC)' : 'Complete PC Keyboard Shortcuts'}</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                    {[
                      ['1–N / Enter', isVi ? 'Chọn nhà hoặc xuất quân tới số N' : 'Select or attack Base #N'],
                      ['Backspace / Esc', isVi ? 'Xóa số đang gõ / Hủy chọn' : 'Delete digit / Cancel selection'],
                      ['Shift + số', isVi ? 'Gửi 100% quân tới nhà số đó' : 'Send 100% surge to Base #N'],
                      ['Alt + số / L', isVi ? 'Đặt tuyến tiếp tế tự động' : 'Set auto-rally supply line'],
                      ['A / Tab', isVi ? 'Chọn tất cả nhà / Nhảy nhà đầy quân' : 'Select All / Cycle ready base'],
                      ['U', isVi ? 'Nâng cấp các nhà đang chọn' : 'Upgrade selected bases'],
                      ['Z / X / V', isVi ? 'Đổi tỉ lệ gửi 50% / 75% / 100%' : 'Set 50% / 75% / 100% ratio'],
                      ['F / S', isVi ? 'Đổi đội hình / Tốc độ 0.75x–2x' : 'Cycle Formation / Speed 0.75x–2x'],
                      ['Q / W / E', isVi ? 'Không Kích / EMP / Laser Quỹ Đạo' : 'Airstrike / EMP / Orbital Beam'],
                      ['R / T / Y', isVi ? 'Nhảy Dù / Bãi Mìn / Giáp & Xung Phong' : 'Paratroop / Mines / Iron Shield'],
                      ['K / G', isVi ? 'Không vận chở quân / Tiêm kích' : 'Airlift Transport / Fighters'],
                      ['C / 0 / + -', isVi ? 'Về nhà chính / Toàn cảnh / Thu phóng' : 'Home Base / Fit Map / Zoom'],
                      ['← ↑ ↓ → / H / M', isVi ? 'Cuộn bản đồ / Ẩn HUD / Tắt bật tiếng' : 'Pan Camera / Zen HUD / Mute'],
                      ['Space', isVi ? 'Tạm dừng / Tiếp tục trận' : 'Pause / Resume match'],
                    ].map(([k, desc]) => (
                      <div
                        key={k}
                        className="flex items-center justify-between gap-2 rounded-lg bg-[#f2f1ea] px-2.5 py-1.5 border border-[#1f2429]/15"
                      >
                        <kbd className="font-mono-num font-bold text-[#1f2429] text-[11px] shrink-0">
                          {k}
                        </kbd>
                        <span className="text-[11px] text-[#525c66] text-right">
                          {desc}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === 'units' && (
            <>
              {/* 4 Troop Shapes */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wide text-[#4f5963]">
                  {isVi ? '4 Hình Dáng Binh Chủng' : '4 Troop Shape Classes'}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {shapeSummary.map((item) => (
                    <div
                      key={item.shape}
                      className="rounded-xl bg-[#f7f6f0] border-[1.5px] border-[#1f2429]/70 p-3 flex items-start gap-3"
                    >
                      <div className="w-8 h-8 rounded-lg bg-[#fcfbf7] border border-[#1f2429]/40 flex items-center justify-center shrink-0 mt-0.5">
                        <ShapeGlyph shape={item.shape} color={item.color} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-[#1f2429]">
                          {item.title}
                        </div>
                        <p className="text-[11px] sm:text-xs text-[#4f5963] mt-0.5 leading-snug">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* All 12 Building Types */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wide text-[#4f5963]">
                  {isVi ? 'Thông Số Chi Tiết 12 Loại Nhà' : 'All 12 Tactical Base Types'}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {ALL_NODE_KINDS.map((kind) => {
                    const stats = NODE_STATS[kind];
                    const special = isVi ? specialRoleVi[kind] : specialRoleEn[kind];
                    return (
                      <div
                        key={kind}
                        className="rounded-xl bg-[#fcfbf7] border-[1.5px] border-[#1f2429]/40 p-3 flex flex-col justify-between gap-2"
                      >
                        <div className="flex items-start gap-2.5">
                          <div className="w-9 h-9 rounded-lg bg-[#ecebe3] border border-[#1f2429] flex items-center justify-center shrink-0">
                            <NodeKindIcon kind={kind} size={22} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-[#1f2429] leading-tight">
                              {t.nodeNames[kind]}
                            </div>
                            <p className="text-[11px] text-[#525c66] mt-0.5 leading-snug">
                              {special ?? t.nodeDescs[kind]}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-[#1f2429]/10 text-[10px] font-mono-num">
                          <span className="px-1.5 py-0.5 rounded bg-[#ecebe3] text-[#1f2429] font-bold">
                            {shapeLabel(stats.unitShape)}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-[#eef4ff] text-[#1d4ed8] font-bold">
                            {isVi ? 'Chứa' : 'Cap'}: {stats.baseCap}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-[#ecfdf5] text-[#047857] font-bold">
                            {isVi ? 'Sinh' : 'Rate'}: {stats.baseRate}/s
                          </span>
                          {stats.defenseMult > 1.05 && (
                            <span className="px-1.5 py-0.5 rounded bg-[#fef3c7] text-[#92400e] font-bold">
                              {isVi ? 'Giáp' : 'Def'} +{Math.round((stats.defenseMult - 1) * 100)}%
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {tab === 'weapons' && (
            <>
              {/* 2-Step Firing Flow */}
              <div className="rounded-xl bg-[#eef4ff] border-[1.5px] border-[#2563eb] p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#1d4ed8]">
                  <Zap className="w-4 h-4 shrink-0" />
                  <span>
                    {isVi
                      ? 'Quy trình sử dụng Vũ Khí Chiến Thuật (2 bước)'
                      : 'Two-Step Tactical Weapon Firing'}
                  </span>
                </div>
                <ol className="list-decimal list-inside space-y-1 text-xs sm:text-[13px] text-[#1f2429] leading-relaxed">
                  <li>
                    {isVi
                      ? 'Bước 1: Nhấn chọn vũ khí trên thanh dọc ở mép trái màn hình (hoặc nhấn phím Q, W, E, R, T, Y).'
                      : 'Step 1: Select a weapon from the vertical left-edge weapon rail (or press Q, W, E, R, T, Y).'}
                  </li>
                  <li>
                    {isVi
                      ? 'Bước 2: Nhấn chuột/chạm vùng mục tiêu trên bản đồ để bắn — hoặc gõ số nhà mục tiêu, hay nhấn lại phím tắt đó lần 2 (hoặc giữ Shift + phím) để bắn tức thì tại vị trí con trỏ! Nhấn Esc hoặc chuột phải để hủy.'
                      : 'Step 2: Click/tap the target zone, type a base number, or press the same hotkey again (or Shift + key) to instant-cast at your cursor! Press Esc or right-click to cancel.'}
                  </li>
                  <li>
                    {isVi
                      ? 'Năng lượng vũ khí tự hồi liên tục và cộng thêm chuỗi COMBO (+7 đến +22 năng lượng) mỗi khi bạn chiếm liên tiếp các căn cứ mới.'
                      : 'Weapon Energy recharges continuously and earns escalating COMBO bonuses (+7 to +22 energy) on consecutive captures.'}
                  </li>
                  <li>
                    {isVi
                      ? 'Cảnh giác: Các phe địch AI cũng có đủ 6 loại vũ khí trên (theo độ khó). Khi thấy vòng cảnh báo dấu "!" nhấp nháy hoặc bãi mìn/vùng buff mang màu phe địch, hãy né tránh hoặc bật Giáp Thép chống đỡ!'
                      : 'Watch out: Enemy AI factions also wield all 6 weapons (scaled by difficulty). When you spot a pulsing "!" lock-on ring or faction-colored mines/zones, evade or activate Iron Shield!'}
                  </li>
                </ol>
              </div>

              {/* All 6 Weapons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {WEAPON_DEFS.map((w, idx) => (
                  <div
                    key={w.id}
                    className="rounded-xl bg-[#fcfbf7] border-[1.5px] border-[#1f2429] p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-8 h-8 rounded-lg border border-[#1f2429] flex items-center justify-center text-white text-xs font-extrabold font-mono-num shrink-0"
                          style={{ backgroundColor: w.accent }}
                        >
                          {['Q', 'W', 'E', 'R', 'T', 'Y'][idx]}
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[#1f2429] truncate">
                            {isVi ? w.nameVi : w.nameEn}
                          </div>
                          <div className="text-[11px] font-mono-num text-[#525c66]">
                            {isVi ? 'Năng lượng' : 'Cost'}: <strong>{w.energyCost}</strong> ·{' '}
                            {isVi ? 'Hồi chiêu' : 'CD'}: <strong>{w.cooldownSec}s</strong> ·{' '}
                            {isVi ? 'Bán kính' : 'Radius'}: <strong>{w.radius}</strong>
                          </div>
                        </div>
                      </div>
                    </div>
                    <p className="text-xs text-[#353d45] leading-relaxed">
                      {isVi ? w.descVi : w.descEn}
                    </p>
                    <div className="text-[11px] font-semibold text-[#4f5963] bg-[#f2f1ea] rounded-lg px-2.5 py-1.5 border border-[#1f2429]/15">
                      {w.id === 'airstrike' &&
                        (isVi
                          ? 'Mẹo: Bắn đón đầu khi địch kéo quân số lượng lớn qua cầu hoặc tập trung đông.'
                          : 'Tip: Drop ahead of large marching enemy waves crossing bridges.')}
                      {w.id === 'emp' &&
                        (isVi
                          ? 'Mẹo: Khóa họng Pháo Tầm Xa / Tháp Laser của địch ngay trước khi quân ta áp sát.'
                          : 'Tip: Silence enemy Artillery or Laser Prisms right before your assault lands.')}
                      {w.id === 'orbital' &&
                        (isVi
                          ? 'Mẹo: Dùng để xuyên giáp Pháo Đài hoặc Hầm Ngầm cấp cao trước khi vào quân.'
                          : 'Tip: Melt high-level Citadels or Iron Bunkers before committing troops.')}
                      {w.id === 'paratroop' &&
                        (isVi
                          ? 'Mẹo: Cứu nguy nhà sắp thất thủ hoặc thả thẳng sang nhà địch bỏ trống ở hậu phương.'
                          : 'Tip: Rescue endangered bases instantly or backdoor unguarded enemy nodes.')}
                      {w.id === 'minefield' &&
                        (isVi
                          ? 'Mẹo: Gài sẵn trên cầu hoặc cửa ngõ hẹp — mìn tự động phát nổ quét sạch quân địch đi qua.'
                          : 'Tip: Plant on bridges or choke points — mines detonate automatically on passing enemy waves.')}
                      {w.id === 'frenzy' &&
                        (isVi
                          ? 'Mẹo: Bật lên trước khi tổng công hoặc khi nhà tiền tuyến đang bị pháo kích & vây hãm.'
                          : 'Tip: Cast over your frontline before a major push or to shield besieged bases from shells.')}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'tactics' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="rounded-xl bg-[#f7f6f0] border-[1.5px] border-[#1f2429] p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-bold text-[#0369a1]">
                  <Waves className="w-4 h-4 shrink-0" />
                  <span>
                    {isVi
                      ? 'Đô thị · Sông · Biển · Đại dương · Vũ trụ & Hành tinh'
                      : 'Urban · Sea · Ocean · Space & Exoplanet Bridges'}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-[#353d45]">
                  {isVi
                    ? 'Trên bản đồ Sông, Đô thị (cầu vượt/kênh), Biển, Đại dương, Trạm Vũ trụ (cầu plasma) và Hành tinh (khe dung nham), quân đi qua cầu giữ 100% tốc độ. Đi xuyên qua nước, khoảng không hoặc dung nham sẽ bị chậm mạnh — hãy chiếm đầu cầu hoặc dùng Không vận (K) / Nhảy Dù (R) để vượt qua.'
                    : 'Across River, Urban Canal, Coastal Sea, Ocean, Space Orbital Dock (plasma bridges), and Planet Rift maps, crossing bridges keeps 100% march speed. Stepping into water, void, or magma rifts severely slows troops—control bridges or bypass barriers with Airlift (K) or Paratroop Drops (R).'}
                </p>
              </div>

              <div className="rounded-xl bg-[#f7f6f0] border-[1.5px] border-[#1f2429] p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-bold text-[#1d4ed8]">
                  <CloudRain className="w-4 h-4 shrink-0" />
                  <span>{isVi ? 'Thời tiết động (Mưa rào & Bão tuyết)' : 'Dynamic Weather (Rain & Snow)'}</span>
                </div>
                <p className="text-xs leading-relaxed text-[#353d45]">
                  {isVi
                    ? 'Trong trận có thể xuất hiện mưa rào hoặc bão tuyết, làm giảm nhẹ tốc độ hành quân trên toàn bản đồ (hiển thị ngay ở thanh trên cùng). Lúc này hãy ưu tiên nâng cấp nhà và gom quân trước khi xuất kích.'
                    : 'Active rainstorms or snowfall gently reduce unit march velocity across all lanes (shown on the top status bar). Use weather phases to upgrade houses and accumulate troops.'}
                </p>
              </div>

              <div className="rounded-xl bg-[#fcfbf7] border-[1.5px] border-[#1f2429]/40 p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-bold text-[#b45309]">
                  <Coins className="w-4 h-4 shrink-0" />
                  <span>{isVi ? 'Vàng & Nâng Cấp Vĩnh Viễn' : 'Gold & Permanent Armory'}</span>
                </div>
                <p className="text-xs leading-relaxed text-[#353d45]">
                  {isVi
                    ? 'Thắng trận kiếm Vàng và điểm RP xếp hạng. Dùng Vàng trong mục Nâng Cấp để tăng vĩnh viễn Tốc Độ Sinh Quân, Tốc Hành Quân, Sức Chứa, Giáp, Pháo & Kho Vũ Khí — áp dụng cho mọi trận về sau.'
                    : 'Every match awards Gold and seasonal RP. Invest Gold in the Armory Upgrades screen to permanently boost troop production, speed, armor, artillery, and weapon recharge.'}
                </p>
              </div>

              <div className="rounded-xl bg-[#f0fdf4] border-[1.5px] border-[#15803d] p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-bold text-[#15803d]">
                  <Mountain className="w-4 h-4 shrink-0" />
                  <span>{isVi ? 'Địa hình Chiến thuật: Cao nguyên · Rừng · Đầm lầy' : 'Tactical Terrain: Highlands · Forest · Marsh'}</span>
                </div>
                <ul className="space-y-1 text-xs leading-relaxed text-[#353d45]">
                  <li>
                    <strong className="text-[#92400e]">{t.terrainLabels.highland}:</strong>{' '}
                    {t.terrainDescs.highland}
                  </li>
                  <li>
                    <strong className="text-[#166534]">{t.terrainLabels.forest}:</strong>{' '}
                    {t.terrainDescs.forest}
                  </li>
                  <li>
                    <strong className="text-[#0f766e]">{t.terrainLabels.marsh}:</strong>{' '}
                    {t.terrainDescs.marsh}
                  </li>
                </ul>
              </div>

              <div className="rounded-xl bg-[#f0f9ff] border-[1.5px] border-[#0284c7] p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-bold text-[#0369a1]">
                  <Plane className="w-4 h-4 shrink-0" />
                  <span>{isVi ? 'Không Quân & Phòng Không (K / G)' : 'Air Force Wing & Anti-Air (K / G)'}</span>
                </div>
                <p className="text-xs leading-relaxed text-[#353d45]">
                  {isVi
                    ? 'Bật Không vận (K, 10⚡) để điều máy bay chở quân bay thẳng vượt sông, đầm lầy và bãi mìn. Phóng Tiêm kích (G, 22⚡) để bắn hạ máy bay vận tải/ném bom địch và quét bộ binh. Tháp Laser, Đài Radar và Pháo đài cấp 2+ sẽ tự bắn phòng không!'
                    : 'Toggle Airlift (K, 10⚡) to fly transport planes straight across rivers, marshes, and mines. Scramble Fighters (G, 22⚡) to shoot down enemy planes and strafe troops. Laser Prisms, Radars, and Lv2+ defensive bases auto-fire Anti-Air!'}
                </p>
              </div>

              <div className="rounded-xl bg-[#fcfbf7] border-[1.5px] border-[#1f2429]/40 p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-bold text-[#7c3aed]">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>{isVi ? 'Logo Đội Bóng Riêng Từng Phe & Tối ưu máy' : 'Distinct Team Football Crests & Device Fit'}</span>
                </div>
                <p className="text-xs leading-relaxed text-[#353d45]">
                  {isVi
                    ? 'Mỗi phe tham chiến sở hữu một huy hiệu đội bóng riêng (ATM, RMD, BAY, JUV, ARS, UTD...) in trực tiếp lên toàn bộ nhà và thanh phe. Bạn có thể chọn logo & màu áo ở màn hình chính; AI tự chọn logo và màu áo hoàn toàn khác biệt.'
                    : 'Every faction displays its own football club crest (ATM, RMD, BAY, JUV, ARS, UTD...) across all owned bases and the match scoreboard. Pick your club crest and kit color on the main menu—AI factions always pick distinct emblems.'}
                </p>
              </div>

              <div className="rounded-xl bg-[#fff7ed] border-[1.5px] border-[#ea580c] p-4 space-y-2 md:col-span-2">
                <div className="flex items-center gap-2 text-sm font-bold text-[#c2410c]">
                  <Swords className="w-4 h-4 shrink-0" />
                  <span>{isVi ? 'Đấu Binh Chủng Trực Diện & Chuỗi Combo Chinh Phạt' : 'Power-Based Field Duels & Capture Combo Surge'}</span>
                </div>
                <p className="text-xs leading-relaxed text-[#353d45]">
                  {isVi
                    ? 'Khi quân hai phe chạm trán giữa đường, đơn vị hạng nặng (Hình Thoi, Bán Nguyệt) hoặc đang hưởng Xung Phong (viền vàng) có thể thắng áp đảo và sống sót đi tiếp thay vì đổi mạng 1-1. Chiếm liên tiếp các căn cứ trong 9 giây sẽ kích hoạt Chuỗi Combo (x2, x3...), hồi thêm tức thì lượng lớn Năng Lượng Vũ Khí!'
                    : 'When opposing squads collide mid-field, heavy classes (Diamond, Crescent) or Frenzy-rallied troops (gold aura) survive clashes with remaining power instead of trading 1-for-1. Capturing bases within 9s builds a Capture Combo (x2, x3...) that refunds large Weapon Energy surges!'}
                </p>
              </div>

              <div className="rounded-xl bg-[#eff6ff] border-[1.5px] border-[#2563eb] p-4 space-y-2 md:col-span-2">
                <div className="flex items-center gap-2 text-sm font-bold text-[#1d4ed8]">
                  <Zap className="w-4 h-4 shrink-0" />
                  <span>{isVi ? 'Tuyến Tiếp Tế Tự Động & Sĩ Khí Quân Đoàn (4 Sao)' : 'Auto-Rally Supply Lines & 4-Star Army Morale'}</span>
                </div>
                <p className="text-xs leading-relaxed text-[#353d45]">
                  {isVi
                    ? 'Chọn 1 hoặc nhiều nhà rồi bấm nút Tiếp tế (phím L) hoặc Alt+Nhấp vào nhà đích để thiết lập tuyến hậu cần tự động chuyển 50% quân dự trữ lên tiền tuyến định kỳ. Đồng thời, chiếm nhà và thắng giao tranh giúp tích lũy Sĩ Khí (tối đa 4 sao ★★★★), tăng tới +30% tốc chạy, +35% sức mạnh và +25% tốc sinh quân toàn đội hình!'
                    : 'Select one or more bases and tap Rally (key L) or Alt+Click any target base to establish an automatic supply line forwarding 50% reserves periodically. Capturing bases and winning duels builds Army Morale (up to 4 stars ★★★★), granting up to +30% speed, +35% power, and +25% troop production!'}
                </p>
              </div>

              <div className="rounded-xl bg-[#f5f3ff] border-[1.5px] border-[#7c3aed] p-4 space-y-2 md:col-span-2">
                <div className="flex items-center gap-2 text-sm font-bold text-[#6d28d9]">
                  <Compass className="w-4 h-4 shrink-0" />
                  <span>{isVi ? '3 Đội Hình Hành Quân Chiến Thuật (Phím F)' : '3 Tactical Marching Formations (Key F)'}</span>
                </div>
                <ul className="space-y-1 text-xs leading-relaxed text-[#353d45]">
                  <li>
                    <strong className="text-[#1f2429]">{t.formations.arrow}:</strong>{' '}
                    {t.formationDescs.arrow}
                  </li>
                  <li>
                    <strong className="text-[#1f2429]">{t.formations.line}:</strong>{' '}
                    {t.formationDescs.line}
                  </li>
                  <li>
                    <strong className="text-[#1f2429]">{t.formations.squad}:</strong>{' '}
                    {t.formationDescs.squad}
                  </li>
                </ul>
              </div>

              <div className="rounded-xl bg-[#fefce8] border-[1.5px] border-[#ca8a04] p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-bold text-[#a16207]">
                  <Package className="w-4 h-4 shrink-0" />
                  <span>{isVi ? 'Hòm Tiếp Tế Thả Dù Chiến Trường' : 'Parachuted Battlefield Supply Crates'}</span>
                </div>
                <p className="text-xs leading-relaxed text-[#353d45]">
                  {isVi
                    ? 'Định kỳ có hòm tiếp tế thả dù xuống các tuyến tranh chấp (hiện thùng vàng lơ lửng trên bản đồ). Phe nào điều quân đi ngang nhặt trước sẽ nhận +28⚡ Năng lượng, +12 Quân tiếp viện, +24 Sĩ khí hoặc Siêu Tốc 8.5s (+22% tốc & công)!'
                    : 'Supply crates periodically parachute into contested lanes (marked with gold crate drops on the map). Marching troops that reach a crate claim +28⚡ Energy, +12 Troops, +24 Morale, or 8.5s Overdrive (+22% speed & power)!'}
                </p>
              </div>

              <div className="rounded-xl bg-[#f1f5f9] border-[1.5px] border-[#334155] p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-bold text-[#1e293b]">
                  <MapIcon className="w-4 h-4 shrink-0 text-[#2563eb]" />
                  <span>{isVi ? 'Giao Diện Bản Đồ Linh Hoạt' : 'Flexible Map View & Camera Controls'}</span>
                </div>
                <p className="text-xs leading-relaxed text-[#353d45]">
                  {isVi
                    ? 'Mở nút Bản đồ góc trên phải để đổi ngay 3 giao diện (Giấy sáng · Radar đêm · Bản vẽ xanh), chỉnh cỡ nhà (Nhỏ/Chuẩn/Lớn), xoay bản đồ 90°, hoặc bật Chế độ sạch HUD (H). Nhấp đúp khoảng trống để phóng to/thu gọn nhanh!'
                    : 'Open the top-right Map View menu anytime to switch themes (Paper · Night Radar · Blueprint), resize bases (Compact/Standard/Large), rotate the map 90°, or enable Zen View (H). Double-tap empty ground to smart-zoom!'}
                </p>
              </div>

              <div className="md:col-span-2 rounded-xl bg-[#eef4ff] border-[1.5px] border-[#2563eb] p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-bold text-[#1d4ed8]">
                  <Film className="w-4 h-4 shrink-0" />
                  <span>{isVi ? 'Ghi Hình Phát Lại & Khoảnh Khắc Highlight Ngoại Tuyến' : 'Offline Match Replay & Highlight Theater'}</span>
                </div>
                <p className="text-xs leading-relaxed text-[#353d45]">
                  {isVi
                    ? 'Mỗi trận đấu tự động ghi lại diễn biến chiếm căn cứ, đòn không kích/laser và các pha tổng công. Sau khi thắng trận (hoặc vào Bảng Xếp Hạng → Lịch Sử Đấu), nhấn Xem Phát Lại để tua 1x–4x và nhảy thẳng tới từng pha Highlight!'
                    : 'Every match automatically records troop surges, node captures, and weapon strikes locally. Open Watch Replay right from Victory/Defeat or via Leaderboards → Match History to scrub playback at 1x–4x and jump directly to Highlight clips!'}
                </p>
              </div>

              <div className="md:col-span-2 rounded-xl bg-[#ecfdf5] border-[1.5px] border-[#059669] p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#065f46]">
                  <Flame className="w-4 h-4 shrink-0" />
                  <span>{isVi ? '3 Nguyên Tắc Vàng Để Thắng Nhanh (3 Sao)' : '3 Golden Rules for 3-Star Clears'}</span>
                </div>
                <ul className="list-disc list-inside text-xs text-[#065f46] space-y-1 leading-relaxed">
                  <li>
                    {isVi
                      ? 'Mở màn chiếm ngay 1–2 nhà trung lập ít quân gần nhất thay vì lao vào nhà địch ngay.'
                      : 'Open by grabbing 1–2 low-garrison neutral bases nearby before clashing with rival armies.'}
                  </li>
                  <li>
                    {isVi
                      ? 'Luôn nâng cấp sớm Xưởng Quân (sinh nhanh) và Đài Chỉ Huy (buff đồng minh xung quanh).'
                      : 'Prioritize early upgrades on Forges (rapid output) and War Beacons (allied aura).'}
                  </li>
                  <li>
                    {isVi
                      ? 'Để ý đường đạn pháo & kết hợp EMP + Tổng công 75%/100% để dứt điểm pháo đài chủ lực của AI.'
                      : 'Time EMP blasts with 75%/100% multi-base pushes to break enemy fortress hubs cleanly.'}
                  </li>
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3 sm:py-3.5 border-t border-[#1f2429]/20 bg-[#ecebe3] flex items-center justify-between gap-2">
          <span className="text-[11px] sm:text-xs text-[#4f5963] truncate">
            {isVi
              ? 'Mọi dữ liệu chiến dịch, vàng & nâng cấp đều lưu tự động trên máy.'
              : 'All campaign progress, gold, and upgrades are saved automatically on your device.'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="btn-ink-primary min-h-[42px] px-5 rounded-xl sm:rounded-lg text-sm font-semibold cursor-pointer transition-all shrink-0"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
}
