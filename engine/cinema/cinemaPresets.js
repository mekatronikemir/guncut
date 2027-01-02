const CINEMA_LOOK_PRESETS = {
  dramatic_film: {
    id: "dramatic_film",
    label: "Sinema Dramatik",
    description: "Y\xFCksek kontrast, derin koyu g\xF6lgeler, s\u0131cak alt\u0131n vurgular ve belirgin \u0131\u015F\u0131k huzmeleri",
    settings: {
      look: "dramatic_film",
      exposure: 0.84,
      contrast: 1.2,
      saturation: 1.12,
      temperature: 0.05,
      bloomStrength: 0.18,
      vignetteStrength: 0.34,
      dofEnabled: true,
      dofStrength: 0.36,
      volumetricsEnabled: true,
      volumetricIntensity: 0.74,
      filmGrainEnabled: true,
      filmGrainStrength: 0.022,
      envIntensity: 0.66
    },
    shadowTint: [0.86, 0.94, 1.1],
    highlightTint: [1.08, 1.01, 0.9],
    chromaticAberration: 1e-3,
    bloomThreshold: 1.42
  },
  noir_night: {
    id: "noir_night",
    label: "Gece Noir",
    description: "Derin gece mavisi g\xF6lgeler, keskin s\u0131cak \u0131\u015F\u0131k havuzlar\u0131 ve yo\u011Fun sinematik gerilim",
    settings: {
      look: "noir_night",
      exposure: 0.83,
      contrast: 1.24,
      saturation: 1.08,
      temperature: -0.05,
      bloomStrength: 0.22,
      vignetteStrength: 0.42,
      dofEnabled: true,
      dofStrength: 0.42,
      volumetricsEnabled: true,
      volumetricIntensity: 0.82,
      filmGrainEnabled: true,
      filmGrainStrength: 0.026,
      envIntensity: 0.6
    },
    shadowTint: [0.8, 0.91, 1.14],
    highlightTint: [1.1, 0.99, 0.85],
    chromaticAberration: 13e-4,
    bloomThreshold: 1.32
  },
  golden_cinema: {
    id: "golden_cinema",
    label: "Alt\u0131n Saat",
    description: "S\u0131cak g\xFCn bat\u0131m\u0131 kehribar \u0131\u015F\u0131\u011F\u0131, zengin ah\u015Fap ve k\xFCrk tonlar\u0131, yumu\u015Fak par\u0131lt\u0131",
    settings: {
      look: "golden_cinema",
      exposure: 0.88,
      contrast: 1.16,
      saturation: 1.14,
      temperature: 0.14,
      bloomStrength: 0.2,
      vignetteStrength: 0.3,
      dofEnabled: true,
      dofStrength: 0.34,
      volumetricsEnabled: true,
      volumetricIntensity: 0.78,
      filmGrainEnabled: true,
      filmGrainStrength: 0.02,
      envIntensity: 0.72
    },
    shadowTint: [0.9, 0.91, 1.04],
    highlightTint: [1.12, 1.01, 0.86],
    chromaticAberration: 9e-4,
    bloomThreshold: 1.38
  },
  clean_studio: {
    id: "clean_studio",
    label: "Modern St\xFCdyo",
    description: "\xDCst d\xFCzey sinema kameras\u0131 netli\u011Fi, dengeli kontrast ve temiz st\xFCdyo renkleri",
    settings: {
      look: "clean_studio",
      exposure: 0.88,
      contrast: 1.12,
      saturation: 1.08,
      temperature: 0.02,
      bloomStrength: 0.14,
      vignetteStrength: 0.22,
      dofEnabled: true,
      dofStrength: 0.28,
      volumetricsEnabled: true,
      volumetricIntensity: 0.56,
      filmGrainEnabled: true,
      filmGrainStrength: 0.015,
      envIntensity: 0.74
    },
    shadowTint: [0.95, 0.98, 1.03],
    highlightTint: [1.03, 1.01, 0.97],
    chromaticAberration: 6e-4,
    bloomThreshold: 1.5
  },
  natural_raw: {
    id: "natural_raw",
    label: "Do\u011Fal Kamera",
    description: "Ger\xE7ek\xE7i n\xF6tr renkler, abart\u0131s\u0131z \u0131\u015F\u0131k halesi ve do\u011Fal belgesel dokusu",
    settings: {
      look: "natural_raw",
      exposure: 0.88,
      contrast: 1.08,
      saturation: 1.02,
      temperature: 0,
      bloomStrength: 0.08,
      vignetteStrength: 0.14,
      dofEnabled: true,
      dofStrength: 0.22,
      volumetricsEnabled: true,
      volumetricIntensity: 0.4,
      filmGrainEnabled: true,
      filmGrainStrength: 0.016,
      envIntensity: 0.74
    },
    shadowTint: [0.98, 0.99, 1.01],
    highlightTint: [1.01, 1, 0.98],
    chromaticAberration: 4e-4,
    bloomThreshold: 1.55
  }
};
const CINEMA_LOOK_LIST = Object.values(CINEMA_LOOK_PRESETS);
function getDefaultCinemaForEnvironment(env) {
  if (env === "night_rain_street" || env === "gunduz_night_exec" || env === "cinema_podcast_studio") {
    return structuredClone(CINEMA_LOOK_PRESETS.noir_night.settings);
  }
  if (env === "cinematic_library_cafe") {
    return structuredClone(CINEMA_LOOK_PRESETS.golden_cinema.settings);
  }
  if (env === "gunduz_daylight_creator") {
    return structuredClone(CINEMA_LOOK_PRESETS.clean_studio.settings);
  }
  return structuredClone(CINEMA_LOOK_PRESETS.dramatic_film.settings);
}
function resolveSceneCinema(env, partial) {
  const base = getDefaultCinemaForEnvironment(env);
  if (!partial) return base;
  const lookBase = partial.look && CINEMA_LOOK_PRESETS[partial.look] ? CINEMA_LOOK_PRESETS[partial.look].settings : base;
  return {
    ...lookBase,
    ...partial
  };
}
const QUALITY_TIER_PROFILES = {
  fast: {
    id: "fast",
    label: "H\u0131zl\u0131",
    maxPixelRatio: 1,
    shadowMapSize: 512,
    enableGtao: false,
    gtaoSamples: 6,
    gtaoScale: 0.5,
    pdSamples: 4,
    enableSmaa: false,
    dofTaps: 6,
    bloomScale: 0.25
  },
  balanced: {
    id: "balanced",
    label: "Dengeli",
    maxPixelRatio: 1,
    shadowMapSize: 1024,
    enableGtao: true,
    gtaoSamples: 8,
    gtaoScale: 0.5,
    pdSamples: 6,
    enableSmaa: true,
    dofTaps: 10,
    bloomScale: 0.5
  },
  ultra: {
    id: "ultra",
    label: "Ultra",
    maxPixelRatio: 1.5,
    shadowMapSize: 2048,
    enableGtao: true,
    gtaoSamples: 12,
    gtaoScale: 0.65,
    pdSamples: 8,
    enableSmaa: true,
    dofTaps: 12,
    bloomScale: 0.5
  }
};
export {
  CINEMA_LOOK_LIST,
  CINEMA_LOOK_PRESETS,
  QUALITY_TIER_PROFILES,
  getDefaultCinemaForEnvironment,
  resolveSceneCinema
};
