export type DevicePresetId =
  | 'auto'
  | 'iphone_pro'
  | 'iphone_standard'
  | 'android_flagship'
  | 'tablet_desktop';

export type OrientationPreference = 'auto' | 'landscape' | 'portrait';

export interface DevicePreset {
  id: DevicePresetId;
  nameVi: string;
  nameEn: string;
  specLabel: string;
  platform: 'ios' | 'android' | 'desktop' | 'auto';
  houseScaleBias: number;
  minSafeTop: number;
  minSafeBottom: number;
  minSafeSideLandscape: number;
}

export const DEVICE_PRESETS: DevicePreset[] = [
  {
    id: 'auto',
    nameVi: 'Tự động nhận diện',
    nameEn: 'Auto Detect',
    specLabel: 'Auto · Responsive',
    platform: 'auto',
    houseScaleBias: 1.06,
    minSafeTop: 0,
    minSafeBottom: 0,
    minSafeSideLandscape: 0,
  },
  {
    id: 'iphone_pro',
    nameVi: 'iPhone 15 Pro / Pro Max',
    nameEn: 'iPhone 15 Pro / Pro Max',
    specLabel: '393×852 · Dynamic Island',
    platform: 'ios',
    houseScaleBias: 1.14,
    minSafeTop: 59,
    minSafeBottom: 34,
    minSafeSideLandscape: 54,
  },
  {
    id: 'iphone_standard',
    nameVi: 'iPhone nhỏ gọn / SE',
    nameEn: 'Compact iPhone / SE',
    specLabel: '375×667 · Touch Lớn',
    platform: 'ios',
    houseScaleBias: 1.18,
    minSafeTop: 20,
    minSafeBottom: 16,
    minSafeSideLandscape: 16,
  },
  {
    id: 'android_flagship',
    nameVi: 'Android màn hình tràn',
    nameEn: 'Android Edge-to-Edge',
    specLabel: '412×915 · Gesture Bar',
    platform: 'android',
    houseScaleBias: 1.1,
    minSafeTop: 28,
    minSafeBottom: 20,
    minSafeSideLandscape: 28,
  },
  {
    id: 'tablet_desktop',
    nameVi: 'iPad / Máy tính bảng / PC',
    nameEn: 'iPad / Tablet / Desktop',
    specLabel: 'Màn hình rộng',
    platform: 'desktop',
    houseScaleBias: 1.0,
    minSafeTop: 0,
    minSafeBottom: 0,
    minSafeSideLandscape: 0,
  },
];

export function getDevicePreset(id?: DevicePresetId): DevicePreset {
  return DEVICE_PRESETS.find((p) => p.id === id) ?? DEVICE_PRESETS[0];
}

export function detectRecommendedDevicePreset(): DevicePresetId {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return 'auto';
  const ua = navigator.userAgent;
  const w = Math.min(window.innerWidth, window.innerHeight);
  const h = Math.max(window.innerWidth, window.innerHeight);
  const isIOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  if (isIOS) {
    if (w >= 744) return 'tablet_desktop';
    if (h >= 844 || (w >= 390 && window.devicePixelRatio >= 3)) return 'iphone_pro';
    return 'iphone_standard';
  }
  if (/Android/i.test(ua)) {
    return w >= 700 ? 'tablet_desktop' : 'android_flagship';
  }
  return 'tablet_desktop';
}

export function applyDeviceProfileToDocument(
  presetId: DevicePresetId,
  orientationPref: OrientationPreference
) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const preset = getDevicePreset(presetId);
  const root = document.documentElement;
  const isLandscape = window.innerWidth > window.innerHeight;

  root.dataset.deviceProfile = preset.id;
  root.dataset.orientationPref = orientationPref;

  root.style.setProperty('--app-min-safe-top', `${isLandscape ? 0 : preset.minSafeTop}px`);
  root.style.setProperty(
    '--app-min-safe-bottom',
    `${isLandscape ? Math.min(21, preset.minSafeBottom) : preset.minSafeBottom}px`
  );
  root.style.setProperty(
    '--app-min-safe-side',
    `${isLandscape ? preset.minSafeSideLandscape : 0}px`
  );

  // Best-effort native orientation lock when supported (Android Chrome / installed PWA)
  try {
    const orientationApi = screen?.orientation as
      | (ScreenOrientation & { lock?: (mode: string) => Promise<void>; unlock?: () => void })
      | undefined;
    if (orientationApi) {
      if (orientationPref === 'landscape' && typeof orientationApi.lock === 'function') {
        orientationApi.lock('landscape').catch(() => {});
      } else if (orientationPref === 'portrait' && typeof orientationApi.lock === 'function') {
        orientationApi.lock('portrait').catch(() => {});
      } else if (orientationPref === 'auto' && typeof orientationApi.unlock === 'function') {
        orientationApi.unlock();
      }
    }
  } catch {
    // iOS Safari does not allow programmatic screen.orientation.lock; physical rotation still works natively
  }
}
