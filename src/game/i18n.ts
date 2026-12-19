import { Difficulty, FlexibleTerrainOption, Language, MapRenderTheme, MapSize, MapStyle, NodeKind, NodeSizePreset, SkirmishTerrainPreset, TerrainZoneKind } from './types';

export interface Translations {
  subtitle: string;
  playCampaign: string;
  quickSkirmish: string;
  leaderboards: string;
  controlsHint: string;
  controlsHintMobile: string;
  offlineRank: string;
  winRate: string;
  streak: string;
  campaignTitle: string;
  campaignSubtitle: string;
  skirmishTitle: string;
  skirmishSubtitle: string;
  factions: string;
  mapSize: string;
  difficulty: string;
  mapStyle: string;
  startMatch: string;
  close: string;
  back: string;
  pauseTitle: string;
  resume: string;
  restart: string;
  mainMenu: string;
  victoryTitle: string;
  defeatTitle: string;
  nextSector: string;
  playAgain: string;
  score: string;
  clearTime: string;
  parTime: string;
  ratingChange: string;
  nodesCaptured: string;
  unitsSent: string;
  newRecord: string;
  promoted: string;
  selectAll: string;
  upgradeTip: string;
  dragTip: string;
  sendRatio: string;
  speed: string;
  soundOn: string;
  soundOff: string;
  musicOn: string;
  musicOff: string;
  pause: string;
  tabLadder: string;
  tabRecords: string;
  tabHistory: string;
  filterAll: string;
  filterDivision: string;
  filterTop10: string;
  colRank: string;
  colCommander: string;
  colDivision: string;
  colRating: string;
  colRecord: string;
  colWinRate: string;
  colAvgTime: string;
  colSector: string;
  colPar: string;
  colBestTime: string;
  colBestScore: string;
  colStars: string;
  colResult: string;
  colMode: string;
  colDelta: string;
  editCallsign: string;
  save: string;
  cancel: string;
  resetProgress: string;
  resetConfirm: string;
  winLabel: string;
  lossLabel: string;
  noHistory: string;
  notCleared: string;
  modeCampaign: string;
  modeSkirmish: string;
  modeEndless: string;
  youTag: string;
  legendTitle: string;
  nodeNames: Record<NodeKind, string>;
  nodeDescs: Record<NodeKind, string>;
  difficulties: Record<Difficulty, string>;
  mapSizes: Record<MapSize, string>;
  mapStyles: Record<MapStyle, string>;
  totalStars: string;
  peakRating: string;
  sectorUnlocked: string;
  sectorCleared: string;
  upgrades: string;
  upgradesTitle: string;
  upgradesSubtitle: string;
  goldLabel: string;
  coinsEarned: string;
  upgradeBtn: string;
  maxLevel: string;
  levelLabel: string;
  tabClassic: string;
  tabRiver: string;
  tabWorld: string;
  tabConquest: string;
  tabEndless: string;
  riverToggle: string;
  riverOn: string;
  riverOff: string;
  riverHint: string;
  weaponSelectHint: string;
  weaponNeedEnergy: string;
  weaponsSectionTitle: string;
  buildingsSectionTitle: string;
  installApp: string;
  installMobileGuideTitle: string;
  installIOSLine1: string;
  installIOSLine2: string;
  installAndroidLine1: string;
  installAndroidLine2: string;
  offlineReady: string;
  syncCheck: string;
  syncChecking: string;
  syncUpToDate: string;
  syncUpdating: string;
  syncNewAvailable: string;
  syncApplyNow: string;
  syncOffline: string;
  syncOneWayHint: string;
  showTacticalAdvice: string;
  hideTacticalAdvice: string;
  deviceCompatBtn: string;
  deviceCompatTitle: string;
  deviceCompatHint: string;
  orientationLabel: string;
  orientationAuto: string;
  orientationLandscape: string;
  orientationPortrait: string;
  optimizeNow: string;
  optimizedDone: string;
  detectedScreen: string;
  landscapeSupportNote: string;
  customizeClub: string;
  customizeClubTitle: string;
  customizeClubSubtitle: string;
  chooseLogoLabel: string;
  chooseColorLabel: string;
  clubNameLabel: string;
  victoryClubBadge: string;
  championLabel: string;
  weatherRain: string;
  weatherSnow: string;
  weatherSpeedTag: string;
  guideBtn: string;
  rallyBtn: string;
  rallyClearBtn: string;
  rallyAimHint: string;
  moraleLabel: string;
  formationLabel: string;
  formationHotkeyHint: string;
  formations: Record<'arrow' | 'line' | 'squad', string>;
  formationDescs: Record<'arrow' | 'line' | 'squad', string>;
  collapseHud: string;
  expandHud: string;
  airliftBtn: string;
  airliftShort: string;
  fighterBtn: string;
  fighterShort: string;
  airModeHint: string;
  terrainLabels: Record<TerrainZoneKind, string>;
  terrainDescs: Record<TerrainZoneKind, string>;
  skirmishTerrainLabel: string;
  skirmishTerrains: Record<SkirmishTerrainPreset, string>;
  mapViewBtn: string;
  mapThemeLabel: string;
  mapThemes: Record<MapRenderTheme, string>;
  nodeSizeLabel: string;
  nodeSizes: Record<NodeSizePreset, string>;
  rotateMapBtn: string;
  centerHomeBtn: string;
  fitMapBtn: string;
  zenHudBtn: string;
  showHudBtn: string;
  overdriveTag: string;
  skirmishEnergyLabel: string;
  skirmishEnergyStandard: string;
  skirmishEnergyHigh: string;
  skirmishCratesLabel: string;
  cratesOn: string;
  cratesOff: string;
  randomMapBtn: string;
  watchReplay: string;
  replayTitle: string;
  replaySubtitle: string;
  highlightsLabel: string;
  noHighlights: string;
  playReplay: string;
  pauseReplay: string;
  restartReplay: string;
  prevHighlight: string;
  nextHighlight: string;
  replayBadge: string;
  noReplaySaved: string;
  radioOn: string;
  radioOff: string;
  deselectBtn: string;
  continueSectorBtn: string;
  allSectorsCleared: string;
  forceCurveTitle: string;
  batterySaverOn: string;
  batterySaverOff: string;
  batterySaverHint: string;
  weaponSectionRestrictedTitle: string;
  weaponQuotaLabel: string;
  weaponLockSectorHint: string;
  weaponCapReached: string;
  weaponResetBtn: string;
  flexTerrainLabel: string;
  flexTerrainOptions: Record<FlexibleTerrainOption, string>;
  endlessBannerTitle: string;
  endlessBannerDesc: string;
  endlessBestFloorLabel: string;
  endlessNextFloorBtn: string;
  endlessPlayFloorBtn: string;
  endlessRerollSeedBtn: string;
  endlessFloorLabel: string;
  endlessLoadMoreBtn: string;
  endlessQuickLaunchBtn: string;
  endlessSeedTag: string;
  audioSettingsBtn: string;
  audioSettingsTitle: string;
  sfxToggleLabel: string;
  musicToggleLabel: string;
  speechToggleLabel: string;
  audioOnTag: string;
  audioOffTag: string;
  nodeNumberPrompt: string;
  nodeNumberHint: string;
  nodeNumbersOn: string;
  nodeNumbersOff: string;
  doctrineBtn: string;
  doctrineTitle: string;
  doctrineSubtitle: string;
  doctrineActiveTag: string;
  doctrineSelectAction: string;
  doctrineFooterHint: string;
  doctrineLabelShort: string;
  dailyMissionsBtn: string;
  dailyMissionsTitle: string;
  dailyMissionsSubtitle: string;
  dailyProgressLabel: string;
  dailyClaimBtn: string;
  dailyClaimedBtn: string;
  dailyInProgressTag: string;
  dailyFooterHint: string;
  lastStandTag: string;
  supplyStrainTag: string;
}

export const I18N: Record<Language, Translations> = {
  vi: {
    subtitle: 'Chiến thuật chiếm điểm thời gian thực ngoại tuyến · Bảng xếp hạng mùa giải',
    playCampaign: 'Chơi Chiến Dịch',
    quickSkirmish: 'Đấu Nhanh AI',
    leaderboards: 'Bảng Xếp Hạng',
    controlsHint: 'Kéo điểm hoặc bấm số nhà 1–N để điều quân · Z/X/V Tỉ lệ · Q–Y Vũ khí · A Chọn tất cả · U Nâng cấp · Space Tạm dừng',
    controlsHintMobile: 'Chạm & kéo để xuất quân · Vuốt qua nhiều nhà để tổng công · Chạm 2 lần nâng nhà',
    offlineRank: 'Hạng',
    winRate: 'Tỉ lệ thắng',
    streak: 'Chuỗi thắng',
    campaignTitle: 'Chiến Dịch & Bản Đồ Thế Giới',
    campaignSubtitle: 'Chinh phục từng bản đồ, phá mốc thời gian chuẩn để đạt 3 sao và leo bảng xếp hạng.',
    skirmishTitle: 'Tùy Chỉnh Trận Đấu Nhanh',
    skirmishSubtitle: 'Tạo bản đồ ngẫu nhiên ngoại tuyến với tối đa 4 phe AI và nhận điểm xếp hạng RP.',
    factions: 'Số phe tham chiến',
    mapSize: 'Kích thước bản đồ',
    difficulty: 'Độ khó AI',
    mapStyle: 'Địa hình chiến thuật',
    startMatch: 'Bắt Đầu Trận',
    close: 'Đóng',
    back: 'Quay lại',
    pauseTitle: 'Trận Đấu Tạm Dừng',
    resume: 'Tiếp Tục',
    restart: 'Đánh Lại',
    mainMenu: 'Màn Hình Chính',
    victoryTitle: 'Chiến Thắng',
    defeatTitle: 'Thất Bại',
    nextSector: 'Khu Vực Tiếp Theo',
    playAgain: 'Chơi Lại',
    score: 'Điểm trận',
    clearTime: 'Thời gian',
    parTime: 'Mốc chuẩn',
    ratingChange: 'Điểm hạng',
    nodesCaptured: 'Điểm đã chiếm',
    unitsSent: 'Quân đã điều',
    newRecord: 'Kỷ lục mới',
    promoted: 'Thăng hạng',
    selectAll: 'Chọn tất cả (A)',
    upgradeTip: 'Nhấp đúp điểm có mũi tên vàng để nâng cấp',
    dragTip: 'Kéo từ điểm xanh sang mục tiêu để xuất quân',
    sendRatio: 'Tỉ lệ gửi',
    speed: 'Tốc độ',
    soundOn: 'Hiệu ứng SFX: Bật',
    soundOff: 'Hiệu ứng SFX: Tắt',
    musicOn: 'Nhạc nền: Bật',
    musicOff: 'Nhạc nền: Tắt',
    pause: 'Tạm dừng',
    tabLadder: 'Xếp Hạng Mùa',
    tabRecords: 'Kỷ Lục Bản Đồ',
    tabHistory: 'Lịch Sử Đấu',
    filterAll: 'Tất cả (25)',
    filterDivision: 'Cùng hạng',
    filterTop10: 'Top 10',
    colRank: 'Hạng',
    colCommander: 'Chỉ huy',
    colDivision: 'Bậc',
    colRating: 'Điểm RP',
    colRecord: 'Thắng / Trận',
    colWinRate: 'Tỉ lệ',
    colAvgTime: 'TB thắng',
    colSector: 'Khu vực',
    colPar: 'Mốc vàng',
    colBestTime: 'Nhanh nhất',
    colBestScore: 'Điểm cao nhất',
    colStars: 'Sao',
    colResult: 'Kết quả',
    colMode: 'Chế độ',
    colDelta: 'Biến động RP',
    editCallsign: 'Đổi tên',
    save: 'Lưu',
    cancel: 'Hủy',
    resetProgress: 'Xóa dữ liệu cục bộ',
    resetConfirm: 'Xác nhận xóa?',
    winLabel: 'Thắng',
    lossLabel: 'Thua',
    noHistory: 'Chưa có trận đấu nào được ghi nhận. Hoàn thành một trận để lên bảng xếp hạng.',
    notCleared: 'Chưa hoàn thành',
    modeCampaign: 'Chiến dịch',
    modeSkirmish: 'Đấu nhanh',
    modeEndless: 'Vô tận ∞',
    youTag: 'Bạn',
    legendTitle: 'Loại điểm chiến thuật',
    nodeNames: {
      outpost: 'Tiền Đồn (Tròn)',
      citadel: 'Pháo Đài (Thoi)',
      forge: 'Xưởng Quân (Tròn)',
      spire: 'Tháp Nhanh (Tam Giác)',
      artillery: 'Pháo Tầm Xa',
      bastion: 'Lũy Thép (Hình Thoi)',
      sanctuary: 'Nguyệt Các (Bán Nguyệt)',
      arsenal: 'Trại Đột Kích (Tam Giác)',
      laser: 'Tháp Laser (Tam Giác)',
      mortar: 'Pháo Cối (Hình Thoi)',
      radar: 'Đài Chỉ Huy (Bán Nguyệt)',
      bunker: 'Hầm Ngầm (Hình Thoi)',
    },
    nodeDescs: {
      outpost: 'Quân hình tròn cân bằng công thủ',
      citadel: 'Quân hình thoi (+15% sức đánh), giáp dày +38%',
      forge: 'Sinh quân hình tròn cực nhanh gấp 1.6 lần',
      spire: 'Quân tam giác siêu tốc (+42% tốc độ)',
      artillery: 'Tự bắn pháo nổ lan tầm xa + quân tròn',
      bastion: 'Quân hình thoi hạng nặng (+32% sức đánh)',
      sanctuary: 'Quân bán nguyệt cơ động (+18% tốc & sức đánh)',
      arsenal: 'Quân tam giác xung kích nhanh (+32% tốc, sinh nhanh)',
      laser: 'Bắn tia laser diệt quân địch áp sát + quân tam giác',
      mortar: 'Bắn đạn pháo cối hạng nặng nổ lan rộng + quân thoi',
      radar: 'Tăng +25% tốc sinh quân đồng minh xung quanh + bán nguyệt',
      bunker: 'Siêu phòng thủ (+55% giáp, chứa 100 quân) + quân thoi',
    },
    difficulties: {
      easy: 'Dễ',
      normal: 'Thường',
      hard: 'Khó',
      grandmaster: 'Cao Thủ',
    },
    mapSizes: {
      small: 'Nhỏ (9 điểm)',
      medium: 'Vừa (14 điểm)',
      large: 'Lớn (19 điểm)',
    },
    mapStyles: {
      balanced: 'Cân bằng',
      fortress: 'Pháo đài',
      blitz: 'Tốc chiến',
    },
    totalStars: 'Tổng sao',
    peakRating: 'Đỉnh cao',
    sectorUnlocked: 'Mở khóa',
    sectorCleared: 'Đã vượt',
    upgrades: 'Nâng Cấp',
    upgradesTitle: 'Xưởng Nâng Cấp Quân Đội',
    upgradesSubtitle: 'Dùng Vàng kiếm được sau mỗi trận để nâng cấp vĩnh viễn sức mạnh cho quân Xanh.',
    goldLabel: 'Vàng',
    coinsEarned: 'Thưởng vàng',
    upgradeBtn: 'Nâng cấp',
    maxLevel: 'Tối đa',
    levelLabel: 'Cấp',
    tabClassic: 'Chiến Dịch (70)',
    tabRiver: 'Sông & Cầu (50)',
    tabWorld: 'Thế Giới (50)',
    tabConquest: 'Chinh Phạt (1250)',
    tabEndless: 'Vô Tận ∞',
    riverToggle: 'Địa hình sông & cầu',
    riverOn: 'Có sông & cầu',
    riverOff: 'Đồng bằng',
    riverHint: 'Đi qua cầu giữ nguyên tốc độ · Lội sông/biển sẽ chậm hơn',
    weaponSelectHint: 'Chọn khu vực bắn trên bản đồ (chạm/kéo để ngắm)',
    weaponNeedEnergy: 'Chưa đủ năng lượng',
    weaponsSectionTitle: 'Vũ Khí Chiến Thuật (Dùng trong trận)',
    buildingsSectionTitle: 'Nâng Cấp Nhà & Binh Chủng',
    installApp: 'Tải về điện thoại',
    installMobileGuideTitle: 'Cài đặt Point War về điện thoại',
    installIOSLine1: 'Trên iPhone / iPad (Safari): Nhấn nút Chia sẻ (biểu tượng mũi tên lên) ở thanh dưới.',
    installIOSLine2: 'Chọn "Thêm vào MH chính" (Add to Home Screen) để chơi toàn màn hình ngoại tuyến.',
    installAndroidLine1: 'Trên Android (Chrome): Nhấn dấu 3 chấm góc trên phải trình duyệt.',
    installAndroidLine2: 'Chọn "Cài đặt ứng dụng" (Install App) để tải icon về màn hình chính.',
    offlineReady: 'Chế độ ngoại tuyến — Dữ liệu đang lưu cục bộ',
    syncCheck: 'Tải cập nhật mới',
    syncChecking: 'Đang kiểm tra...',
    syncUpToDate: 'Đã mới nhất',
    syncUpdating: 'Đang tải thay đổi...',
    syncNewAvailable: 'Có thay đổi mới từ máy chủ',
    syncApplyNow: 'Tải cập nhật',
    syncOffline: 'Đang ngoại tuyến',
    syncOneWayHint: 'Chỉ tải phần thay đổi từ máy chủ về máy · Không gửi dữ liệu máy lên',
    showTacticalAdvice: 'Xem Gợi Ý Chiến Thuật',
    hideTacticalAdvice: 'Ẩn Gợi Ý Chiến Thuật',
    deviceCompatBtn: 'Thiết bị',
    deviceCompatTitle: 'Chọn dòng máy tương thích',
    deviceCompatHint: 'Tự căn chỉnh vùng tai thỏ/Dynamic Island, kích thước nhà và góc xoay bản đồ.',
    orientationLabel: 'Hướng màn hình chiến dịch',
    orientationAuto: 'Tự xoay theo máy',
    orientationLandscape: 'Xoay ngang (Rộng)',
    orientationPortrait: 'Dọc (1 tay)',
    optimizeNow: 'Tối ưu ngay',
    optimizedDone: 'Đã tối ưu giao diện',
    detectedScreen: 'Màn hình hiện tại',
    landscapeSupportNote: 'Hỗ trợ xoay ngang điện thoại bất cứ lúc nào khi chơi chiến dịch.',
    customizeClub: 'Logo & Màu CLB',
    customizeClubTitle: 'Chọn Logo & Màu Sắc CLB',
    customizeClubSubtitle: 'Tùy chỉnh huy hiệu đội bóng và màu áo thi đấu. Hiển thị trên toàn bộ nhà của bạn và màn hình Chiến Thắng.',
    chooseLogoLabel: 'Chọn Logo Đội Bóng (12 mẫu)',
    chooseColorLabel: 'Chọn Màu Sắc Đội Bóng',
    clubNameLabel: 'Tên Câu Lạc Bộ / Chỉ Huy',
    victoryClubBadge: 'Huy Hiệu Chiến Thắng',
    championLabel: 'Nhà Vô Địch',
    weatherRain: 'Mưa rào',
    weatherSnow: 'Bão tuyết',
    weatherSpeedTag: 'tốc hành quân',
    guideBtn: 'Hướng Dẫn Chi Tiết',
    rallyBtn: 'Tiếp tế',
    rallyClearBtn: 'Hủy tuyến',
    rallyAimHint: 'Chọn nhà đích để tự động tiếp tế quân định kỳ (hoặc nhấn lại để hủy)',
    moraleLabel: 'Sĩ khí',
    formationLabel: 'Đội hình',
    formationHotkeyHint: 'Đổi đội hình (F)',
    formations: {
      arrow: 'Mũi tên',
      line: 'Đường thẳng',
      squad: 'Tổ đội',
    },
    formationDescs: {
      arrow: 'Đội hình chữ V xung kích (+5% tốc · +10% sức phá thành)',
      line: 'Hành quân thẳng hàng xuyên cầu gọn gàng (+10% tốc hành quân)',
      squad: 'Tách từng tổ đội ô vuông bọc lót (+14% giáp đấu tay đôi · +8% công)',
    },
    collapseHud: 'Thu gọn bảng thông tin',
    expandHud: 'Mở rộng bảng thông tin',
    airliftBtn: 'Không vận',
    airliftShort: 'Vận tải',
    fighterBtn: 'Tiêm kích',
    fighterShort: 'Chiến đấu',
    airModeHint: 'Kéo từ nhà bạn sang mục tiêu để máy bay chở quân bay thẳng vượt sông/đầm lầy (10⚡)',
    terrainLabels: {
      highland: 'Cao nguyên',
      forest: 'Rừng rậm',
      marsh: 'Đầm lầy',
    },
    terrainDescs: {
      highland: '+18% giáp & tầm bắn pháo/laser/radar · hành quân dốc chậm hơn (0.74x)',
      forest: 'Giảm 58% sát thương đạn pháo & không kích · hành quân 0.86x',
      marsh: 'Bùn lầy làm chậm mạnh tốc độ hành quân (0.64x) — nên dùng Không vận bay qua',
    },
    skirmishTerrainLabel: 'Địa hình linh hoạt & Môi trường',
    skirmishTerrains: {
      auto_flex: 'Linh hoạt (Tự biến hóa)',
      plains: 'Đồng bằng thoáng',
      tactical: 'Núi, Rừng & Đầm lầy',
      urban: 'Đô thị & Đại lộ',
      river: 'Sông & Cầu biến thể',
      sea: 'Biển duyên hải',
      archipelago: 'Đại dương & Quần đảo',
      space: 'Vũ trụ & Trạm quỹ đạo',
      planet: 'Hành tinh ngoại lai',
      all: 'Tổng hợp (Sông + Địa hình)',
    },
    mapViewBtn: 'Bản đồ',
    mapThemeLabel: 'Giao diện bản đồ',
    mapThemes: {
      paper: 'Giấy sáng',
      night: 'Radar đêm',
      blueprint: 'Bản vẽ xanh',
    },
    nodeSizeLabel: 'Cỡ nhà',
    nodeSizes: {
      compact: 'Nhỏ',
      normal: 'Chuẩn',
      large: 'Lớn',
    },
    rotateMapBtn: 'Xoay 90°',
    centerHomeBtn: 'Về căn cứ (C)',
    fitMapBtn: 'Toàn cảnh (0)',
    zenHudBtn: 'Ẩn bớt HUD (H)',
    showHudBtn: 'Mở HUD',
    overdriveTag: 'Siêu tốc',
    skirmishEnergyLabel: 'Năng lượng khởi đầu',
    skirmishEnergyStandard: 'Chuẩn (45⚡)',
    skirmishEnergyHigh: 'Tổng lực (85⚡)',
    skirmishCratesLabel: 'Hòm tiếp tế trên bản đồ',
    cratesOn: 'Bật (Rơi định kỳ)',
    cratesOff: 'Tắt',
    randomMapBtn: 'Ngẫu nhiên',
    watchReplay: 'Xem Phát Lại & Highlight',
    replayTitle: 'Phát Lại Trận Đấu & Highlight',
    replaySubtitle: 'Tua lại diễn biến chiến trường, đội hình hành quân và các pha lật kèo quyết định.',
    highlightsLabel: 'Khoảnh Khắc Nổi Bật',
    noHighlights: 'Không có điểm nhấn đặc biệt trong trận này.',
    playReplay: 'Phát',
    pauseReplay: 'Tạm dừng',
    restartReplay: 'Từ đầu',
    prevHighlight: 'Pha trước',
    nextHighlight: 'Pha sau',
    replayBadge: 'Replay',
    noReplaySaved: 'Bản phát lại của trận này không còn lưu trên máy.',
    radioOn: 'Radio chỉ huy: Bật',
    radioOff: 'Radio chỉ huy: Tắt',
    deselectBtn: 'Bỏ chọn',
    continueSectorBtn: 'Chơi tiếp màn',
    allSectorsCleared: 'Đã chinh phục tất cả màn trong mục này!',
    forceCurveTitle: 'Biểu đồ tương quan lực lượng',
    batterySaverOn: 'Tiết kiệm pin: Bật (30 FPS)',
    batterySaverOff: 'Tiết kiệm pin: Tắt (60 FPS)',
    batterySaverHint: 'Giảm 30 FPS, hạ độ phân giải nền & hiệu ứng nặng giúp máy mát và lâu hết pin hơn.',
    weaponSectionRestrictedTitle: 'Vũ Khí Chiến Thuật (Giới Hạn Cân Bằng)',
    weaponQuotaLabel: 'Hạn mức điểm vũ khí',
    weaponLockSectorHint: 'Cần thắng {req} màn ({cur}/{req})',
    weaponCapReached: 'Đã đạt hạn mức 5/5 điểm',
    weaponResetBtn: 'Hoàn vàng vũ khí',
    flexTerrainLabel: 'Địa hình linh hoạt',
    flexTerrainOptions: {
      original: 'Gốc mặc định',
      auto_flex: 'Ngẫu nhiên linh hoạt',
      urban: 'Đô thị',
      river_cross: 'Sông & Cầu',
      sea: 'Biển',
      archipelago: 'Đại dương',
      highland_ridge: 'Cao nguyên & Rừng',
      space: 'Vũ trụ',
      planet: 'Hành tinh',
    },
    endlessBannerTitle: 'Bản Đồ Vô Tận ∞ — Khám Phá Không Giới Hạn',
    endlessBannerDesc: 'Tự sinh vô hạn bản đồ Đô thị, Biển, Đại dương, Vũ trụ, Hành tinh và Sông núi theo seed tùy biến.',
    endlessBestFloorLabel: 'Kỷ lục tầng',
    endlessNextFloorBtn: 'Tầng Tiếp Theo',
    endlessPlayFloorBtn: 'Chinh Phục Tầng',
    endlessRerollSeedBtn: 'Tạo Seed Mới ∞',
    endlessFloorLabel: 'Tầng',
    endlessLoadMoreBtn: 'Sinh thêm 24 map vô tận',
    endlessQuickLaunchBtn: 'Chơi ngay map vô tận',
    endlessSeedTag: 'Seed ngẫu nhiên',
    audioSettingsBtn: 'Âm thanh',
    audioSettingsTitle: 'Cài Đặt Âm Thanh',
    sfxToggleLabel: 'Hiệu ứng (SFX)',
    musicToggleLabel: 'Nhạc nền',
    speechToggleLabel: 'Lời nói (Radio)',
    audioOnTag: 'Bật',
    audioOffTag: 'Tắt',
    nodeNumberPrompt: 'Chọn nhà số',
    nodeNumberHint: 'Enter xác nhận · Backspace xóa · Esc hủy',
    nodeNumbersOn: 'Số nhà (PC): Hiện',
    nodeNumbersOff: 'Số nhà (PC): Ẩn',
    doctrineBtn: 'Học Thuyết',
    doctrineTitle: 'Học Thuyết Chỉ Huy',
    doctrineSubtitle: 'Chọn phong cách tác chiến chủ đạo áp dụng trực tiếp vào mọi trận đánh.',
    doctrineActiveTag: 'Đang kích hoạt',
    doctrineSelectAction: 'Chọn học thuyết',
    doctrineFooterHint: 'Đổi miễn phí trước trận · Áp dụng cho Chiến Dịch, Đấu Nhanh & Vô Tận.',
    doctrineLabelShort: 'Học thuyết tác chiến',
    dailyMissionsBtn: 'Nhiệm Vụ Ngày',
    dailyMissionsTitle: 'Nhiệm Vụ Chiến Thuật Ngày',
    dailyMissionsSubtitle: '3 mục tiêu ngẫu nhiên mỗi ngày — hoàn thành để nhận thêm Vàng nâng cấp quân.',
    dailyProgressLabel: 'Tiến độ',
    dailyClaimBtn: 'Nhận',
    dailyClaimedBtn: 'Đã nhận',
    dailyInProgressTag: 'Đang thực hiện',
    dailyFooterHint: 'Tự làm mới sang ngày mới theo đồng hồ trên thiết bị (100% ngoại tuyến).',
    lastStandTag: 'Quyết tử +25%',
    supplyStrainTag: 'Giãn tiếp tế',
  },
  en: {
    subtitle: 'Offline real-time node conquest strategy · Local ranked leaderboards',
    playCampaign: 'Play Campaign',
    quickSkirmish: 'Quick Skirmish',
    leaderboards: 'Leaderboards',
    controlsHint: 'Drag nodes or press base numbers 1–N to command · Z/X/V Ratio · Q–Y Weapons · A All · U Upgrade · Space Pause',
    controlsHintMobile: 'Touch & drag to attack · Sweep houses to chain-send · Double-tap to upgrade',
    offlineRank: 'Rank',
    winRate: 'Win Rate',
    streak: 'Streak',
    campaignTitle: 'Campaign & World Maps',
    campaignSubtitle: 'Conquer handcrafted tactical arenas, beat par times for 3 stars, and climb the offline ladder.',
    skirmishTitle: 'Custom Offline Skirmish',
    skirmishSubtitle: 'Generate balanced offline battlefields with up to 4 AI factions and earn Ranked Points.',
    factions: 'Factions',
    mapSize: 'Map Size',
    difficulty: 'AI Difficulty',
    mapStyle: 'Arena Style',
    startMatch: 'Start Match',
    close: 'Close',
    back: 'Back',
    pauseTitle: 'Match Paused',
    resume: 'Resume',
    restart: 'Restart',
    mainMenu: 'Main Menu',
    victoryTitle: 'Victory',
    defeatTitle: 'Defeat',
    nextSector: 'Next Sector',
    playAgain: 'Play Again',
    score: 'Match Score',
    clearTime: 'Clear Time',
    parTime: 'Par Time',
    ratingChange: 'Rating',
    nodesCaptured: 'Captured',
    unitsSent: 'Units Sent',
    newRecord: 'New Record',
    promoted: 'Promoted',
    selectAll: 'Select All (A)',
    upgradeTip: 'Double-click any marked node to upgrade',
    dragTip: 'Drag from a blue node to any target to attack or reinforce',
    sendRatio: 'Send',
    speed: 'Speed',
    soundOn: 'SFX: On',
    soundOff: 'SFX: Off',
    musicOn: 'Music: On',
    musicOff: 'Music: Off',
    pause: 'Pause',
    tabLadder: 'Season Ladder',
    tabRecords: 'Map Records',
    tabHistory: 'Match History',
    filterAll: 'All (25)',
    filterDivision: 'My Division',
    filterTop10: 'Top 10',
    colRank: 'Rank',
    colCommander: 'Commander',
    colDivision: 'Division',
    colRating: 'Rating RP',
    colRecord: 'W / M',
    colWinRate: 'Win %',
    colAvgTime: 'Avg Clear',
    colSector: 'Sector',
    colPar: 'Gold Par',
    colBestTime: 'Best Time',
    colBestScore: 'Best Score',
    colStars: 'Stars',
    colResult: 'Result',
    colMode: 'Mode',
    colDelta: 'RP Delta',
    editCallsign: 'Rename',
    save: 'Save',
    cancel: 'Cancel',
    resetProgress: 'Reset Local Save',
    resetConfirm: 'Confirm Reset?',
    winLabel: 'Win',
    lossLabel: 'Loss',
    noHistory: 'No matches logged yet. Complete any campaign sector or skirmish to record your rank.',
    notCleared: 'Not cleared',
    modeCampaign: 'Campaign',
    modeSkirmish: 'Skirmish',
    modeEndless: 'Endless ∞',
    youTag: 'You',
    legendTitle: 'Node Types',
    nodeNames: {
      outpost: 'Outpost (Circle)',
      citadel: 'Citadel (Diamond)',
      forge: 'Forge (Circle)',
      spire: 'Spire (Triangle)',
      artillery: 'Artillery',
      bastion: 'Bastion (Diamond)',
      sanctuary: 'Moon Hall (Crescent)',
      arsenal: 'Shock Depot (Triangle)',
      laser: 'Laser Prism (Triangle)',
      mortar: 'Heavy Mortar (Diamond)',
      radar: 'War Beacon (Crescent)',
      bunker: 'Iron Bunker (Diamond)',
    },
    nodeDescs: {
      outpost: 'Balanced Circle infantry for attack & garrison',
      citadel: 'Armored Diamond guards (+15% power, +38% defense)',
      forge: 'Rapid Circle infantry production (1.6x rate)',
      spire: 'Swift Triangle raiders (+42% speed)',
      artillery: 'Long-range splash cannon + Circle garrison',
      bastion: 'Heavy Diamond shock troops (+32% power)',
      sanctuary: 'Agile Crescent moon blades (+18% speed & power)',
      arsenal: 'Rapid Triangle storm squads (+32% speed, fast rate)',
      laser: 'Auto-zaps nearby enemy troops with precision laser + Triangle',
      mortar: 'Lobs high-arc siege shells with wide blast + Diamond',
      radar: 'Boosts nearby allied bases (+25% rate) + Crescent elites',
      bunker: 'Ultra-armored bunker (+55% defense, 100 cap) + Diamond',
    },
    difficulties: {
      easy: 'Easy',
      normal: 'Normal',
      hard: 'Hard',
      grandmaster: 'Grandmaster',
    },
    mapSizes: {
      small: 'Small (9 nodes)',
      medium: 'Medium (14 nodes)',
      large: 'Large (19 nodes)',
    },
    mapStyles: {
      balanced: 'Balanced',
      fortress: 'Fortress',
      blitz: 'Blitz',
    },
    totalStars: 'Stars',
    peakRating: 'Peak RP',
    sectorUnlocked: 'Ready',
    sectorCleared: 'Cleared',
    upgrades: 'Upgrades',
    upgradesTitle: 'Army Armory & Upgrades',
    upgradesSubtitle: 'Spend Gold earned from matches to permanently boost your Blue Command houses and dots.',
    goldLabel: 'Gold',
    coinsEarned: 'Gold Earned',
    upgradeBtn: 'Upgrade',
    maxLevel: 'Maxed',
    levelLabel: 'Lv',
    tabClassic: 'Campaign (70)',
    tabRiver: 'River Maps (50)',
    tabWorld: 'World Countries (50)',
    tabConquest: 'Conquest (1250)',
    tabEndless: 'Endless ∞',
    riverToggle: 'River & Bridges',
    riverOn: 'River & Bridges',
    riverOff: 'Open Plains',
    riverHint: 'Cross bridges at full speed · Wading across rivers or sea slows squads',
    weaponSelectHint: 'Select a target zone on the map to fire (tap/drag to aim)',
    weaponNeedEnergy: 'Not enough energy',
    weaponsSectionTitle: 'Tactical Weapons (Active in Battle)',
    buildingsSectionTitle: 'Army & Building Upgrades',
    installApp: 'Install on Phone',
    installMobileGuideTitle: 'Install Point War on Your Phone',
    installIOSLine1: 'On iPhone / iPad (Safari): Tap the Share button on the bottom toolbar.',
    installIOSLine2: 'Scroll down and tap "Add to Home Screen" to play full-screen offline.',
    installAndroidLine1: 'On Android (Chrome): Tap the three-dot menu in the top-right corner.',
    installAndroidLine2: 'Tap "Install App" or "Add to Home screen" for offline standalone play.',
    offlineReady: 'Offline Mode — Saved locally on device',
    syncCheck: 'Fetch Updates',
    syncChecking: 'Checking...',
    syncUpToDate: 'Up to Date',
    syncUpdating: 'Downloading diff...',
    syncNewAvailable: 'New server update available',
    syncApplyNow: 'Download Update',
    syncOffline: 'Offline',
    syncOneWayHint: 'One-way download from server only · Device save stays local',
    showTacticalAdvice: 'Show Tactical Advice',
    hideTacticalAdvice: 'Hide Tactical Advice',
    deviceCompatBtn: 'Device',
    deviceCompatTitle: 'Device Compatibility Profile',
    deviceCompatHint: 'Tunes Dynamic Island / notch margins, house size, and campaign orientation.',
    orientationLabel: 'Campaign Orientation',
    orientationAuto: 'Auto Rotate',
    orientationLandscape: 'Landscape (Wide)',
    orientationPortrait: 'Portrait (1-Hand)',
    optimizeNow: 'Optimize Now',
    optimizedDone: 'Layout Optimized',
    detectedScreen: 'Detected Screen',
    landscapeSupportNote: 'Rotate your phone horizontally anytime to play Campaign in wide view.',
    customizeClub: 'Club Logo & Colors',
    customizeClubTitle: 'Choose Football Club Logo & Colors',
    customizeClubSubtitle: 'Pick your football club crest and team kit color. Displayed on all your bases and the Victory podium!',
    chooseLogoLabel: 'Football Club Crest (12 Styles)',
    chooseColorLabel: 'Team Kit Color',
    clubNameLabel: 'Club / Commander Name',
    victoryClubBadge: 'Champion Club Crest',
    championLabel: 'Champions',
    weatherRain: 'Rainstorm',
    weatherSnow: 'Snowfall',
    weatherSpeedTag: 'march spd',
    guideBtn: 'Detailed Guide',
    rallyBtn: 'Rally',
    rallyClearBtn: 'Clear Line',
    rallyAimHint: 'Tap a target node to set an automatic supply line (tap again to cancel)',
    moraleLabel: 'Morale',
    formationLabel: 'Formation',
    formationHotkeyHint: 'Switch formation (F)',
    formations: {
      arrow: 'Arrow',
      line: 'Line',
      squad: 'Squad',
    },
    formationDescs: {
      arrow: 'V-wedge spearhead assault (+5% speed · +10% breakthrough power)',
      line: 'Single/twin tight straight column built for bridges (+10% march speed)',
      squad: 'Cohesive tactical fire-team blocks (+14% duel durability · +8% strike)',
    },
    collapseHud: 'Collapse HUD panel',
    expandHud: 'Expand HUD panel',
    airliftBtn: 'Airlift',
    airliftShort: 'Airlift',
    fighterBtn: 'Fighters',
    fighterShort: 'Fighters',
    airModeHint: 'Drag from your base to any target to fly troops straight over water & marshes (10⚡)',
    terrainLabels: {
      highland: 'Highland',
      forest: 'Forest',
      marsh: 'Marsh',
    },
    terrainDescs: {
      highland: '+18% base defense & turret/AA range · uphill march 0.74x',
      forest: 'Absorbs 58% splash damage from shells & airstrikes · march 0.86x',
      marsh: 'Deep mud slows ground march (0.64x) — fly over with Airlift',
    },
    skirmishTerrainLabel: 'Flexible Terrain & Environment',
    skirmishTerrains: {
      auto_flex: 'Flexible (Dynamic Mix)',
      plains: 'Open Plains',
      tactical: 'Highlands, Forest & Marsh',
      urban: 'Urban & Metro Grid',
      river: 'Varied Rivers & Bridges',
      sea: 'Coastal Sea',
      archipelago: 'Deep Ocean Archipelago',
      space: 'Outer Space & Orbit',
      planet: 'Exoplanet Surface',
      all: 'Combined (Rivers + Terrain)',
    },
    mapViewBtn: 'Map View',
    mapThemeLabel: 'Map Style',
    mapThemes: {
      paper: 'Atlas Paper',
      night: 'Night Radar',
      blueprint: 'Blueprint',
    },
    nodeSizeLabel: 'Base Scale',
    nodeSizes: {
      compact: 'Compact',
      normal: 'Standard',
      large: 'Large',
    },
    rotateMapBtn: 'Rotate 90°',
    centerHomeBtn: 'Home Base (C)',
    fitMapBtn: 'Fit Map (0)',
    zenHudBtn: 'Zen View (H)',
    showHudBtn: 'Show HUD',
    overdriveTag: 'Overdrive',
    skirmishEnergyLabel: 'Starting Energy',
    skirmishEnergyStandard: 'Standard (45⚡)',
    skirmishEnergyHigh: 'High Command (85⚡)',
    skirmishCratesLabel: 'Battlefield Supply Drops',
    cratesOn: 'Enabled (Periodic)',
    cratesOff: 'Disabled',
    randomMapBtn: 'Random',
    watchReplay: 'Watch Replay & Highlights',
    replayTitle: 'Match Replay & Highlight Theater',
    replaySubtitle: 'Scrub through key troop surges, captures, airstrikes, and decisive conquest moments.',
    highlightsLabel: 'Highlight Moments',
    noHighlights: 'No major tactical highlights logged in this match.',
    playReplay: 'Play',
    pauseReplay: 'Pause',
    restartReplay: 'Restart',
    prevHighlight: 'Previous Highlight',
    nextHighlight: 'Next Highlight',
    replayBadge: 'Replay',
    noReplaySaved: 'Saved replay data is no longer stored for this older match.',
    radioOn: 'Radio Voice: On',
    radioOff: 'Radio Voice: Off',
    deselectBtn: 'Clear',
    continueSectorBtn: 'Continue Sector',
    allSectorsCleared: 'All sectors cleared in this theater!',
    forceCurveTitle: 'Force Advantage Timeline',
    batterySaverOn: 'Battery Saver: On (30 FPS)',
    batterySaverOff: 'Battery Saver: Off (60 FPS)',
    batterySaverHint: 'Caps to 30 FPS, lowers canvas scale, and simplifies heavy shaders for cool long sessions.',
    weaponSectionRestrictedTitle: 'Tactical Weapon Tech (Balanced Cap)',
    weaponQuotaLabel: 'Weapon Slot Quota',
    weaponLockSectorHint: 'Clear {req} maps ({cur}/{req})',
    weaponCapReached: '5/5 Weapon Quota Reached',
    weaponResetBtn: 'Respec Weapons',
    flexTerrainLabel: 'Flexible Terrain',
    flexTerrainOptions: {
      original: 'Original Map',
      auto_flex: 'Auto Flexible Mix',
      urban: 'Urban',
      river_cross: 'Rivers & Bridges',
      sea: 'Coastal Sea',
      archipelago: 'Deep Ocean',
      highland_ridge: 'Highlands & Forest',
      space: 'Outer Space',
      planet: 'Planet',
    },
    endlessBannerTitle: 'Endless Frontier ∞ — Unlimited Procedural Worlds',
    endlessBannerDesc: 'Generates infinite Urban, Sea, Ocean, Space, Planet, and River sectors from live seeds.',
    endlessBestFloorLabel: 'Best Floor',
    endlessNextFloorBtn: 'Next Endless Floor',
    endlessPlayFloorBtn: 'Challenge Floor',
    endlessRerollSeedBtn: 'New Seed Mix ∞',
    endlessFloorLabel: 'Floor',
    endlessLoadMoreBtn: 'Generate +24 Infinite Maps',
    endlessQuickLaunchBtn: 'Play Random Endless',
    endlessSeedTag: 'Live Seed',
    audioSettingsBtn: 'Audio',
    audioSettingsTitle: 'Audio Settings',
    sfxToggleLabel: 'Effects (SFX)',
    musicToggleLabel: 'Music',
    speechToggleLabel: 'Radio Speech',
    audioOnTag: 'On',
    audioOffTag: 'Off',
    nodeNumberPrompt: 'Target Base',
    nodeNumberHint: 'Enter confirm · Backspace edit · Esc clear',
    nodeNumbersOn: 'Base Numbers: On',
    nodeNumbersOff: 'Base Numbers: Off',
    doctrineBtn: 'Doctrine',
    doctrineTitle: 'Commander Doctrines',
    doctrineSubtitle: 'Choose a tactical command specialty applied directly inside every battle.',
    doctrineActiveTag: 'Active Doctrine',
    doctrineSelectAction: 'Select Doctrine',
    doctrineFooterHint: 'Switch freely anytime · Applies across Campaign, Skirmish & Endless.',
    doctrineLabelShort: 'Battle Doctrine',
    dailyMissionsBtn: 'Daily Missions',
    dailyMissionsTitle: 'Daily Tactical Missions',
    dailyMissionsSubtitle: '3 rotating offline objectives each day — complete matches to earn bonus Gold.',
    dailyProgressLabel: 'Progress',
    dailyClaimBtn: 'Claim',
    dailyClaimedBtn: 'Claimed',
    dailyInProgressTag: 'In Progress',
    dailyFooterHint: 'Refreshes daily using your local device date (100% offline).',
    lastStandTag: 'Last Stand +25%',
    supplyStrainTag: 'Extended',
  },
};

export function formatTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
