import { ALL_SECTORS } from './maps';
import { ActiveMatchMeta, Language, MatchOutcome } from './types';

export interface TacticalAdviceResult {
  terrainTag: string;
  difficultyTag: string;
  headline: string;
  tips: string[];
}

export function getTacticalAdvice(
  meta: ActiveMatchMeta,
  language: Language,
  outcome?: MatchOutcome | null
): TacticalAdviceResult {
  const sector = ALL_SECTORS.find((s) => s.id === meta.sectorId);
  const terrain = meta.terrain ?? sector?.terrain;
  const theme = terrain?.theme ?? 'tactical';
  const hasRivers = Boolean(terrain?.rivers && terrain.rivers.length > 0);
  const hasBridges = Boolean(terrain?.bridges && terrain.bridges.length > 0);
  const isWorldCountry = Boolean(terrain?.countryCode || theme === 'ocean' || theme === 'sea');
  const isUrban = theme === 'urban';
  const isSpace = theme === 'space';
  const isPlanet = theme === 'planet';
  const nodes = sector?.nodes ?? [];
  const hasArtillery = nodes.some((n) => n.kind === 'artillery');
  const hasForge = nodes.some((n) => n.kind === 'forge');
  const hasCitadel = nodes.some((n) => n.kind === 'citadel');
  const hasSpire = nodes.some((n) => n.kind === 'spire');
  const multiFaction = meta.factionsCount >= 3;

  const isVi = language === 'vi';

  const terrainTag = isSpace
    ? isVi
      ? 'Chiến Trường Vũ Trụ'
      : 'Outer Space Orbit'
    : isPlanet
      ? isVi
        ? 'Hành Tinh Ngoại Lai'
        : 'Exoplanet Surface'
      : isUrban
        ? isVi
          ? 'Đô Thị & Cầu Vượt'
          : 'Urban & Metro Grid'
        : isWorldCountry
          ? isVi
            ? theme === 'sea'
              ? 'Biển & Đảo Chiến Lược'
              : 'Bản Đồ Quốc Gia / Đại Dương'
            : theme === 'sea'
              ? 'Coastal Sea & Reefs'
              : 'World Country / Ocean'
          : hasRivers || theme === 'river'
            ? isVi
              ? 'Địa Hình Sông & Cầu'
              : 'River & Bridges'
            : isVi
              ? 'Đồng Bằng Chiến Thuật'
              : 'Open Tactical Plains';

  const difficultyLabels = {
    easy: isVi ? 'AI Dễ' : 'Easy AI',
    normal: isVi ? 'AI Thường' : 'Normal AI',
    hard: isVi ? 'AI Khó' : 'Hard AI',
    grandmaster: isVi ? 'AI Cao Thủ' : 'Grandmaster AI',
  };

  const tips: string[] = [];

  // 1. Terrain-specific advice
  if (isSpace || isPlanet || isUrban) {
    tips.push(
      isVi
        ? 'Chiếm các cứ điểm gác đầu cầu vượt / cầu năng lượng trước để giữ 100% tốc độ tiến quân và tránh đi xuyên qua khe nứt cản địa hình.'
        : 'Control bases guarding overpass and energy bridges to march at full speed and bypass terrain hazards.'
    );
  } else if (isWorldCountry) {
    if (hasBridges) {
      tips.push(
        isVi
          ? 'Tận dụng các tuyến cầu nối eo biển để điều quân giữ nguyên tốc độ; tránh lội biển trực diện khi quân địch đang phòng thủ.'
          : 'Route your squads across sea-strait bridges to maintain full marching speed; avoid wading across open water into fortified houses.'
      );
    } else if (hasRivers) {
      tips.push(
        isVi
          ? 'Sông lớn chia cắt lãnh thổ sẽ làm chậm nhịp tiến quân — hãy gom lực lượng ở đầu cầu trước khi phát động tổng công.'
          : 'Major rivers split this country and slow wading troops — stage reinforcements near riverbanks before launching a full push.'
      );
    } else {
      tips.push(
        isVi
          ? 'Kiểm soát vùng trung tâm của lãnh thổ sớm để rút ngắn quãng đường tiếp viện sang hai cánh biên giới.'
          : 'Secure central inland houses early to shorten reinforcement routes across both flanks of the territory.'
      );
    }
  } else if (hasRivers || theme === 'river') {
    tips.push(
      isVi
        ? 'Chiếm chặt các nhà gần đầu cầu để cắt đường tiếp viện của địch. Quân đi qua cầu giữ 100% tốc độ, còn lội sông sẽ bị chậm lại rõ rệt.'
        : 'Lock down houses guarding bridgeheads to choke enemy reinforcements. Squads crossing bridges keep 100% speed while wading slows them down.'
    );
  } else {
    tips.push(
      isVi
        ? 'Trên địa hình thoáng không bị sông cản, hãy kéo nối nhiều căn cứ xanh cùng lúc để đánh úp dứt điểm mục tiêu trước khi địch kịp gom quân.'
        : 'On open terrain with no river choke points, sweep-select multiple blue houses to chain-attack and capture targets before enemies reinforce.'
    );
  }

  // 2. Map composition / terrain zones / air force advice
  const zones = terrain?.zones ?? [];
  const hasHighland = zones.some((z) => z.kind === 'highland');
  const hasMarsh = zones.some((z) => z.kind === 'marsh');

  if (hasArtillery) {
    tips.push(
      isVi
        ? 'Bản đồ có Pháo Tầm Xa: ưu tiên chiếm hoặc vô hiệu hóa trạm pháo sớm vì đạn pháo nổ lan sẽ bào mòn quân đồn trú rất nhanh.'
        : 'Artillery batteries are active here: contest or capture Artillery bases early, as their long-range splash shells rapidly drain garrisons.'
    );
  } else if (hasMarsh || hasRivers) {
    tips.push(
      isVi
        ? 'Bật Không vận (phím K) tốn 10 năng lượng để máy bay chở quân bay thẳng qua sông và đầm lầy (0.64x tốc độ), đồng thời dùng Tiêm kích (G) đánh chặn máy bay địch.'
        : 'Toggle Airlift (key K, 10 energy) to fly squads straight over rivers and marshes (0.64x speed), and scramble Fighters (G) to intercept hostile planes.'
    );
  } else if (hasHighland) {
    tips.push(
      isVi
        ? 'Nhà đặt trên Cao nguyên được +18% giáp và tầm bắn pháo/AA/radar, còn Rừng rậm giảm 58% sát thương pháo nổ lan.'
        : 'Bases on Highlands gain +18% defense and turret/AA range, while Forest canopies absorb 58% of artillery and airstrike splash damage.'
    );
  } else if (hasForge && hasCitadel) {
    tips.push(
      isVi
        ? 'Ưu tiên chiếm Xưởng Quân trước để bứt tốc sản sinh lực lượng, rồi dùng lượng quân áp đảo công phá Pháo Đài giáp dày (+38% thủ).'
        : 'Grab Forge bases first to snowball troop production, then overwhelm armored Citadels (+38% defense) with coordinated waves.'
    );
  } else if (hasSpire) {
    tips.push(
      isVi
        ? 'Chiếm Trạm Tốc Độ (+42% tốc độ hành quân) để đánh chặn các căn cứ địch vừa cạn quân sau khi chúng vừa xuất kích.'
        : 'Capture Speed Spires (+42% march speed) to snipe enemy houses the moment they drain their garrison on an attack.'
    );
  } else if (multiFaction) {
    tips.push(
      isVi
        ? `Trận ${meta.factionsCount} phe: để các phe AI tự tiêu hao lẫn nhau ở trung tâm, sau đó tung đòn chớp nhoáng hoặc điều Không vận (K) chiếm nhà còn ít quân.`
        : `${meta.factionsCount}-faction battle: let rival AI factions wear each other down in the center, then strike or Airlift (K) depleted houses immediately.`
    );
  }

  // 3. Difficulty & outcome-specific advice
  if (meta.difficulty === 'grandmaster' || meta.difficulty === 'hard') {
    tips.push(
      isVi
        ? 'AI bậc cao nâng cấp nhà và phản công rất nhanh: dùng tỉ lệ gửi 50%–75% để luôn giữ quân phòng thủ và nhấp đúp nâng nhà tuyến sau lên cấp 2–3.'
        : 'High-tier AI upgrades and counterattacks aggressively: use 50%–75% dispatch ratios to keep defensive garrisons and upgrade rear houses to Lv 2–3.'
    );
  } else if (meta.difficulty === 'normal') {
    tips.push(
      isVi
        ? 'Giữ nhịp mở rộng đều sang các nhà trung lập gần nhất trong 20 giây đầu, tránh dồn 100% quân để lại căn cứ trống.'
        : 'Expand steadily into nearby neutral houses during the first 20 seconds, and avoid sending 100% from border houses.'
    );
  } else {
    tips.push(
      isVi
        ? 'Chiếm nhanh các căn cứ trung lập ít quân xung quanh để tạo ưu thế sinh quân áp đảo ngay từ đầu trận.'
        : 'Capture nearby low-garrison neutral houses first to establish an overwhelming unit production lead early.'
    );
  }

  let headline = isVi
    ? 'Phân Tích Địa Hình & Chiến Thuật'
    : 'Sector Tactical Assessment';

  if (outcome && !outcome.won) {
    headline = isVi
      ? 'Gợi Ý Lật Kèo Trận Tiếp Theo'
      : 'Recovery Strategy for Rematch';
    tips[tips.length - 1] = isVi
      ? 'Nếu AI áp đảo quân số, hãy dùng Vàng vào mục Nâng Cấp (Tốc Độ Sinh Quân / Giáp Căn Cứ) hoặc tập trung chiếm nhà trung lập trước khi giao tranh trực diện.'
      : 'If overwhelmed by AI numbers, invest Gold in Armory Upgrades (Production / Armor) and secure neutral production before engaging directly.';
  } else if (outcome && outcome.won && outcome.stars < 3) {
    headline = isVi
      ? 'Mẹo Đạt 3 Sao Phá Mốc Thời Gian'
      : 'How to Beat Par Time for 3 Stars';
    tips[tips.length - 1] = isVi
      ? 'Để rút ngắn thời gian dưới mốc vàng, hãy nâng cấp Tốc Độ Hành Quân, tăng tốc độ trận lên 1.5x và dùng phím Chọn Tất Cả (A) để dứt điểm sớm.'
      : 'To beat Gold Par time, invest in March Velocity upgrades and use Select All (A) for decisive multi-house strikes once you hold a numerical edge.';
  }

  return {
    terrainTag,
    difficultyTag: difficultyLabels[meta.difficulty],
    headline,
    tips: tips.slice(0, 3),
  };
}
