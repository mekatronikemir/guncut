import { SCULTA_RECIPES } from "./scultaRecipes.js";
import { OPEN_MODELS_CATALOG } from "./openModelsCatalog.js";
const ENVIRONMENT_PRESETS = [
  {
    id: "gunduz_studio_clean",
    name: "G\xFCnd\xFCz 3B Ofis (Sinema S\u0131cak)",
    styleTag: "G\xFCnd\xFCz St\xFCdyo",
    description: "Ger\xE7ek ah\u015Fap ve s\u0131va dokulu y\xF6netici ofisi, jaluziden \u0131\u015F\u0131k huzmesi, masa lambas\u0131 ve laptop",
    defaultCamPos: [0.38, 1.56, 1.98],
    defaultCamLook: [0.02, 1.24, -0.78]
  },
  {
    id: "gunduz_night_exec",
    name: "G\xFCnd\xFCz 3B Ofis (Gece Noir)",
    styleTag: "G\xFCnd\xFCz St\xFCdyo",
    description: "Y\xFCksek kontrastl\u0131 gece mavisi ofis, s\u0131cak alt\u0131n lamba havuzu ve keskin so\u011Fuk kenar \u0131\u015F\u0131\u011F\u0131",
    defaultCamPos: [-0.42, 1.54, 1.96],
    defaultCamLook: [0.02, 1.24, -0.78]
  },
  {
    id: "gunduz_daylight_creator",
    name: "G\xFCnd\xFCz 3B Ofis (G\xFCn I\u015F\u0131\u011F\u0131)",
    styleTag: "G\xFCnd\xFCz St\xFCdyo",
    description: "Pencereden s\xFCz\xFClen do\u011Fal g\xFCn \u0131\u015F\u0131\u011F\u0131 huzmeli ferah ve y\xFCksek netlikli st\xFCdyo",
    defaultCamPos: [0.22, 1.58, 2.08],
    defaultCamLook: [0, 1.24, -0.78]
  },
  {
    id: "cinema_podcast_studio",
    name: "Karanl\u0131k Sinema / Podcast St\xFCdyosu",
    styleTag: "Sinematik Yeni",
    description: "Koyu akustik duvarlar, Edison aplikleri, dikey amber/mavi \u0131\u015F\u0131k t\xFCpleri ve \xFCst spot huzmesi",
    defaultCamPos: [0.32, 1.54, 1.96],
    defaultCamLook: [0, 1.24, -0.82]
  },
  {
    id: "night_rain_street",
    name: "Gece \u015Eehir Soka\u011F\u0131 (Islak Asfalt)",
    styleTag: "Sinematik Yeni",
    description: "Yans\u0131mal\u0131 \u0131slak asfalt, neon tabelalar, sisli sokak lambas\u0131 huzmeleri ve ince gece ya\u011Fmuru",
    defaultCamPos: [0.45, 1.62, 2.75],
    defaultCamLook: [0, 1.25, -1.2]
  },
  {
    id: "cinematic_library_cafe",
    name: "S\u0131cak Sinematik K\xFCt\xFCphane / Kafe",
    styleTag: "Sinematik Yeni",
    description: "Ger\xE7ek tu\u011Fla duvar, tavana kadar dolu kitapl\u0131klar, s\u0131cak Edison ampulleri ve ak\u015Fam penceresi",
    defaultCamPos: [0.36, 1.56, 2.04],
    defaultCamLook: [0, 1.24, -0.82]
  },
  {
    id: "realistic_workshop",
    name: "Saatçi Atölyesi",
    styleTag: "Gerçekçi 3D",
    description: "Ceviz tezgâh, pirinç aletler ve mekanik saat atölyesi",
    defaultCamPos: [0.3, 1.55, 2.4],
    defaultCamLook: [0, 1.34, 0.2]
  },
  {
    id: "realistic_office",
    name: "Gerçekçi Ofis Odası",
    styleTag: "Gerçekçi 3D",
    description: "Sıva duvar, meşe zemin ve doğal pencere ışıklı gerçekçi ofis",
    defaultCamPos: [-0.65, 1.92, 3.15],
    defaultCamLook: [0, 1.35, -1.2]
  },
  {
    id: "realistic_briefing",
    name: "Gerçekçi Gece Brifing Odası",
    styleTag: "Gerçekçi 3D",
    description: "Yüksek kontrastlı gece ışıklı dramatik toplantı odası",
    defaultCamPos: [0.75, 1.88, 3.25],
    defaultCamLook: [0, 1.35, -1.1]
  },
  {
    id: "realistic_hangar",
    name: "Gerçekçi Endüstriyel Hangar",
    styleTag: "Gerçekçi 3D",
    description: "Tuğla duvarlı, beton zeminli geniş endüstriyel atölye",
    defaultCamPos: [-0.95, 2.05, 3.85],
    defaultCamLook: [0, 1.4, -1.3]
  },
  {
    id: "realistic_storage",
    name: "Gerçekçi Depo",
    styleTag: "Gerçekçi 3D",
    description: "Endüstriyel raflı ve beton zeminli gerçekçi depo sahnesi",
    defaultCamPos: [0.55, 1.85, 3.1],
    defaultCamLook: [0, 1.32, -1.1]
  },
  {
    id: "realistic_loft",
    name: "Gerçekçi Loft İç Mekân",
    styleTag: "Gerçekçi 3D",
    description: "Geniş pencereli, ahşap zeminli modern iç mekân",
    defaultCamPos: [-0.45, 1.95, 3.55],
    defaultCamLook: [0, 1.25, -1]
  },
  {
    id: "realistic_town",
    name: "Gerçekçi Kasaba Caddesi",
    styleTag: "Gerçekçi 3D",
    description: "Asfalt yol, tuğla cepheli binalar ve gün ışıklı dış mekân",
    defaultCamPos: [0.6, 2.25, 5.2],
    defaultCamLook: [0, 1.35, -0.6]
  },
  {
    id: "realistic_village",
    name: "Gerçekçi Köy Meydanı",
    styleTag: "Gerçekçi 3D",
    description: "Ahşap ve taş yapılardan oluşan gün ışıklı dış mekân",
    defaultCamPos: [1.4, 2.35, 5.4],
    defaultCamLook: [0, 1.35, -0.8]
  },
  {
    id: "empty_stage",
    name: "Karanl\u0131k Sinema St\xFCdyosu (Sonsuz Fon)",
    styleTag: "Serbest",
    description: "S\u0131f\u0131rdan kendi sinematik 3B sahneni kurman i\xE7in yans\u0131mal\u0131 koyu zemin ve spot \u0131\u015F\u0131klar\u0131",
    defaultCamPos: [1.8, 2.1, 4.2],
    defaultCamLook: [0, 1.1, 0]
  }
];
const CORE_CATALOG = [
  // --- MEVCUT KARAKTERLER ---
  {
    id: "char_deniz",
    name: "Deniz (Gerçekçi 3D)",
    kind: "character",
    group: "Karakterler (Mevcut Motor)",
    sourceBadge: "3D",
    description: "Hikâye oyuncusu. Yürüme, oturma, el hareketleri ve iş önlüğü seçeneği.",
    defaultPosition: [0, 0, 0],
    defaultParams: { expression: "default", speaking: false, gesture: "idle", outfit: "casual" }
  },
  {
    id: "char_gunduz",
    name: "3B G\xFCnd\xFCz (\u0130skeletli 3B Heykel \u2014 Ana Karakter)",
    kind: "character",
    group: "Karakterler (Mevcut Motor)",
    sourceBadge: "Sculta 3B",
    description: "Buglar\u0131 giderilmi\u015F tam 3B Sculta heykelinden iskeletli, 9 ifadeli, konu\u015Fan ve sal\u0131nan p\xFCsk\xFCll\xFC ana G\xFCnd\xFCz karakteri",
    defaultPosition: [0, 0, -0.88],
    defaultParams: {
      expression: "default",
      speaking: true,
      gesture: "explain",
      headphones: false,
      lightbulb: false,
      questionMark: false,
      handProp: "none",
      lookYaw: 0,
      lookPitch: 0
    }
  },
  {
    id: "char_gunduz_sculta_glb",
    name: "3B G\xFCnd\xFCz Sabit B\xFCst (Statik Heykel)",
    kind: "sculta",
    group: "Karakterler (Mevcut Motor)",
    sourceBadge: "Sculta 3B",
    description: "Hatalar\u0131 d\xFCzeltilmi\u015F hareketsiz dekoratif 3B G\xFCnd\xFCz b\xFCst heykeli (animasyon i\xE7in ana 3B G\xFCnd\xFCz karakterini kullan\u0131n)",
    defaultPosition: [0.9, 0, -0.6],
    defaultScale: [0.6, 0.6, 0.6],
    defaultParams: { outline: false },
    glbUrl: "gunduz/gunduz_3d.glb"
  },
  // --- GERÇEKÇİ 3D NESNELER ---
  {
    id: "prop_gear_train",
    name: "Dişli düzeneği",
    kind: "prop",
    group: "Gerçekçi 3D",
    sourceBadge: "3D",
    description: "İki ve üç çarklı, zamanla hareket eden dişli takımı",
    defaultPosition: [0, 1.174, 0.46],
    defaultParams: { timeOffset: 0, timeScale: 1 }
  },
  // --- SİNEMATİK IŞIK KAYNAKLARI ---
  {
    id: "light_spot_beam",
    name: "Dramatik Spot + I\u015F\u0131k Huzmesi",
    kind: "light",
    group: "I\u015F\u0131k Kaynaklar\u0131",
    sourceBadge: "I\u015F\u0131k",
    description: "G\xF6r\xFCn\xFCr sinematik \u0131\u015F\u0131k huzmesi ve yumu\u015Fak g\xF6lgeli y\xF6nlendirilebilir film spotu",
    defaultPosition: [0.6, 3.3, 0.2],
    defaultRotation: [0, 0, -14],
    defaultParams: { color: "#ffd89b", intensity: 16, distance: 12, beamOpacity: 0.14 }
  },
  {
    id: "light_softbox",
    name: "St\xFCdyo Softbox Panel I\u015F\u0131\u011F\u0131",
    kind: "light",
    group: "I\u015F\u0131k Kaynaklar\u0131",
    sourceBadge: "I\u015F\u0131k",
    description: "Ger\xE7ek\xE7i yumu\u015Fak yans\u0131ma ve g\xF6lge \xFCreten profesyonel sinema panel \u0131\u015F\u0131\u011F\u0131",
    defaultPosition: [1.4, 2.3, 1.2],
    defaultRotation: [-15, 35, 0],
    defaultParams: { color: "#fff3de", intensity: 3.6, distance: 10 }
  },
  {
    id: "light_warm_lamp",
    name: "S\u0131cak Pirin\xE7 Masa Lambas\u0131",
    kind: "light",
    group: "I\u015F\u0131k Kaynaklar\u0131",
    sourceBadge: "I\u015F\u0131k",
    description: "S\u0131cak alt\u0131n \u0131\u015F\u0131k havuzu ve ince \u0131\u015F\u0131k konisi yayan ger\xE7ek\xE7i 3B masa lambas\u0131",
    defaultPosition: [-0.9, 0.8, -0.5],
    defaultParams: { color: "#ffca7a", intensity: 3.4, distance: 6 }
  },
  {
    id: "light_point",
    name: "S\u0131cak St\xFCdyo Nokta I\u015F\u0131\u011F\u0131",
    kind: "light",
    group: "I\u015F\u0131k Kaynaklar\u0131",
    sourceBadge: "I\u015F\u0131k",
    description: "Sahneye s\xFCr\xFCklenebilir, rengi ve \u015Fiddeti ayarlanabilir nokta \u0131\u015F\u0131k",
    defaultPosition: [1.2, 2.2, 0.6],
    defaultParams: { color: "#ffd89b", intensity: 2.6, distance: 12 }
  },
  {
    id: "light_rim",
    name: "So\u011Fuk Kenar (Rim) I\u015F\u0131\u011F\u0131",
    kind: "light",
    group: "I\u015F\u0131k Kaynaklar\u0131",
    sourceBadge: "I\u015F\u0131k",
    description: "Karakter sil\xFCetini arka plandan ay\u0131ran mavi/camg\xF6be\u011Fi kenar \u0131\u015F\u0131\u011F\u0131",
    defaultPosition: [-1.8, 2.4, -1.4],
    defaultParams: { color: "#60a5fa", intensity: 3, distance: 14 }
  }
];
const SCULTA_CATALOG = SCULTA_RECIPES.map((r) => ({
  id: `sculta_${r.id}`,
  name: r.name,
  kind: "sculta",
  group: "Yeni Sculta 3B Modelleri",
  sourceBadge: "Sculta 3B",
  description: r.description,
  defaultPosition: [0.6, 0, -0.5],
  defaultScale: [r.defaultScale, r.defaultScale, r.defaultScale],
  defaultParams: { outline: false, recipeId: r.id },
  glbUrl: `models/sculta/${r.id}.glb`
}));
const POLYHAVEN_CATALOG = OPEN_MODELS_CATALOG.map((m) => ({
  id: m.catalogId || `polyhaven_${m.id}`,
  name: m.name,
  kind: "polyhaven",
  group: "A\xE7\u0131k Kaynakl\u0131 3B Modeller (CC0)",
  sourceBadge: "Poly Haven CC0",
  description: `${m.originalName || m.name} (${(m.categories || []).slice(0, 3).join(", ") || "3B nesne"}, CC0 a\xE7\u0131k kaynak, Meshopt+WebP optimize)`,
  defaultPosition: [0.6, 0, -0.5],
  defaultScale: [1, 1, 1],
  defaultParams: { outline: false, license: m.license || "CC0", sourceUrl: m.sourceUrl },
  glbUrl: m.assetUrl,
  categories: m.categories || [],
  tags: m.tags || [],
  license: m.license || "CC0",
  optimized: m.optimized || null
}));
const MODEL_CATALOG = [...CORE_CATALOG, ...SCULTA_CATALOG, ...POLYHAVEN_CATALOG];
function findCatalogItem(catalogId) {
  return MODEL_CATALOG.find((item) => item.id === catalogId);
}
let _seq = 1;
function createObjectFromCatalog(catalogId, overrides) {
  const item = findCatalogItem(catalogId);
  const id = `obj_${Date.now().toString(36)}_${_seq++}`;
  if (!item) {
    return {
      id,
      catalogId,
      name: overrides?.name || "\xD6zel 3B Model",
      kind: "sculta",
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      visible: true,
      params: {},
      ...overrides
    };
  }
  return {
    id,
    catalogId: item.id,
    name: item.name,
    kind: item.kind,
    position: [...item.defaultPosition],
    rotation: item.defaultRotation ? [...item.defaultRotation] : [0, 0, 0],
    scale: item.defaultScale ? [...item.defaultScale] : [1, 1, 1],
    visible: true,
    params: structuredClone(item.defaultParams),
    ...overrides
  };
}
export {
  ENVIRONMENT_PRESETS,
  MODEL_CATALOG,
  createObjectFromCatalog,
  findCatalogItem
};
