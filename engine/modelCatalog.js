import { stages, props } from './actionCatalog.js';
import { SCULTA_RECIPES } from "./scultaRecipes.js";
const ENVIRONMENT_PRESETS = [
  ...Object.entries(stages).map(([id,name])=>({id,name,description:name,styleTag:"Gerçekçi 3D",defaultCamPos:[0,1.55,2.4],defaultCamLook:[0,1.3,.25]})),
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
    id: "cop_adam_office",
    name: "\xC7\xF6p Adam Ofis Odas\u0131",
    styleTag: "\xC7\xF6p Adam",
    description: "Rick\u2019s Clips tarz\u0131 konturlu ofis odas\u0131, sinematik pencere \u0131\u015F\u0131k huzmesi ve derin g\xF6lgeler",
    defaultCamPos: [-0.65, 1.92, 3.15],
    defaultCamLook: [0, 1.35, -1.2]
  },
  {
    id: "cop_adam_war_room",
    name: "\xC7\xF6p Adam Dramatik Oda",
    styleTag: "\xC7\xF6p Adam",
    description: "Y\xFCksek kontrastl\u0131, s\u0131cak spot huzmeli dramatik hik\xE2ye odas\u0131",
    defaultCamPos: [0.75, 1.88, 3.25],
    defaultCamLook: [0, 1.35, -1.1]
  },
  {
    id: "cop_adam_hangar",
    name: "\xC7\xF6p Adam Hangar / At\xF6lye",
    styleTag: "\xC7\xF6p Adam",
    description: "End\xFCstriyel duvarl\u0131, kiri\u015F tavanl\u0131 ve g\xFCne\u015F huzmeli geni\u015F at\xF6lye",
    defaultCamPos: [-0.95, 2.05, 3.85],
    defaultCamLook: [0, 1.4, -1.3]
  },
  {
    id: "cop_adam_storage",
    name: "\xC7\xF6p Adam Depo / Gece Odas\u0131",
    styleTag: "\xC7\xF6p Adam",
    description: "Lacivert g\xF6lgeli, tek sark\u0131t lambal\u0131 sinematik depo sahnesi",
    defaultCamPos: [0.55, 1.85, 3.1],
    defaultCamLook: [0, 1.32, -1.1]
  },
  {
    id: "roblox_town",
    name: "Roblox G\xFCne\u015Fli Kasaba Meydan\u0131",
    styleTag: "Roblox",
    description: "Parlak plastik yans\u0131mal\u0131 Roblox meydan\u0131, d\xFCkkanlar ve sinematik g\xFCn \u0131\u015F\u0131\u011F\u0131",
    defaultCamPos: [0.6, 2.25, 5.2],
    defaultCamLook: [0, 1.35, -0.6]
  },
  {
    id: "roblox_room",
    name: "Roblox Parlak \u0130\xE7 Mek\xE2n",
    styleTag: "Roblox",
    description: "Kontursuz parlak plastik renkli ve derin g\xF6lgeli Roblox i\xE7 mek\xE2n\u0131",
    defaultCamPos: [-0.45, 1.95, 3.55],
    defaultCamLook: [0, 1.25, -1]
  },
  {
    id: "minecraft_village",
    name: "Minecraft G\xFCne\u015Fli K\xF6y (Shader Mod)",
    styleTag: "Minecraft",
    description: "Keskin 16x16 pikselli blok d\xFCnyas\u0131, alt\u0131n g\xFCne\u015F huzmeleri ve sinematik shader \u0131\u015F\u0131\u011F\u0131",
    defaultCamPos: [1.4, 2.35, 5.4],
    defaultCamLook: [0, 1.35, -0.8]
  },
  {
    id: "realistic_workshop",
    name: "Saatçi Atölyesi",
    styleTag: "Gerçekçi 3D",
    description: "Ceviz tezgâh, pirinç aletler ve mekanik saat atölyesi",
    defaultCamPos: [0.3,1.55,2.4],
    defaultCamLook: [0,1.34,0.2]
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
  {
    id: "char_stickman",
    name: "\xC7\xF6p Adam (StickmanRig)",
    kind: "character",
    group: "Karakterler (Mevcut Motor)",
    sourceBadge: "Mevcut Motor",
    description: "Rick\u2019s Clips tarz\u0131 saf beyaz kafal\u0131, 9 k\u0131yafet & 12 ifadeli \xE7\xF6p adam",
    defaultPosition: [0, 0, -1.1],
    defaultParams: {
      outfit: "suit",
      primaryColor: "#2d4b7a",
      secondaryColor: "#c92a24",
      headwear: "side_part_dark",
      expression: "neutral",
      glasses: false,
      mustache: false,
      angryPurple: false,
      steam: false,
      talking: false,
      poseMode: "idle",
      rightArmRaise: 0,
      leftArmRaise: 0
    }
  },
  {
    id: "char_roblox",
    name: "Roblox Karakteri (RobloxRig)",
    kind: "character",
    group: "Karakterler (Mevcut Motor)",
    sourceBadge: "Mevcut Motor",
    description: "Kontursuz parlak plastik blok karakter ve kafa \xFCst\xFC 3B rozet",
    defaultPosition: [-0.8, 0, -0.9],
    defaultParams: {
      shirtColor: "#2563eb",
      pantsColor: "#1e293b",
      skinColor: "#f8d29d",
      hairStyle: "spiky",
      expression: "happy",
      badgeText: "+100"
    }
  },
  {
    id: "char_minecraft",
    name: "Minecraft Oyuncu (MinecraftRig)",
    kind: "character",
    group: "Karakterler (Mevcut Motor)",
    sourceBadge: "Mevcut Motor",
    description: "16x16 keskin piksel dokulu 3B voksel oyuncu karakteri",
    defaultPosition: [0.8, 0, -0.9],
    defaultParams: {
      shirtColor: "#00a8a8",
      pantsColor: "#3b4cca",
      poseMode: "idle"
    }
  },
  {
    id: "char_villager",
    name: "Minecraft K\xF6yl\xFC (VillagerRig)",
    kind: "character",
    group: "Karakterler (Mevcut Motor)",
    sourceBadge: "Mevcut Motor",
    description: "Klasik voksel k\xF6yl\xFC karakteri",
    defaultPosition: [-1.2, 0, -1.2],
    defaultParams: { robeColor: "#6d4c41" }
  },
  {
    id: "char_iron_golem",
    name: "Minecraft Demir Golem",
    kind: "character",
    group: "Karakterler (Mevcut Motor)",
    sourceBadge: "Mevcut Motor",
    description: "Dev koruyucu Demir Golem voksel karakteri",
    defaultPosition: [1.5, 0, -1.8],
    defaultParams: {}
  },
  // --- MEVCUT MOTOR NESNELERİ ---
  ...Object.entries(props).map(([id,name])=>({id,name,description:name,kind:"prop",group:"Gerçekçi 3D",sourceBadge:"3D",defaultPosition:[0,0,0],defaultParams:{}})),
  {
    id: "prop_gear_train",
    name: "Dişli düzeneği",
    kind: "prop",
    group: "Gerçekçi 3D",
    sourceBadge: "3D",
    description: "İki ve üç çarklı, zamanla hareket eden dişli takımı",
    defaultPosition: [0,1.174,0.46],
    defaultParams: {timeOffset:0,timeScale:1}
  },
  {
    id: "prop_desk",
    name: "\xC7al\u0131\u015Fma Masas\u0131 (\xC7\xF6p Adam)",
    kind: "prop",
    group: "Mevcut Motor Nesneleri",
    sourceBadge: "Mevcut Motor",
    description: "Toon konturlu ofis \xE7al\u0131\u015Fma masas\u0131",
    defaultPosition: [0, 0, -0.55],
    defaultParams: { width: 1.9, depth: 0.9, height: 0.8 }
  },
  {
    id: "prop_chair",
    name: "Y\xF6netici Koltu\u011Fu",
    kind: "prop",
    group: "Mevcut Motor Nesneleri",
    sourceBadge: "Mevcut Motor",
    description: "D\xF6ner ofis/y\xF6netici koltu\u011Fu",
    defaultPosition: [0, 0, -1.2],
    defaultParams: { color: "#9b3939", executive: true }
  },
  {
    id: "prop_pendant_lamp",
    name: "Sark\u0131t Lamba + I\u015F\u0131k Konisi",
    kind: "prop",
    group: "Mevcut Motor Nesneleri",
    sourceBadge: "Mevcut Motor",
    description: "Tavan sark\u0131t lambas\u0131, ger\xE7ek \u0131\u015F\u0131k ve volumetrik koni",
    defaultPosition: [0, 3.1, -0.6],
    defaultParams: { wireLen: 0.75, lightIntensity: 2.2 }
  },
  {
    id: "prop_red_button",
    name: "K\u0131rm\u0131z\u0131 Buton (G\xF6rsel Espri)",
    kind: "prop",
    group: "Mevcut Motor Nesneleri",
    sourceBadge: "Mevcut Motor",
    description: "Masa\xFCst\xFC etiketli dev k\u0131rm\u0131z\u0131 basma butonu",
    defaultPosition: [0.45, 0.8, -0.45],
    defaultParams: { label: "KOVMA", sublabel: "BUTONU" }
  },
  {
    id: "prop_mug",
    name: "Yaz\u0131l\u0131 Kahve Kupas\u0131",
    kind: "prop",
    group: "Mevcut Motor Nesneleri",
    sourceBadge: "Mevcut Motor",
    description: "\xD6zel yaz\u0131l\u0131 (#1, G\xDCND\xDCZ vb.) seramik kupa",
    defaultPosition: [-0.45, 0.8, -0.45],
    defaultParams: { label: "G\xDCND\xDCZ", color: "#f8fafc" }
  },
  {
    id: "prop_poster",
    name: "Koli Bantl\u0131 Espri Posteri",
    kind: "prop",
    group: "Mevcut Motor Nesneleri",
    sourceBadge: "Mevcut Motor",
    description: "\xDCst\xFCne e\u011Fri sar\u0131 koli band\u0131 yap\u0131\u015Ft\u0131r\u0131lm\u0131\u015F duvar posteri",
    defaultPosition: [-1.4, 2, -2.85],
    defaultParams: { title: "HEDEF", subtitle: "G\xDCND\xDCZ 2026", tapeNote: "AC\u0130L!" }
  },
  {
    id: "prop_bookshelf",
    name: "Dolu Kitapl\u0131k",
    kind: "prop",
    group: "Mevcut Motor Nesneleri",
    sourceBadge: "Mevcut Motor",
    description: "Renkli kitaplarla dolu ah\u015Fap kitapl\u0131k",
    defaultPosition: [-2.1, 0, -2.5],
    defaultParams: { width: 1.35, height: 2.3 }
  },
  {
    id: "prop_filing_cabinet",
    name: "Metal Dosya Dolab\u0131",
    kind: "prop",
    group: "Mevcut Motor Nesneleri",
    sourceBadge: "Mevcut Motor",
    description: "\xC7ekmeceli ve etiketli ofis dosya dolab\u0131",
    defaultPosition: [2, 0, -2.4],
    defaultParams: { topLabel: "G\u0130ZL\u0130" }
  },
  {
    id: "prop_wall_clock",
    name: "3B Duvar Saati",
    kind: "prop",
    group: "Mevcut Motor Nesneleri",
    sourceBadge: "Mevcut Motor",
    description: "K\u0131rm\u0131z\u0131 \xE7er\xE7eveli hareketli yelkovanl\u0131 saat",
    defaultPosition: [1.4, 2.35, -2.88],
    defaultParams: { radius: 0.42 }
  },
  {
    id: "prop_breaker_panel",
    name: "Sigorta Panosu",
    kind: "prop",
    group: "Mevcut Motor Nesneleri",
    sourceBadge: "Mevcut Motor",
    description: "Komik etiketli \u015Falter panosu (UMUT, WI-FI, ODAK...)",
    defaultPosition: [1.9, 1.75, -2.86],
    defaultParams: {}
  },
  {
    id: "prop_cash_stack",
    name: "Roblox Para Destesi",
    kind: "prop",
    group: "Mevcut Motor Nesneleri",
    sourceBadge: "Mevcut Motor",
    description: "\xDCst \xFCste banknot desteleri",
    defaultPosition: [0.25, 0.8, -0.45],
    defaultParams: { count: 6 }
  },
  {
    id: "prop_roblox_document",
    name: "Resmi Belge / Rapor",
    kind: "prop",
    group: "Mevcut Motor Nesneleri",
    sourceBadge: "Mevcut Motor",
    description: "Kameraya do\u011Fru okunakl\u0131 e\u011Filebilen yaz\u0131l\u0131 belge ka\u011F\u0131d\u0131",
    defaultPosition: [0, 0.82, -0.4],
    defaultRotation: [28, 0, 0],
    defaultParams: { title: "RAPOR", stamp: "ONAYLI" }
  },
  {
    id: "prop_mc_chest",
    name: "Minecraft Hazine Sand\u0131\u011F\u0131",
    kind: "prop",
    group: "Mevcut Motor Nesneleri",
    sourceBadge: "Mevcut Motor",
    description: "Alt\u0131n dolu a\xE7\u0131l\u0131r kapakl\u0131 Minecraft sand\u0131\u011F\u0131",
    defaultPosition: [1.1, 0, -1],
    defaultParams: { openAngle: 0.55 }
  },
  {
    id: "prop_mc_torch",
    name: "Minecraft Me\u015Fale",
    kind: "prop",
    group: "Mevcut Motor Nesneleri",
    sourceBadge: "Mevcut Motor",
    description: "S\u0131cak noktasal \u0131\u015F\u0131k yayan pikselli me\u015Fale",
    defaultPosition: [-1.1, 1.3, -1.6],
    defaultParams: {}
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
const MODEL_CATALOG = [...CORE_CATALOG, ...SCULTA_CATALOG];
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
