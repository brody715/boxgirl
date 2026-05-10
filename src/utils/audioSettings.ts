const AUDIO_SETTINGS_KEY = 'boxgirl_audio_settings';

export interface AudioSettings {
  bgmVolume: number;
  sfxVolume: number;
}

const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  bgmVolume: 0.32,
  sfxVolume: 0.75,
};

function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function getAudioSettings(): AudioSettings {
  try {
    const raw = localStorage.getItem(AUDIO_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_AUDIO_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AudioSettings>;
    return {
      bgmVolume: clampVolume(parsed.bgmVolume ?? DEFAULT_AUDIO_SETTINGS.bgmVolume),
      sfxVolume: clampVolume(parsed.sfxVolume ?? DEFAULT_AUDIO_SETTINGS.sfxVolume),
    };
  } catch {
    return { ...DEFAULT_AUDIO_SETTINGS };
  }
}

export function saveAudioSettings(next: Partial<AudioSettings>): AudioSettings {
  const current = getAudioSettings();
  const settings = {
    bgmVolume: clampVolume(next.bgmVolume ?? current.bgmVolume),
    sfxVolume: clampVolume(next.sfxVolume ?? current.sfxVolume),
  };
  localStorage.setItem(AUDIO_SETTINGS_KEY, JSON.stringify(settings));
  return settings;
}
