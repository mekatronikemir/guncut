const SCULTA_RECIPES = [
  {
    id: "sinema_kamerasi",
    name: "Sinema Kameras\u0131 + Tripod",
    category: "studyo",
    description: "Tripodlu, matte-box g\xFCne\u015Flikli ve k\u0131rm\u0131z\u0131 kay\u0131t \u0131\u015F\u0131kl\u0131 3B st\xFCdyo kameras\u0131",
    defaultScale: 1,
    code: `
# Sinema Kameras\u0131 + Tripod (toplam boy ~1.32m)
leg1 = cyl(0.022, 1.02, segs=12, z0=0) | rot(16, 0, 0) | move(0, 0.14, 0) | mat("tripod_dark", color=(0.14, 0.16, 0.20), metallic=0.75, roughness=0.35)
leg2 = cyl(0.022, 1.02, segs=12, z0=0) | rot(16, 0, 120) | move(-0.12, -0.07, 0) | mat("tripod_dark", color=(0.14, 0.16, 0.20), metallic=0.75, roughness=0.35)
leg3 = cyl(0.022, 1.02, segs=12, z0=0) | rot(16, 0, 240) | move(0.12, -0.07, 0) | mat("tripod_dark", color=(0.14, 0.16, 0.20), metallic=0.75, roughness=0.35)
hub = cyl(0.075, 0.08, segs=24, z0=0.92) | mat("tripod_metal", color=(0.24, 0.27, 0.32), metallic=0.82, roughness=0.30)
body = box(0.24, 0.38, 0.22, z0=1.00) | bevel(vertical, 0.025, segs=2) | mat("cam_body", color=(0.12, 0.14, 0.18), metallic=0.45, roughness=0.42)
handle = box(0.05, 0.26, 0.035, z0=1.25) | mat("cam_body", color=(0.12, 0.14, 0.18), metallic=0.45, roughness=0.42)
post_f = cyl(0.018, 0.06, segs=12, z0=1.20) | move(0, 0.09, 0) | mat("tripod_metal", color=(0.28, 0.32, 0.38), metallic=0.8, roughness=0.3)
post_b = cyl(0.018, 0.06, segs=12, z0=1.20) | move(0, -0.09, 0) | mat("tripod_metal", color=(0.28, 0.32, 0.38), metallic=0.8, roughness=0.3)
lens_barrel = cyl(0.072, 0.18, segs=28, axis=y) | move(0, 0.26, 1.11) | mat("lens_metal", color=(0.18, 0.21, 0.26), metallic=0.85, roughness=0.24)
lens_ring = cyl(0.078, 0.035, segs=28, axis=y) | move(0, 0.29, 1.11) | mat("accent_blue", color=(0.18, 0.45, 0.82), metallic=0.7, roughness=0.28)
lens_glass = cyl(0.058, 0.02, segs=24, axis=y) | move(0, 0.355, 1.11) | mat("glass_cyan", color=(0.12, 0.52, 0.72), metallic=0.2, roughness=0.08)
rec_light = sphere(0.022, segs=16) | move(0.09, 0.19, 1.19) | mat("rec_red", color=(0.95, 0.16, 0.14), metallic=0.1, roughness=0.25)
`
  },
  {
    id: "yonetmen_klakesi",
    name: "Y\xF6netmen Klakesi",
    category: "studyo",
    description: "Siyah-beyaz \u015Feritli \xFCst koluyla klasik film/Reels \xE7ekim klakesi",
    defaultScale: 1,
    code: `
# Y\xF6netmen Klakesi (masa\xFCst\xFC / elde tutmal\u0131k)
slate = box(0.36, 0.026, 0.26, z0=0) | bevel(vertical, 0.008, segs=2) | mat("slate_black", color=(0.10, 0.11, 0.14), metallic=0.1, roughness=0.55)
line1 = box(0.30, 0.030, 0.008, z0=0.07) | mat("white_chalk", color=(0.94, 0.95, 0.97), metallic=0.0, roughness=0.7)
line2 = box(0.30, 0.030, 0.008, z0=0.14) | mat("white_chalk", color=(0.94, 0.95, 0.97), metallic=0.0, roughness=0.7)
line3 = box(0.30, 0.030, 0.008, z0=0.21) | mat("white_chalk", color=(0.94, 0.95, 0.97), metallic=0.0, roughness=0.7)
hinge = box(0.05, 0.034, 0.05, z0=0.24) | move(-0.155, 0, 0) | mat("steel", color=(0.72, 0.76, 0.82), metallic=0.85, roughness=0.25)
top_bar = box(0.36, 0.028, 0.048, z0=0) | move(0.18, 0, 0.024) | rot(0, -18, 0) | move(-0.18, 0, 0.265) | mat("slate_black", color=(0.10, 0.11, 0.14), metallic=0.1, roughness=0.5)
stripe1 = box(0.055, 0.032, 0.046, z0=0) | move(0.08, 0, 0.024) | rot(0, -18, 0) | move(-0.18, 0, 0.265) | mat("stripe_white", color=(0.96, 0.96, 0.98), metallic=0.0, roughness=0.45)
stripe2 = box(0.055, 0.032, 0.046, z0=0) | move(0.20, 0, 0.024) | rot(0, -18, 0) | move(-0.18, 0, 0.265) | mat("stripe_white", color=(0.96, 0.96, 0.98), metallic=0.0, roughness=0.45)
stripe3 = box(0.055, 0.032, 0.046, z0=0) | move(0.32, 0, 0.024) | rot(0, -18, 0) | move(-0.18, 0, 0.265) | mat("stripe_white", color=(0.96, 0.96, 0.98), metallic=0.0, roughness=0.45)
`
  },
  {
    id: "podcast_mikrofon_pro",
    name: "Podcast Mikrofon Pro",
    category: "studyo",
    description: "A\u011F\u0131r tabanl\u0131, shock-mount halkal\u0131 ve mavi yay\u0131n LED halkal\u0131 masa mikrofonu",
    defaultScale: 1,
    code: `
# Podcast Mikrofon Pro (~0.42m y\xFCkseklik)
base = cyl(0.11, 0.026, segs=32, z0=0) | mat("matte_black", color=(0.12, 0.14, 0.18), metallic=0.65, roughness=0.38)
stem = cyl(0.016, 0.22, segs=20, z0=0.02) | mat("brushed_steel", color=(0.68, 0.72, 0.78), metallic=0.88, roughness=0.26)
cradle = torus(0.068, 0.009, segs=24, rings=12) | move(0, 0, 0.27) | mat("accent_cobalt", color=(0.18, 0.46, 0.80), metallic=0.6, roughness=0.30)
mic_body = cyl(0.042, 0.14, segs=28, z0=0.20) | mat("gunmetal", color=(0.20, 0.23, 0.28), metallic=0.78, roughness=0.30)
led_ring = torus(0.043, 0.005, segs=28, rings=10) | move(0, 0, 0.34) | mat("glow_cyan", color=(0.22, 0.78, 0.98), metallic=0.1, roughness=0.15)
capsule = sphere(0.042, segs=28, rings=16) | move(0, 0, 0.345) | mat("mesh_silver", color=(0.76, 0.80, 0.85), metallic=0.85, roughness=0.35)
`
  },
  {
    id: "altin_kupa",
    name: "Alt\u0131n \xD6d\xFCl Kupas\u0131",
    category: "hikaye",
    description: "Mermer kaideli, \xE7ift kulplu parlak alt\u0131n \u015Fampiyonluk/ba\u015Far\u0131 kupas\u0131",
    defaultScale: 1,
    code: `
# Alt\u0131n \xD6d\xFCl Kupas\u0131 (~0.46m y\xFCkseklik)
plinth = box(0.18, 0.18, 0.08, z0=0) | bevel(vertical, 0.012, segs=2) | mat("marble_dark", color=(0.14, 0.15, 0.19), metallic=0.15, roughness=0.28)
plaque = box(0.12, 0.012, 0.042, z0=0.019) | move(0, 0.088, 0) | mat("gold_bright", color=(0.95, 0.76, 0.22), metallic=0.92, roughness=0.20)
stem = revolve([(0.055, 0.08), (0.042, 0.11), (0.022, 0.17), (0.036, 0.21), (0.025, 0.23)], segs=28) | mat("gold_bright", color=(0.95, 0.76, 0.22), metallic=0.92, roughness=0.18)
cup = revolve([(0.026, 0.22), (0.088, 0.27), (0.118, 0.36), (0.126, 0.45), (0.112, 0.45), (0.104, 0.36), (0.072, 0.28), (0.02, 0.25)], segs=32) | mat("gold_bright", color=(0.96, 0.78, 0.24), metallic=0.94, roughness=0.16)
handle_r = arc_tube(center=(0.105, 0, 0.355), rx=0.055, rz=0.072, start=-82, end=82, r=0.013) | mat("gold_bright", color=(0.95, 0.76, 0.22), metallic=0.92, roughness=0.18)
handle_l = arc_tube(center=(-0.105, 0, 0.355), rx=0.055, rz=0.072, start=98, end=262, r=0.013) | mat("gold_bright", color=(0.95, 0.76, 0.22), metallic=0.92, roughness=0.18)
`
  },
  {
    id: "megafon",
    name: "Duyuru Megafonu",
    category: "hikaye",
    description: "Kanca ve duyuru sahneleri i\xE7in canl\u0131 k\u0131rm\u0131z\u0131-beyaz stilize megafon",
    defaultScale: 1,
    code: `
# Stilize Megafon
horn = cone(0.048, 0.145, 0.32, segs=32, axis=y) | move(0, 0.06, 0.22) | mat("mega_white", color=(0.95, 0.96, 0.98), metallic=0.1, roughness=0.35)
rim = torus(0.145, 0.014, segs=32, rings=12) | rot(90, 0, 0) | move(0, 0.22, 0.22) | mat("mega_red", color=(0.90, 0.22, 0.18), metallic=0.15, roughness=0.32)
back_cap = cyl(0.052, 0.09, segs=24, axis=y) | move(0, -0.14, 0.22) | mat("mega_red", color=(0.90, 0.22, 0.18), metallic=0.15, roughness=0.35)
grip = box(0.036, 0.058, 0.17, z0=0.0) | rot(16, 0, 0) | move(0, -0.06, 0.02) | mat("dark_grip", color=(0.16, 0.18, 0.22), metallic=0.2, roughness=0.6)
trigger = box(0.018, 0.03, 0.05, z0=0.10) | move(0, -0.01, 0) | mat("mega_red", color=(0.90, 0.22, 0.18), metallic=0.2, roughness=0.4)
`
  },
  {
    id: "telefon_gimbal",
    name: "Ak\u0131ll\u0131 Telefon Stand\u0131",
    category: "studyo",
    description: "Masa\xFCst\xFC dikey Reels \xE7ekim stand\u0131 ve ekranl\u0131 ak\u0131ll\u0131 telefon",
    defaultScale: 1,
    code: `
# Masa\xFCst\xFC Dikey Telefon Stand\u0131
base = cyl(0.095, 0.018, segs=28, z0=0) | mat("alu_dark", color=(0.18, 0.20, 0.25), metallic=0.82, roughness=0.28)
arm = box(0.028, 0.022, 0.24, z0=0.015) | rot(-10, 0, 0) | move(0, -0.02, 0) | mat("alu_silver", color=(0.74, 0.78, 0.84), metallic=0.88, roughness=0.22)
clamp = box(0.115, 0.032, 0.044, z0=0.22) | mat("alu_dark", color=(0.16, 0.18, 0.22), metallic=0.75, roughness=0.32)
phone = box(0.095, 0.014, 0.195, z0=0.15) | move(0, 0.012, 0) | bevel(vertical, 0.006, segs=2) | mat("phone_frame", color=(0.11, 0.13, 0.17), metallic=0.8, roughness=0.22)
screen = box(0.084, 0.004, 0.180, z0=0.158) | move(0, 0.019, 0) | mat("screen_blue", color=(0.16, 0.48, 0.88), metallic=0.1, roughness=0.12)
`
  },
  {
    id: "fikir_ampulu_standi",
    name: "Fikir Ampul\xFC Stand\u0131",
    category: "hikaye",
    description: "S\u0131cak sar\u0131 parlayan masa\xFCst\xFC fikir/eureka ampul objesi",
    defaultScale: 1,
    code: `
# Fikir Ampul\xFC Masa\xFCst\xFC Objesi
pedestal = cyl(0.095, 0.032, segs=28, z0=0) | mat("wood_warm", color=(0.64, 0.44, 0.26), metallic=0.0, roughness=0.58)
socket = cyl(0.052, 0.068, segs=24, z0=0.03) | mat("brass", color=(0.82, 0.66, 0.28), metallic=0.88, roughness=0.24)
ring1 = torus(0.054, 0.006, segs=24, rings=10) | move(0, 0, 0.055) | mat("brass", color=(0.82, 0.66, 0.28), metallic=0.88, roughness=0.24)
ring2 = torus(0.054, 0.006, segs=24, rings=10) | move(0, 0, 0.078) | mat("brass", color=(0.82, 0.66, 0.28), metallic=0.88, roughness=0.24)
neck = cone(0.050, 0.088, 0.08, segs=28, z0=0.095) | mat("bulb_glow", color=(1.0, 0.88, 0.34), metallic=0.05, roughness=0.18)
globe = sphere(0.105, segs=28, rings=18) | move(0, 0, 0.245) | mat("bulb_glow", color=(1.0, 0.88, 0.34), metallic=0.05, roughness=0.16)
`
  },
  {
    id: "kum_saati",
    name: "Klasik Kum Saati",
    category: "hikaye",
    description: "Zaman y\xF6netimi ve s\u0131nav/s\xFCre vurgular\u0131 i\xE7in ah\u015Fap \xE7er\xE7eveli kum saati",
    defaultScale: 1,
    code: `
# Klasik 3B Kum Saati (~0.38m)
cap_b = cyl(0.105, 0.026, segs=28, z0=0) | mat("walnut", color=(0.42, 0.26, 0.16), metallic=0.05, roughness=0.48)
cap_t = cyl(0.105, 0.026, segs=28, z0=0.354) | mat("walnut", color=(0.42, 0.26, 0.16), metallic=0.05, roughness=0.48)
p1 = cyl(0.011, 0.34, segs=12, z0=0.02) | move(0.082, 0, 0) | mat("brass", color=(0.84, 0.68, 0.30), metallic=0.88, roughness=0.24)
p2 = cyl(0.011, 0.34, segs=12, z0=0.02) | move(-0.041, 0.071, 0) | mat("brass", color=(0.84, 0.68, 0.30), metallic=0.88, roughness=0.24)
p3 = cyl(0.011, 0.34, segs=12, z0=0.02) | move(-0.041, -0.071, 0) | mat("brass", color=(0.84, 0.68, 0.30), metallic=0.88, roughness=0.24)
glass_bot = cone(0.072, 0.014, 0.155, segs=28, z0=0.026) | mat("glass_ice", color=(0.82, 0.92, 0.98), metallic=0.1, roughness=0.12)
glass_top = cone(0.014, 0.072, 0.155, segs=28, z0=0.199) | mat("glass_ice", color=(0.82, 0.92, 0.98), metallic=0.1, roughness=0.12)
sand_bot = cone(0.062, 0.008, 0.085, segs=24, z0=0.028) | mat("sand_gold", color=(0.94, 0.74, 0.36), metallic=0.0, roughness=0.78)
waist = cyl(0.018, 0.032, segs=20, z0=0.174) | mat("brass", color=(0.84, 0.68, 0.30), metallic=0.88, roughness=0.24)
`
  },
  {
    id: "mini_roket",
    name: "Mini Roket",
    category: "hikaye",
    description: "B\xFCy\xFCme, h\u0131z ve ba\u015Far\u0131 metaforlar\u0131 i\xE7in 3 kanatl\u0131 k\u0131rm\u0131z\u0131-beyaz roket",
    defaultScale: 1,
    code: `
# Mini Stilize Roket (~0.52m)
nozzle = cone(0.064, 0.042, 0.065, segs=24, z0=0) | mat("steel_dark", color=(0.24, 0.27, 0.32), metallic=0.85, roughness=0.30)
hull = revolve([(0.056, 0.06), (0.095, 0.18), (0.098, 0.29), (0.065, 0.41), (0.008, 0.51)], segs=28) | mat("rocket_white", color=(0.94, 0.95, 0.98), metallic=0.15, roughness=0.28)
nose_band = cyl(0.072, 0.04, segs=28, z0=0.38) | mat("rocket_red", color=(0.88, 0.22, 0.18), metallic=0.2, roughness=0.30)
window_rim = cyl(0.042, 0.024, segs=24, axis=y) | move(0, 0.092, 0.27) | mat("rocket_blue", color=(0.18, 0.44, 0.78), metallic=0.6, roughness=0.25)
window_glass = cyl(0.031, 0.028, segs=24, axis=y) | move(0, 0.094, 0.27) | mat("glass_cyan", color=(0.32, 0.80, 0.98), metallic=0.1, roughness=0.10)
fin1 = box(0.022, 0.11, 0.15, z0=0.02) | rot(-14, 0, 0) | move(0, -0.10, 0) | mat("rocket_red", color=(0.88, 0.22, 0.18), metallic=0.2, roughness=0.32)
fin2 = box(0.022, 0.11, 0.15, z0=0.02) | rot(-14, 0, 120) | move(0.086, 0.05, 0) | mat("rocket_red", color=(0.88, 0.22, 0.18), metallic=0.2, roughness=0.32)
fin3 = box(0.022, 0.11, 0.15, z0=0.02) | rot(-14, 0, 240) | move(-0.086, 0.05, 0) | mat("rocket_red", color=(0.88, 0.22, 0.18), metallic=0.2, roughness=0.32)
`
  },
  {
    id: "altin_para_yigini",
    name: "Alt\u0131n Para Y\u0131\u011F\u0131n\u0131",
    category: "hikaye",
    description: "Finans/kazan\xE7 sahneleri i\xE7in \xFC\xE7 kuleli alt\u0131n sikke ve k\xFCl\xE7e seti",
    defaultScale: 1,
    code: `
# Alt\u0131n Sikke Kuleleri + K\xFCl\xE7e
bar = box(0.18, 0.09, 0.052, z0=0) | bevel(top_rim, 0.014, segs=2) | move(-0.08, 0, 0) | mat("gold", color=(0.96, 0.78, 0.22), metallic=0.94, roughness=0.18)
s1 = cyl(0.044, 0.016, segs=24, z0=0) | array(7, (0, 0, 0.017)) | move(0.08, -0.03, 0) | mat("gold", color=(0.96, 0.78, 0.22), metallic=0.94, roughness=0.18)
s2 = cyl(0.044, 0.016, segs=24, z0=0) | array(4, (0, 0, 0.017)) | move(0.14, 0.05, 0) | mat("gold_warm", color=(0.92, 0.70, 0.18), metallic=0.92, roughness=0.22)
s3 = cyl(0.044, 0.016, segs=24, z0=0) | array(9, (0, 0, 0.017)) | move(0.03, 0.08, 0) | mat("gold", color=(0.96, 0.78, 0.22), metallic=0.94, roughness=0.18)
`
  },
  {
    id: "espresso_makinesi",
    name: "Espresso Makinesi",
    category: "ofis",
    description: "G\xFCnd\xFCz ofisi ve gece \xE7al\u0131\u015Fma sahneleri i\xE7in \u015F\u0131k krom/kobalt kahve makinesi",
    defaultScale: 1,
    code: `
# Masa\xFCst\xFC Espresso Makinesi (~0.36m)
tray = box(0.26, 0.28, 0.035, z0=0) | bevel(vertical, 0.012, segs=2) | mat("chrome", color=(0.78, 0.82, 0.86), metallic=0.90, roughness=0.20)
tower = box(0.24, 0.16, 0.30, z0=0.032) | move(0, -0.05, 0) | bevel(vertical, 0.016, segs=2) | mat("cobalt_body", color=(0.16, 0.36, 0.66), metallic=0.45, roughness=0.32)
head = box(0.22, 0.12, 0.085, z0=0.25) | move(0, 0.05, 0) | bevel(vertical, 0.014, segs=2) | mat("chrome", color=(0.78, 0.82, 0.86), metallic=0.90, roughness=0.20)
portafilter = cyl(0.036, 0.032, segs=20, z0=0.22) | move(0, 0.06, 0) | mat("chrome", color=(0.75, 0.78, 0.82), metallic=0.9, roughness=0.22)
pf_handle = cyl(0.012, 0.11, segs=12, axis=y) | move(0, 0.13, 0.236) | mat("walnut", color=(0.38, 0.24, 0.14), metallic=0.05, roughness=0.5)
cup = cyl(0.036, 0.072, segs=24, z0=0.035) | shell(0.005, open_top=true) | move(0, 0.06, 0) | mat("ceramic_cream", color=(0.95, 0.93, 0.88), metallic=0.0, roughness=0.32)
gauge = cyl(0.024, 0.012, segs=20, axis=y) | move(0, 0.112, 0.295) | mat("dial_white", color=(0.96, 0.96, 0.94), metallic=0.05, roughness=0.35)
`
  },
  {
    id: "kronometre",
    name: "S\u0131nav Kronometresi",
    category: "hikaye",
    description: "Geri say\u0131m ve tempo sahneleri i\xE7in k\u0131rm\u0131z\u0131 ba\u015Flat d\xFC\u011Fmeli kronometre",
    defaultScale: 1,
    code: `
# 3B Kronometre (~0.26m)
stand = box(0.14, 0.09, 0.024, z0=0) | bevel(vertical, 0.008, segs=2) | mat("matte_dark", color=(0.14, 0.16, 0.20), metallic=0.4, roughness=0.45)
case_body = cyl(0.10, 0.044, segs=32, axis=y) | move(0, 0, 0.12) | mat("steel", color=(0.74, 0.78, 0.84), metallic=0.88, roughness=0.22)
dial = cyl(0.084, 0.048, segs=32, axis=y) | move(0, 0.002, 0.12) | mat("dial_white", color=(0.96, 0.97, 0.98), metallic=0.0, roughness=0.4)
hand_main = box(0.010, 0.052, 0.068, z0=0.12) | move(0, 0.005, 0.028) | rot(0, -32, 0) | mat("accent_red", color=(0.88, 0.18, 0.16), metallic=0.1, roughness=0.35)
crown = cyl(0.020, 0.036, segs=16, z0=0.215) | mat("accent_red", color=(0.88, 0.18, 0.16), metallic=0.3, roughness=0.32)
btn_side = cyl(0.014, 0.028, segs=14, z0=0.20) | rot(0, 35, 0) | move(0.068, 0, -0.01) | mat("steel", color=(0.74, 0.78, 0.84), metallic=0.88, roughness=0.22)
`
  },
  {
    id: "buyutecli_kitaplar",
    name: "B\xFCy\xFCte\xE7li Kitap Destesi",
    category: "ofis",
    description: "Ders \xE7al\u0131\u015Fma ve analiz sahneleri i\xE7in 3 ciltli kitap + \xFCst\xFCnde 3B b\xFCy\xFCte\xE7",
    defaultScale: 1,
    code: `
# 3 Ciltli Kitap + B\xFCy\xFCte\xE7
b1 = box(0.28, 0.21, 0.048, z0=0) | bevel(vertical, 0.006, segs=2) | mat("book_navy", color=(0.15, 0.30, 0.56), metallic=0.05, roughness=0.62)
b2 = box(0.26, 0.19, 0.044, z0=0.048) | rot(0, 0, 8) | mat("book_amber", color=(0.82, 0.52, 0.18), metallic=0.05, roughness=0.62)
b3 = box(0.24, 0.18, 0.040, z0=0.092) | rot(0, 0, -6) | mat("book_teal", color=(0.16, 0.54, 0.52), metallic=0.05, roughness=0.62)
lens_ring = torus(0.055, 0.009, segs=28, rings=12) | move(-0.02, 0.01, 0.145) | mat("brass", color=(0.84, 0.68, 0.30), metallic=0.88, roughness=0.24)
lens_disc = cyl(0.052, 0.008, segs=24, z0=0.141) | move(-0.02, 0.01, 0) | mat("glass_cyan", color=(0.72, 0.90, 0.98), metallic=0.1, roughness=0.10)
handle = cyl(0.011, 0.12, segs=14, axis=x) | rot(0, 0, -35) | move(0.072, -0.055, 0.145) | mat("walnut", color=(0.36, 0.22, 0.14), metallic=0.05, roughness=0.52)
`
  },
  {
    id: "modern_masa_lambasi",
    name: "Modern Mimar Lambas\u0131",
    category: "ofis",
    description: "Mafsall\u0131 \xE7ift kollu, s\u0131cak sar\u0131 ba\u015Fl\u0131k i\xE7i parlayan modern masa lambas\u0131",
    defaultScale: 1,
    code: `
# Modern Mimar Masa Lambas\u0131 (~0.56m)
base = cyl(0.10, 0.028, segs=28, z0=0) | mat("lamp_navy", color=(0.14, 0.22, 0.34), metallic=0.45, roughness=0.38)
arm1 = cyl(0.012, 0.32, segs=14, z0=0.02) | rot(0, -22, 0) | move(-0.05, 0, 0) | mat("brass", color=(0.84, 0.68, 0.30), metallic=0.88, roughness=0.24)
joint = sphere(0.022, segs=16) | move(-0.11, 0, 0.31) | mat("lamp_navy", color=(0.14, 0.22, 0.34), metallic=0.5, roughness=0.35)
arm2 = cyl(0.011, 0.28, segs=14, z0=0.31) | rot(0, 38, 0) | move(-0.02, 0, 0.02) | mat("brass", color=(0.84, 0.68, 0.30), metallic=0.88, roughness=0.24)
shade = cone(0.095, 0.036, 0.13, segs=28, z0=0.42) | rot(0, 18, 0) | move(0.09, 0, 0.02) | mat("lamp_navy", color=(0.14, 0.22, 0.34), metallic=0.4, roughness=0.35)
bulb = sphere(0.038, segs=18) | move(0.095, 0, 0.45) | mat("warm_glow", color=(1.0, 0.90, 0.52), metallic=0.0, roughness=0.15)
`
  }
];
export {
  SCULTA_RECIPES
};
