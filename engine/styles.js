// engine/styles.js — Seçilebilir Video Tarzı Kayıt Defteri (cinema | realistic_3d)

export const DEFAULT_STYLE = 'cinema';

export const STYLE_PRESETS = {
  cinema: {
    id: 'cinema',
    label: 'GünCut Sinema 3B (AgX + HDRI + PBR)',
    description:
      'AgX ton eşleme, çevrimdışı HDRI/PBR dokular, GTAO, Bokeh alan derinliği, hacimsel ışık huzmeleri, 3B heykel Gündüz v4 ve temiz sinematik 1–2 kelimelik altyazı.',
    director: {
      bloomStrength: 0.24,
      vignetteStrength: 0.30,
      saturation: 1.10,
      exposure: 0.98,
      defaultFadeIn: 0.22,
      defaultFadeMode: 'whip_left',
      defaultCutPunch: 0.036,
      enableVelBlur: true,
      velBlurScale: 1.0,
      backgroundColor: '#0d1119',
    },
    captions: {
      topPercent: 70.55,
      fontSizePx: 76,
      strokePx: 17,
      color: '#FFFFFF',
      popIn: true,
      popDuration: 0.07,
      popOvershoot: 1.05,
      shadow: '0 5px 0 #000000, 0 10px 18px rgba(0, 0, 0, 0.72)',
      chunkMode: 'short-phrase',
    },
  },
};

STYLE_PRESETS.realistic_3d = {
  ...STYLE_PRESETS.cinema,
  id: 'realistic_3d',
  label: 'Gerçekçi 3D',
  description: 'Gündüz anlatır. Hikâye sahnelerinde insan karakterler, fiziksel malzemeler ve sinematik kamera kullanılır.',
  director: { ...STYLE_PRESETS.cinema.director, bloomStrength: 0.09, saturation: 1.01 },
};

export function getStylePreset(styleName = DEFAULT_STYLE) {
  const key = String(styleName || DEFAULT_STYLE).toLowerCase().trim();
  return STYLE_PRESETS[key] || STYLE_PRESETS[DEFAULT_STYLE];
}

export function listStyles() {
  return Object.values(STYLE_PRESETS).map(({ id, label, description }) => ({
    id,
    label,
    description,
  }));
}
