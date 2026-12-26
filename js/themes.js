// =========================================================================
// KITSUNE // ANIME — UNIFIED VISUAL WORLDS, WEBGL SHADERS & THEME ENGINE
// Extracted cleanly with zero monkey-patch leaks and GPU Shield WebGL pause.
// =========================================================================

    const DESIGN_THEMES = {
      default: {
        name: 'Обсидиан',
        short: 'Обсидиан',
        desc: 'Матовый графит и спокойный кинозал без неона',
        watermark: '狐 // KITSUNE',
        badgeText: 'CINEMA EDITION • 60 FPS',
        arch: 'default',
        dot: '#e4e4e7',
        bg: '#09090b',
        surface: '#111114',
        surface2: '#18181c',
        glow: 'rgba(255, 255, 255, 0.03)',
        secondary: 'rgba(255, 255, 255, 0.015)',
        cardRadius: '0.875rem',
        panelRadius: '1.25rem',
        btnRadius: '0.625rem',
        border: 'rgba(255, 255, 255, 0.08)',
        font: "'Outfit', 'Inter', sans-serif",
        pattern: 'linear-gradient(180deg, rgba(255, 255, 255, 0.025) 0%, transparent 28%)',
        patternSize: '100% 100%',
        b300: '#f3b0a8', b400: '#df6458', b500: '#c83e36', b600: '#ad2e27'
      },
      winter_obsidian: {
        name: 'Зимняя ночь',
        short: 'Зима',
        desc: 'Глубокий обсидиан, лунный иней и тихая зима',
        watermark: '雪 // WINTER',
        badgeText: 'OBSIDIAN WINTER • 60 FPS',
        arch: 'default',
        morph: 'winter_obsidian',
        dot: '#cbd5e1',
        bg: '#08090e',
        surface: '#0f1219',
        surface2: '#161a24',
        glow: 'rgba(226, 232, 240, 0.06)',
        secondary: 'rgba(203, 213, 225, 0.03)',
        cardRadius: '0.875rem',
        panelRadius: '1.25rem',
        btnRadius: '0.625rem',
        border: 'rgba(226, 232, 240, 0.12)',
        font: "'Outfit', 'Inter', sans-serif",
        pattern: 'radial-gradient(ellipse 85% 38% at 50% -14%, rgba(226, 232, 240, 0.09), transparent 66%)',
        patternSize: '100% 100%',
        b300: '#f3b0a8', b400: '#df6458', b500: '#c83e36', b600: '#ad2e27'
      },
      cat: {
        name: 'Манэки-нэко',
        short: 'Кот',
        desc: 'Мягкие капсулы и золотое боке',
        watermark: '招き猫 // NEKO',
        badgeText: 'MANEKI-NEKO • LUCKY STREAM',
        arch: 'soft',
        isCat: true,
        dot: '#f59e0b',
        bg: '#120c18',
        surface: '#1b1224',
        surface2: '#261a33',
        glow: 'rgba(251, 191, 36, 0.30)',
        secondary: 'rgba(244, 114, 182, 0.20)',
        cardRadius: '1.75rem',
        panelRadius: '2.25rem',
        btnRadius: '9999px',
        border: 'rgba(251, 191, 36, 0.35)',
        font: "'Outfit', 'Inter', sans-serif",
        pattern: 'radial-gradient(ellipse 80% 50% at 75% 15%, rgba(251, 191, 36, 0.18), transparent 68%)',
        patternSize: '100% 100%',
        b300: '#fde68a', b400: '#fbbf24', b500: '#f59e0b', b600: '#d97706'
      },
      sunset: {
        name: 'Кибер-Закат',
        short: 'Закат',
        desc: 'Синтвейв-солнце и неоновые сумерки',
        watermark: '電脳 // 2099',
        badgeText: 'SYNTHWAVE HUD • OVERDRIVE',
        arch: 'cyber',
        dot: '#ec4899',
        bg: '#0f0514',
        surface: '#1a0924',
        surface2: '#270f36',
        glow: 'rgba(236, 72, 153, 0.34)',
        secondary: 'rgba(249, 115, 22, 0.24)',
        cardRadius: '0.2rem',
        panelRadius: '0.3rem',
        btnRadius: '0.2rem',
        border: 'rgba(236, 72, 153, 0.45)',
        font: "'JetBrains Mono', 'Outfit', monospace",
        pattern: 'radial-gradient(ellipse 90% 55% at 50% 105%, rgba(249, 115, 22, 0.26), rgba(236, 72, 153, 0.14) 48%, transparent 75%)',
        patternSize: '100% 100%',
        b300: '#f9a8d4', b400: '#f472b6', b500: '#ec4899', b600: '#db2777'
      },
      abyss: {
        name: 'Бездна Океана',
        short: 'Океан',
        desc: 'Глубоководный биолюминесцент',
        watermark: '深海 // ABYSS',
        badgeText: 'DEEP OCEAN • BIOLUMINESCENCE',
        arch: 'crystal',
        dot: '#06b6d4',
        bg: '#020b14',
        surface: '#061626',
        surface2: '#0b2238',
        glow: 'rgba(6, 182, 212, 0.32)',
        secondary: 'rgba(37, 99, 235, 0.22)',
        cardRadius: '1.35rem',
        panelRadius: '1.85rem',
        btnRadius: '0.9rem',
        border: 'rgba(34, 211, 238, 0.32)',
        font: "'Outfit', 'Inter', sans-serif",
        pattern: 'radial-gradient(ellipse 85% 55% at 50% -10%, rgba(34, 211, 238, 0.22), transparent 70%)',
        patternSize: '100% 100%',
        b300: '#67e8f9', b400: '#22d3ee', b500: '#06b6d4', b600: '#0891b2'
      },
      sakura_night: {
        name: 'Ночной Киото',
        short: 'Киото',
        desc: 'Пурпурная луна и храмовые фонари',
        watermark: '京都 // 夜桜',
        badgeText: 'KYOTO SHRINE • NIGHT LANTERNS',
        arch: 'zen',
        dot: '#a855f7',
        bg: '#090414',
        surface: '#130926',
        surface2: '#1e1038',
        glow: 'rgba(168, 85, 247, 0.32)',
        secondary: 'rgba(236, 72, 153, 0.18)',
        cardRadius: '0.75rem',
        panelRadius: '1rem',
        btnRadius: '0.5rem',
        border: 'rgba(192, 132, 252, 0.38)',
        font: "'Playfair Display', Georgia, serif",
        pattern: 'radial-gradient(ellipse 75% 50% at 80% 12%, rgba(192, 132, 252, 0.22), transparent 68%)',
        patternSize: '100% 100%',
        b300: '#d8b4fe', b400: '#c084fc', b500: '#a855f7', b600: '#9333ea'
      },
      spring: {
        name: 'Цветущая Сакура',
        short: 'Сакура',
        desc: 'Нежные лепестки и розовый рассвет',
        watermark: '桜花 // SAKURA',
        badgeText: 'HANAMI SEASON • SILK EDITION',
        arch: 'soft',
        dot: '#f472b6',
        bg: '#140812',
        surface: '#210e1e',
        surface2: '#30152b',
        glow: 'rgba(244, 114, 182, 0.32)',
        secondary: 'rgba(251, 113, 133, 0.18)',
        cardRadius: '1.6rem',
        panelRadius: '2rem',
        btnRadius: '9999px',
        border: 'rgba(244, 114, 182, 0.35)',
        font: "'Playfair Display', 'Outfit', serif",
        pattern: 'radial-gradient(ellipse 80% 50% at 25% 10%, rgba(244, 114, 182, 0.22), transparent 70%)',
        patternSize: '100% 100%',
        b300: '#fbcfe8', b400: '#f472b6', b500: '#ec4899', b600: '#db2777'
      },
      summer: {
        name: 'Токио Голд',
        short: 'Токио',
        desc: 'Золотое сияние и бархатная ночь',
        watermark: '黄金 // GOLD',
        badgeText: 'IMPERIAL GOLD • VIP LOUNGE',
        arch: 'cyber',
        dot: '#eab308',
        bg: '#0c0904',
        surface: '#171208',
        surface2: '#241c0d',
        glow: 'rgba(234, 179, 8, 0.30)',
        secondary: 'rgba(245, 158, 11, 0.16)',
        cardRadius: '0.3rem',
        panelRadius: '0.45rem',
        btnRadius: '0.25rem',
        border: 'rgba(250, 204, 21, 0.42)',
        font: "'JetBrains Mono', 'Outfit', sans-serif",
        pattern: 'radial-gradient(ellipse 80% 45% at 50% 0%, rgba(250, 204, 21, 0.20), transparent 70%)',
        patternSize: '100% 100%',
        b300: '#fef08a', b400: '#facc15', b500: '#eab308', b600: '#ca8a04'
      },
      autumn: {
        name: 'Клён Момидзи',
        short: 'Момидзи',
        desc: 'Тёплый багрянец осеннего храма',
        watermark: '紅葉 // MOMIJI',
        badgeText: 'AUTUMN SHRINE • CRIMSON LEAF',
        arch: 'zen',
        dot: '#f97316',
        bg: '#130704',
        surface: '#210d08',
        surface2: '#30140d',
        glow: 'rgba(249, 115, 22, 0.32)',
        secondary: 'rgba(220, 38, 38, 0.18)',
        cardRadius: '1.1rem',
        panelRadius: '1.5rem',
        btnRadius: '0.65rem',
        border: 'rgba(251, 146, 60, 0.38)',
        font: "'Playfair Display', Georgia, serif",
        pattern: 'radial-gradient(ellipse 85% 50% at 75% 12%, rgba(251, 146, 60, 0.22), transparent 70%)',
        patternSize: '100% 100%',
        b300: '#fed7aa', b400: '#fb923c', b500: '#f97316', b600: '#ea580c'
      },
      winter: {
        name: 'Лёд Хоккайдо',
        short: 'Лёд',
        desc: 'Полярное сияние и морозный хрусталь',
        watermark: '氷雪 // FROST',
        badgeText: 'HOKKAIDO FROST • CRYSTAL UI',
        arch: 'crystal',
        dot: '#38bdf8',
        bg: '#040a14',
        surface: '#091526',
        surface2: '#10213a',
        glow: 'rgba(56, 189, 248, 0.32)',
        secondary: 'rgba(129, 140, 248, 0.20)',
        cardRadius: '1.25rem',
        panelRadius: '1.75rem',
        btnRadius: '0.85rem',
        border: 'rgba(125, 211, 252, 0.35)',
        font: "'Outfit', 'Inter', sans-serif",
        pattern: 'radial-gradient(ellipse 90% 50% at 50% -10%, rgba(125, 211, 252, 0.22), transparent 72%)',
        patternSize: '100% 100%',
        b300: '#bae6fd', b400: '#38bdf8', b500: '#0ea5e9', b600: '#0284c7'
      },
      emerald: {
        name: 'Изумрудный дзен',
        short: 'Дзен',
        desc: 'Лунная бамбуковая роща и нефрит',
        watermark: '竹林 // ZEN',
        badgeText: 'BAMBOO GROVE • JADE SANCTUARY',
        arch: 'zen',
        dot: '#10b981',
        bg: '#040f0a',
        surface: '#081c14',
        surface2: '#0f2b1f',
        glow: 'rgba(16, 185, 129, 0.30)',
        secondary: 'rgba(20, 184, 166, 0.18)',
        cardRadius: '0.9rem',
        panelRadius: '1.35rem',
        btnRadius: '0.6rem',
        border: 'rgba(52, 211, 153, 0.35)',
        font: "'Outfit', 'Inter', sans-serif",
        pattern: 'radial-gradient(ellipse 80% 50% at 20% 10%, rgba(52, 211, 153, 0.20), transparent 70%)',
        patternSize: '100% 100%',
        b300: '#a7f3d0', b400: '#34d399', b500: '#10b981', b600: '#059669'
      },
      haikyuu: {
        name: 'Волейбол!! Зал Карасуно',
        short: 'Волейбол',
        desc: 'Золотой закат в спортзале Карасуно и Хината #10 у сетки',
        watermark: '烏野 // #10',
        badgeText: 'KARASUNO GYM • HINATA #10',
        arch: 'crystal',
        morph: 'haikyuu',
        dot: '#f97316',
        bg: '#160d06',
        surface: '#22140a',
        surface2: '#301d10',
        glow: 'rgba(245, 158, 11, 0.36)',
        secondary: 'rgba(234, 88, 12, 0.24)',
        cardRadius: '1rem',
        panelRadius: '1.5rem',
        btnRadius: '0.75rem',
        border: 'rgba(251, 146, 60, 0.48)',
        font: "'Outfit', 'Inter', sans-serif",
        pattern: 'radial-gradient(ellipse 90% 55% at 50% 0%, rgba(251, 191, 36, 0.24), transparent 72%)',
        patternSize: '100% 100%',
        b300: '#fde68a', b400: '#fb923c', b500: '#f97316', b600: '#ea580c'
      },
      horimiya: {
        name: 'Хоримия // Пастель',
        short: 'Хоримия',
        desc: 'Акварельные облака персика и лазури',
        watermark: 'ホリミヤ // 青春',
        badgeText: 'HORIMIYA • SWEET SODA DIARY',
        arch: 'soft',
        morph: 'horimiya',
        dot: '#f472b6',
        bg: '#130c1c',
        surface: '#1f142e',
        surface2: '#2b1c40',
        glow: 'rgba(244, 114, 182, 0.34)',
        secondary: 'rgba(56, 189, 248, 0.24)',
        cardRadius: '1.65rem',
        panelRadius: '2.2rem',
        btnRadius: '9999px',
        border: 'rgba(244, 114, 182, 0.45)',
        font: "'Outfit', 'Inter', sans-serif",
        pattern: 'radial-gradient(ellipse 80% 55% at 25% 15%, rgba(244, 114, 182, 0.24), transparent 68%)',
        patternSize: '100% 100%',
        b300: '#fbcfe8', b400: '#f472b6', b500: '#ec4899', b600: '#db2777'
      },
      tsuki: {
        name: 'Лунный сад // Бамбук',
        short: 'Луна',
        desc: 'Полная луна, бамбуковая роща и светлячки над водой',
        watermark: '月 // TSUKI',
        badgeText: 'MOON GARDEN • FIREFLY NIGHT',
        arch: 'soft',
        morph: 'tsuki',
        dot: '#7de3c8',
        bg: '#03100f',
        surface: '#07201e',
        surface2: '#0d2f2b',
        glow: 'rgba(125, 227, 200, 0.26)',
        secondary: 'rgba(56, 189, 248, 0.16)',
        cardRadius: '1.1rem',
        panelRadius: '1.8rem',
        btnRadius: '9999px',
        border: 'rgba(125, 227, 200, 0.36)',
        font: "'Outfit', 'Inter', sans-serif",
        pattern: 'radial-gradient(ellipse 60% 40% at 70% 8%, rgba(232, 245, 238, 0.10), transparent 70%)',
        patternSize: '100% 100%',
        b300: '#d2f7ea', b400: '#a1eed6', b500: '#4fd1b0', b600: '#1fa386'
      },
      citypop: {
        name: 'Токио 1985 // Сити-поп',
        short: 'Сити-поп',
        desc: 'Полосатое солнце, неоновая сетка и пальмы',
        watermark: '東京 // 1985',
        badgeText: 'CITY POP • MIDNIGHT CRUISE',
        arch: 'cyber',
        morph: 'citypop',
        dot: '#ff3cac',
        bg: '#0d0221',
        surface: '#170536',
        surface2: '#240a4d',
        glow: 'rgba(255, 60, 172, 0.34)',
        secondary: 'rgba(45, 226, 230, 0.22)',
        cardRadius: '0.5rem',
        panelRadius: '0.8rem',
        btnRadius: '0.4rem',
        border: 'rgba(45, 226, 230, 0.6)',
        font: "'Outfit', 'Inter', sans-serif",
        pattern: 'radial-gradient(ellipse 80% 40% at 50% 100%, rgba(255, 60, 172, 0.20), transparent 70%)',
        patternSize: '100% 100%',
        b300: '#ffc2e6', b400: '#ff7cc8', b500: '#ff3cac', b600: '#d11a85'
      },
      inari: {
        name: 'Тысяча врат // Инари',
        short: 'Тории',
        desc: 'Алые врата Фусими Инари уходят в золотой туман',
        watermark: '千本鳥居 // INARI',
        badgeText: 'SENBON TORII • LANTERN PATH',
        arch: 'zen',
        morph: 'inari',
        dot: '#e8452c',
        bg: '#0b0605',
        surface: '#160b08',
        surface2: '#22110c',
        glow: 'rgba(232, 69, 44, 0.30)',
        secondary: 'rgba(251, 191, 36, 0.18)',
        cardRadius: '0.5rem',
        panelRadius: '0.9rem',
        btnRadius: '0.4rem',
        border: 'rgba(232, 69, 44, 0.5)',
        font: "'Outfit', 'Inter', sans-serif",
        pattern: 'radial-gradient(ellipse 60% 40% at 50% 45%, rgba(251, 191, 36, 0.10), transparent 70%)',
        patternSize: '100% 100%',
        b300: '#ffb4a2', b400: '#f2765c', b500: '#e8452c', b600: '#b92d17'
      },
      aurora: {
        name: 'Северное сияние // Аврора',
        short: 'Аврора',
        desc: 'Танцующее сияние над ледяным озером',
        watermark: 'オーロラ // AURORA',
        badgeText: 'POLAR NIGHT • AURORA BOREALIS',
        arch: 'soft',
        morph: 'aurora',
        dot: '#5eead4',
        bg: '#030a14',
        surface: '#07142a',
        surface2: '#0d2040',
        glow: 'rgba(94, 234, 212, 0.28)',
        secondary: 'rgba(167, 139, 250, 0.26)',
        cardRadius: '1.2rem',
        panelRadius: '1.9rem',
        btnRadius: '9999px',
        border: 'rgba(94, 234, 212, 0.34)',
        font: "'Outfit', 'Inter', sans-serif",
        pattern: 'radial-gradient(ellipse 90% 40% at 40% 0%, rgba(94, 234, 212, 0.14), transparent 70%)',
        patternSize: '100% 100%',
        b300: '#b9f6ea', b400: '#7ee8d3', b500: '#34d3b8', b600: '#14a58f'
      },
      rain: {
        name: 'Токио под дождём // Неон',
        short: 'Дождь',
        desc: 'Мокрые улицы, неоновые вывески и боке',
        watermark: '雨 // NEON RAIN',
        badgeText: 'RAINY NIGHT • WET NEON',
        arch: 'cyber',
        morph: 'rain',
        dot: '#5b8cff',
        bg: '#060912',
        surface: '#0c1226',
        surface2: '#141c3a',
        glow: 'rgba(91, 140, 255, 0.30)',
        secondary: 'rgba(255, 159, 67, 0.18)',
        cardRadius: '0.6rem',
        panelRadius: '1rem',
        btnRadius: '0.5rem',
        border: 'rgba(91, 140, 255, 0.5)',
        font: "'Outfit', 'Inter', sans-serif",
        pattern: 'radial-gradient(ellipse 80% 40% at 50% 100%, rgba(91, 140, 255, 0.30), transparent 70%)',
        patternSize: '100% 100%',
        b300: '#c7d8ff', b400: '#8fb0ff', b500: '#5b8cff', b600: '#3a64d8'
      },
      vangogh: {
        name: 'Звёздная ночь // Ван Гог',
        short: 'Ван Гог',
        desc: 'Вихри неба, жёлтые звёзды и кипарис',
        watermark: '星月夜 // VAN GOGH',
        badgeText: 'STARRY NIGHT • OIL STROKES',
        arch: 'soft',
        morph: 'vangogh',
        dot: '#f4c542',
        bg: '#07122e',
        surface: '#0c1c4a',
        surface2: '#142a68',
        glow: 'rgba(244, 197, 66, 0.26)',
        secondary: 'rgba(111, 163, 255, 0.26)',
        cardRadius: '0.9rem',
        panelRadius: '1.4rem',
        btnRadius: '0.7rem',
        border: 'rgba(244, 197, 66, 0.45)',
        font: "'Outfit', 'Inter', sans-serif",
        pattern: 'radial-gradient(ellipse 80% 40% at 50% 100%, rgba(244, 197, 66, 0.26), transparent 70%)',
        patternSize: '100% 100%',
        b300: '#fdf0b8', b400: '#f9d96a', b500: '#f4c542', b600: '#c99a1c'
      },
      fuji: {
        name: 'Фудзи на рассвете',
        short: 'Фудзи',
        desc: 'Розовый рассвет над горой и зеркальным озером',
        watermark: '富士 // DAWN',
        badgeText: 'FUJI DAWN • SAKURA PETALS',
        arch: 'soft',
        morph: 'fuji',
        dot: '#ff9ec0',
        bg: '#0d0a24',
        surface: '#1a1238',
        surface2: '#281a4c',
        glow: 'rgba(255, 158, 192, 0.30)',
        secondary: 'rgba(255, 217, 160, 0.20)',
        cardRadius: '1.3rem',
        panelRadius: '2rem',
        btnRadius: '9999px',
        border: 'rgba(255, 158, 192, 0.42)',
        font: "'Outfit', 'Inter', sans-serif",
        pattern: 'radial-gradient(ellipse 80% 40% at 50% 100%, rgba(255, 158, 192, 0.30), transparent 70%)',
        patternSize: '100% 100%',
        b300: '#ffe0ec', b400: '#ffc0d8', b500: '#ff9ec0', b600: '#e0679a'
      },
      makie: {
        name: 'Маки-э // Чёрный лак',
        short: 'Маки-э',
        desc: 'Золотые волны и слива на чёрном лаке',
        watermark: '蒔絵 // MAKI-E',
        badgeText: 'BLACK LACQUER • GOLD DUST',
        arch: 'zen',
        morph: 'makie',
        dot: '#e2b44a',
        bg: '#080605',
        surface: '#120d0a',
        surface2: '#1c140f',
        glow: 'rgba(226, 180, 74, 0.22)',
        secondary: 'rgba(190, 40, 30, 0.18)',
        cardRadius: '0.7rem',
        panelRadius: '1rem',
        btnRadius: '0.5rem',
        border: 'rgba(226, 180, 74, 0.5)',
        font: "'Playfair Display', 'Outfit', serif",
        pattern: 'radial-gradient(ellipse 80% 40% at 50% 100%, rgba(226, 180, 74, 0.22), transparent 70%)',
        patternSize: '100% 100%',
        b300: '#f8e8b4', b400: '#ecc968', b500: '#e2b44a', b600: '#a67c1c'
      },
      shrine: {
        name: 'Тёмный храм // Проклятый домен',
        short: 'Храм',
        desc: 'Кровавая луна, храм-призрак и алые разрезы',
        watermark: '呪 // DOMAIN',
        badgeText: 'MALEVOLENT SHRINE • CURSED EMBERS',
        arch: 'crystal',
        morph: 'shrine',
        dot: '#ef2b3a',
        bg: '#060204',
        surface: '#12050a',
        surface2: '#1e0910',
        glow: 'rgba(239, 43, 58, 0.34)',
        secondary: 'rgba(120, 20, 60, 0.28)',
        cardRadius: '0.4rem',
        panelRadius: '0.8rem',
        btnRadius: '0.3rem',
        border: 'rgba(239, 43, 58, 0.55)',
        font: "'Outfit', 'Inter', sans-serif",
        pattern: 'radial-gradient(ellipse 80% 40% at 50% 100%, rgba(239, 43, 58, 0.34), transparent 70%)',
        patternSize: '100% 100%',
        b300: '#ffc2c6', b400: '#ff6b75', b500: '#ef2b3a', b600: '#b3121f'
      },
      cosmos: {
        name: 'Космос // Туманность',
        short: 'Космос',
        desc: 'Живая туманность: пурпур, малина и золото',
        watermark: '星雲 // COSMOS',
        badgeText: 'LIVE NEBULA • DEEP SPACE',
        arch: 'crystal',
        morph: 'cosmos',
        dot: '#d6338a',
        bg: '#05030f',
        surface: '#0d0820',
        surface2: '#170f35',
        glow: 'rgba(214, 51, 138, 0.32)',
        secondary: 'rgba(255, 200, 107, 0.18)',
        cardRadius: '0.9rem',
        panelRadius: '1.4rem',
        btnRadius: '0.7rem',
        border: 'rgba(242, 106, 174, 0.45)',
        font: "'Outfit', 'Inter', sans-serif",
        pattern: 'radial-gradient(ellipse 80% 40% at 50% 100%, rgba(214, 51, 138, 0.32), transparent 70%)',
        patternSize: '100% 100%',
        b300: '#ffc2e0', b400: '#f26aae', b500: '#d6338a', b600: '#a31d66'
      },
      liquidgold: {
        name: 'Жидкое золото',
        short: 'Золото',
        desc: 'Золотые жилы текут в чёрном мраморе',
        watermark: '金 // LIQUID GOLD',
        badgeText: 'BLACK MARBLE • FLOWING GOLD',
        arch: 'zen',
        morph: 'liquidgold',
        dot: '#e0b441',
        bg: '#050403',
        surface: '#100c07',
        surface2: '#1a140b',
        glow: 'rgba(243, 210, 122, 0.22)',
        secondary: 'rgba(160, 110, 30, 0.20)',
        cardRadius: '0.5rem',
        panelRadius: '0.9rem',
        btnRadius: '0.4rem',
        border: 'rgba(224, 180, 65, 0.5)',
        font: "'Outfit', 'Inter', sans-serif",
        pattern: 'radial-gradient(ellipse 80% 40% at 50% 100%, rgba(243, 210, 122, 0.22), transparent 70%)',
        patternSize: '100% 100%',
        b300: '#fbeab0', b400: '#f3d27a', b500: '#e0b441', b600: '#a67c1c'
      },
      curse: {
        name: 'Проклятая энергия',
        short: 'Проклятие',
        desc: 'Багровая и фиолетовая энергия в движении',
        watermark: '呪力 // CURSE',
        badgeText: 'CURSED ENERGY • LIVE FLOW',
        arch: 'crystal',
        morph: 'curse',
        dot: '#e0243d',
        bg: '#04010a',
        surface: '#0d0418',
        surface2: '#170826',
        glow: 'rgba(224, 36, 61, 0.34)',
        secondary: 'rgba(120, 40, 200, 0.26)',
        cardRadius: '0.4rem',
        panelRadius: '0.8rem',
        btnRadius: '0.3rem',
        border: 'rgba(224, 36, 61, 0.55)',
        font: "'Outfit', 'Inter', sans-serif",
        pattern: 'radial-gradient(ellipse 80% 40% at 50% 100%, rgba(224, 36, 61, 0.34), transparent 70%)',
        patternSize: '100% 100%',
        b300: '#ffc0c8', b400: '#ff6b7e', b500: '#e0243d', b600: '#a3122a'
      },
      biolum: {
        name: 'Био-свечение',
        short: 'Био',
        desc: 'Глубина, светящаяся бирюзой',
        watermark: '光 // BIOLUM',
        badgeText: 'DEEP SEA • BIOLUMINESCENCE',
        arch: 'soft',
        morph: 'biolum',
        dot: '#35e0f0',
        bg: '#00060f',
        surface: '#03121f',
        surface2: '#071e30',
        glow: 'rgba(53, 224, 240, 0.28)',
        secondary: 'rgba(94, 234, 212, 0.20)',
        cardRadius: '1rem',
        panelRadius: '1.6rem',
        btnRadius: '9999px',
        border: 'rgba(53, 224, 240, 0.42)',
        font: "'Outfit', 'Inter', sans-serif",
        pattern: 'radial-gradient(ellipse 80% 40% at 50% 100%, rgba(53, 224, 240, 0.28), transparent 70%)',
        patternSize: '100% 100%',
        b300: '#c2f8ff', b400: '#76eaf7', b500: '#35e0f0', b600: '#13a9bd'
      },
      kimi: {
        name: 'Твоё имя // Комета',
        short: 'Комета',
        desc: 'Сумеречное небо, расколотая комета и огни города',
        watermark: '彗星 // KOMET',
        badgeText: 'TWILIGHT SKY • COMET FALL',
        arch: 'soft',
        morph: 'kimi',
        dot: '#ff6fa5',
        bg: '#070818',
        surface: '#0e1032',
        surface2: '#181b4a',
        glow: 'rgba(255, 111, 165, 0.34)',
        secondary: 'rgba(99, 102, 241, 0.30)',
        cardRadius: '1.25rem',
        panelRadius: '2rem',
        btnRadius: '9999px',
        border: 'rgba(255, 158, 199, 0.38)',
        font: "'Outfit', 'Inter', sans-serif",
        pattern: 'radial-gradient(ellipse 90% 50% at 50% 108%, rgba(255, 184, 107, 0.22), transparent 70%)',
        patternSize: '100% 100%',
        b300: '#ffd1e3', b400: '#ff9ec7', b500: '#ff6fa5', b600: '#e0457f'
      },
      kintsugi: {
        name: 'Кинцуги // Золото и тушь',
        short: 'Кинцуги',
        desc: 'Чёрная тушь, мазок энсо и золотые трещины',
        watermark: '金継ぎ // KINTSUGI',
        badgeText: 'SUMI-E INK • GOLD LACQUER',
        arch: 'zen',
        morph: 'kintsugi',
        dot: '#d4a937',
        bg: '#0a0908',
        surface: '#14110e',
        surface2: '#1d1812',
        glow: 'rgba(212, 169, 55, 0.22)',
        secondary: 'rgba(120, 53, 15, 0.22)',
        cardRadius: '0.35rem',
        panelRadius: '0.6rem',
        btnRadius: '0.3rem',
        border: 'rgba(212, 169, 55, 0.45)',
        font: "'Playfair Display', 'Outfit', serif",
        pattern: 'radial-gradient(ellipse 70% 45% at 72% 12%, rgba(212, 169, 55, 0.12), transparent 70%)',
        patternSize: '100% 100%',
        b300: '#f3e2a9', b400: '#e6c46a', b500: '#d4a937', b600: '#a8801f'
      },
      jjk: {
        name: 'Магическая битва',
        short: 'Маг. битва',
        desc: 'Туманность Бесконечности и затмение',
        watermark: '呪術廻戦 // 茈',
        badgeText: 'DOMAIN EXPANSION • HOLLOW PURPLE',
        arch: 'crystal',
        morph: 'jjk',
        dot: '#a855f7',
        bg: '#06030f',
        surface: '#0f0722',
        surface2: '#1a0d36',
        glow: 'rgba(168, 85, 247, 0.40)',
        secondary: 'rgba(225, 29, 72, 0.26)',
        cardRadius: '0.9rem',
        panelRadius: '1.4rem',
        btnRadius: '0.65rem',
        border: 'rgba(168, 85, 247, 0.5)',
        font: "'Outfit', 'Inter', sans-serif",
        pattern: 'radial-gradient(ellipse 85% 55% at 50% 20%, rgba(168, 85, 247, 0.26), transparent 72%)',
        patternSize: '100% 100%',
        b300: '#d8b4fe', b400: '#c084fc', b500: '#9333ea', b600: '#7e22ce'
      },
      sao: {
        name: 'SAO // Айнкрад HUD',
        short: 'САО',
        desc: 'Парящий замок Айнкрад и кристаллы',
        watermark: 'AINCRAD // LV.99',
        badgeText: 'NERVEGEAR OS • LINK START!',
        arch: 'cyber',
        morph: 'sao',
        dot: '#38bdf8',
        bg: '#030b14',
        surface: '#071829',
        surface2: '#0c253d',
        glow: 'rgba(56, 189, 248, 0.36)',
        secondary: 'rgba(52, 211, 153, 0.22)',
        cardRadius: '0rem',
        panelRadius: '0.2rem',
        btnRadius: '0.2rem',
        border: 'rgba(56, 189, 248, 0.55)',
        font: "'JetBrains Mono', 'Outfit', sans-serif",
        pattern: 'radial-gradient(ellipse 85% 50% at 50% -10%, rgba(56, 189, 248, 0.25), transparent 70%)',
        patternSize: '100% 100%',
        b300: '#7dd3fc', b400: '#38bdf8', b500: '#0ea5e9', b600: '#0284c7'
      },
      netflix: {
        name: 'Netflix // N-Series',
        short: 'Netflix',
        desc: 'Фирменный чёрный кинозал #141414 и красный Tudum #E50914',
        watermark: 'N // SERIES',
        badgeText: 'N SERIES • TOP 10 TODAY',
        arch: 'default',
        morph: 'netflix',
        dot: '#e50914',
        bg: '#141414',
        surface: '#181818',
        surface2: '#222222',
        glow: 'rgba(229, 9, 20, 0.34)',
        secondary: 'rgba(178, 7, 16, 0.20)',
        cardRadius: '0.3rem',
        panelRadius: '0.5rem',
        btnRadius: '0.25rem',
        border: 'rgba(229, 9, 20, 0.45)',
        font: "'Outfit', 'Inter', sans-serif",
        pattern: 'radial-gradient(ellipse 90% 50% at 50% -10%, rgba(229, 9, 20, 0.26), transparent 72%)',
        patternSize: '100% 100%',
        b300: '#ff8086', b400: '#ff3b44', b500: '#e50914', b600: '#b20710'
      },
      crunchyroll: {
        name: 'Crunchyroll // Orange',
        short: 'Crunchyroll',
        desc: 'Оранжевый #F47521, графит #141519 и стиль Simulcast Mega Fan',
        watermark: 'CR // SIMULCAST',
        badgeText: 'CRUNCHYROLL MEGA FAN • SIMULCAST',
        arch: 'default',
        morph: 'crunchyroll',
        dot: '#f47521',
        bg: '#000000',
        surface: '#141519',
        surface2: '#23252b',
        glow: 'rgba(244, 117, 33, 0.36)',
        secondary: 'rgba(250, 184, 24, 0.22)',
        cardRadius: '0.25rem',
        panelRadius: '0.4rem',
        btnRadius: '0.2rem',
        border: 'rgba(244, 117, 33, 0.55)',
        font: "'Outfit', 'Inter', sans-serif",
        pattern: 'radial-gradient(ellipse 90% 50% at 50% -10%, rgba(244, 117, 33, 0.26), transparent 72%)',
        patternSize: '100% 100%',
        b300: '#ffbe8f', b400: '#ff944d', b500: '#f47521', b600: '#d95e0e'
      }
    };

    Object.assign(DESIGN_THEMES, {
      frieren_moon: {
        name: 'Фрирен: Лунные цветы',
        short: 'Фрирен',
        desc: 'Светящееся поле цветов Синей Луны и золотая звёздная пыль',
        watermark: 'フリーレン // 蒼月草',
        badgeText: 'SOUSOU NO FRIEREN • BLUE MOON WEED SANCTUARY',
        arch: 'soft',
        morph: 'frieren_moon',
        dot: '#38bdf8',
        bg: '#060b19',
        surface: '#0d1832',
        surface2: '#15254a',
        glow: 'rgba(56, 189, 248, 0.38)',
        secondary: 'rgba(250, 204, 21, 0.24)',
        cardRadius: '1.55rem',
        panelRadius: '2.15rem',
        btnRadius: '1rem',
        border: 'rgba(125, 211, 252, 0.45)',
        font: "'Playfair Display', Georgia, serif",
        pattern: 'radial-gradient(ellipse 90% 55% at 50% 95%, rgba(56, 189, 248, 0.28), transparent 72%)',
        patternSize: '100% 100%',
        b300: '#bae6fd', b400: '#38bdf8', b500: '#0284c7', b600: '#0369a1'
      },
      violet_letter: {
        name: 'Вайолет: Письма заката',
        short: 'Вайолет',
        desc: 'Золотая филигрань, сургучная печать и тёплый закат Лейденшафтлиха',
        watermark: '自動手記人形 // 手紙',
        badgeText: 'VIOLET EVERGARDEN • AUTO MEMORY DOLL',
        arch: 'zen',
        morph: 'violet_letter',
        dot: '#fbbf24',
        bg: '#160c12',
        surface: '#26141f',
        surface2: '#361c2c',
        glow: 'rgba(251, 191, 36, 0.35)',
        secondary: 'rgba(244, 114, 182, 0.28)',
        cardRadius: '1.25rem',
        panelRadius: '1.85rem',
        btnRadius: '0.85rem',
        border: 'rgba(251, 191, 36, 0.52)',
        font: "'Playfair Display', Georgia, serif",
        pattern: 'radial-gradient(ellipse 85% 55% at 50% 0%, rgba(244, 114, 182, 0.24), rgba(251, 191, 36, 0.16) 50%, transparent 75%)',
        patternSize: '100% 100%',
        b300: '#fde68a', b400: '#fbbf24', b500: '#d97706', b600: '#be185d'
      },
      kamakura_train: {
        name: 'Поезд у океана Камакуры',
        short: 'Камакура',
        desc: 'Вечерняя электричка Энодэн у бирюзового океана на закате',
        watermark: '江ノ電 // 夕凪',
        badgeText: 'KAMAKURA SEASIDE • ENODEN SUNSET LINE',
        arch: 'soft',
        morph: 'kamakura_train',
        dot: '#fb923c',
        bg: '#09131c',
        surface: '#112230',
        surface2: '#1a3144',
        glow: 'rgba(251, 146, 60, 0.36)',
        secondary: 'rgba(45, 212, 191, 0.28)',
        cardRadius: '1.5rem',
        panelRadius: '2.1rem',
        btnRadius: '1rem',
        border: 'rgba(45, 212, 191, 0.42)',
        font: "'Outfit', sans-serif",
        pattern: 'radial-gradient(ellipse 90% 50% at 50% 95%, rgba(251, 146, 60, 0.28), rgba(45, 212, 191, 0.18) 55%, transparent 75%)',
        patternSize: '100% 100%',
        b300: '#fed7aa', b400: '#fb923c', b500: '#f97316', b600: '#0d9488'
      },
      snowy_onsen: {
        name: 'Снежный онсэн Хоккайдо',
        short: 'Онсэн',
        desc: 'Горячий источник с густым паром и янтарными фонарями среди снега',
        watermark: '雪見温泉 // 湯けむり',
        badgeText: 'HOKKAIDO SNOW ONSEN • WARM STEAM SANCTUARY',
        arch: 'crystal',
        morph: 'snowy_onsen',
        dot: '#fde68a',
        bg: '#09101d',
        surface: '#121f36',
        surface2: '#1b2e4f',
        glow: 'rgba(251, 191, 36, 0.34)',
        secondary: 'rgba(125, 211, 252, 0.28)',
        cardRadius: '1.6rem',
        panelRadius: '2.15rem',
        btnRadius: '1rem',
        border: 'rgba(251, 191, 36, 0.45)',
        font: "'Playfair Display', Georgia, serif",
        pattern: 'radial-gradient(ellipse 85% 55% at 50% 100%, rgba(251, 191, 36, 0.25), rgba(125, 211, 252, 0.16) 55%, transparent 75%)',
        patternSize: '100% 100%',
        b300: '#fde68a', b400: '#fbbf24', b500: '#f59e0b', b600: '#0284c7'
      }
    });


    Object.assign(DESIGN_THEMES, {
      solo_monarch: {
        name: 'Соло Левелинг: Монарх Теней',
        short: 'Монарх',
        desc: 'Заклинание «Восстань!» (Arise), фиолетовая бездна и окно Системы',
        watermark: '起きろ // ARISE',
        badgeText: 'SHADOW MONARCH • SYSTEM LEVEL UP',
        arch: 'cyber',
        morph: 'solo_monarch',
        dot: '#a855f7',
        bg: '#04020a',
        surface: '#0d0622',
        surface2: '#170b38',
        glow: 'rgba(168, 85, 247, 0.45)',
        secondary: 'rgba(56, 189, 248, 0.30)',
        cardRadius: '0.65rem',
        panelRadius: '1.1rem',
        btnRadius: '0.5rem',
        border: 'rgba(168, 85, 247, 0.65)',
        font: "'Outfit', 'JetBrains Mono', sans-serif",
        pattern: 'radial-gradient(ellipse 90% 55% at 50% 40%, rgba(139, 92, 246, 0.32), rgba(56, 189, 248, 0.16) 55%, transparent 75%)',
        patternSize: '100% 100%',
        b300: '#d8b4fe', b400: '#c084fc', b500: '#9333ea', b600: '#0284c7'
      },
      demon_infinity: {
        name: 'Клинок: Танец Бога Огня',
        short: 'Хиноками',
        desc: 'Огненное кольцо Дыхания Солнца и Замок Бесконечности',
        watermark: 'ヒノカミ神楽 // 炎',
        badgeText: 'HINOKAMI KAGURA • INFINITY CASTLE',
        arch: 'zen',
        morph: 'demon_infinity',
        dot: '#f97316',
        bg: '#110504',
        surface: '#210a07',
        surface2: '#33100b',
        glow: 'rgba(249, 115, 22, 0.44)',
        secondary: 'rgba(225, 29, 72, 0.30)',
        cardRadius: '1.15rem',
        panelRadius: '1.65rem',
        btnRadius: '0.75rem',
        border: 'rgba(251, 146, 60, 0.62)',
        font: "'Playfair Display', Georgia, serif",
        pattern: 'radial-gradient(ellipse 90% 55% at 50% 45%, rgba(249, 115, 22, 0.32), rgba(225, 29, 72, 0.20) 55%, transparent 75%)',
        patternSize: '100% 100%',
        b300: '#fde047', b400: '#fb923c', b500: '#ea580c', b600: '#be123c'
      },
      apothecary_palace: {
        name: 'Монолог фармацевта: Дворец',
        short: 'Маомао',
        desc: 'Императорский нефрит, золотая печать и алые пионы Маомао',
        watermark: '薬屋 // 百花',
        badgeText: 'APOTHECARY DIARIES • IMPERIAL JADE PALACE',
        arch: 'zen',
        morph: 'apothecary_palace',
        dot: '#10b981',
        bg: '#04130f',
        surface: '#09241c',
        surface2: '#10362a',
        glow: 'rgba(16, 185, 129, 0.38)',
        secondary: 'rgba(244, 63, 94, 0.26)',
        cardRadius: '1.35rem',
        panelRadius: '1.95rem',
        btnRadius: '0.85rem',
        border: 'rgba(52, 211, 153, 0.58)',
        font: "'Playfair Display', Georgia, serif",
        pattern: 'radial-gradient(ellipse 85% 55% at 50% 35%, rgba(16, 185, 129, 0.28), rgba(251, 191, 36, 0.16) 55%, transparent 75%)',
        patternSize: '100% 100%',
        b300: '#a7f3d0', b400: '#34d399', b500: '#10b981', b600: '#d97706'
      },
      bleach_bankai: {
        name: 'Блич: Банкай Сэнбонзакура',
        short: 'Банкай',
        desc: 'Тысяча светящихся лепестков сакуры и клинки Кагэёси в ночи',
        watermark: '卍解 // 千本桜',
        badgeText: 'BLEACH TYBW • SENBONZAKURA KAGEYOSHI',
        arch: 'crystal',
        morph: 'bleach_bankai',
        dot: '#f472b6',
        bg: '#0b0410',
        surface: '#180824',
        surface2: '#260d38',
        glow: 'rgba(236, 72, 153, 0.42)',
        secondary: 'rgba(168, 85, 247, 0.30)',
        cardRadius: '1.1rem',
        panelRadius: '1.6rem',
        btnRadius: '0.75rem',
        border: 'rgba(244, 114, 182, 0.62)',
        font: "'Playfair Display', Georgia, serif",
        pattern: 'radial-gradient(ellipse 90% 55% at 50% 42%, rgba(236, 72, 153, 0.32), rgba(168, 85, 247, 0.22) 55%, transparent 75%)',
        patternSize: '100% 100%',
        b300: '#fbcfe8', b400: '#f472b6', b500: '#db2777', b600: '#9333ea'
      }
    });


    Object.assign(DESIGN_THEMES, {
      persona5: {
        name: 'Persona 5 // Phantom',
        short: 'Persona 5',
        desc: 'Красно-чёрный панк-комикс и рваные углы Сибуи',
        watermark: '心の怪盗団 // P5',
        badgeText: 'PHANTOM THIEVES • TAKE YOUR HEART',
        arch: 'cyber',
        morph: 'persona5',
        dot: '#e60012',
        bg: '#0b0204',
        surface: '#120407',
        surface2: '#1f070c',
        glow: 'rgba(230, 0, 18, 0.42)',
        secondary: 'rgba(255, 255, 255, 0.18)',
        cardRadius: '0rem',
        panelRadius: '0rem',
        btnRadius: '0.15rem',
        border: '#ffffff',
        font: "'Outfit', 'Inter', sans-serif",
        pattern: 'repeating-linear-gradient(-25deg, rgba(230,0,18,0.11) 0px, rgba(230,0,18,0.11) 18px, transparent 18px, transparent 36px)',
        patternSize: '100% 100%',
        b300: '#fca5a5', b400: '#ff2a3a', b500: '#e60012', b600: '#b8000e'
      },
      edgerunners: {
        name: 'Cyberpunk // 2077',
        short: '2077',
        desc: 'Кислотный жёлтый #FCEE0A, голубой неон и глитч Найт-Сити',
        watermark: 'NIGHT CITY // 2077',
        badgeText: 'EDGERUNNERS • SANDY OVERDRIVE',
        arch: 'cyber',
        morph: 'edgerunners',
        dot: '#fcee0a',
        bg: '#07060f',
        surface: '#0d0c1d',
        surface2: '#171530',
        glow: 'rgba(252, 238, 10, 0.35)',
        secondary: 'rgba(0, 240, 255, 0.28)',
        cardRadius: '0rem',
        panelRadius: '0.2rem',
        btnRadius: '0.15rem',
        border: 'rgba(252, 238, 10, 0.75)',
        font: "'JetBrains Mono', monospace",
        pattern: 'radial-gradient(ellipse 90% 50% at 50% -10%, rgba(0, 240, 255, 0.25), transparent 70%)',
        patternSize: '100% 100%',
        b300: '#fef08a', b400: '#fcee0a', b500: '#00f0ff', b600: '#ff003c'
      },
      chainsaw: {
        name: 'Chainsaw // VHS 97',
        short: 'VHS 97',
        desc: 'Токийский грайндхаус 1997, кислотный лайм и оранжевая кровь',
        watermark: 'チェンソー // 1997',
        badgeText: 'PUBLIC SAFETY DEVIL HUNTERS • VHS',
        arch: 'cyber',
        morph: 'chainsaw',
        dot: '#a3e635',
        bg: '#0a0907',
        surface: '#14110e',
        surface2: '#211c17',
        glow: 'rgba(163, 230, 53, 0.32)',
        secondary: 'rgba(234, 88, 12, 0.28)',
        cardRadius: '0.15rem',
        panelRadius: '0.25rem',
        btnRadius: '0.15rem',
        border: 'rgba(163, 230, 53, 0.65)',
        font: "'JetBrains Mono', sans-serif",
        pattern: 'radial-gradient(ellipse 85% 50% at 50% 0%, rgba(234, 88, 12, 0.24), transparent 72%)',
        patternSize: '100% 100%',
        b300: '#d9f99d', b400: '#a3e635', b500: '#ea580c', b600: '#c2410c'
      },
      shaft: {
        name: 'Monogatari // SHAFT',
        short: 'SHAFT',
        desc: 'Артхаусная типографика, номера кадров и алая луна',
        watermark: '化物語 // 壱',
        badgeText: 'STUDIO SHAFT • AVANT-GARDE CUT',
        arch: 'zen',
        morph: 'shaft',
        dot: '#e11d48',
        bg: '#09080a',
        surface: '#110f14',
        surface2: '#1b1820',
        glow: 'rgba(225, 29, 72, 0.30)',
        secondary: 'rgba(255, 255, 255, 0.12)',
        cardRadius: '0rem',
        panelRadius: '0rem',
        btnRadius: '0rem',
        border: 'rgba(255, 255, 255, 0.5)',
        font: "'Playfair Display', Georgia, serif",
        pattern: 'radial-gradient(circle at 80% 20%, rgba(225, 29, 72, 0.24), transparent 60%)',
        patternSize: '100% 100%',
        b300: '#fda4af', b400: '#fb7185', b500: '#e11d48', b600: '#be123c'
      }
    });


    Object.assign(DESIGN_THEMES, {
      ghibli_lanterns: {
        name: 'Фонарики Ghibli',
        short: 'Ghibli',
        desc: 'Тёплые бумажные фонарики на деревянной веранде и духи света',
        watermark: '千と千尋 // 湯屋',
        badgeText: 'SPIRITED LANTERN SANCTUARY • COZY WARMTH',
        arch: 'soft',
        morph: 'ghibli_lanterns',
        dot: '#fbbf24',
        bg: '#120b07',
        surface: '#21130c',
        surface2: '#2e1b11',
        glow: 'rgba(251, 191, 36, 0.38)',
        secondary: 'rgba(244, 63, 94, 0.24)',
        cardRadius: '1.5rem',
        panelRadius: '2rem',
        btnRadius: '1rem',
        border: 'rgba(251, 191, 36, 0.45)',
        font: "'Playfair Display', Georgia, serif",
        pattern: 'radial-gradient(ellipse 85% 55% at 50% 0%, rgba(251, 191, 36, 0.26), transparent 72%)',
        patternSize: '100% 100%',
        b300: '#fde68a', b400: '#fbbf24', b500: '#f59e0b', b600: '#d97706'
      },
      shinkai_twilight: {
        name: 'Сумерки Синкая',
        short: 'Синкай',
        desc: 'Волшебный час заката Катаварэ-доки и падающая комета Тиамат',
        watermark: '君の名は // 彗星',
        badgeText: 'KATAWARE-DOKI • TIAMAT COMET SKY',
        arch: 'crystal',
        morph: 'shinkai_twilight',
        dot: '#f472b6',
        bg: '#0b0c20',
        surface: '#161636',
        surface2: '#221e4a',
        glow: 'rgba(244, 114, 182, 0.36)',
        secondary: 'rgba(56, 189, 248, 0.32)',
        cardRadius: '1.45rem',
        panelRadius: '2.1rem',
        btnRadius: '9999px',
        border: 'rgba(244, 114, 182, 0.45)',
        font: "'Playfair Display', 'Outfit', serif",
        pattern: 'radial-gradient(ellipse 90% 55% at 50% -10%, rgba(56, 189, 248, 0.28), rgba(244, 114, 182, 0.20) 50%, transparent 78%)',
        patternSize: '100% 100%',
        b300: '#fbcfe8', b400: '#f472b6', b500: '#ec4899', b600: '#0284c7'
      },
      lofi_cafe: {
        name: 'Кофейня в Токио',
        short: 'Кофейня',
        desc: 'Ретро-лампа Эдисона, горячий кофе, кот на окне и вечерний дождь',
        watermark: '純喫茶 // 雨夜',
        badgeText: 'TOKYO RAINY CAFE • LO-FI SANCTUARY',
        arch: 'soft',
        morph: 'lofi_cafe',
        dot: '#f59e0b',
        bg: '#130e0b',
        surface: '#211813',
        surface2: '#2e211a',
        glow: 'rgba(245, 158, 11, 0.34)',
        secondary: 'rgba(234, 88, 12, 0.22)',
        cardRadius: '1.6rem',
        panelRadius: '2.2rem',
        btnRadius: '1rem',
        border: 'rgba(245, 158, 11, 0.40)',
        font: "'Outfit', sans-serif",
        pattern: 'radial-gradient(ellipse 85% 50% at 30% 10%, rgba(245, 158, 11, 0.24), transparent 70%)',
        patternSize: '100% 100%',
        b300: '#fed7aa', b400: '#fbbf24', b500: '#d97706', b600: '#b45309'
      },
      kyoto_fireflies: {
        name: 'Сад со светлячками',
        short: 'Светлячки',
        desc: 'Лунная бамбуковая роща Киото и парящие золотые светлячки',
        watermark: '京都 // 蛍火',
        badgeText: 'KYOTO BAMBOO GARDEN • FIREFLY NIGHT',
        arch: 'zen',
        morph: 'kyoto_fireflies',
        dot: '#a3e635',
        bg: '#06110e',
        surface: '#0c211b',
        surface2: '#133028',
        glow: 'rgba(163, 230, 53, 0.32)',
        secondary: 'rgba(52, 211, 153, 0.24)',
        cardRadius: '1.5rem',
        panelRadius: '2rem',
        btnRadius: '0.9rem',
        border: 'rgba(163, 230, 53, 0.42)',
        font: "'Playfair Display', Georgia, serif",
        pattern: 'radial-gradient(ellipse 85% 50% at 75% 15%, rgba(163, 230, 53, 0.22), transparent 70%)',
        patternSize: '100% 100%',
        b300: '#d9f99d', b400: '#a3e635', b500: '#65a30d', b600: '#4d7c0f'
      }
    });


    const UI_MORPH_PRESETS = {
      spatial: {
        name: 'Обсидиан · Чистый кинозал',
        themeKey: 'default',
        bgMode: 'minimal',
        watermark: '狐 // KITSUNE',
        pill: 'CINEMA EDITION • 60 FPS'
      },
      winter_obsidian: {
        name: 'Зимняя ночь // Obsidian Snow',
        themeKey: 'winter_obsidian',
        bgMode: 'minimal',
        watermark: '雪 // WINTER',
        pill: 'OBSIDIAN SNOW • 60 FPS'
      },
      nerv: {
        name: 'NERV // Tactical CRT OS',
        themeKey: 'emerald',
        bgMode: 'cybergrid',
        watermark: '特務機関 // NERV',
        pill: 'MAGI SYSTEM // TACTICAL STREAM'
      },
      manga: {
        name: 'Tokyo Manga // Shonen Ink',
        themeKey: 'default',
        bgMode: 'minimal',
        watermark: '少年 // MANGA INK',
        pill: 'SHONEN JUMP // HALFTONE EDITION'
      },
      ukiyoe: {
        name: 'Ukiyo-e // Imperial Scroll',
        themeKey: 'autumn',
        bgMode: 'seigaiha',
        watermark: '浮世絵 // EDO',
        pill: 'IMPERIAL SCROLL • KYOTO ARCHIVE'
      },
      haikyuu: {
        name: 'Волейбол!! // Karasuno Court',
        themeKey: 'haikyuu',
        bgMode: 'aurora',
        watermark: '飛べ // KARASUNO',
        pill: 'KARASUNO #10 • FLY HIGH COURT'
      },
      horimiya: {
        name: 'Хоримия // Sweet Soda & Pastel',
        themeKey: 'horimiya',
        bgMode: 'nebula',
        watermark: 'ホリミヤ // 青春',
        pill: 'HORI × MIYAMURA • SWEET SODA'
      },
      tsuki: {
        name: 'Лунный сад // Moon Bamboo',
        themeKey: 'tsuki',
        bgMode: 'minimal',
        watermark: '月 // TSUKI',
        pill: 'MOON GARDEN • FIREFLY NIGHT'
      },
      citypop: {
        name: 'Токио 1985 // City Pop',
        themeKey: 'citypop',
        bgMode: 'minimal',
        watermark: '東京 // 1985',
        pill: 'CITY POP • MIDNIGHT CRUISE'
      },
      inari: {
        name: 'Тысяча врат // Inari',
        themeKey: 'inari',
        bgMode: 'minimal',
        watermark: '千本鳥居 // INARI',
        pill: 'SENBON TORII • LANTERN PATH'
      },
      aurora: {
        name: 'Аврора // Polar Night',
        themeKey: 'aurora',
        bgMode: 'minimal',
        watermark: 'オーロラ // AURORA',
        pill: 'POLAR NIGHT • AURORA BOREALIS'
      },
      rain: {
        name: 'Токио под дождём // Neon Rain',
        themeKey: 'rain',
        bgMode: 'minimal',
        watermark: '雨 // NEON RAIN',
        pill: 'RAINY NIGHT • WET NEON'
      },
      vangogh: {
        name: 'Звёздная ночь // Van Gogh',
        themeKey: 'vangogh',
        bgMode: 'minimal',
        watermark: '星月夜 // VAN GOGH',
        pill: 'STARRY NIGHT • OIL STROKES'
      },
      fuji: {
        name: 'Фудзи // Dawn',
        themeKey: 'fuji',
        bgMode: 'minimal',
        watermark: '富士 // DAWN',
        pill: 'FUJI DAWN • SAKURA PETALS'
      },
      makie: {
        name: 'Маки-э // Black Lacquer',
        themeKey: 'makie',
        bgMode: 'minimal',
        watermark: '蒔絵 // MAKI-E',
        pill: 'BLACK LACQUER • GOLD DUST'
      },
      shrine: {
        name: 'Тёмный храм // Domain',
        themeKey: 'shrine',
        bgMode: 'minimal',
        watermark: '呪 // DOMAIN',
        pill: 'MALEVOLENT SHRINE • CURSED EMBERS'
      },
      cosmos: {
        name: 'Космос // Nebula',
        themeKey: 'cosmos',
        bgMode: 'minimal',
        watermark: '星雲 // COSMOS',
        pill: 'LIVE NEBULA • DEEP SPACE'
      },
      liquidgold: {
        name: 'Жидкое золото // Marble',
        themeKey: 'liquidgold',
        bgMode: 'minimal',
        watermark: '金 // LIQUID GOLD',
        pill: 'BLACK MARBLE • FLOWING GOLD'
      },
      curse: {
        name: 'Проклятая энергия // Flow',
        themeKey: 'curse',
        bgMode: 'minimal',
        watermark: '呪力 // CURSE',
        pill: 'CURSED ENERGY • LIVE FLOW'
      },
      biolum: {
        name: 'Био-свечение // Deep',
        themeKey: 'biolum',
        bgMode: 'minimal',
        watermark: '光 // BIOLUM',
        pill: 'DEEP SEA • BIOLUMINESCENCE'
      },
      kimi: {
        name: 'Твоё имя // Twilight Comet',
        themeKey: 'kimi',
        bgMode: 'minimal',
        watermark: '彗星 // KOMET',
        pill: 'TWILIGHT SKY • COMET FALL'
      },
      kintsugi: {
        name: 'Кинцуги // Gold & Ink',
        themeKey: 'kintsugi',
        bgMode: 'minimal',
        watermark: '金継ぎ // KINTSUGI',
        pill: 'SUMI-E INK • GOLD LACQUER'
      },
      jjk: {
        name: 'Магическая битва // Cursed Energy',
        themeKey: 'jjk',
        bgMode: 'aurora',
        watermark: '呪術廻戦 // 茈',
        pill: 'DOMAIN EXPANSION • HOLLOW PURPLE'
      },
      sao: {
        name: 'SAO // Aincrad Link Start HUD',
        themeKey: 'sao',
        bgMode: 'cybergrid',
        watermark: 'AINCRAD // LV.99',
        pill: 'NERVEGEAR OS • LINK START!'
      },
      netflix: {
        name: 'Netflix // N-Series Tudum UI',
        themeKey: 'netflix',
        bgMode: 'minimal',
        watermark: 'N // SERIES',
        pill: 'N SERIES • TOP 10 IN ANIME TODAY'
      },
      crunchyroll: {
        name: 'Crunchyroll // Hime Orange UI',
        themeKey: 'crunchyroll',
        bgMode: 'aurora',
        watermark: 'CR // SIMULCAST',
        pill: 'MEGA FAN • SIMULCAST STREAM'
      }
    };

      Object.assign(UI_MORPH_PRESETS, {
        frieren_moon: { name: 'Фрирен: Поле лунных цветов', themeKey: 'frieren_moon', bgMode: 'nebula', watermark: 'フリーレン // 蒼月草', pill: 'BLUE MOON WEED FIELD • STARLIGHT MAGIC' },
        violet_letter: { name: 'Вайолет: Письма на закате', themeKey: 'violet_letter', bgMode: 'twilight', watermark: '自動手記人形 // 手紙', pill: 'VIOLET EVERGARDEN • SUNSET LETTERS' },
        kamakura_train: { name: 'Поезд у океана Камакуры', themeKey: 'kamakura_train', bgMode: 'twilight', watermark: '江ノ電 // 夕凪', pill: 'KAMAKURA SEASIDE • ENODEN SUNSET' },
        snowy_onsen: { name: 'Снежный онсэн Хоккайдо', themeKey: 'snowy_onsen', bgMode: 'aurora', watermark: '雪見温泉 // 湯けむり', pill: 'SNOWY HOT SPRING • LANTERN STEAM' }
      });

      Object.assign(UI_MORPH_PRESETS, {
        solo_monarch: { name: 'Соло Левелинг: Монарх Теней', themeKey: 'solo_monarch', bgMode: 'nebula', watermark: '起きろ // ARISE', pill: 'SHADOW MONARCH • SYSTEM ARISE' },
        demon_infinity: { name: 'Клинок: Танец Бога Огня', themeKey: 'demon_infinity', bgMode: 'twilight', watermark: 'ヒノカミ神楽 // 炎', pill: 'HINOKAMI KAGURA • SUN BREATHING' },
        apothecary_palace: { name: 'Монолог фармацевта: Дворец', themeKey: 'apothecary_palace', bgMode: 'aurora', watermark: '薬屋 // 百花', pill: 'IMPERIAL PALACE • JADE & PEONY' },
        bleach_bankai: { name: 'Блич: Банкай Сэнбонзакура', themeKey: 'bleach_bankai', bgMode: 'twilight', watermark: '卍解 // 千本桜', pill: 'BANKAI • SENBONZAKURA KAGEYOSHI' }
      });

      Object.assign(UI_MORPH_PRESETS, {
        persona5: { name: 'Persona 5 // Phantom Thieves', themeKey: 'persona5', bgMode: 'minimal', watermark: '心の怪盗団 // P5', pill: 'PHANTOM THIEVES • TAKE YOUR HEART' },
        edgerunners: { name: 'Cyberpunk // Edgerunners 2077', themeKey: 'edgerunners', bgMode: 'cybergrid', watermark: 'NIGHT CITY // 2077', pill: 'SANDY OVERDRIVE • BRAINDANCE' },
        chainsaw: { name: 'Chainsaw Man // VHS 1997', themeKey: 'chainsaw', bgMode: 'minimal', watermark: 'チェンソー // VHS', pill: 'DEVIL HUNTER ARCHIVE • 1997' },
        shaft: { name: 'Monogatari // Studio SHAFT', themeKey: 'shaft', bgMode: 'minimal', watermark: '化物語 // 弐', pill: 'STUDIO SHAFT • SCENE 【壱】' }
      });

      Object.assign(UI_MORPH_PRESETS, {
        ghibli_lanterns: { name: 'Огни святилища Ghibli', themeKey: 'ghibli_lanterns', bgMode: 'twilight', watermark: '千と千尋 // 湯屋', pill: 'GHIBLI LANTERN SANCTUARY • WARM GLOW' },
        shinkai_twilight: { name: 'Сумерки Макото Синкая', themeKey: 'shinkai_twilight', bgMode: 'nebula', watermark: '君の名は // 彗星', pill: 'YOUR NAME • KATAWARE-DOKI COMET' },
        lofi_cafe: { name: 'Ночная кофейня в Токио', themeKey: 'lofi_cafe', bgMode: 'rain', watermark: '純喫茶 // 雨夜', pill: 'TOKYO RAINY ATTIC • LO-FI CAFE' },
        kyoto_fireflies: { name: 'Чайный сад со светлячками', themeKey: 'kyoto_fireflies', bgMode: 'aurora', watermark: '京都 // 蛍火', pill: 'BAMBOO MOON GARDEN • FIREFLIES' }
      });

    function getSeasonParticleSvg(season) {
      if (season === 'frieren_moon') {
        return `<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="#38bdf8" stroke-width="1.4" stroke-dasharray="4 2"/><polygon points="12,3 19.8,16.5 4.2,16.5" stroke="#fde047" stroke-width="1.3" fill="none"/><polygon points="12,21 19.8,7.5 4.2,7.5" stroke="#7dd3fc" stroke-width="1.3" fill="none"/><circle cx="12" cy="12" r="2.2" fill="#ffffff"/></svg>`;
      }
      if (season === 'cat') {
        return `<svg width="20" height="20" viewBox="0 0 24 24" fill="#fbbf24" fill-opacity="0.85"><circle cx="12" cy="15" r="4.5"/><circle cx="6.5" cy="9.5" r="2.2"/><circle cx="10" cy="7" r="2.2"/><circle cx="14" cy="7" r="2.2"/><circle cx="17.5" cy="9.5" r="2.2"/></svg>`;
      }
      if (season === 'spring') {
        return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M12 2C8.5 6 5 10.5 6.5 16C7.5 19.2 10 21 12 22C14 21 16.5 19.2 17.5 16C19 10.5 15.5 6 12 2Z" fill="#f472b6" fill-opacity="0.85"/></svg>`;
      }
      if (season === 'winter') {
        return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#7dd3fc" stroke-width="1.8" stroke-linecap="round"><path d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M19.07 4.93L4.93 19.07"/></svg>`;
      }
      if (season === 'autumn') {
        return `<svg width="20" height="20" viewBox="0 0 24 24" fill="#fb923c" fill-opacity="0.88"><path d="M12 2L14.5 8.5L21 7.5L16.5 13L19.5 18.5L13 17V22H11V17L4.5 18.5L7.5 13L3 7.5L9.5 8.5L12 2Z"/></svg>`;
      }
      if (season === 'abyss') {
        return `<svg width="18" height="18" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="6" stroke="#22d3ee" stroke-width="1.5" fill="#06b6d4" fill-opacity="0.22"/></svg>`;
      }
      if (season === 'sunset') {
        return `<svg width="18" height="18" viewBox="0 0 20 20" fill="none"><polygon points="10,1 19,10 10,19 1,10" stroke="#ec4899" stroke-width="1.6" fill="#ec4899" fill-opacity="0.25"/></svg>`;
      }
      if (season === 'sakura_night') {
        return `<svg width="18" height="18" viewBox="0 0 24 24" fill="#c084fc" fill-opacity="0.82"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>`;
      }
      if (season === 'emerald') {
        return `<svg width="18" height="18" viewBox="0 0 24 24" fill="#34d399" fill-opacity="0.8"><path d="M17 8C8 10 5.9 16.17 3.82 21.34l1.89.66l.95-2.3c.48.17.98.3 1.34.3C19 20 22 3 22 3c-1 2-8 2.25-13 3.25S2 11.5 2 13.5s1.75 3.75 1.75 3.75C7 8 17 8 17 8Z"/></svg>`;
      }
      if (season === 'haikyuu') {
        return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fb923c" stroke-width="1.8"><circle cx="12" cy="12" r="9" fill="#f97316" fill-opacity="0.22"/><path d="M4.5 9.5c4.5 0 9.5 2.5 13 7.5M6.5 17.5c3-4.5 8-6.5 13-5.5M12 3c2 4.5 2 10.5-1.5 17.5"/></svg>`;
      }
      if (season === 'horimiya') {
        return `<svg width="18" height="18" viewBox="0 0 24 24" fill="#f472b6" fill-opacity="0.85"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`;
      }
      if (season === 'jjk') {
        return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="7" stroke="#c084fc" stroke-width="2" fill="#9333ea" fill-opacity="0.32"/><circle cx="12" cy="12" r="2.5" fill="#f43f5e"/></svg>`;
      }
      if (season === 'sao') {
        return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><polygon points="12,2 20,9 12,22 4,9" stroke="#38bdf8" stroke-width="1.8" fill="#0ea5e9" fill-opacity="0.3"/></svg>`;
      }
      if (season === 'netflix') {
        return `<svg width="16" height="20" viewBox="0 0 24 30" fill="none"><path d="M4 2h5l7 18V2h4v26h-5L8 10v18H4V2z" fill="#e50914" fill-opacity="0.75"/></svg>`;
      }
      if (season === 'crunchyroll') {
        return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="#f47521" stroke-width="2.2" fill="#f47521" fill-opacity="0.22"/><circle cx="13.5" cy="12.5" r="4.5" fill="#fab818" fill-opacity="0.65"/></svg>`;
      }
      return `<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 1L10.2 5.8L15 8L10.2 10.2L8 15L5.8 10.2L1 8L5.8 5.8L8 1Z" fill="var(--brand-400)" fill-opacity="0.75"/></svg>`;
    }

    function renderSeasonParticles(season) {
      const layer = document.getElementById('seasonParticlesLayer');
      if (!layer) return;
      const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const globalSnowOn = typeof state !== 'undefined' && state.siteSettings && state.siteSettings.snowOverlay !== false;
      if (globalSnowOn || season === 'winter_obsidian' || season === 'default' || state.siteSettings.smoothAnim === false || reducedMotion) {
        layer.innerHTML = '';
        return;
      }
      const svg = getSeasonParticleSvg(season);
      let html = '';
      for (let i = 0; i < 8; i++) {
        const left = ((i * 37) % 96) + 2;
        const dur = (11 + (i % 5) * 2).toFixed(1);
        const delay = (-1 * (i * 1.5)).toFixed(1);
        const sway = ((i % 2 === 0 ? 1 : -1) * (22 + (i % 4) * 10)) + 'px';
        const scale = (0.75 + (i % 3) * 0.2).toFixed(2);
        const maxOp = (0.45 + (i % 3) * 0.12).toFixed(2);
        html += `<div class="season-particle" style="--x:${left}%;--dur:${dur}s;--delay:${delay}s;--sway:${sway};--scale:${scale};--max-op:${maxOp}">${svg}</div>`;
      }
      layer.innerHTML = html;
    }


    const SHADER_LOOKS = {
      cosmos:    { c: ['#05030f', '#3b1a7a', '#d6338a', '#ffc86b'], vein: 0.30, stars: 1, speed: 1.0 },
      liquidgold:{ c: ['#050403', '#14100a', '#2a1f0d', '#f3d27a'], vein: 1.00, stars: 0, speed: 0.8 },
      curse:     { c: ['#04010a', '#2a0a4a', '#c4122c', '#ff6b7e'], vein: 0.65, stars: 0, speed: 1.3 },
      biolum:    { c: ['#00060f', '#04304a', '#0a8f9e', '#8ff5e6'], vein: 0.45, stars: 1, speed: 0.9 }
    };
    let shaderBgState = null;
    let obsidianSnowState = null;

    function stopObsidianSnow() {
      if (!obsidianSnowState) return;
      cancelAnimationFrame(obsidianSnowState.raf);
      document.removeEventListener('visibilitychange', obsidianSnowState.onVis);
      window.removeEventListener('resize', obsidianSnowState.onResize);
      window.removeEventListener('pointermove', obsidianSnowState.onPointer);
      if (obsidianSnowState.onScroll) window.removeEventListener('scroll', obsidianSnowState.onScroll);
      if (obsidianSnowState.canvas && obsidianSnowState.canvas.parentNode) {
        obsidianSnowState.canvas.parentNode.removeChild(obsidianSnowState.canvas);
      }
      obsidianSnowState = null;
    }

    function _createSnowFlakeSprite(size, innerStop) {
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const g = c.getContext('2d');
      const half = size / 2;
      const grad = g.createRadialGradient(half, half, 0, half, half, half);
      grad.addColorStop(0, 'rgba(244, 247, 252, 1)');
      grad.addColorStop(innerStop, 'rgba(232, 238, 248, 0.72)');
      grad.addColorStop(0.75, 'rgba(214, 224, 240, 0.20)');
      grad.addColorStop(1, 'rgba(203, 213, 225, 0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, size, size);
      return c;
    }

    function _createCrystalFlakeSprite(size) {
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const g = c.getContext('2d');
      const half = size / 2;
      const grad = g.createRadialGradient(half, half, 0, half, half, half);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      grad.addColorStop(0.32, 'rgba(232, 240, 252, 0.72)');
      grad.addColorStop(0.7, 'rgba(206, 220, 240, 0.16)');
      grad.addColorStop(1, 'rgba(190, 206, 230, 0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, size, size);

      // Subtle 6-point winter crystal glint
      g.save();
      g.translate(half, half);
      g.strokeStyle = 'rgba(255, 255, 255, 0.52)';
      g.lineWidth = Math.max(0.8, size * 0.045);
      g.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.moveTo(-half * 0.56, 0);
        g.lineTo(half * 0.56, 0);
        g.stroke();
        g.rotate(Math.PI / 3);
      }
      g.restore();
      return c;
    }

    function startObsidianSnow() {
      stopObsidianSnow();
      const cv = document.createElement('canvas');
      cv.id = 'winterSnowCanvas';
      cv.setAttribute('aria-hidden', 'true');
      // z-index: 80 floats snow delicately over ALL themes, header, live search dropdown & Ctrl+K palette (pointer-events:none; hidden when player-open)
      cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:80;opacity:0;transition:opacity 0.55s ease;';
      document.body.appendChild(cv);

      const ctx = cv.getContext('2d', { alpha: true });
      if (!ctx) { cv.remove(); return; }

      const dustSprite = _createSnowFlakeSprite(14, 0.44);
      const crystalSprite = _createCrystalFlakeSprite(24);
      const bokehSprite = _createSnowFlakeSprite(36, 0.22);

      let w = window.innerWidth;
      let h = window.innerHeight;
      // Cap canvas DPR at 1.25 (soft radial flakes look identical while saving ~60% GPU fill-rate on 150%/200% DPI screens)
      let dpr = Math.min(window.devicePixelRatio || 1, 1.25);

      const resize = () => {
        w = window.innerWidth;
        h = window.innerHeight;
        dpr = Math.min(window.devicePixelRatio || 1, 1.25);
        cv.width = Math.max(1, Math.round(w * dpr));
        cv.height = Math.max(1, Math.round(h * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      resize();

      const count = w < 768 ? 42 : 76;
      const flakes = [];
      const rand = (min, max) => min + Math.random() * (max - min);
      for (let i = 0; i < count; i++) {
        const p = i / count;
        const depth = p < 0.45 ? 0 : p < 0.84 ? 1 : 2;
        flakes.push({
          depth,
          x: Math.random() * w,
          y: Math.random() * h,
          r: depth === 0 ? rand(1.1, 1.9) : depth === 1 ? rand(2.2, 3.6) : rand(4.2, 6.6),
          vy: depth === 0 ? rand(14, 25) : depth === 1 ? rand(26, 44) : rand(42, 64),
          vx: depth === 0 ? rand(-4, 6) : depth === 1 ? rand(-7, 9) : rand(-10, 12),
          alpha: depth === 0 ? rand(0.22, 0.42) : depth === 1 ? rand(0.38, 0.64) : rand(0.28, 0.50),
          swayAmp: depth === 0 ? rand(6, 13) : depth === 1 ? rand(13, 24) : rand(18, 32),
          swayFreq: rand(0.38, 0.88),
          phase: rand(0, Math.PI * 2),
          twinkleFreq: rand(0.65, 1.65),
          twinklePhase: rand(0, Math.PI * 2)
        });
      }

      let wind = 4.0;
      let targetWind = 4.0;
      let lastPointerX = null;
      let lastScrollY = window.scrollY || 0;
      let pendingScrollDy = 0;

      const onPointer = (e) => {
        if (lastPointerX !== null) {
          const dx = e.clientX - lastPointerX;
          targetWind = Math.max(-28, Math.min(28, targetWind + dx * 0.14));
        }
        lastPointerX = e.clientX;
      };

      const onScroll = () => {
        const curY = window.scrollY || 0;
        pendingScrollDy += Math.max(-60, Math.min(60, curY - lastScrollY));
        lastScrollY = curY;
      };

      const reduced = (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
        || (typeof state !== 'undefined' && state.siteSettings && state.siteSettings.smoothAnim === false);

      const drawFrame = (dt, tSec) => {
        ctx.clearRect(0, 0, w, h);
        // Natural layered Tokyo midnight wind gusts
        const gust = Math.sin(tSec * 0.24) * 9.5 + Math.sin(tSec * 0.67) * 3.8;
        targetWind += ((4.0 + gust) - targetWind) * Math.min(1, dt * 1.1);
        wind += (targetWind - wind) * Math.min(1, dt * 2.8);

        const scrollShift = pendingScrollDy;
        pendingScrollDy *= 0.2;

        for (let i = 0; i < flakes.length; i++) {
          const f = flakes[i];
          if (dt > 0) {
            const windScale = f.depth === 0 ? 0.35 : f.depth === 1 ? 0.75 : 1.18;
            const parallaxScale = f.depth === 0 ? 0.05 : f.depth === 1 ? 0.13 : 0.24;
            const swayVx = Math.cos(tSec * f.swayFreq + f.phase) * f.swayAmp * 0.48;
            f.x += (f.vx + swayVx + wind * windScale) * dt;
            f.y += f.vy * dt - scrollShift * parallaxScale;

            if (f.y > h + f.r * 2) {
              f.y = -f.r * 2;
              f.x = Math.random() * w;
            } else if (f.y < -f.r * 2) {
              f.y = h + f.r * 2;
              f.x = Math.random() * w;
            }
            if (f.x > w + f.r * 2) f.x = -f.r * 2;
            else if (f.x < -f.r * 2) f.x = w + f.r * 2;
          }

          const twinkle = 0.80 + 0.20 * Math.sin(tSec * f.twinkleFreq + f.twinklePhase);
          ctx.globalAlpha = f.alpha * twinkle;
          const sprite = f.depth === 0 ? dustSprite : f.depth === 1 ? crystalSprite : bokehSprite;
          const d = f.r * 2;
          ctx.drawImage(sprite, f.x - f.r, f.y - f.r, d, d);
        }
        ctx.globalAlpha = 1;
      };

      const st = { canvas: cv, raf: 0, last: performance.now(), t0: performance.now(), onPointer, onScroll };
      const tick = (now) => {
        if (!obsidianSnowState || obsidianSnowState !== st) return;
        const paused = document.hidden || document.body.classList.contains('player-open');
        if (!paused) {
          const heroPlaying = Boolean(typeof state !== 'undefined' && state.heroTrailerRevealed && state.heroInView !== false);
          const minStepMs = heroPlaying ? 26 : 0;
          const elapsedMs = now - st.last;
          if (elapsedMs >= minStepMs) {
            const dt = Math.min(0.05, Math.max(0.001, elapsedMs / 1000));
            st.last = now;
            drawFrame(dt, (now - st.t0) / 1000);
          }
        } else {
          st.last = now;
        }
        if (!reduced) st.raf = requestAnimationFrame(tick);
      };

      st.onVis = () => {
        if (!document.hidden && !reduced && obsidianSnowState === st) {
          st.last = performance.now();
          cancelAnimationFrame(st.raf);
          st.raf = requestAnimationFrame(tick);
        }
      };
      st.onResize = () => {
        resize();
        if (reduced) drawFrame(0, 0);
      };

      document.addEventListener('visibilitychange', st.onVis);
      window.addEventListener('resize', st.onResize);
      if (!reduced) {
        window.addEventListener('pointermove', onPointer, { passive: true });
        window.addEventListener('scroll', onScroll, { passive: true });
      }
      obsidianSnowState = st;

      drawFrame(0, 0);
      requestAnimationFrame(() => {
        if (obsidianSnowState === st) cv.style.opacity = '1';
      });
      if (!reduced) st.raf = requestAnimationFrame(tick);
    }

    function syncGlobalSnowOverlay(forceRestart = false) {
      const enabled = typeof state === 'undefined' || !state.siteSettings || state.siteSettings.snowOverlay !== false;
      if (enabled) {
        if (forceRestart || !obsidianSnowState || !document.getElementById('winterSnowCanvas')) {
          startObsidianSnow();
        }
      } else {
        stopObsidianSnow();
      }
    }

    function stopShaderBg() {
      if (!shaderBgState) return;
      cancelAnimationFrame(shaderBgState.raf);
      document.removeEventListener('visibilitychange', shaderBgState.onVis);
      window.removeEventListener('resize', shaderBgState.onResize);
      try { const ext = shaderBgState.gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); } catch (e) {}
      shaderBgState = null;
    }

    function startShaderBg(stage, key) {
      const look = SHADER_LOOKS[key];
      const hex = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
      stage.innerHTML = `
        <div style="position:absolute;inset:0;background:linear-gradient(160deg,${look.c[0]},${look.c[1]} 55%,${look.c[2]});"></div>
        <canvas id="shaderBgCanvas" style="position:absolute;inset:0;width:100%;height:100%;display:block;"></canvas>
        <div style="position:absolute;inset:0;background:radial-gradient(ellipse 90% 80% at 50% 45%, transparent 50%, rgba(0,0,0,.45) 100%);"></div>`;
      const cv = stage.querySelector('#shaderBgCanvas');
      const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
      if (!gl) return;
      const vs = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }';
      const fs = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif
        uniform vec2 uRes; uniform float uT; uniform float uVein; uniform float uStars;
        uniform vec3 c0; uniform vec3 c1; uniform vec3 c2; uniform vec3 c3;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
        float fbm(vec2 p){ float v = 0.0; float a = 0.5; for (int i = 0; i < 4; i++) { v += a * n(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return v; }
        void main(){
          vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
          float tt = uT * 0.06;
          vec2 q = vec2(fbm(uv * 1.4 + tt), fbm(uv * 1.4 + vec2(5.2, 1.3) - tt));
          vec2 w = vec2(fbm(uv * 1.6 + 2.0 * q + vec2(1.7, 9.2) + tt * 1.3), fbm(uv * 1.6 + 2.0 * q + vec2(8.3, 2.8) - tt));
          float f = fbm(uv * 1.5 + 2.5 * w);
          vec3 col = mix(c0, c1, smoothstep(0.15, 0.75, f));
          col = mix(col, c2, smoothstep(0.3, 1.0, length(q)) * 0.75 * (1.0 - uVein * 0.6));
          float vein = pow(max(0.0, 1.0 - abs(f - 0.52) * 2.2), mix(2.0, 7.0, uVein));
          col += c3 * vein * (0.35 + uVein * 0.9);
          col += c3 * pow(f, 4.0) * 0.25 * (1.0 - uVein);
          float s = step(0.997, h(floor(gl_FragCoord.xy * 0.5)));
          col += s * uStars * (0.5 + 0.5 * sin(uT * 2.0 + h(floor(gl_FragCoord.xy * 0.5) + 3.0) * 30.0)) * 0.8;
          float vg = smoothstep(1.25, 0.3, length(uv * vec2(0.8, 1.0)));
          col *= mix(0.45, 1.0, vg) * 0.9;
          gl_FragColor = vec4(col, 1.0);
        }`;
      const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : (console.warn('shader:', gl.getShaderInfoLog(s)), null); };
      const v = mk(gl.VERTEX_SHADER, vs), f = mk(gl.FRAGMENT_SHADER, fs);
      if (!v || !f) { cv.remove(); return; }
      const prog = gl.createProgram(); gl.attachShader(prog, v); gl.attachShader(prog, f); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { cv.remove(); return; }
      gl.useProgram(prog);
      const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      const U = (n) => gl.getUniformLocation(prog, n);
      look.c.forEach((c, i) => gl.uniform3fv(U('c' + i), hex(c)));
      gl.uniform1f(U('uVein'), look.vein); gl.uniform1f(U('uStars'), look.stars);
      const SCALE = 0.45;
      const resize = () => { cv.width = Math.max(2, Math.round(cv.clientWidth * SCALE)); cv.height = Math.max(2, Math.round(cv.clientHeight * SCALE)); gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(U('uRes'), cv.width, cv.height); };
      resize();
      const still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const st = { gl, raf: 0, last: 0, t0: performance.now() };
      const draw = (now) => {
        if (!document.hidden && !document.body.classList.contains("player-open") && now - st.last >= 15.5) {
          st.last = now;
          gl.uniform1f(U('uT'), 20 + (now - st.t0) / 1000 * look.speed);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
        if (!still) st.raf = requestAnimationFrame(draw);
      };
      st.onVis = () => { if (!document.hidden && !still) { cancelAnimationFrame(st.raf); st.raf = requestAnimationFrame(draw); } };
      st.onResize = () => { resize(); if (still) draw(performance.now() + 100); };
      document.addEventListener('visibilitychange', st.onVis);
      window.addEventListener('resize', st.onResize);
      shaderBgState = st;
      draw(performance.now() + 100);
    }


    function _renderBaseBackdrop(themeKey, morphKey) {
      const stage = document.getElementById('animeUniverseBgLayer');
      const topStatus = document.getElementById('omikujiTopStatus');
      const activeKey = (morphKey && morphKey !== 'spatial') ? morphKey : themeKey;

      const WORLD_TAGS = {
        haikyuu: 'HARUKO // COURT #1',
        horimiya: 'HORIMIYA // PAGE 14',
        jjk: 'JUJUTSU // DOMAIN',
        sao: 'AINCRAD // FLOOR 100',
        netflix: 'NETFLIX // N SERIES',
        crunchyroll: 'CRUNCHYROLL // MEGA FAN',
        nerv: 'MAGI // TERMINAL',
        manga: 'SHONEN // INK',
        ukiyoe: 'UKIYO-E // SCROLL',
        kimi: 'KOMET // 03:12',
        kintsugi: 'KINTSUGI // 金'
      };
      if (topStatus) {
        topStatus.textContent = WORLD_TAGS[activeKey] || 'ОМИКУДЗИ // ДЕНЬ';
      }

      if (!stage) return;
      stopShaderBg();

      // Полноценные детализированные аниме-сцены на заднем плане
      if (activeKey === 'netflix' || themeKey === 'netflix') {
        stage.innerHTML = `
          <!-- NETFLIX TUDUM PRISM SPECTRUM & N-RIBBON CINEMA STAGE -->
          <div style="position:absolute;inset:0;background:
            radial-gradient(ellipse 85% 55% at 50% 0%, rgba(229,9,20,0.34) 0%, rgba(178,7,16,0.14) 48%, transparent 75%),
            linear-gradient(180deg, #0a0a0a 0%, #141414 45%, #0d0d0d 100%);"></div>

          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;opacity:0.85;">
            <defs>
              <linearGradient id="nfBeamRed" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#e50914" stop-opacity="0"/>
                <stop offset="35%" stop-color="#e50914" stop-opacity="0.55"/>
                <stop offset="65%" stop-color="#ff1f2c" stop-opacity="0.72"/>
                <stop offset="100%" stop-color="#e50914" stop-opacity="0"/>
              </linearGradient>
              <linearGradient id="nfBeamCrimson" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#831010" stop-opacity="0"/>
                <stop offset="50%" stop-color="#b20710" stop-opacity="0.48"/>
                <stop offset="100%" stop-color="#831010" stop-opacity="0"/>
              </linearGradient>
              <linearGradient id="nfRibbonLeft" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#b20710"/>
                <stop offset="100%" stop-color="#7a040a"/>
              </linearGradient>
              <linearGradient id="nfRibbonCenter" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#ff2a35"/>
                <stop offset="50%" stop-color="#e50914"/>
                <stop offset="100%" stop-color="#9e050d"/>
              </linearGradient>
            </defs>

            <!-- Вертикальные спектральные световые лучи заставки Netflix Tudum -->
            <g opacity="0.65">
              <rect x="120" y="0" width="16" height="900" fill="url(#nfBeamCrimson)"/>
              <rect x="195" y="0" width="6" height="900" fill="url(#nfBeamRed)"/>
              <rect x="280" y="0" width="28" height="900" fill="url(#nfBeamRed)" opacity="0.5"/>
              <rect x="440" y="0" width="10" height="900" fill="url(#nfBeamCrimson)"/>
              <rect x="590" y="0" width="38" height="900" fill="url(#nfBeamRed)" opacity="0.35"/>
              <rect x="860" y="0" width="14" height="900" fill="url(#nfBeamRed)" opacity="0.55"/>
              <rect x="980" y="0" width="32" height="900" fill="url(#nfBeamCrimson)"/>
              <rect x="1160" y="0" width="8" height="900" fill="url(#nfBeamRed)"/>
              <rect x="1270" y="0" width="22" height="900" fill="url(#nfBeamRed)" opacity="0.45"/>
            </g>

            <!-- Объёмная лента-монограмма «N» Netflix справа в перспективе -->
            <g transform="translate(980, 120) scale(1.05)" opacity="0.34">
              <!-- Левая вертикальная стойка N -->
              <polygon points="40,20 115,20 115,520 40,540" fill="url(#nfRibbonLeft)"/>
              <!-- Правая вертикальная стойка N -->
              <polygon points="245,20 320,20 320,540 245,520" fill="url(#nfRibbonLeft)"/>
              <!-- Центральная диагональная лента с тенью -->
              <polygon points="40,20 118,20 320,540 242,540" fill="url(#nfRibbonCenter)"/>
            </g>

            <!-- Тёмная виньетка кинозала снизу и по краям -->
            <rect x="0" y="640" width="1440" height="260" fill="url(#nfBeamCrimson)" opacity="0.25"/>
          </svg>
        `;
      } else if (activeKey === 'crunchyroll' || themeKey === 'crunchyroll') {
        stage.innerHTML = `
          <!-- CRUNCHYROLL HIME ORANGE SWIRL & SIMULCAST STAGE -->
          <div style="position:absolute;inset:0;background:
            radial-gradient(circle at 82% 24%, rgba(244,117,33,0.40) 0%, rgba(217,94,14,0.18) 38%, transparent 68%),
            radial-gradient(circle at 16% 80%, rgba(250,184,24,0.22) 0%, rgba(244,117,33,0.12) 42%, transparent 70%),
            linear-gradient(180deg, #08090b 0%, #141519 52%, #090a0d 100%);"></div>

          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;opacity:0.88;">
            <defs>
              <linearGradient id="crOrangeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#fab818"/>
                <stop offset="50%" stop-color="#f47521"/>
                <stop offset="100%" stop-color="#c94b05"/>
              </linearGradient>
              <linearGradient id="crDiagonalStripe" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="#f47521" stop-opacity="0"/>
                <stop offset="50%" stop-color="#f47521" stop-opacity="0.28"/>
                <stop offset="100%" stop-color="#fab818" stop-opacity="0"/>
              </linearGradient>
            </defs>

            <!-- Динамические диагональные полосы эфира Crunchyroll Simulcast -->
            <g transform="rotate(-14 720 450)">
              <rect x="-200" y="180" width="1840" height="42" fill="url(#crDiagonalStripe)"/>
              <rect x="-200" y="540" width="1840" height="24" fill="url(#crDiagonalStripe)"/>
              <line x1="-200" y1="235" x2="1640" y2="235" stroke="#f47521" stroke-width="2" stroke-opacity="0.35" stroke-dasharray="28 14"/>
              <line x1="-200" y1="515" x2="1640" y2="515" stroke="#fab818" stroke-width="1.5" stroke-opacity="0.28" stroke-dasharray="18 12"/>
            </g>

            <!-- Большой фирменный логотип-вихрь (Eye Swirl) Crunchyroll справа -->
            <g transform="translate(1070, 320)" opacity="0.34" style="animation:floatSlowPulse 9s ease-in-out infinite;">
              <!-- Внешнее оранжевое кольцо с разрезом -->
              <path d="M 0,-230 A 230,230 0 1,1 -215,82 A 185,185 0 1,0 32,-175 Z" fill="url(#crOrangeGrad)"/>
              <!-- Внутренний глаз-ядро -->
              <circle cx="28" cy="24" r="118" fill="url(#crOrangeGrad)"/>
              <!-- Белый блик в углу глаза Crunchyroll -->
              <circle cx="-38" cy="-34" r="36" fill="#141519"/>
            </g>

            <!-- Малый вихрь слева внизу -->
            <g transform="translate(210, 690) scale(0.52)" opacity="0.22">
              <path d="M 0,-230 A 230,230 0 1,1 -215,82 A 185,185 0 1,0 32,-175 Z" fill="url(#crOrangeGrad)"/>
              <circle cx="28" cy="24" r="118" fill="url(#crOrangeGrad)"/>
              <circle cx="-38" cy="-34" r="36" fill="#141519"/>
            </g>
          </svg>
        `;
      } else if (activeKey === 'haikyuu' || themeKey === 'haikyuu') {
        stage.innerHTML = `
          <!-- КУЛЬТОВЫЙ КАДР: ХИНАТА #10 ПЕРЕД СЕТКОЙ В ЗАЛЕ КАРАСУНО НА ЗАКАТЕ -->
          <div style="position:absolute;inset:0;background:linear-gradient(180deg, #7c4a1e 0%, #b86f28 32%, #9a5820 68%, #5c3414 100%);"></div>

          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;opacity:0.88;filter:blur(1.5px);">
            <defs>
              <!-- Тёплые деревянные панели стены спортзала -->
              <linearGradient id="gymBackWallGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#d98a36"/>
                <stop offset="35%" stop-color="#c47424"/>
                <stop offset="70%" stop-color="#a85d1a"/>
                <stop offset="100%" stop-color="#854512"/>
              </linearGradient>

              <!-- Косой солнечный свет из окон слева -->
              <linearGradient id="windowSunRay" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#fef08a" stop-opacity="0.72"/>
                <stop offset="45%" stop-color="#fde047" stop-opacity="0.34"/>
                <stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/>
              </linearGradient>

              <!-- Бордовый занавес сцены -->
              <linearGradient id="stageCurtainGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#5c1916"/>
                <stop offset="50%" stop-color="#7f231f"/>
                <stop offset="100%" stop-color="#4a1210"/>
              </linearGradient>

              <!-- Паркет спортзала -->
              <linearGradient id="gymFloorWood" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#9c6b3b"/>
                <stop offset="45%" stop-color="#85562a"/>
                <stop offset="100%" stop-color="#593718"/>
              </linearGradient>

              <!-- Красные мягкие стойки сетки -->
              <linearGradient id="redPostPad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="#7f1d1d"/>
                <stop offset="45%" stop-color="#b91c1c"/>
                <stop offset="75%" stop-color="#dc2626"/>
                <stop offset="100%" stop-color="#651717"/>
              </linearGradient>

              <!-- Мелкая ячейка волейбольной сетки -->
              <pattern id="vbNetMesh" width="14" height="14" patternUnits="userSpaceOnUse">
                <path d="M 14 0 L 0 0 0 14" fill="none" stroke="#ffffff" stroke-width="0.75" stroke-opacity="0.32"/>
              </pattern>

              <!-- Мягкое вечернее затемнение по краям для читаемости интерфейса -->
              <radialGradient id="gymVignette" cx="50%" cy="52%" r="65%">
                <stop offset="0%" stop-color="#000000" stop-opacity="0.08"/>
                <stop offset="70%" stop-color="#0e0804" stop-opacity="0.38"/>
                <stop offset="100%" stop-color="#090503" stop-opacity="0.72"/>
              </radialGradient>
            </defs>

            <!-- 1. ЗАДНЯЯ СТЕНА СПОРТЗАЛА С ДЕРЕВЯННЫМИ ПАНЕЛЯМИ -->
            <rect x="0" y="0" width="1440" height="755" fill="url(#gymBackWallGrad)"/>

            <!-- Вертикальные секции деревянных панелей -->
            <g stroke="#783f12" stroke-opacity="0.35" stroke-width="2">
              <line x1="160" y1="160" x2="160" y2="755"/>
              <line x1="295" y1="160" x2="295" y2="755"/>
              <line x1="430" y1="160" x2="430" y2="755"/>
              <line x1="565" y1="160" x2="565" y2="335"/>
              <line x1="720" y1="160" x2="720" y2="335"/>
              <line x1="875" y1="160" x2="875" y2="335"/>
              <line x1="1010" y1="160" x2="1010" y2="755"/>
              <line x1="1145" y1="160" x2="1145" y2="755"/>
              <line x1="1280" y1="160" x2="1280" y2="755"/>
            </g>
            <!-- Горизонтальная балка стены -->
            <rect x="0" y="158" width="1440" height="18" fill="#8f4d17" stroke="#6b370e" stroke-width="1.5"/>

            <!-- 2. ИЗОГНУТЫЙ СВОД КРЫШИ СПОРТЗАЛА СВЕРХУ -->
            <path d="M0,0 L1440,0 L1440,155 Q720,-42 0,155 Z" fill="#57534e" fill-opacity="0.78"/>
            <path d="M-20,162 Q720,-35 1460,162" fill="none" stroke="#a8a29e" stroke-width="18" stroke-opacity="0.7"/>
            <path d="M-20,148 Q720,-48 1460,148" fill="none" stroke="#d6d3d1" stroke-width="6" stroke-opacity="0.65"/>

            <!-- 3. ЯРКИЕ SOLНЕЧНЫЕ ОКНА И КОСЫЕ ЛУЧИ СЛЕВА НА СТЕНЕ -->
            <g opacity="0.9">
              <!-- Световые прямоугольники от окна на стене слева -->
              <polygon points="0,205 155,305 155,415 0,315" fill="#fef08a" fill-opacity="0.58"/>
              <polygon points="0,330 155,430 155,525 0,425" fill="#fde047" fill-opacity="0.48"/>
              <!-- Широкий солнечный поток через зал -->
              <polygon points="0,190 680,580 520,755 0,460" fill="url(#windowSunRay)" style="mix-blend-mode:screen;"/>
            </g>

            <!-- 4. БОКОВЫЕ БАЛКОНЫ И ДВЕРИ СЛЕВА И СПРАВА -->
            <!-- Левый балкон и дверь -->
            <polygon points="0,415 86,470 86,545 0,505" fill="#d6c5b3" stroke="#785a3c" stroke-width="2"/>
            <line x1="0" y1="388" x2="86" y2="445" stroke="#e7e5e4" stroke-width="3" stroke-opacity="0.8"/>
            <rect x="36" y="595" width="168" height="160" fill="#a89984" stroke="#5c4028" stroke-width="4"/>
            <line x1="120" y1="595" x2="120" y2="755" stroke="#5c4028" stroke-width="2.5"/>

            <!-- Правый балкон и дверь -->
            <polygon points="1440,415 1354,470 1354,545 1440,505" fill="#c7b299" stroke="#785a3c" stroke-width="2"/>
            <line x1="1440" y1="388" x2="1354" y2="445" stroke="#e7e5e4" stroke-width="3" stroke-opacity="0.8"/>
            <rect x="1236" y="595" width="168" height="160" fill="#9c8d7a" stroke="#5c4028" stroke-width="4"/>
            <line x1="1320" y1="595" x2="1320" y2="755" stroke="#5c4028" stroke-width="2.5"/>

            <!-- 5. ЭМБЛЕМА ШКОЛЫ, НАСТЕННЫЕ КОЛОНКИ И ЧАСЫ -->
            <!-- Круглая серебряная эмблема над сценой -->
            <g transform="translate(720, 255)">
              <circle cx="0" cy="0" r="32" fill="#78716c" stroke="#57534e" stroke-width="3"/>
              <circle cx="0" cy="0" r="26" fill="#a8a29e" stroke="#d6d3d1" stroke-width="1.5"/>
              <path d="M-14,-6 L0,-18 L14,-6 L10,14 L-10,14 Z" fill="#57534e" opacity="0.75"/>
            </g>

            <!-- Настенные колонки по бокам от сцены -->
            <rect x="184" y="388" width="24" height="74" rx="3" fill="#3f3a36" stroke="#1c1917" stroke-width="2"/>
            <rect x="1232" y="388" width="24" height="74" rx="3" fill="#3f3a36" stroke="#1c1917" stroke-width="2"/>

            <!-- Круглые школьные часы справа -->
            <g transform="translate(1296, 428)">
              <circle cx="0" cy="0" r="24" fill="#f5f5f4" stroke="#78716c" stroke-width="4"/>
              <circle cx="0" cy="0" r="2" fill="#1c1917"/>
              <line x1="0" y1="0" x2="-7" y2="-10" stroke="#1c1917" stroke-width="2.2" stroke-linecap="round"/>
              <line x1="0" y1="0" x2="10" y2="-4" stroke="#1c1917" stroke-width="1.8" stroke-linecap="round"/>
            </g>

            <!-- 6. ЦЕНТРАЛЬНАЯ СЦЕНА С БОРДОВЫМ ЗАНАВЕСОМ И ДЕРЕВЯННЫМ ПОДИУМОМ -->
            <g transform="translate(300, 336)">
              <!-- Рама сцены -->
              <rect x="0" y="0" width="840" height="398" fill="#523018" stroke="#3b200d" stroke-width="5"/>
              <!-- Внутренняя ниша сцены -->
              <rect x="16" y="14" width="808" height="296" fill="#9e8c82"/>
              <rect x="16" y="14" width="808" height="90" fill="#6b5b53" opacity="0.55"/>

              <!-- Боковые портьеры бордового занавеса -->
              <path d="M16,14 L112,14 L92,310 L16,310 Z" fill="url(#stageCurtainGrad)"/>
              <path d="M36,14 L32,310 M56,14 L50,310 M78,14 L70,310" stroke="#3b0a08" stroke-width="2.5" opacity="0.6"/>

              <path d="M728,14 L824,14 L824,310 L748,310 Z" fill="url(#stageCurtainGrad)"/>
              <path d="M755,14 L765,310 M780,14 L788,310 M802,14 L808,310" stroke="#3b0a08" stroke-width="2.5" opacity="0.6"/>

              <!-- Верхний ламбрекен занавеса со складками и золотой бахромой -->
              <path d="M16,14 L824,14 L824,84
                       Q780,94 740,82 Q700,94 660,82 Q620,94 580,82 Q540,94 500,82
                       Q460,94 420,82 Q380,94 340,82 Q300,94 260,82 Q220,94 180,82
                       Q140,94 100,82 Q60,94 16,84 Z"
                    fill="url(#stageCurtainGrad)"/>
              <!-- Золотая бахрома по краю верхнего занавеса -->
              <path d="M16,84
                       Q60,94 100,82 Q140,94 180,82 Q220,94 260,82 Q300,94 340,82
                       Q380,94 420,82 Q460,94 500,82 Q540,94 580,82 Q620,94 660,82
                       Q700,94 740,82 Q780,94 824,84"
                    fill="none" stroke="#eab308" stroke-width="5" stroke-opacity="0.88"/>

              <!-- Нижние деревянные тумбы подиума сцены -->
              <rect x="6" y="310" width="828" height="14" fill="#8c5828" stroke="#4a2c10" stroke-width="2"/>
              <rect x="12" y="324" width="816" height="74" fill="#9c632e" stroke="#4a2c10" stroke-width="2"/>
              <g stroke="#4a2c10" stroke-width="2">
                <line x1="114" y1="324" x2="114" y2="398"/>
                <line x1="216" y1="324" x2="216" y2="398"/>
                <line x1="318" y1="324" x2="318" y2="398"/>
                <line x1="420" y1="324" x2="420" y2="398"/>
                <line x1="522" y1="324" x2="522" y2="398"/>
                <line x1="624" y1="324" x2="624" y2="398"/>
                <line x1="726" y1="324" x2="726" y2="398"/>
              </g>
            </g>

            <!-- 7. ПОЛИРОВАННЫЙ ПАРКЕТ СПОРТЗАЛА И ЛИНИИ РАЗМЕТКИ -->
            <rect x="0" y="734" width="1440" height="166" fill="url(#gymFloorWood)"/>
            <!-- Тёмный плинтус вдоль стены -->
            <rect x="0" y="730" width="1440" height="8" fill="#3b200d"/>
            <!-- Белые линии волейбольной площадки -->
            <line x1="0" y1="788" x2="1440" y2="788" stroke="#f5f5f4" stroke-width="3" stroke-opacity="0.55"/>
            <line x1="210" y1="738" x2="60" y2="900" stroke="#f5f5f4" stroke-width="2.5" stroke-opacity="0.4"/>
            <line x1="1230" y1="738" x2="1380" y2="900" stroke="#f5f5f4" stroke-width="2.5" stroke-opacity="0.4"/>

            <!-- 8. ВОЛЕЙБОЛЬНАЯ СЕТКА С КРАСНЫМИ СТОЙКАМИ ВО ВСЮ ШИРИНУ ЗАЛА -->
            <g>
              <!-- Металлические внутренние штанги стоек -->
              <rect x="110" y="534" width="10" height="225" fill="#a8a29e" stroke="#57534e" stroke-width="1.5"/>
              <rect x="1320" y="534" width="10" height="225" fill="#a8a29e" stroke="#57534e" stroke-width="1.5"/>

              <!-- Красные мягкие защитные кожухи на стойках -->
              <rect x="96" y="596" width="38" height="170" rx="6" fill="url(#redPostPad)" stroke="#450a0a" stroke-width="2"/>
              <rect x="1306" y="596" width="38" height="170" rx="6" fill="url(#redPostPad)" stroke="#450a0a" stroke-width="2"/>

              <!-- Натянутые тросы от стоек к сетке -->
              <line x1="115" y1="538" x2="162" y2="538" stroke="#e7e5e4" stroke-width="2.5"/>
              <line x1="1280" y1="538" x2="1325" y2="538" stroke="#e7e5e4" stroke-width="2.5"/>
              <line x1="134" y1="664" x2="162" y2="664" stroke="#e7e5e4" stroke-width="2"/>
              <line x1="1280" y1="664" x2="1306" y2="664" stroke="#e7e5e4" stroke-width="2"/>

              <!-- Полотно сетки -->
              <rect x="162" y="538" width="1118" height="128" fill="url(#vbNetMesh)"/>
              <rect x="162" y="538" width="1118" height="128" fill="#000000" fill-opacity="0.16"/>

              <!-- Верхняя и нижняя белые ленты сетки -->
              <rect x="160" y="533" width="1122" height="9" rx="2" fill="#f5f5f4" stroke="#d6d3d1" stroke-width="1"/>
              <rect x="160" y="662" width="1122" height="7" rx="2" fill="#e7e5e4" stroke="#a8a29e" stroke-width="1"/>

              <!-- Боковые белые ленты и полосатые красно-белые антенны -->
              <rect x="226" y="534" width="6" height="134" fill="#f5f5f4"/>
              <line x1="229" y1="454" x2="229" y2="534" stroke="#f5f5f4" stroke-width="4.5"/>
              <line x1="229" y1="454" x2="229" y2="534" stroke="#dc2626" stroke-width="4.5" stroke-dasharray="10 10"/>

              <rect x="1210" y="534" width="6" height="134" fill="#f5f5f4"/>
              <line x1="1213" y1="454" x2="1213" y2="534" stroke="#f5f5f4" stroke-width="4.5"/>
              <line x1="1213" y1="454" x2="1213" y2="534" stroke="#dc2626" stroke-width="4.5" stroke-dasharray="10 10"/>
            </g>

            <!-- 9. СЁЁ ХИНАТА (#10 КАРАСУНО), СТОЯЩИЙ СПИНОЙ ПЕРЕД СЕТКОЙ -->
            <g transform="translate(720, 520)">
              <!-- Тень Хинаты на паркете -->
              <ellipse cx="0" cy="252" rx="34" ry="7" fill="#291507" fill-opacity="0.55"/>

              <!-- Ноги в белых носках, чёрных наколенниках и волейбольных кроссовках -->
              <!-- Левая нога -->
              <path d="M-19,154 L-11,154 L-12,238 L-20,238 Z" fill="#e7bda0" stroke="#4a2c18" stroke-width="1.4"/>
              <!-- Правая нога -->
              <path d="M11,154 L19,154 L20,238 L12,238 Z" fill="#e7bda0" stroke="#4a2c18" stroke-width="1.4"/>

              <!-- Чёрные наколенники -->
              <rect x="-20.5" y="182" width="10.5" height="20" rx="3" fill="#27272a" stroke="#18181b" stroke-width="1.2"/>
              <rect x="10" y="182" width="10.5" height="20" rx="3" fill="#27272a" stroke="#18181b" stroke-width="1.2"/>

              <!-- Белые гольфы и кроссовки с красными вставками -->
              <rect x="-20" y="218" width="9" height="18" fill="#f5f5f4" stroke="#78716c" stroke-width="1"/>
              <rect x="11" y="218" width="9" height="18" fill="#f5f5f4" stroke="#78716c" stroke-width="1"/>
              <path d="M-23,234 L-9,234 L-8,248 L-25,248 Z" fill="#f5f5f4" stroke="#27272a" stroke-width="1.4"/>
              <path d="M-23,241 L-9,241" stroke="#dc2626" stroke-width="2.5"/>
              <path d="M9,234 L23,234 L25,248 L8,248 Z" fill="#f5f5f4" stroke="#27272a" stroke-width="1.4"/>
              <path d="M9,241 L23,241" stroke="#dc2626" stroke-width="2.5"/>

              <!-- Руки, опущенные вдоль тела -->
              <path d="M-30,78 L-23,78 L-26,152 L-34,152 Z" fill="#e7bda0" stroke="#4a2c18" stroke-width="1.4"/>
              <circle cx="-30" cy="155" r="4.5" fill="#e7bda0" stroke="#4a2c18" stroke-width="1.2"/>
              <path d="M23,78 L30,78 L34,152 L26,152 Z" fill="#e7bda0" stroke="#4a2c18" stroke-width="1.4"/>
              <circle cx="30" cy="155" r="4.5" fill="#e7bda0" stroke="#4a2c18" stroke-width="1.2"/>

              <!-- Чёрные волейбольные шорты Карасуно с оранжевыми полосками по бокам -->
              <path d="M-23,118 L23,118 L25,156 L4,156 L0,138 L-4,156 L-25,156 Z" fill="#27272a" stroke="#18181b" stroke-width="1.6"/>
              <line x1="-22" y1="120" x2="-23" y2="155" stroke="#ea580c" stroke-width="2.5"/>
              <line x1="22" y1="120" x2="23" y2="155" stroke="#ea580c" stroke-width="2.5"/>

              <!-- Чёрная футболка Карасуно с номером 10 на спине -->
              <path d="M-24,42 L24,42 L35,78 L25,81 L22,120 L-22,120 L-25,81 L-35,78 Z" fill="#27272a" stroke="#18181b" stroke-width="1.8" stroke-linejoin="round"/>
              <!-- Оранжево-белые вставки на воротнике и рукавах -->
              <path d="M-12,42 Q0,47 12,42" fill="none" stroke="#ea580c" stroke-width="3.2"/>
              <path d="M-11,45 Q0,49 11,45" fill="none" stroke="#f5f5f4" stroke-width="1.4"/>
              <line x1="-34" y1="76" x2="-25" y2="79" stroke="#f5f5f4" stroke-width="2"/>
              <line x1="34" y1="76" x2="25" y2="79" stroke="#f5f5f4" stroke-width="2"/>
              <line x1="-20" y1="68" x2="-20" y2="119" stroke="#ea580c" stroke-width="2.2"/>
              <line x1="20" y1="68" x2="20" y2="119" stroke="#ea580c" stroke-width="2.2"/>

              <!-- Надпись школы и крупный номер 10 на спине -->
              <text x="0" y="59" text-anchor="middle" fill="#f5f5f4" font-family="serif" font-weight="800" font-size="7.5" letter-spacing="1.5">烏野高校</text>
              <text x="0" y="95" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-weight="900" font-size="31" letter-spacing="-1">10</text>

              <!-- Шея, уши и каноничная пушистая рыжая причёска Сёё Хинаты (вид со спины как на кадре) -->
              <path d="M-6,28 L-5,42 L5,42 L6,28 Z" fill="#e5b596" stroke="#6b3e26" stroke-width="1"/>
              <!-- Тень под волосами на шее -->
              <path d="M-6,30 Q0,35 6,30 L5.5,35 Q0,38 -5.5,35 Z" fill="#b57c5a"/>
              <!-- Аккуратные уши по бокам головы -->
              <ellipse cx="-16.5" cy="21" rx="2.6" ry="5" transform="rotate(-10 -16.5 21)" fill="#e5b596" stroke="#6b3e26" stroke-width="1"/>
              <ellipse cx="16.5" cy="21" rx="2.6" ry="5" transform="rotate(10 16.5 21)" fill="#e5b596" stroke="#6b3e26" stroke-width="1"/>

              <!-- Основной объёмный силуэт мягких взъерошенных рыжих прядей Хинаты -->
              <path d="M 0,-14
                       C 3,-14 5,-10 7,-7
                       C 10,-11 14,-13 16,-12
                       C 15,-8 14,-5 13,-2
                       C 18,-5 23,-5 26,-3
                       C 23,0 20,3 18,5
                       C 23,5 27,7 29,10
                       C 25,11 22,12 19,13
                       C 23,15 26,18 26,21
                       C 22,20 19,20 17,20
                       C 19,24 19,28 17,31
                       C 14,29 12,28 11,27
                       C 11,31 9,34 7,35
                       C 5,32 4,31 3,30
                       C 2,33 1,35 0,35
                       C -1,35 -2,33 -3,30
                       C -4,31 -5,32 -7,35
                       C -9,34 -11,31 -11,27
                       C -12,28 -14,29 -17,31
                       C -19,28 -19,24 -17,20
                       C -19,20 -22,20 -26,21
                       C -26,18 -23,15 -19,13
                       C -22,12 -25,11 -29,10
                       C -27,7 -23,5 -18,5
                       C -20,3 -23,0 -26,-3
                       C -23,-5 -18,-5 -13,-2
                       C -14,-5 -15,-8 -16,-12
                       C -14,-13 -10,-11 -7,-7
                       C -5,-10 -3,-14 0,-14 Z"
                    fill="#e86c25" stroke="#5c240c" stroke-width="1.35" stroke-linejoin="round"/>

              <!-- Нижние затенённые слои прядей на затылке для живого аниме-объёма -->
              <path d="M -18,16 Q -10,23 0,21 Q 10,23 18,16
                       L 16,28 L 11,26 L 7,34 L 2,29 L 0,34 L -2,29 L -7,34 L -11,26 L -16,28 Z"
                    fill="#c45116" opacity="0.88"/>

              <!-- Верхний солнечный блик и живые линии отдельных прядей от макушки -->
              <path d="M -13,1 C -6,-5 6,-5 13,1 C 9,7 -9,7 -13,1 Z" fill="#f98e45" opacity="0.65"/>
              <path d="M 0,-3 C -5,4 -11,11 -16,17
                       M 0,-3 C 5,4 11,11 16,17
                       M -2,-6 C -6,-1 -12,2 -19,5
                       M 2,-6 C 6,-1 12,2 19,5
                       M 0,-2 C -2,8 -5,17 -8,25
                       M 0,-2 C 2,8 5,17 8,25"
                    fill="none" stroke="#8c3510" stroke-width="1.05" stroke-linecap="round" opacity="0.65"/>
            </g>

            <!-- Мягкая кинематографичная виньетка по краям -->
            <rect x="0" y="0" width="1440" height="900" fill="url(#gymVignette)"/>
          </svg>
        `;
      } else if (activeKey === 'horimiya' || themeKey === 'horimiya') {
        stage.innerHTML = `
          <!-- Мягкое весеннее небо с акварельными переливами персика, розовой сакуры и небесной лазури -->
          <div style="position:absolute;inset:0;background:
            radial-gradient(ellipse 80% 60% at 15% 15%, rgba(251,146,60,0.28) 0%, rgba(244,114,182,0.26) 45%, transparent 72%),
            radial-gradient(ellipse 85% 65% at 88% 20%, rgba(56,189,248,0.32) 0%, rgba(125,211,252,0.16) 48%, transparent 75%),
            radial-gradient(ellipse 90% 55% at 50% 95%, rgba(244,114,182,0.24) 0%, rgba(253,186,116,0.16) 50%, transparent 78%),
            linear-gradient(165deg, #171026 0%, #241536 42%, #19223b 100%);"></div>

          <!-- Тёплые солнечные лучи весеннего полдня -->
          <div style="position:absolute;top:-25%;left:5%;width:35vw;height:130vh;background:linear-gradient(180deg, rgba(254,240,138,0.20) 0%, rgba(251,146,60,0.08) 55%, transparent 100%);transform:rotate(-26deg);filter:blur(28px);"></div>
          <div style="position:absolute;top:-25%;left:32%;width:26vw;height:125vh;background:linear-gradient(180deg, rgba(251,207,232,0.18) 0%, rgba(56,189,248,0.06) 60%, transparent 100%);transform:rotate(-18deg);filter:blur(26px);"></div>

          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;opacity:0.86;">
            <defs>
              <linearGradient id="peachCloudGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#fed7aa" stop-opacity="0.42"/>
                <stop offset="50%" stop-color="#f472b6" stop-opacity="0.28"/>
                <stop offset="100%" stop-color="#c084fc" stop-opacity="0.08"/>
              </linearGradient>
              <linearGradient id="azureCloudGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#bae6fd" stop-opacity="0.38"/>
                <stop offset="55%" stop-color="#38bdf8" stop-opacity="0.22"/>
                <stop offset="100%" stop-color="#818cf8" stop-opacity="0.06"/>
              </linearGradient>
              <!-- Детализированный лепесток сакуры с выемкой -->
              <g id="sakuraPetalDetail">
                <path d="M0,0 C12,-14 32,-14 42,0 C34,12 14,14 0,0 M38,-2 L31,0 L38,2" fill="#fbcfe8" fill-opacity="0.78" stroke="#f472b6" stroke-width="0.6"/>
              </g>
              <!-- Солнечный зайчик (шестигранный блик объектива) -->
              <polygon id="sunbeamHex" points="30,0 60,17 60,52 30,69 0,52 0,17" fill="#fef08a" fill-opacity="0.16" stroke="#fde68a" stroke-width="1" stroke-opacity="0.35"/>
            </defs>

            <!-- Пышные акварельные облака лазури и персика -->
            <g style="animation:floatIslandSlow 14s ease-in-out infinite;">
              <path d="M-80,320 Q40,210 190,250 Q290,150 450,220 Q580,160 690,260 Q790,230 850,320 L-80,360 Z" fill="url(#peachCloudGrad)"/>
              <path d="M620,240 Q760,120 930,180 Q1080,90 1240,175 Q1360,130 1520,230 L1520,330 L620,330 Z" fill="url(#azureCloudGrad)"/>
            </g>
            <g style="animation:floatIslandSlow 18s ease-in-out infinite reverse;">
              <path d="M-60,790 Q110,660 280,720 Q440,610 640,700 Q820,620 980,720 Q1180,630 1360,710 L1520,760 L1520,920 L-60,920 Z" fill="url(#peachCloudGrad)"/>
              <path d="M180,830 Q380,700 590,770 Q790,670 1010,760 Q1220,680 1490,780 L1490,920 L180,920 Z" fill="url(#azureCloudGrad)"/>
            </g>

            <!-- Цепочка солнечных зайчиков (lens flare) и тёплого боке -->
            <circle cx="190" cy="150" r="88" fill="#fef08a" fill-opacity="0.14"/>
            <circle cx="240" cy="195" r="46" fill="#fbcfe8" fill-opacity="0.20"/>
            <use href="#sunbeamHex" transform="translate(320, 235) scale(0.95) rotate(15)"/>
            <use href="#sunbeamHex" transform="translate(430, 310) scale(0.65) rotate(15)"/>
            <use href="#sunbeamHex" transform="translate(520, 375) scale(1.25) rotate(15)"/>
            <circle cx="670" cy="465" r="54" fill="#7dd3fc" fill-opacity="0.14"/>
            <circle cx="1160" cy="240" r="72" fill="#f472b6" fill-opacity="0.14"/>
            <circle cx="1090" cy="310" r="36" fill="#fde68a" fill-opacity="0.18"/>
            <circle cx="980" cy="580" r="64" fill="#38bdf8" fill-opacity="0.12"/>

            <!-- Кружащиеся в весеннем ветре лепестки сакуры -->
            <use href="#sakuraPetalDetail" transform="translate(160, 280) rotate(-18) scale(1.1)" style="animation:featherDrift 8s ease-in-out infinite;"/>
            <use href="#sakuraPetalDetail" transform="translate(390, 180) rotate(24) scale(0.85)" style="animation:featherDrift 10s ease-in-out infinite reverse;"/>
            <use href="#sakuraPetalDetail" transform="translate(640, 290) rotate(-32) scale(1.2)" style="animation:featherDrift 9s ease-in-out infinite;"/>
            <use href="#sakuraPetalDetail" transform="translate(890, 190) rotate(15) scale(0.95)" style="animation:featherDrift 11s ease-in-out infinite;"/>
            <use href="#sakuraPetalDetail" transform="translate(1180, 380) rotate(-26) scale(1.15)" style="animation:featherDrift 8.5s ease-in-out infinite reverse;"/>
            <use href="#sakuraPetalDetail" transform="translate(310, 560) rotate(35) scale(1.0)" style="animation:featherDrift 9.5s ease-in-out infinite;"/>
            <use href="#sakuraPetalDetail" transform="translate(780, 610) rotate(-14) scale(0.9)" style="animation:featherDrift 10.5s ease-in-out infinite reverse;"/>
            <use href="#sakuraPetalDetail" transform="translate(1280, 620) rotate(22) scale(1.05)" style="animation:featherDrift 7.8s ease-in-out infinite;"/>
          </svg>
        `;
      } else if (activeKey === 'jjk' || themeKey === 'jjk') {
        stage.innerHTML = `
          <!-- Космическая туманность Бесконечности: столкновение Лазури (Синий) слева и Багрянца (Красный) справа в Пустоту Фиолетовый -->
          <div style="position:absolute;inset:0;background:
            radial-gradient(circle at 26% 42%, rgba(14,165,233,0.44) 0%, rgba(2,132,199,0.18) 32%, transparent 62%),
            radial-gradient(circle at 74% 42%, rgba(225,29,72,0.44) 0%, rgba(190,18,60,0.18) 32%, transparent 62%),
            radial-gradient(circle at 50% 42%, rgba(168,85,247,0.52) 0%, rgba(107,33,168,0.26) 38%, transparent 70%),
            linear-gradient(180deg, #04020a 0%, #0b0418 50%, #05020c 100%);"></div>

          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;opacity:0.9;">
            <defs>
              <radialGradient id="aoBlueSphere" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stop-color="#e0f2fe" stop-opacity="0.95"/>
                <stop offset="30%" stop-color="#38bdf8" stop-opacity="0.75"/>
                <stop offset="70%" stop-color="#0284c7" stop-opacity="0.25"/>
                <stop offset="100%" stop-color="#0284c7" stop-opacity="0"/>
              </radialGradient>
              <radialGradient id="akaRedSphere" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stop-color="#ffe4e6" stop-opacity="0.95"/>
                <stop offset="30%" stop-color="#f43f5e" stop-opacity="0.78"/>
                <stop offset="70%" stop-color="#be123c" stop-opacity="0.25"/>
                <stop offset="100%" stop-color="#be123c" stop-opacity="0"/>
              </radialGradient>
              <radialGradient id="murasakiEclipse" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stop-color="#030108" stop-opacity="0.98"/>
                <stop offset="54%" stop-color="#05020d" stop-opacity="0.95"/>
                <stop offset="63%" stop-color="#f3e8ff" stop-opacity="0.95"/>
                <stop offset="72%" stop-color="#c084fc" stop-opacity="0.82"/>
                <stop offset="86%" stop-color="#7e22ce" stop-opacity="0.32"/>
                <stop offset="100%" stop-color="#581c87" stop-opacity="0"/>
              </radialGradient>
              <linearGradient id="hollowEnergyArc" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="#38bdf8"/>
                <stop offset="50%" stop-color="#e9d5ff"/>
                <stop offset="100%" stop-color="#f43f5e"/>
              </linearGradient>
            </defs>

            <!-- Кандзи техник Годзё: 蒼 (Синий), 茈 (Фиолетовый), 赫 (Красный) -->
            <text x="260" y="240" fill="#38bdf8" fill-opacity="0.14" font-family="serif" font-weight="900" font-size="120">蒼</text>
            <text x="1080" y="240" fill="#f43f5e" fill-opacity="0.14" font-family="serif" font-weight="900" font-size="120">赫</text>
            <text x="655" y="790" fill="#c084fc" fill-opacity="0.11" font-family="serif" font-weight="900" font-size="150">茈</text>

            <!-- Сфера притяжения «Синий» (Ao) слева -->
            <g style="animation:jjkOrbCollideLeft 7s ease-in-out infinite;">
              <circle cx="390" cy="380" r="155" fill="url(#aoBlueSphere)"/>
              <path d="M260,380 A130,130 0 1,1 520,380" fill="none" stroke="#7dd3fc" stroke-width="2" stroke-dasharray="12 8" opacity="0.65"/>
            </g>

            <!-- Сфера отталкивания «Красный» (Aka) справа -->
            <g style="animation:jjkOrbCollideRight 7s ease-in-out infinite;">
              <circle cx="1050" cy="380" r="155" fill="url(#akaRedSphere)"/>
              <path d="M920,380 A130,130 0 1,0 1180,380" fill="none" stroke="#fda4af" stroke-width="2" stroke-dasharray="12 8" opacity="0.65"/>
            </g>

            <!-- Центральное сингулярное затмение «Пустота: Фиолетовый» (Murasaki) -->
            <circle cx="720" cy="380" r="215" fill="url(#murasakiEclipse)" style="animation:floatSlowPulse 6s ease-in-out infinite;"/>

            <!-- Гравитационные кольца Бесконечности и органические дуги проклятой энергии -->
            <ellipse cx="720" cy="380" rx="430" ry="125" fill="none" stroke="url(#hollowEnergyArc)" stroke-width="2.6" transform="rotate(-16 720 380)" opacity="0.78"/>
            <ellipse cx="720" cy="380" rx="490" ry="165" fill="none" stroke="url(#hollowEnergyArc)" stroke-width="1.6" stroke-dasharray="22 14" transform="rotate(14 720 380)" opacity="0.58"/>
            <path d="M80,580 C340,260 540,480 720,380 C900,280 1100,500 1360,190" fill="none" stroke="url(#hollowEnergyArc)" stroke-width="3" opacity="0.65"/>

            <!-- Багрово-фиолетовые молнии Чёрной Вспышки (Kokusen) -->
            <polyline points="560,250 615,310 595,335 655,375" fill="none" stroke="#f43f5e" stroke-width="2.8" stroke-linecap="round" opacity="0.85"/>
            <polyline points="885,260 830,320 850,342 790,378" fill="none" stroke="#38bdf8" stroke-width="2.8" stroke-linecap="round" opacity="0.85"/>
            <polyline points="710,515 735,585 705,610 745,685" fill="none" stroke="#e9d5ff" stroke-width="2.4" stroke-linecap="round" opacity="0.8"/>
          </svg>
        `;
      } else if (activeKey === 'sao' || themeKey === 'sao') {
        stage.innerHTML = `
          <!-- Небо Айнкрада с бирюзово-изумрудным северным сиянием -->
          <div style="position:absolute;inset:0;background:
            radial-gradient(ellipse 90% 50% at 50% -5%, rgba(56,189,248,0.38) 0%, rgba(16,185,129,0.22) 45%, transparent 76%),
            radial-gradient(ellipse 75% 50% at 78% 36%, rgba(14,165,233,0.28) 0%, transparent 68%),
            radial-gradient(ellipse 80% 45% at 22% 85%, rgba(52,211,153,0.20) 0%, transparent 70%),
            linear-gradient(180deg, #020813 0%, #06162b 52%, #041020 100%);"></div>

          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;opacity:0.9;">
            <defs>
              <linearGradient id="auroraRibbonSao" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="#0ea5e9" stop-opacity="0"/>
                <stop offset="30%" stop-color="#38bdf8" stop-opacity="0.42"/>
                <stop offset="65%" stop-color="#34d399" stop-opacity="0.42"/>
                <stop offset="100%" stop-color="#10b981" stop-opacity="0"/>
              </linearGradient>
              <linearGradient id="aincradBodyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#e0f2fe" stop-opacity="0.88"/>
                <stop offset="35%" stop-color="#38bdf8" stop-opacity="0.68"/>
                <stop offset="75%" stop-color="#0369a1" stop-opacity="0.52"/>
                <stop offset="100%" stop-color="#082f49" stop-opacity="0.85"/>
              </linearGradient>
              <linearGradient id="teleportCrystalGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#ffffff"/>
                <stop offset="45%" stop-color="#7dd3fc"/>
                <stop offset="100%" stop-color="#0284c7"/>
              </linearGradient>
              <!-- Светящийся кристалл телепортации -->
              <g id="saoCrystalShard">
                <polygon points="0,-24 14,0 0,24 -14,0" fill="url(#teleportCrystalGrad)" fill-opacity="0.82" stroke="#bae6fd" stroke-width="1"/>
                <polygon points="0,-24 14,0 0,4" fill="#ffffff" fill-opacity="0.45"/>
              </g>
            </defs>

            <!-- Бирюзовое северное сияние в небе -->
            <path d="M-120,210 C260,60 640,340 1040,140 C1240,50 1390,170 1560,110" fill="none" stroke="url(#auroraRibbonSao)" stroke-width="65" stroke-linecap="round" style="filter:blur(22px);animation:auroraWaveFlow 12s ease-in-out infinite;"/>
            <path d="M-100,340 C340,210 720,440 1140,260 C1310,180 1440,280 1580,220" fill="none" stroke="url(#auroraRibbonSao)" stroke-width="40" stroke-linecap="round" style="filter:blur(18px);animation:auroraWaveFlow 15s ease-in-out infinite reverse;"/>

            <!-- Восходящие столпы света телепортации -->
            <rect x="210" y="0" width="4" height="900" fill="url(#auroraRibbonSao)" opacity="0.55" style="animation:saoPillarBeam 4s ease-in-out infinite;"/>
            <rect x="520" y="0" width="2.5" height="900" fill="url(#auroraRibbonSao)" opacity="0.4" style="animation:saoPillarBeam 5.5s ease-in-out infinite;"/>
            <rect x="1290" y="0" width="3.5" height="900" fill="url(#auroraRibbonSao)" opacity="0.5" style="animation:saoPillarBeam 4.8s ease-in-out infinite;"/>

            <!-- ПАРЯЩИЙ ЗАМОК АЙНКРАД (100 ЭТАЖЕЙ) В ОБЛАКАХ -->
            <g transform="translate(870, 65)" style="animation:floatIslandSlow 11s ease-in-out infinite;">
              <!-- Свечение ядра под замком -->
              <ellipse cx="220" cy="295" rx="210" ry="45" fill="#38bdf8" fill-opacity="0.22" style="filter:blur(16px);"/>

              <!-- Верхний Рубиновый Дворец (100-й этаж) и шпиль -->
              <polygon points="220,10 228,55 212,55" fill="#bae6fd"/>
              <polygon points="220,45 252,95 188,95" fill="url(#aincradBodyGrad)"/>
              <!-- Ступенчатые ярусы этажей Айнкрада с городскими огнями -->
              <polygon points="175,95 265,95 288,138 152,138" fill="url(#aincradBodyGrad)"/>
              <polygon points="136,138 304,138 336,190 104,190" fill="url(#aincradBodyGrad)"/>
              <polygon points="92,190 348,190 388,248 52,248" fill="url(#aincradBodyGrad)"/>
              <polygon points="36,248 404,248 432,292 8,292" fill="url(#aincradBodyGrad)" stroke="#7dd3fc" stroke-width="1.2"/>

              <!-- Горизонтальные светящиеся кольца этажей -->
              <line x1="152" y1="138" x2="288" y2="138" stroke="#bae6fd" stroke-width="2" stroke-opacity="0.8"/>
              <line x1="104" y1="190" x2="336" y2="190" stroke="#7dd3fc" stroke-width="2.2" stroke-opacity="0.85"/>
              <line x1="52" y1="248" x2="388" y2="248" stroke="#38bdf8" stroke-width="2.5" stroke-opacity="0.9"/>

              <!-- Нижняя коническая каменная скала замка и ниспадающие водопады -->
              <polygon points="24,292 416,292 365,375 295,435 220,545 145,435 75,375" fill="#082f49" stroke="#38bdf8" stroke-width="1.2" stroke-opacity="0.65"/>
              <polygon points="220,292 295,435 220,545" fill="#0c4a6e" fill-opacity="0.7"/>
              <!-- Струи водопадов с края Айнкрада -->
              <line x1="115" y1="292" x2="115" y2="455" stroke="#bae6fd" stroke-width="2" stroke-dasharray="10 6" opacity="0.65"/>
              <line x1="315" y1="292" x2="315" y2="445" stroke="#bae6fd" stroke-width="1.8" stroke-dasharray="12 8" opacity="0.6"/>

              <!-- Орбитальные голографические кольца вокруг Айнкрада -->
              <ellipse cx="220" cy="272" rx="255" ry="34" fill="none" stroke="#7dd3fc" stroke-width="1.8" stroke-opacity="0.75"/>
              <ellipse cx="220" cy="285" rx="295" ry="46" fill="none" stroke="#34d399" stroke-width="1.2" stroke-dasharray="16 12" stroke-opacity="0.55"/>

              <!-- Малые парящие каменные острова-спутники рядом с замком -->
              <polygon points="-45,230 -5,230 -18,265 -35,255" fill="#0ea5e9" fill-opacity="0.6"/>
              <polygon points="465,205 510,205 495,248 478,238" fill="#0ea5e9" fill-opacity="0.6"/>
              <polygon points="45,420 92,420 75,465 58,450" fill="#0284c7" fill-opacity="0.65"/>
            </g>

            <!-- Гряда ночных облаков под парящим замком -->
            <path d="M680,460 Q820,390 960,445 Q1110,375 1260,440 Q1370,400 1460,455 L1460,540 L680,540 Z" fill="#0ea5e9" fill-opacity="0.12" style="filter:blur(8px);"/>

            <!-- Восходящие потоки светящихся кристаллов телепортации -->
            <use href="#saoCrystalShard" transform="translate(180, 620) scale(1.1)" style="animation:featherDrift 7s ease-in-out infinite;"/>
            <use href="#saoCrystalShard" transform="translate(235, 420) scale(0.75)" style="animation:featherDrift 9s ease-in-out infinite reverse;"/>
            <use href="#saoCrystalShard" transform="translate(460, 680) scale(0.95)" style="animation:featherDrift 8s ease-in-out infinite;"/>
            <use href="#saoCrystalShard" transform="translate(540, 340) scale(0.65)" style="animation:featherDrift 10s ease-in-out infinite;"/>
            <use href="#saoCrystalShard" transform="translate(760, 590) scale(1.2)" style="animation:featherDrift 7.5s ease-in-out infinite reverse;"/>
            <use href="#saoCrystalShard" transform="translate(1280, 640) scale(0.9)" style="animation:featherDrift 8.5s ease-in-out infinite;"/>
            <use href="#saoCrystalShard" transform="translate(340, 230) scale(0.7)" style="animation:featherDrift 11s ease-in-out infinite reverse;"/>
          </svg>
        `;
      } else if (activeKey === 'nerv') {
        stage.innerHTML = `
          <!-- Плавный радарный купол MAGI без квадратной сетки -->
          <div style="position:absolute;inset:0;background:
            radial-gradient(circle at 50% 45%, rgba(16,185,129,0.22), rgba(245,158,11,0.08) 48%, transparent 72%);"></div>
          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;opacity:0.35;">
            <circle cx="720" cy="450" r="240" fill="none" stroke="#10b981" stroke-width="1.2" stroke-dasharray="12 10"/>
            <circle cx="720" cy="450" r="380" fill="none" stroke="#f59e0b" stroke-width="1" stroke-opacity="0.5"/>
          </svg>
        `;
      } else if (activeKey === 'abyss' || themeKey === 'abyss') {
        stage.innerHTML = `
          <style>
            @keyframes abFloat { from { transform: translateY(0); } to { transform: translateY(-26px); } }
            @keyframes abBubble { from { transform: translateY(0); opacity: .0; } 15% { opacity: .7; } to { transform: translateY(-340px); opacity: 0; } }
            .ab-jelly { animation: abFloat 7s ease-in-out infinite alternate; }
            .ab-bub { animation: abBubble 9s linear infinite; }
            @media (prefers-reduced-motion: reduce) { .ab-jelly, .ab-bub { animation: none; } }
          </style>
          <div style="position:absolute;inset:0;background:
            radial-gradient(ellipse 80% 50% at 50% -5%, rgba(56,189,248,.45), transparent 65%),
            linear-gradient(180deg,#05324a 0%,#03233a 30%,#021626 65%,#010910 100%);"></div>
          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;">
            <defs>
              <linearGradient id="abRay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bae6fd" stop-opacity=".38"/><stop offset="1" stop-color="#38bdf8" stop-opacity="0"/></linearGradient>
              <radialGradient id="abJ"><stop offset="0" stop-color="#e0fffb" stop-opacity=".95"/><stop offset=".55" stop-color="#22d3ee" stop-opacity=".55"/><stop offset="1" stop-color="#0891b2" stop-opacity=".1"/></radialGradient>
              <filter id="abBlur"><feGaussianBlur stdDeviation="9"/></filter>
              <filter id="abGlow"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
            </defs>
            <g filter="url(#abBlur)">
              <polygon points="300,0 420,0 700,760 420,760" fill="url(#abRay)"/>
              <polygon points="640,0 720,0 980,800 760,800" fill="url(#abRay)" opacity=".8"/>
              <polygon points="1000,0 1120,0 1320,720 1080,720" fill="url(#abRay)" opacity=".7"/>
            </g>
            ${[[260,520,1,0],[1130,400,1.4,-2],[760,640,.75,-4]].map(([x,y,s,d]) => `
              <g class="ab-jelly" style="animation-delay:${d}s" transform="translate(${x},${y}) scale(${s})">
                <path d="M-34,0 Q-34,-58 0,-58 Q34,-58 34,0 Q0,10 -34,0 Z" fill="url(#abJ)"/>
                ${[-22,-11,0,11,22].map((dx,k) => `<path d="M${dx},4 q${k % 2 ? 9 : -9},24 -3,48 t4,52" fill="none" stroke="#67e8f9" stroke-opacity=".55" stroke-width="2" stroke-linecap="round"/>`).join('')}
              </g>`).join('')}
            ${Array.from({length: 14}, (_, i) => `<circle class="ab-bub" style="animation-delay:${-(i % 9)}s;animation-duration:${8 + (i % 5)}s" cx="${(i * 173) % 1440}" cy="${620 + (i * 59) % 260}" r="${1.5 + (i % 4)}" fill="none" stroke="#bae6fd" stroke-opacity=".6"/>`).join('')}
            <path d="M0,810 Q180,740 360,800 T760,790 T1120,810 T1440,770 L1440,900 L0,900 Z" fill="#010a12"/>
            <path d="M0,860 Q260,820 520,858 T1040,850 T1440,840 L1440,900 L0,900 Z" fill="#00050a"/>
          </svg>
        `;
      } else if (activeKey === 'summer' || themeKey === 'summer') {
        const bursts = [[420,260,170,'#ffd36b',0],[960,190,210,'#ff6fa5',.9],[1230,360,140,'#ffffff',1.7],[700,380,120,'#7dd3fc',2.4]];
        stage.innerHTML = `
          <style>
            @keyframes hanabi { from { opacity: 0; transform: scale(.15); } 35% { opacity: 1; } to { opacity: .8; transform: scale(1); } }
            .hanabi { transform-box: fill-box; transform-origin: center; animation: hanabi 1.9s cubic-bezier(.12,.8,.3,1) both; }
            @media (prefers-reduced-motion: reduce) { .hanabi { animation: none; } }
          </style>
          <div style="position:absolute;inset:0;background:
            radial-gradient(ellipse 110% 36% at 50% 104%, rgba(251,191,36,.55), rgba(244,114,60,.25) 45%, transparent 72%),
            linear-gradient(180deg,#050719 0%,#0f1236 38%,#3a1b52 70%,#8a3a5a 100%);"></div>
          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;">
            <defs><filter id="hbGlow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
            ${bursts.map(([cx,cy,R,c,d]) => `
              <g class="hanabi" style="animation-delay:${d}s" filter="url(#hbGlow)" stroke="${c}" stroke-linecap="round" fill="${c}">
                ${Array.from({length: 32}, (_, k) => { const a = k * Math.PI / 16, r1 = R * .3, r2 = R * (k % 2 ? .78 : 1);
                  return `<line x1="${(cx + Math.cos(a) * r1).toFixed(0)}" y1="${(cy + Math.sin(a) * r1).toFixed(0)}" x2="${(cx + Math.cos(a) * r2).toFixed(0)}" y2="${(cy + Math.sin(a) * r2).toFixed(0)}" stroke-width="2" stroke-opacity=".75"/><circle cx="${(cx + Math.cos(a) * (r2 + 8)).toFixed(0)}" cy="${(cy + Math.sin(a) * (r2 + 8)).toFixed(0)}" r="2.6" stroke="none"/>`; }).join('')}
                <circle cx="${cx}" cy="${cy}" r="${R * .12}" stroke="none" fill-opacity=".5"/>
              </g>`).join('')}
            <path d="M0,700 Q360,660 720,690 T1440,670 L1440,900 L0,900 Z" fill="#1a0c33" fill-opacity=".6"/>
            <g fill="#06030f" fill-opacity=".95">
              ${Array.from({length: 48}, (_, i) => { const h = 50 + ((i * 41) % 6) * 24; return `<rect x="${i * 30}" y="${900 - h}" width="${25 + (i % 3) * 4}" height="${h}"/>`; }).join('')}
              <polygon points="1010,900 1040,560 1052,420 1060,330 1068,420 1080,560 1110,900"/>
              <rect x="1040" y="520" width="40" height="8"/><rect x="1049" y="410" width="22" height="6"/>
            </g>
            <g fill="#ffc977">${Array.from({length: 90}, (_, i) => { const col = (i * 7) % 48, row = i % 4, h = 50 + ((col * 41) % 6) * 24; if (row * 18 + 20 > h - 8) return ''; return `<rect x="${col * 30 + 5 + (i % 2) * 9}" y="${900 - h + 10 + row * 18}" width="4" height="6" fill-opacity="${(.3 + (i % 4) * .18).toFixed(2)}"/>`; }).join('')}</g>
          </svg>
        `;
      } else if (activeKey === 'tsuki' || themeKey === 'tsuki') {
        stage.innerHTML = `
          <style>
            @keyframes tkFly { 0%,100% { opacity: .15; transform: translate(0,0); } 50% { opacity: 1; transform: translate(14px,-18px); } }
            .tk-fly { animation: tkFly 5s ease-in-out infinite; }
            @media (prefers-reduced-motion: reduce) { .tk-fly { animation: none; opacity: .6; } }
          </style>
          <div style="position:absolute;inset:0;background:
            radial-gradient(circle at 72% 24%, rgba(232,245,238,.22) 0%, rgba(125,227,200,.12) 26%, transparent 55%),
            linear-gradient(180deg,#020a0c 0%,#04181a 50%,#03100f 100%);"></div>
          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;">
            <defs>
              <radialGradient id="tkMoon"><stop offset="0" stop-color="#fbfffd"/><stop offset=".7" stop-color="#e3f6ee"/><stop offset="1" stop-color="#b9e8d8"/></radialGradient>
              <filter id="tkHalo" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="26"/></filter>
              <filter id="tkGlow"><feGaussianBlur stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
              <radialGradient id="tkFl"><stop offset="0" stop-color="#f4ffb8"/><stop offset=".25" stop-color="#e9ffa8" stop-opacity=".6"/><stop offset="1" stop-color="#e9ffa8" stop-opacity="0"/></radialGradient><linearGradient id="tkMist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a1eed6" stop-opacity="0"/><stop offset="1" stop-color="#a1eed6" stop-opacity=".22"/></linearGradient>
            </defs>
            <circle cx="1040" cy="216" r="150" fill="#9fe9d2" opacity=".5" filter="url(#tkHalo)"/>
            <circle cx="1040" cy="216" r="104" fill="url(#tkMoon)"/>
            <circle cx="1010" cy="190" r="14" fill="#b9e8d8" opacity=".55"/><circle cx="1072" cy="244" r="20" fill="#b9e8d8" opacity=".4"/><circle cx="1058" cy="168" r="8" fill="#b9e8d8" opacity=".5"/>
            <rect x="0" y="470" width="1440" height="260" fill="url(#tkMist)"/>
            ${Array.from({length: 22}, (_, i) => { const x = 20 + i * 66 + (i % 3) * 14, w = 10 + (i % 4) * 4, far = i % 2, top = far ? 120 : -20, op = far ? .55 : .96;
              return `<g fill="${far ? '#06231f' : '#020b0a'}" fill-opacity="${op}"><rect x="${x}" y="${top}" width="${w}" height="${900 - top}"/>${Array.from({length: 9}, (_, k) => `<rect x="${x - 2}" y="${top + 80 + k * 95 + (i % 5) * 9}" width="${w + 4}" height="4" fill-opacity=".8"/>`).join('')}${i % 3 === 0 ? `<path d="M${x + w},${top + 210} q60,-20 96,18 q-54,-8 -96,2 Z M${x},${top + 350} q-70,-18 -104,22 q58,-10 104,0 Z"/>` : ''}</g>`; }).join('')}
            <rect x="0" y="760" width="1440" height="140" fill="#010605"/>
            <ellipse cx="1040" cy="800" rx="90" ry="9" fill="#e3f6ee" opacity=".35"/><ellipse cx="1040" cy="822" rx="54" ry="5" fill="#e3f6ee" opacity=".22"/><ellipse cx="1040" cy="842" rx="26" ry="3" fill="#e3f6ee" opacity=".14"/>
            <g fill="url(#tkFl)">${Array.from({length: 34}, (_, i) => `<circle class="tk-fly" style="animation-delay:${-(i % 9) * .7}s;animation-duration:${4 + (i % 5)}s" cx="${(i * 227) % 1440}" cy="${380 + (i * 83) % 420}" r="${(1.6 + (i % 3) * .6) * 4}"/>`).join('')}</g>
          </svg>
        `;
      } else if (activeKey === 'citypop' || themeKey === 'citypop') {
        stage.innerHTML = `
          <div style="position:absolute;inset:0;background:linear-gradient(180deg,#0d0221 0%,#2a0a5e 44%,#8a1b78 66%,#ff5f9e 80%,#ffb36b 86%,#130326 86.2%,#0d0221 100%);"></div>
          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;">
            <defs>
              <linearGradient id="cpSun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe45e"/><stop offset=".5" stop-color="#ff6fa5"/><stop offset="1" stop-color="#d11a85"/></linearGradient>
              <clipPath id="cpCut">${Array.from({length: 9}, (_, k) => `<rect x="480" y="${190 + k * 38 + k * k * 1.6}" width="480" height="${34 - k * 2.6}"/>`).join('')}<rect x="480" y="150" width="480" height="40"/></clipPath>
              <filter id="cpGlow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14"/></filter>
            </defs>
            <circle cx="720" cy="360" r="210" fill="#ff3cac" opacity=".5" filter="url(#cpGlow)"/>
            <circle cx="720" cy="360" r="190" fill="url(#cpSun)" clip-path="url(#cpCut)"/>
            <g fill="#12032a">${Array.from({length: 32}, (_, i) => { const h = 70 + ((i * 59) % 7) * 30; return `<rect x="${i * 46}" y="${776 - h}" width="${36 + (i % 3) * 5}" height="${h}"/>`; }).join('')}</g>
            <g fill="#2de2e6" fill-opacity=".8">${Array.from({length: 70}, (_, i) => { const col = (i * 5) % 32, h = 70 + ((col * 59) % 7) * 30, row = i % 5; if (row * 22 + 24 > h - 8) return ''; return `<rect x="${col * 46 + 6 + (i % 3) * 9}" y="${776 - h + 10 + row * 22}" width="5" height="7" fill-opacity="${(.3 + (i % 3) * .25).toFixed(2)}"/>`; }).join('')}</g>
            <g fill="#06010f"><path d="M110,776 Q104,640 126,560" stroke="#06010f" stroke-width="9" fill="none"/><path d="M126,560 q-70,-10 -96,30 q50,-24 96,-14 M126,560 q60,-30 110,6 q-52,-12 -110,2 M126,560 q-20,-56 -74,-60 q54,6 74,60 M126,560 q18,-60 78,-64 q-58,10 -78,64"/><path d="M1330,776 Q1338,660 1318,590" stroke="#06010f" stroke-width="8" fill="none"/><path d="M1318,590 q-66,-12 -92,26 q46,-22 92,-12 M1318,590 q58,-28 104,8 q-48,-12 -104,0 M1318,590 q-16,-52 -68,-56 q50,6 68,56 M1318,590 q16,-56 72,-60 q-54,10 -72,60"/></g>
            <rect x="0" y="776" width="1440" height="124" fill="#0d0221"/>
            <g stroke="#ff3cac" stroke-width="1.6" stroke-opacity=".75" fill="none">
              ${Array.from({length: 17}, (_, i) => `<line x1="720" y1="776" x2="${-1400 + i * 280}" y2="900"/>`).join('')}
              ${[784,796,812,834,864].map(y => `<line x1="0" y1="${y}" x2="1440" y2="${y}"/>`).join('')}
            </g>
          </svg>
        `;
      } else if (activeKey === 'inari' || themeKey === 'inari') {
        const gate = (i) => { const s = 1 / (1 + 0.5 * i), X = (x) => (720 + (x - 720) * s).toFixed(1), Y = (y) => (430 + (y - 430) * s).toFixed(1), w = (v) => (v * s).toFixed(1);
          const shade = Math.max(0.28, 1 - i * 0.085), col = `rgb(${Math.round(222 * shade)},${Math.round(56 * shade)},${Math.round(30 * shade)})`;
          return `<g>
            <rect x="${X(300)}" y="${Y(-60)}" width="${w(54)}" height="${w(980)}" fill="${col}"/><rect x="${X(1086)}" y="${Y(-60)}" width="${w(54)}" height="${w(980)}" fill="${col}"/>
            <rect x="${X(330)}" y="${Y(205)}" width="${w(780)}" height="${w(34)}" fill="${col}"/>
            <path d="M${X(190)},${Y(70)} Q${X(720)},${Y(100)} ${X(1250)},${Y(70)} L${X(1270)},${Y(40)} Q${X(720)},${Y(72)} ${X(170)},${Y(40)} Z" fill="#14090a"/>
            <rect x="${X(210)}" y="${Y(76)}" width="${w(1020)}" height="${w(58)}" fill="${col}"/>
            <rect x="${X(300)}" y="${Y(820)}" width="${w(54)}" height="${w(36)}" fill="#14090a" fill-opacity=".85"/><rect x="${X(1086)}" y="${Y(820)}" width="${w(54)}" height="${w(36)}" fill="#14090a" fill-opacity=".85"/>
          </g><rect width="1440" height="900" fill="#1a0c08" fill-opacity="${i === 0 ? 0 : 0.07}"/>`; };
        stage.innerHTML = `
          <style>
            @keyframes inEmber { from { transform: translateY(0); opacity: 0; } 20% { opacity: .9; } to { transform: translateY(-260px); opacity: 0; } }
            .in-ember { animation: inEmber 8s linear infinite; }
            @media (prefers-reduced-motion: reduce) { .in-ember { animation: none; opacity: .5; } }
          </style>
          <div style="position:absolute;inset:0;background:
            radial-gradient(circle at 50% 48%, rgba(255,214,140,.55) 0%, rgba(240,120,60,.22) 18%, transparent 46%),
            linear-gradient(180deg,#0a0504 0%,#1a0b07 55%,#0a0504 100%);"></div>
          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;">
            <defs>
              <radialGradient id="inEm"><stop offset="0" stop-color="#fff0c0"/><stop offset=".25" stop-color="#ffb55a" stop-opacity=".7"/><stop offset="1" stop-color="#ff8a3a" stop-opacity="0"/></radialGradient><linearGradient id="inFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd69a" stop-opacity=".5"/><stop offset=".25" stop-color="#6b2a14" stop-opacity=".9"/><stop offset="1" stop-color="#120705"/></linearGradient>
              <filter id="inGlow"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
            </defs>
            <polygon points="700,430 740,430 1400,900 40,900" fill="url(#inFloor)"/>
            ${Array.from({length: 9}, (_, k) => 9 - k).map(gate).join('')}
            <g filter="url(#inGlow)" fill="#ffcf7a">${[1, 2, 3, 4, 5].map(i => { const s = 1 / (1 + .5 * i), y = 430 + (239 - 430) * s;
              return [330, 1110].map(x => { const cx = 720 + (x - 720) * s; return `<ellipse cx="${cx.toFixed(0)}" cy="${(y + 36 * s).toFixed(0)}" rx="${(15 * s).toFixed(1)}" ry="${(24 * s).toFixed(1)}"/>`; }).join(''); }).join('')}</g>
            ${Array.from({length: 30}, (_, i) => `<circle class="in-ember" style="animation-delay:${-(i % 8)}s;animation-duration:${6 + (i % 5)}s" cx="${340 + (i * 97) % 760}" cy="${500 + (i * 61) % 380}" r="${(1.2 + (i % 3) * .6) * 4}" fill="url(#inEm)"/>`).join('')}
          </svg>
          <div style="position:absolute;inset:0;background:radial-gradient(ellipse 90% 80% at 50% 50%, transparent 40%, rgba(5,2,2,.7) 100%);"></div>
        `;
      } else if (activeKey === 'aurora' || themeKey === 'aurora') {
        const ribbon = (hue, amp, off, y0) => Array.from({length: 72}, (_, i) => { const x = i * 20.5 - 20, top = y0 + Math.sin(i * .16 + off) * amp + Math.sin(i * .05 + off * 2) * amp * .8, len = 190 + Math.sin(i * .27 + off) * 70;
          return `<line x1="${x.toFixed(0)}" y1="${top.toFixed(0)}" x2="${(x + 14 + Math.sin(i * .11) * 18).toFixed(0)}" y2="${(top + len).toFixed(0)}" stroke="url(#${hue})" stroke-width="24" stroke-opacity="${(.42 + .3 * Math.sin(i * .21 + off)).toFixed(2)}"/>`; }).join('');
        const layer = (cls, body) => `<svg class="au-l ${cls}" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;left:-3%;top:0;width:106%;height:100%;"><g filter="url(#auBlur)">${body}</g></svg>`;
        stage.innerHTML = `
          <style>
            @keyframes auSway { from { transform: translate3d(-22px,0,0); opacity: .75; } to { transform: translate3d(26px,0,0); opacity: 1; } }
            .au-l { will-change: transform, opacity; }
            .au-a { animation: auSway 18s ease-in-out infinite alternate; }
            .au-b { animation: auSway 26s ease-in-out infinite alternate-reverse; }
            @media (prefers-reduced-motion: reduce) { .au-a, .au-b { animation: none; } }
          </style>
          <div style="position:absolute;inset:0;background:linear-gradient(180deg,#02060f 0%,#051428 48%,#0a2436 74%,#04101c 100%);"></div>
          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;">
            <defs>
              <linearGradient id="auG" gradientUnits="userSpaceOnUse" x1="0" y1="60" x2="0" y2="520"><stop offset="0" stop-color="#5eead4" stop-opacity="0"/><stop offset=".25" stop-color="#4ade80" stop-opacity=".95"/><stop offset=".6" stop-color="#2dd4bf" stop-opacity=".6"/><stop offset="1" stop-color="#38bdf8" stop-opacity="0"/></linearGradient>
              <linearGradient id="auV" gradientUnits="userSpaceOnUse" x1="0" y1="40" x2="0" y2="480"><stop offset="0" stop-color="#a78bfa" stop-opacity="0"/><stop offset=".3" stop-color="#c084fc" stop-opacity=".85"/><stop offset=".7" stop-color="#e879f9" stop-opacity=".4"/><stop offset="1" stop-color="#818cf8" stop-opacity="0"/></linearGradient>
              <filter id="auBlur" x="-5%" y="-10%" width="110%" height="130%"><feGaussianBlur stdDeviation="9"/></filter>
            </defs>
            ${Array.from({length: 90}, (_, i) => `<circle cx="${(i * 233.1) % 1440}" cy="${(i * 79.7) % 560}" r="${(.5 + (i % 4) * .4).toFixed(1)}" fill="#fff" fill-opacity="${(.3 + (i % 5) * .13).toFixed(2)}"/>`).join('')}
          </svg>
          ${layer('au-a', ribbon('auG', 60, 0, 150))}
          ${layer('au-b', `<g opacity=".8">${ribbon('auV', 50, 2.4, 110)}</g>`)}
          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;">
            <defs><linearGradient id="auFade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5eead4" stop-opacity=".22"/><stop offset="1" stop-color="#5eead4" stop-opacity="0"/></linearGradient></defs>
            <path d="M0,690 L90,640 L170,670 L300,560 L380,620 L470,590 L600,660 L720,610 L860,670 L980,570 L1090,640 L1210,600 L1330,650 L1440,610 L1440,900 L0,900 Z" fill="#050d1a"/>
            <path d="M300,560 L270,610 L300,596 L326,614 Z M980,570 L954,618 L982,604 L1008,622 Z" fill="#cfeaf5" fill-opacity=".55"/>
            <rect x="0" y="690" width="1440" height="210" fill="#06182a"/>
            <rect x="0" y="690" width="1440" height="210" fill="url(#auFade)"/>
            <g stroke="#bff3ea" stroke-opacity=".12">${[720, 750, 790, 840].map(y => `<line x1="0" y1="${y}" x2="1440" y2="${y}"/>`).join('')}</g>
          </svg>
        `;
      } else if (activeKey === 'rain' || themeKey === 'rain') {
        const signs = [[210,'#ff4d8d',70,210],[470,'#38e1ff',46,300],[760,'#ffb347',90,250],[1040,'#a78bfa',56,330],[1250,'#ff4d8d',64,230]];
        stage.innerHTML = `
          <style>
            @keyframes rnFall { from { transform: translate3d(0,0,0); } to { transform: translate3d(-34px,240px,0); } }
            .rn-rain { will-change: transform; animation: rnFall .8s linear infinite; }
            @media (prefers-reduced-motion: reduce) { .rn-rain { animation: none; } }
          </style>
          <div style="position:absolute;inset:0;background:linear-gradient(180deg,#05070f 0%,#0b1230 52%,#161a44 78%,#0a0d22 100%);"></div>
          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;">
            <defs>
              ${['ff4d8d','38e1ff','ffb347','a78bfa'].map(c => `<radialGradient id="rnB${c}"><stop offset="0" stop-color="#${c}" stop-opacity=".75"/><stop offset=".6" stop-color="#${c}" stop-opacity=".25"/><stop offset="1" stop-color="#${c}" stop-opacity="0"/></radialGradient>`).join('')}
              <linearGradient id="rnBld" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a2150"/><stop offset="1" stop-color="#090c20"/></linearGradient>
              <linearGradient id="rnRef" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
            </defs>
            <g fill="url(#rnBld)">${Array.from({length: 24}, (_, i) => { const h = 220 + ((i * 83) % 8) * 52; return `<rect x="${i * 62 - 10}" y="${780 - h}" width="${50 + (i % 3) * 8}" height="${h}" opacity="${(.55 + (i % 3) * .2).toFixed(2)}"/>`; }).join('')}</g>
            <g fill="#ffd9a0">${Array.from({length: 110}, (_, i) => `<rect x="${((i * 67) % 1440)}" y="${260 + (i * 47) % 480}" width="5" height="7" fill-opacity="${(.12 + (i % 5) * .08).toFixed(2)}"/>`).join('')}</g>
            ${signs.map(([x,c,w,y]) => `<rect x="${x}" y="${y}" width="${w * .16}" height="${w * 2.2}" rx="4" fill="${c}" fill-opacity=".9"/><circle cx="${x + w * .08}" cy="${y + w}" r="${w * 1.6}" fill="url(#rnB${c.slice(1)})"/>`).join('')}
            ${Array.from({length: 34}, (_, i) => `<circle cx="${(i * 197) % 1440}" cy="${300 + (i * 131) % 460}" r="${14 + (i % 5) * 9}" fill="url(#rnB${['ff4d8d','38e1ff','ffb347','a78bfa'][i % 4]})" opacity="${(.35 + (i % 3) * .2).toFixed(2)}"/>`).join('')}
            <rect x="0" y="780" width="1440" height="120" fill="#080b1c"/>
            ${signs.map(([x,c,w]) => `<rect x="${x - w * .3}" y="780" width="${w * .76}" height="120" fill="${c}" fill-opacity=".22"/>`).join('')}
            <rect x="0" y="780" width="1440" height="120" fill="url(#rnRef)" opacity=".18"/>
          </svg>
          <svg class="rn-rain" style="position:absolute;left:0;top:-240px;width:100%;height:calc(100% + 240px);" preserveAspectRatio="none">
            <defs><pattern id="rnPat" width="170" height="240" patternUnits="userSpaceOnUse"><g stroke="#bcd0ff" stroke-linecap="round" stroke-width="1.1"><line x1="20" y1="10" x2="14" y2="62" stroke-opacity=".30"/><line x1="70" y1="120" x2="64" y2="190" stroke-opacity=".22"/><line x1="118" y1="40" x2="112" y2="110" stroke-opacity=".36"/><line x1="150" y1="170" x2="145" y2="226" stroke-opacity=".2"/></g></pattern></defs>
            <rect width="100%" height="100%" fill="url(#rnPat)"/>
          </svg>
        `;
      } else if (activeKey === 'vangogh' || themeKey === 'vangogh') {
        const swirl = (cx, cy, sc) => Array.from({length: 8}, (_, i) => { const r = (34 + i * 30) * sc;
          return Array.from({length: 14}, (_, j) => { const a0 = j * (2 * Math.PI / 14) + i * .5, a1 = a0 + .38, r0 = r + j * 1.8 * sc, r1 = r + (j + 1) * 1.8 * sc;
            return `<path d="M${(cx + Math.cos(a0) * r0).toFixed(0)},${(cy + Math.sin(a0) * r0 * .8).toFixed(0)} A${r1.toFixed(0)},${(r1 * .8).toFixed(0)} 0 0 1 ${(cx + Math.cos(a1) * r1).toFixed(0)},${(cy + Math.sin(a1) * r1 * .8).toFixed(0)}" stroke="${['#1d3f9a','#3b6fd8','#9cc4ff','#f4c542'][(i + j) % 4]}" stroke-width="${7 + (i % 3) * 3}" stroke-linecap="round" fill="none" stroke-opacity=".8"/>`; }).join(''); }).join('');
        const stars = [[200,150,22],[470,90,26],[700,200,20],[880,110,28],[1330,300,18],[1120,60,20],[340,330,16],[1230,140,22]];
        stage.innerHTML = `
          <style>
            @keyframes vgSway { from { transform: rotate(-2.2deg) scale(1.12); } to { transform: rotate(2.2deg) scale(1.12); } }
            .vg-sw { will-change: transform; animation: vgSway 40s ease-in-out infinite alternate; }
            @media (prefers-reduced-motion: reduce) { .vg-sw { animation: none; } }
          </style>
          <div style="position:absolute;inset:0;background:linear-gradient(180deg,#060f33 0%,#0b2166 45%,#12337f 72%,#0a1a4c 100%);"></div>
          <svg class="vg-sw" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;">${swirl(520, 300, 1.15)}${swirl(1050, 380, .85)}
            <path d="M0,330 C300,260 420,420 720,350 S1180,230 1440,320" stroke="#5f8fe6" stroke-width="30" fill="none" stroke-opacity=".35" stroke-linecap="round"/></svg>
          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;">
            <defs><radialGradient id="vgS"><stop offset="0" stop-color="#fff6c2"/><stop offset=".3" stop-color="#f4c542" stop-opacity=".85"/><stop offset="1" stop-color="#f4c542" stop-opacity="0"/></radialGradient></defs>
            ${stars.map(([x,y,r]) => `<circle cx="${x}" cy="${y}" r="${r * 2.6}" fill="url(#vgS)"/><circle cx="${x}" cy="${y}" r="${r * .45}" fill="#fff6c2"/>`).join('')}
            <circle cx="1240" cy="170" r="92" fill="url(#vgS)" opacity=".7"/><path d="M1262,110 A58,58 0 1 0 1262,226 A44,48 0 1 1 1262,110 Z" fill="#fde68a"/>
            <path d="M0,720 Q200,660 420,712 T820,700 T1180,720 T1440,690 L1440,900 L0,900 Z" fill="#071538"/>
            <path d="M0,790 Q260,745 560,790 T1100,780 T1440,770 L1440,900 L0,900 Z" fill="#040c24"/>
            <path d="M210,900 C150,780 190,640 176,480 C168,380 206,300 214,230 C222,310 262,400 252,520 C246,640 286,790 260,900 Z" fill="#030a1c"/>
            <path d="M214,230 C186,300 168,400 176,480 M214,230 C240,330 262,420 252,520" stroke="#0d1d4a" stroke-width="3" fill="none"/>
            <g fill="#f4c542">${Array.from({length: 14}, (_, i) => `<rect x="${620 + (i * 53) % 640}" y="${735 + (i * 17) % 40}" width="7" height="9" fill-opacity=".85"/>`).join('')}</g>
          </svg>
        `;
      } else if (activeKey === 'fuji' || themeKey === 'fuji') {
        stage.innerHTML = `
          <style>
            @keyframes fjFall { from { transform: translate3d(0,-40px,0) rotate(0deg); opacity: 0; } 10% { opacity: .9; } to { transform: translate3d(var(--dx),105vh,0) rotate(320deg); opacity: .6; } }
            .fj-p { position: absolute; top: 0; width: 10px; height: 14px; border-radius: 80% 0 80% 0; background: linear-gradient(135deg,#ffe0ec,#ff9ec0); will-change: transform; animation: fjFall 16s linear infinite; }
            @media (prefers-reduced-motion: reduce) { .fj-p { display: none; } }
          </style>
          <div style="position:absolute;inset:0;background:
            radial-gradient(ellipse 60% 34% at 50% 70%, rgba(255,196,150,.75) 0%, rgba(255,140,170,.38) 40%, transparent 72%),
            linear-gradient(180deg,#0a0824 0%,#241553 30%,#6a2c78 56%,#d0598a 74%,#ffa98a 84%,#1b1038 84.2%,#0d0a24 100%);"></div>
          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;">
            <defs>
              <linearGradient id="fjM" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2a78"/><stop offset=".55" stop-color="#1f1650"/><stop offset="1" stop-color="#140d38"/></linearGradient>
              <linearGradient id="fjS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3f8"/><stop offset="1" stop-color="#ffb3cf"/></linearGradient>
              <linearGradient id="fjMist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd3df" stop-opacity="0"/><stop offset="1" stop-color="#ffd3df" stop-opacity=".28"/></linearGradient>
              <clipPath id="fjLake"><rect x="0" y="756" width="1440" height="144"/></clipPath>
            </defs>
            ${Array.from({length: 60}, (_, i) => `<circle cx="${(i * 241) % 1440}" cy="${(i * 67) % 330}" r="${(.5 + (i % 3) * .45).toFixed(1)}" fill="#fff" fill-opacity="${(.25 + (i % 4) * .15).toFixed(2)}"/>`).join('')}
            <g id="fjMt"><path d="M150,756 C380,700 540,520 640,380 L690,330 L760,330 L810,380 C910,520 1070,700 1300,756 Z" fill="url(#fjM)"/>
            <path d="M640,380 L690,330 L760,330 L810,380 L782,398 L762,376 L736,418 L712,384 L690,422 L668,392 Z" fill="url(#fjS)"/></g>
            <path d="M0,756 L0,690 Q180,640 360,700 Q520,740 640,716 L640,756 Z M900,756 L900,712 Q1080,650 1240,702 Q1360,730 1440,690 L1440,756 Z" fill="#120b30"/>
            <rect x="0" y="560" width="1440" height="196" fill="url(#fjMist)"/>
            <rect x="0" y="756" width="1440" height="144" fill="#1b1038"/>
            <g clip-path="url(#fjLake)" opacity=".3" transform="translate(0,1512) scale(1,-1)"><use href="#fjMt"/></g>
            <rect x="0" y="756" width="1440" height="144" fill="#ffa98a" fill-opacity=".1"/>
            <g stroke="#ffd3df" stroke-opacity=".16">${[780, 806, 840, 880].map(y => `<line x1="${260 + (y % 7) * 20}" y1="${y}" x2="${1180 - (y % 5) * 30}" y2="${y}"/>`).join('')}</g>
          </svg>
          ${Array.from({length: 14}, (_, i) => `<i class="fj-p" style="left:${(i * 73) % 100}%;--dx:${(i % 2 ? 1 : -1) * (80 + (i % 4) * 40)}px;animation-delay:${-(i * 1.9).toFixed(1)}s;animation-duration:${13 + (i % 5) * 2}s;transform:scale(${(.7 + (i % 3) * .3).toFixed(1)})"></i>`).join('')}
        `;
      } else if (activeKey === 'makie' || themeKey === 'makie') {
        const blossom = (x, y, s) => Array.from({length: 5}, (_, k) => { const a = k * 1.2566 - 1.57; return `<circle cx="${(x + Math.cos(a) * 9 * s).toFixed(1)}" cy="${(y + Math.sin(a) * 9 * s).toFixed(1)}" r="${(8 * s).toFixed(1)}" fill="url(#mkGold)" fill-opacity=".92"/>`; }).join('') + `<circle cx="${x}" cy="${y}" r="${(3.4 * s).toFixed(1)}" fill="#b81e18"/>`;
        stage.innerHTML = `
          <div style="position:absolute;inset:0;background:
            radial-gradient(ellipse 60% 50% at 76% 26%, rgba(226,180,74,.20), transparent 68%),
            linear-gradient(165deg,#15100d 0%,#0a0706 45%,#060403 100%);"></div>
          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;">
            <defs>
              <linearGradient id="mkGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f8e8b4"/><stop offset=".5" stop-color="#e2b44a"/><stop offset="1" stop-color="#9a6f16"/></linearGradient>
              <pattern id="mkWave" width="80" height="40" patternUnits="userSpaceOnUse">
                <g fill="none" stroke="url(#mkGold)" stroke-width="1.6">${[34, 26, 18, 10].map(r => `<circle cx="40" cy="40" r="${r}"/><circle cx="0" cy="20" r="${r}"/><circle cx="80" cy="20" r="${r}"/>`).join('')}</g>
              </pattern>
              <linearGradient id="mkFade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".55" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity=".95"/></linearGradient>
              <mask id="mkMask"><rect x="0" y="540" width="1440" height="360" fill="url(#mkFade)"/></mask>
              <radialGradient id="mkMoon" cx=".4" cy=".35"><stop offset="0" stop-color="#fff3c4"/><stop offset=".6" stop-color="#e8c264"/><stop offset="1" stop-color="#b8892a"/></radialGradient>
            </defs>
            <circle cx="1090" cy="240" r="150" fill="none" stroke="url(#mkGold)" stroke-width="1.5" stroke-opacity=".35"/>
            <circle cx="1090" cy="240" r="118" fill="url(#mkMoon)" fill-opacity=".92"/>
            <g fill="url(#mkGold)" fill-opacity=".16"><path d="M0,360 Q120,330 240,356 T480,350 T720,364 L720,392 Q600,372 480,386 T240,388 T0,396 Z"/><path d="M820,520 Q960,492 1100,516 T1440,508 L1440,540 Q1300,522 1100,546 T820,548 Z"/></g>
            <g fill="none" stroke="url(#mkGold)" stroke-linecap="round" stroke-width="5"><path d="M-30,210 C120,196 190,120 330,152 S520,96 610,36"/><path d="M190,150 C210,200 250,230 300,236" stroke-width="3"/><path d="M420,118 C440,170 470,196 520,206" stroke-width="3"/></g>
            ${[[150,176,1],[240,134,1.15],[330,152,1.3],[420,116,1],[520,98,1.2],[600,44,.95],[300,236,.85],[520,206,.8],[110,150,.7]].map(([x,y,s]) => blossom(x,y,s)).join('')}
            <rect x="0" y="540" width="1440" height="360" fill="url(#mkWave)" mask="url(#mkMask)" opacity=".62"/>
            <path d="M-100,0 L520,0 L-100,640 Z" fill="#fff" fill-opacity=".018"/>
            ${Array.from({length: 44}, (_, i) => `<circle cx="${(i * 331) % 1440}" cy="${(i * 163) % 900}" r="${(.8 + (i % 3) * .6).toFixed(1)}" fill="#ecc968" fill-opacity="${(.12 + (i % 5) * .06).toFixed(2)}"/>`).join('')}
          </svg>
        `;
      } else if (activeKey === 'shrine' || themeKey === 'shrine') {
        const roof = (cx, y, w, h) => `<path d="M${cx - w},${y + h} Q${cx - w * .62},${y + h * .72} ${cx - w * .3},${y} L${cx + w * .3},${y} Q${cx + w * .62},${y + h * .72} ${cx + w},${y + h} Q${cx},${y + h * .5} ${cx - w},${y + h} Z"/>`;
        const slashes = [[140,120,1010,420,0],[1300,90,420,640,.12],[260,700,1180,300,.24]];
        stage.innerHTML = `
          <style>
            @keyframes shCut { from { transform: scaleX(0); opacity: 0; } 12% { opacity: 1; } to { transform: scaleX(1); opacity: .85; } }
            @keyframes shRise { from { transform: translate3d(0,0,0); opacity: 0; } 20% { opacity: .9; } to { transform: translate3d(var(--dx),-420px,0); opacity: 0; } }
            .sh-cut { transform-box: fill-box; transform-origin: left center; animation: shCut .45s cubic-bezier(.2,.9,.2,1) both; }
            .sh-em { position: absolute; bottom: -10px; width: 5px; height: 5px; border-radius: 50%; background: radial-gradient(circle,#ffd0d0,#ef2b3a 60%,transparent 70%); will-change: transform; animation: shRise 9s linear infinite; }
            @media (prefers-reduced-motion: reduce) { .sh-cut { animation: none; } .sh-em { display: none; } }
          </style>
          <div style="position:absolute;inset:0;background:
            radial-gradient(ellipse 70% 45% at 50% 100%, rgba(190,18,40,.55), transparent 70%),
            linear-gradient(180deg,#030103 0%,#12040a 52%,#2a0610 80%,#080204 100%);"></div>
          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;">
            <defs>
              <radialGradient id="shMoon"><stop offset="0" stop-color="#ff6b6b"/><stop offset=".55" stop-color="#c0142a"/><stop offset="1" stop-color="#5a0614"/></radialGradient>
              <radialGradient id="shHalo"><stop offset="0" stop-color="#ef2b3a" stop-opacity=".5"/><stop offset="1" stop-color="#ef2b3a" stop-opacity="0"/></radialGradient>
              <linearGradient id="shCut" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".15" stop-color="#ffe3e3"/><stop offset=".6" stop-color="#ef2b3a"/><stop offset="1" stop-color="#ef2b3a" stop-opacity="0"/></linearGradient>
            </defs>
            ${Array.from({length: 50}, (_, i) => `<circle cx="${(i * 277) % 1440}" cy="${(i * 71) % 420}" r="${(.5 + (i % 3) * .4).toFixed(1)}" fill="#ffd0d0" fill-opacity="${(.2 + (i % 4) * .12).toFixed(2)}"/>`).join('')}
            <circle cx="720" cy="300" r="330" fill="url(#shHalo)"/>
            <circle cx="720" cy="300" r="170" fill="url(#shMoon)"/>
            <circle cx="760" cy="280" r="150" fill="#12040a" fill-opacity=".72"/>
            <g fill="#050103">
              ${roof(720, 250, 190, 56)}${roof(720, 330, 250, 66)}${roof(720, 430, 320, 78)}
              <rect x="640" y="306" width="160" height="24"/><rect x="600" y="396" width="240" height="34"/><rect x="540" y="508" width="360" height="40"/>
              ${[560, 620, 680, 760, 820, 880].map(x => `<rect x="${x}" y="540" width="14" height="130"/>`).join('')}
              <path d="M0,700 L180,660 L360,690 L540,640 L900,640 L1080,690 L1260,656 L1440,700 L1440,900 L0,900 Z"/>
            </g>
            <g fill="#ef2b3a" fill-opacity=".85">${[570, 630, 690, 770, 830, 890].map(x => `<rect x="${x + 3}" y="548" width="3" height="110"/>`).join('')}</g>
            <g stroke="#ef2b3a" stroke-width="2" fill="none" stroke-opacity=".8"><path d="M300,900 L340,760 L318,730 L372,690"/><path d="M1130,900 L1090,780 L1120,744 L1070,700"/><path d="M720,900 L704,820 L730,790"/></g>
            ${slashes.map(([x1,y1,x2,y2,d]) => { const len = Math.hypot(x2 - x1, y2 - y1), ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI; return `<g transform="translate(${x1},${y1}) rotate(${ang.toFixed(1)})"><rect class="sh-cut" style="animation-delay:${d}s" x="0" y="-1.6" width="${len.toFixed(0)}" height="3.2" fill="url(#shCut)"/></g>`; }).join('')}
          </svg>
          ${Array.from({length: 16}, (_, i) => `<i class="sh-em" style="left:${(i * 61) % 100}%;--dx:${(i % 2 ? 1 : -1) * (20 + (i % 4) * 18)}px;animation-delay:${-(i * 0.6).toFixed(1)}s;animation-duration:${7 + (i % 5) * 1.5}s"></i>`).join('')}
          <div style="position:absolute;inset:0;background:radial-gradient(ellipse 90% 80% at 50% 45%, transparent 45%, rgba(3,1,3,.7) 100%);"></div>
        `;
      } else if (SHADER_LOOKS[activeKey] || SHADER_LOOKS[themeKey]) {
        startShaderBg(stage, SHADER_LOOKS[activeKey] ? activeKey : themeKey);
      } else if (activeKey === 'kimi' || themeKey === 'kimi') {
        stage.innerHTML = `
          <style>
            @keyframes kimiArrive { from { opacity: 0; transform: translate(70px,-24px); } to { opacity: 1; transform: none; } }
            @keyframes kimiTwinkle { 0%,100% { opacity: .35; } 50% { opacity: 1; } }
            #kimiComet { animation: kimiArrive 2.6s cubic-bezier(.16,1,.3,1) both; }
            .kimi-star-t { animation: kimiTwinkle 4.5s ease-in-out infinite; }
            @media (prefers-reduced-motion: reduce) { #kimiComet, .kimi-star-t { animation: none; } }
          </style>
          <div style="position:absolute;inset:0;background:
            radial-gradient(ellipse 120% 38% at 50% 104%, rgba(255,184,107,.60) 0%, rgba(255,111,165,.34) 40%, transparent 72%),
            linear-gradient(180deg,#04051a 0%,#0b0c34 32%,#26164c 60%,#5d2062 83%,#a63a6c 100%);"></div>
          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;">
            <defs>
              <linearGradient id="kimiTail" gradientUnits="userSpaceOnUse" x1="430" y1="250" x2="1300" y2="40">
                <stop offset="0" stop-color="#fff" stop-opacity="1"/>
                <stop offset="0.25" stop-color="#ffd9a8" stop-opacity="0.85"/>
                <stop offset="0.65" stop-color="#ff8fbd" stop-opacity="0.32"/>
                <stop offset="1" stop-color="#ff6fa5" stop-opacity="0"/>
              </linearGradient>
              <radialGradient id="kimiHead"><stop offset="0" stop-color="#fff"/><stop offset="0.3" stop-color="#ffe3bd" stop-opacity="0.85"/><stop offset="1" stop-color="#ff9ec7" stop-opacity="0"/></radialGradient>
              <filter id="kimiBlur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7"/></filter>
            </defs>
            ${Array.from({length: 90}, (_, i) => {
              const x = (i * 211.7) % 1440, y = ((i * 97.3) % 560) + (i % 5) * 6, r = 0.6 + (i % 4) * 0.45;
              return `<circle class="${i % 6 === 0 ? 'kimi-star-t' : ''}" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(2)}" fill="#fff" fill-opacity="${(0.35 + (i % 5) * 0.14).toFixed(2)}" ${i % 6 === 0 ? `style="animation-delay:${(i % 7) * 0.6}s"` : ''}/>`;
            }).join('')}
            <g id="kimiComet">
              <g filter="url(#kimiBlur)" opacity="0.9">
                <path d="M430,250 L1290,28 L1320,74 Z" fill="url(#kimiTail)"/>
                <path d="M430,250 L1230,150 L1290,190 Z" fill="url(#kimiTail)" opacity="0.7"/>
              </g>
              <path d="M430,250 L1290,28 L1312,64 Z" fill="url(#kimiTail)" opacity="0.8"/>
              <path d="M430,250 L1220,148 L1262,176 Z" fill="url(#kimiTail)" opacity="0.6"/>
              <circle cx="430" cy="250" r="64" fill="url(#kimiHead)"/>
              <circle cx="430" cy="250" r="6" fill="#fff"/>
            </g>
            <path d="M0,640 Q360,590 720,628 T1440,600 L1440,900 L0,900 Z" fill="#1b0f3b" fill-opacity="0.55"/>
            <g fill="#05030f" fill-opacity="0.94">
              ${Array.from({length: 48}, (_, i) => {
                const h = 60 + ((i * 53) % 7) * 26 + (i % 11 === 0 ? 90 : 0), x = i * 30;
                return `<rect x="${x}" y="${900 - h}" width="${24 + (i % 3) * 4}" height="${h}"/>`;
              }).join('')}
            </g>
            <g fill="#ffc977">
              ${Array.from({length: 120}, (_, i) => {
                const col = (i * 7) % 48, row = (i * 5) % 5;
                const h = 60 + ((col * 53) % 7) * 26 + (col % 11 === 0 ? 90 : 0);
                if (row * 18 + 22 > h - 8) return '';
                return `<rect x="${col * 30 + 5 + (i % 2) * 9}" y="${900 - h + 10 + row * 18}" width="4" height="6" fill-opacity="${(0.35 + (i % 4) * 0.18).toFixed(2)}"/>`;
              }).join('')}
            </g>
          </svg>
          <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(4,5,26,.38),rgba(4,5,26,.12) 60%,rgba(4,5,26,.30));"></div>
        `;
      } else if (activeKey === 'kintsugi' || themeKey === 'kintsugi') {
        stage.innerHTML = `
          <style>
            @keyframes kgDraw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
            .kg-vein { stroke-dasharray: 1; animation: kgDraw 3.4s cubic-bezier(.45,.05,.2,1) both; }
            @media (prefers-reduced-motion: reduce) { .kg-vein { animation: none; stroke-dasharray: none; } }
          </style>
          <div style="position:absolute;inset:0;background:
            radial-gradient(ellipse 70% 55% at 72% 30%, rgba(212,169,55,.17), transparent 65%),
            radial-gradient(ellipse 90% 60% at 18% 92%, rgba(120,60,15,.20), transparent 70%),
            linear-gradient(180deg,#0c0b09 0%,#090807 60%,#040302 100%);"></div>
          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;">
            <defs>
              <linearGradient id="kgGold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stop-color="#f6e7b0"/><stop offset="0.5" stop-color="#d4a937"/><stop offset="1" stop-color="#8a6516"/>
              </linearGradient>
              <filter id="kgBrush" x="-25%" y="-25%" width="150%" height="150%">
                <feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="3" seed="7" result="n"/>
                <feDisplacementMap in="SourceGraphic" in2="n" scale="18"/>
              </filter>
              <filter id="kgGlow" x="-10%" y="-10%" width="120%" height="120%">
                <feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
              </filter>
              <linearGradient id="kgMist" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#fff" stop-opacity="0.07"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
              </linearGradient>
            </defs>
            <path d="M1030,128 A205,205 0 1 1 836,262" fill="none" stroke="url(#kgGold)" stroke-width="24" stroke-linecap="round" opacity="0.42" filter="url(#kgBrush)"/>
            <path d="M0,640 L140,560 L230,610 L380,470 L520,600 L640,520 L760,610 L900,500 L1040,600 L1180,510 L1320,590 L1440,540 L1440,900 L0,900 Z" fill="url(#kgMist)"/>
            <path d="M0,730 L180,650 L300,700 L470,610 L620,700 L800,630 L960,710 L1120,640 L1280,706 L1440,650 L1440,900 L0,900 Z" fill="#fff" fill-opacity="0.035"/>
            <path d="M0,820 L220,770 L420,810 L640,760 L880,812 L1100,770 L1440,818 L1440,900 L0,900 Z" fill="#000" fill-opacity="0.55"/>
            <g fill="none" stroke="url(#kgGold)" stroke-linecap="round" stroke-linejoin="round" filter="url(#kgGlow)">
              <path class="kg-vein" pathLength="1" stroke-width="2.4" d="M-20,610 L140,575 L205,620 L330,560 L410,590 L520,520 L640,548 L700,480"/>
              <path class="kg-vein" pathLength="1" stroke-width="1.5" style="animation-delay:.9s" d="M330,560 L352,640 L300,712 L318,790"/>
              <path class="kg-vein" pathLength="1" stroke-width="1.5" style="animation-delay:1.3s" d="M520,520 L560,450 L545,380 L590,310"/>
              <path class="kg-vein" pathLength="1" stroke-width="2.2" style="animation-delay:.4s" d="M1460,150 L1340,196 L1292,150 L1190,232 L1150,292 L1060,300"/>
              <path class="kg-vein" pathLength="1" stroke-width="1.3" style="animation-delay:1.6s" d="M1190,232 L1232,330 L1200,410"/>
            </g>
            <g fill="#e6c46a">
              ${Array.from({length: 36}, (_, i) => `<circle cx="${((i * 389) % 1440).toFixed(0)}" cy="${((i * 151) % 880).toFixed(0)}" r="${(0.7 + (i % 3) * 0.6).toFixed(1)}" fill-opacity="${(0.12 + (i % 5) * 0.07).toFixed(2)}"/>`).join('')}
            </g>
          </svg>
        `;
      } else if (['sakura_night', 'spring', 'autumn', 'ukiyoe', 'emerald'].includes(activeKey) || ['sakura_night', 'spring', 'autumn', 'emerald'].includes(themeKey)) {
        stage.innerHTML = `
          <!-- Японский ночной пейзаж: большая светящаяся луна в дымке, далёкие горные хребты и ворота Тории -->
          <div style="position:absolute;inset:0;background:
            radial-gradient(ellipse 75% 50% at 75% 18%, var(--season-glow), transparent 68%),
            radial-gradient(ellipse 80% 45% at 25% 88%, var(--season-secondary), transparent 70%);"></div>
          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;opacity:0.38;">
            <circle cx="1080" cy="220" r="145" fill="var(--brand-400)" fill-opacity="0.22"/>
            <circle cx="1080" cy="220" r="105" fill="var(--brand-300)" fill-opacity="0.25"/>
            <path d="M0,780 Q320,640 680,740 T1440,680 L1440,900 L0,900 Z" fill="var(--season-surface)" fill-opacity="0.55"/>
            <path d="M0,830 Q480,710 920,790 T1440,750 L1440,900 L0,900 Z" fill="var(--season-bg)" fill-opacity="0.75"/>
          </svg>
        `;
      } else {
        // Мягкое шёлковое северное сияние и созвездия под остальные темы (Неон, Океан, Закат, Хоккайдо, Кот, Токио Голд)
        stage.innerHTML = `
          <div style="position:absolute;inset:0;background:
            radial-gradient(ellipse 75% 50% at 50% -8%, var(--season-glow), transparent 70%),
            radial-gradient(ellipse 65% 45% at 85% 92%, var(--season-secondary), transparent 68%);"></div>
          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;opacity:0.36;">
            <path d="M-100,280 C340,120 760,440 1540,190" fill="none" stroke="var(--brand-400)" stroke-width="48" stroke-linecap="round" style="filter:blur(26px);opacity:0.35;"/>
            <path d="M-80,680 C420,520 880,800 1520,560" fill="none" stroke="var(--brand-500)" stroke-width="38" stroke-linecap="round" style="filter:blur(24px);opacity:0.28;"/>
          </svg>
        `;
      }
    }

    function _renderV10Backdrop(themeKey, morphKey) {
      const stage = document.getElementById('animeUniverseBgLayer');
      const activeKey = (morphKey && morphKey !== 'spatial') ? morphKey : themeKey;

      if (stage && activeKey === 'frieren_moon') {
        stage.style.filter = 'blur(0.5px) saturate(1.22)';
        stage.innerHTML = `
          <!-- Астральный космос Высшей Магии Фрирен: столкновение Небесной Лазури (Золтраак), Золотой Маны Эльфов и Фиолетовой Звёздной Бездны -->
          <div style="position:absolute;inset:0;background:
            radial-gradient(circle at 24% 40%, rgba(56,189,248,0.46) 0%, rgba(2,132,199,0.20) 34%, transparent 64%),
            radial-gradient(circle at 76% 40%, rgba(250,204,21,0.38) 0%, rgba(168,85,247,0.24) 35%, transparent 64%),
            radial-gradient(circle at 50% 42%, rgba(125,211,252,0.52) 0%, rgba(59,130,246,0.26) 40%, transparent 72%),
            linear-gradient(180deg, #02050e 0%, #071128 48%, #0b0c24 80%, #030611 100%);"></div>

          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;opacity:0.95;">
            <defs>
              <!-- Ядро печати Золтраак -->
              <radialGradient id="zoltraakCoreOrb" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stop-color="#ffffff" stop-opacity="1"/>
                <stop offset="28%" stop-color="#e0f2fe" stop-opacity="0.95"/>
                <stop offset="56%" stop-color="#38bdf8" stop-opacity="0.78"/>
                <stop offset="82%" stop-color="#6366f1" stop-opacity="0.32"/>
                <stop offset="100%" stop-color="#0284c7" stop-opacity="0"/>
              </radialGradient>

              <!-- Сфера Золотой Маны Тысячелетней Эльфийки -->
              <radialGradient id="elvenGoldMana" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stop-color="#fef9c3" stop-opacity="0.95"/>
                <stop offset="35%" stop-color="#facc15" stop-opacity="0.72"/>
                <stop offset="72%" stop-color="#ca8a04" stop-opacity="0.24"/>
                <stop offset="100%" stop-color="#ca8a04" stop-opacity="0"/>
              </radialGradient>

              <!-- Сфера Астрального Космоса (Judradjim / Vollzanbel) -->
              <radialGradient id="arcaneVioletMana" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stop-color="#f3e8ff" stop-opacity="0.95"/>
                <stop offset="35%" stop-color="#c084fc" stop-opacity="0.75"/>
                <stop offset="72%" stop-color="#7e22ce" stop-opacity="0.26"/>
                <stop offset="100%" stop-color="#581c87" stop-opacity="0"/>
              </radialGradient>

              <!-- Градиент луча Золтраак во весь экран -->
              <linearGradient id="zoltraakHyperBeam" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="#38bdf8" stop-opacity="0"/>
                <stop offset="20%" stop-color="#38bdf8" stop-opacity="0.85"/>
                <stop offset="50%" stop-color="#ffffff" stop-opacity="1"/>
                <stop offset="80%" stop-color="#fde047" stop-opacity="0.85"/>
                <stop offset="100%" stop-color="#c084fc" stop-opacity="0"/>
              </linearGradient>
            </defs>

            <!-- Фоновые кандзи Высшей Магии: 葬送 (Провожающая), 極致 (Вершина Магии), 魔導 (Магия) -->
            <text x="195" y="235" fill="#38bdf8" fill-opacity="0.13" font-family="serif" font-weight="900" font-size="115">葬送</text>
            <text x="1055" y="235" fill="#fde047" fill-opacity="0.13" font-family="serif" font-weight="900" font-size="115">極致</text>
            <text x="660" y="820" fill="#bae6fd" fill-opacity="0.10" font-family="serif" font-weight="900" font-size="145">魔導</text>

            <!-- Левая мана-сфера Золотого Благословения (движется навстречу центру как у Годзё) -->
            <g style="animation:jjkOrbCollideLeft 7.5s ease-in-out infinite;">
              <circle cx="350" cy="390" r="150" fill="url(#elvenGoldMana)"/>
              <circle cx="350" cy="390" r="118" fill="none" stroke="#fde047" stroke-width="1.8" stroke-dasharray="10 8" opacity="0.7"/>
              <polygon points="350,275 450,448 250,448" fill="none" stroke="#fef08a" stroke-width="1.3" opacity="0.5"/>
              <polygon points="350,505 450,332 250,332" fill="none" stroke="#fef08a" stroke-width="1.3" opacity="0.5"/>
            </g>

            <!-- Правая мана-сфера Астрального Разряда -->
            <g style="animation:jjkOrbCollideRight 7.5s ease-in-out infinite;">
              <circle cx="1090" cy="390" r="150" fill="url(#arcaneVioletMana)"/>
              <circle cx="1090" cy="390" r="118" fill="none" stroke="#d8b4fe" stroke-width="1.8" stroke-dasharray="10 8" opacity="0.7"/>
              <polygon points="1090,275 1190,448 990,448" fill="none" stroke="#e9d5ff" stroke-width="1.3" opacity="0.5"/>
              <polygon points="1090,505 1190,332 990,332" fill="none" stroke="#e9d5ff" stroke-width="1.3" opacity="0.5"/>
            </g>

            <!-- ГИГАНТСКАЯ ЦЕНТРАЛЬНАЯ МНОГОСЛОЙНАЯ ПЕЧАТЬ ЗОЛТРААК (6 ВРАЩАЮЩИХСЯ КОЛЕЦ И ГЕКСАГРАММ) -->
            <g transform="translate(720, 390)">
              <!-- Световой ореол ядра Золтраак -->
              <circle cx="0" cy="0" r="265" fill="url(#zoltraakCoreOrb)" style="animation:floatSlowPulse 5.5s ease-in-out infinite;"/>

              <!-- Внешнее кольцо 1 (вращение по часовой стрелке): двойной рунический обод -->
              <g style="animation:zoltraakSpinCW 36s linear infinite;">
                <circle cx="0" cy="0" r="295" fill="none" stroke="#38bdf8" stroke-width="2.2" opacity="0.78"/>
                <circle cx="0" cy="0" r="278" fill="none" stroke="#bae6fd" stroke-width="1.4" stroke-dasharray="18 10 4 10" opacity="0.75"/>
                <!-- 8 малых спутниковых печатей по периметру (как у каста Золтраак Фрирен) -->
                <circle cx="0" cy="-286" r="14" fill="#040b1c" stroke="#7dd3fc" stroke-width="2"/>
                <circle cx="0" cy="286" r="14" fill="#040b1c" stroke="#7dd3fc" stroke-width="2"/>
                <circle cx="-286" cy="0" r="14" fill="#040b1c" stroke="#7dd3fc" stroke-width="2"/>
                <circle cx="286" cy="0" r="14" fill="#040b1c" stroke="#7dd3fc" stroke-width="2"/>
                <circle cx="202" cy="-202" r="11" fill="#040b1c" stroke="#fde047" stroke-width="2"/>
                <circle cx="-202" cy="-202" r="11" fill="#040b1c" stroke="#fde047" stroke-width="2"/>
                <circle cx="202" cy="202" r="11" fill="#040b1c" stroke="#fde047" stroke-width="2"/>
                <circle cx="-202" cy="202" r="11" fill="#040b1c" stroke="#fde047" stroke-width="2"/>
              </g>

              <!-- Среднее кольцо 2 (вращение против часовой стрелки): священная двенадцатиконечная звезда-гексаграмма -->
              <g style="animation:zoltraakSpinCCW 26s linear infinite;">
                <circle cx="0" cy="0" r="225" fill="none" stroke="#fde047" stroke-width="1.8" stroke-dasharray="32 12" opacity="0.82"/>
                <polygon points="0,-222 192,111 -192,111" fill="none" stroke="#7dd3fc" stroke-width="2.2" opacity="0.85"/>
                <polygon points="0,222 192,-111 -192,-111" fill="none" stroke="#7dd3fc" stroke-width="2.2" opacity="0.85"/>
                <rect x="-156" y="-156" width="312" height="312" fill="none" stroke="#fde047" stroke-width="1.5" opacity="0.62"/>
                <rect x="-156" y="-156" width="312" height="312" fill="none" stroke="#c084fc" stroke-width="1.5" transform="rotate(45)" opacity="0.62"/>
              </g>

              <!-- Внутреннее кольцо 3 (быстрое вращение по часовой): геометрический магический затвор -->
              <g style="animation:zoltraakSpinCW 16s linear infinite;">
                <circle cx="0" cy="0" r="135" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-dasharray="14 8" opacity="0.9"/>
                <circle cx="0" cy="0" r="105" fill="none" stroke="#38bdf8" stroke-width="1.8" opacity="0.85"/>
                <polygon points="0,-105 91,52 -91,52" fill="none" stroke="#fde047" stroke-width="2" opacity="0.9"/>
                <polygon points="0,105 91,-52 -91,-52" fill="none" stroke="#fde047" stroke-width="2" opacity="0.9"/>
              </g>

              <!-- Ослепительное центральное ядро каста Золтраак + посох Фрирен (золотой полумесяц с багровым кристаллом) -->
              <circle cx="0" cy="0" r="46" fill="#ffffff" fill-opacity="0.95" style="filter:blur(4px);"/>
              <path d="M-26,-10 A30,30 0 1,0 26,-10 A22,24 0 1,1 -26,-10 Z" fill="#fde047" stroke="#ffffff" stroke-width="1.5"/>
              <circle cx="0" cy="-6" r="9" fill="#e11d48" stroke="#fecdd3" stroke-width="1.8"/>
            </g>

            <!-- Пронзающие экран наклонные лучи гипер-каста Золтраак и наклонные орбиты маны -->
            <g style="animation:zoltraakBeamPulse 4.5s ease-in-out infinite;">
              <ellipse cx="720" cy="390" rx="540" ry="115" fill="none" stroke="url(#zoltraakHyperBeam)" stroke-width="3" transform="rotate(-17 720 390)" opacity="0.85"/>
              <ellipse cx="720" cy="390" rx="590" ry="155" fill="none" stroke="url(#zoltraakHyperBeam)" stroke-width="1.8" stroke-dasharray="24 12" transform="rotate(15 720 390)" opacity="0.68"/>
              <line x1="60" y1="610" x2="1380" y2="170" stroke="url(#zoltraakHyperBeam)" stroke-width="4.5" stroke-linecap="round" opacity="0.82"/>
              <line x1="120" y1="180" x2="1320" y2="600" stroke="url(#zoltraakHyperBeam)" stroke-width="2.5" stroke-dasharray="18 14" stroke-linecap="round" opacity="0.65"/>
            </g>

            <!-- Дуги бело-голубых и золотых молний вокруг разряда Золтраак -->
            <polyline points="520,245 585,305 565,335 635,375" fill="none" stroke="#bae6fd" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
            <polyline points="920,520 855,455 875,425 810,395" fill="none" stroke="#fde047" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
            <polyline points="745,155 715,235 745,255 725,315" fill="none" stroke="#e0f2fe" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>

            <!-- Светящиеся магические бабочки и лепестки цветов Синей Луны внизу -->
            <g fill="#7dd3fc" opacity="0.88">
              <circle cx="260" cy="680" r="4.5" style="animation:fireflyFloat 6s ease-in-out infinite;"/>
              <circle cx="480" cy="720" r="5.5" fill="#fde047" style="animation:fireflyFloat 7.2s ease-in-out infinite 1s;"/>
              <circle cx="720" cy="740" r="5" style="animation:fireflyFloat 5.6s ease-in-out infinite 0.5s;"/>
              <circle cx="960" cy="710" r="5.5" fill="#fde047" style="animation:fireflyFloat 6.8s ease-in-out infinite 1.5s;"/>
              <circle cx="1180" cy="675" r="4.5" style="animation:fireflyFloat 6.2s ease-in-out infinite 0.8s;"/>
            </g>
          </svg>
        `;
        return;
      }

      if (stage && activeKey === 'violet_letter') {
        stage.style.filter = 'blur(1px) saturate(1.12)';
        stage.innerHTML = `
          <div style="position:absolute;inset:0;background:
            radial-gradient(ellipse 90% 55% at 50% 88%, rgba(251,191,36,0.34) 0%, rgba(244,114,182,0.28) 45%, transparent 78%),
            linear-gradient(180deg, #12080f 0%, #261220 48%, #471d32 78%, #210e18 100%);"></div>

          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;opacity:0.9;">
            <!-- Золотая винтажная филигранная рамка и роза ветров в стиле Вайолет Эвергарден -->
            <circle cx="720" cy="450" r="340" fill="none" stroke="#fbbf24" stroke-width="1" stroke-dasharray="6 10" opacity="0.32"/>
            <circle cx="720" cy="450" r="355" fill="none" stroke="#f472b6" stroke-width="0.8" opacity="0.25"/>

            <!-- Парящие в тёплом закатном воздухе конверты с красной сургучной печатью -->
            <g transform="translate(220, 260) rotate(-14)" style="animation:featherDrift 8s ease-in-out infinite;">
              <rect x="0" y="0" width="68" height="44" rx="4" fill="#fef3c7" fill-opacity="0.82" stroke="#d97706" stroke-width="1.5"/>
              <polyline points="2,2 34,26 66,2" fill="none" stroke="#b45309" stroke-width="1.5"/>
              <circle cx="34" cy="24" r="6" fill="#be123c"/>
            </g>

            <g transform="translate(1120, 310) rotate(11) scale(0.9)" style="animation:featherDrift 9.5s ease-in-out infinite 1.5s;">
              <rect x="0" y="0" width="68" height="44" rx="4" fill="#fef3c7" fill-opacity="0.82" stroke="#d97706" stroke-width="1.5"/>
              <polyline points="2,2 34,26 66,2" fill="none" stroke="#b45309" stroke-width="1.5"/>
              <circle cx="34" cy="24" r="6" fill="#be123c"/>
            </g>

            <g transform="translate(880, 620) rotate(-8) scale(0.78)" style="animation:featherDrift 7.5s ease-in-out infinite 0.7s;">
              <rect x="0" y="0" width="68" height="44" rx="4" fill="#fef3c7" fill-opacity="0.75" stroke="#d97706" stroke-width="1.5"/>
              <polyline points="2,2 34,26 66,2" fill="none" stroke="#b45309" stroke-width="1.5"/>
              <circle cx="34" cy="24" r="6" fill="#be123c"/>
            </g>
          </svg>
        `;
        return;
      }

      if (stage && activeKey === 'kamakura_train') {
        stage.style.filter = 'blur(1px) saturate(1.14)';
        stage.innerHTML = `
          <div style="position:absolute;inset:0;background:
            radial-gradient(circle at 72% 62%, rgba(251,146,60,0.48) 0%, rgba(244,63,94,0.26) 38%, transparent 68%),
            linear-gradient(180deg, #071422 0%, #102a3f 42%, #293242 66%, #0b1b26 100%);"></div>

          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;opacity:0.92;">
            <!-- Огромное тёплое закатное солнце над океаном Камакуры -->
            <circle cx="1040" cy="540" r="140" fill="#fb923c" fill-opacity="0.78"/>
            <circle cx="1040" cy="540" r="210" fill="#f97316" fill-opacity="0.22" style="filter:blur(20px);"/>

            <!-- Бирюзовая гладь океана с солнечной дорожкой -->
            <rect x="0" y="590" width="1440" height="310" fill="#082032" fill-opacity="0.85"/>
            <ellipse cx="1040" cy="635" rx="160" ry="10" fill="#fde047" fill-opacity="0.55"/>
            <ellipse cx="1040" cy="675" rx="120" ry="8" fill="#fb923c" fill-opacity="0.45"/>
            <ellipse cx="1040" cy="715" rx="85" ry="6" fill="#fb923c" fill-opacity="0.35"/>

            <!-- Уютная ретро-электричка Энодэн с тёплыми жёлтыми окнами, идущая вдоль берега -->
            <line x1="0" y1="775" x2="1440" y2="775" stroke="#334155" stroke-width="6"/>
            <g transform="translate(180, 695)">
              <rect x="0" y="0" width="380" height="74" rx="14" fill="#115e59" stroke="#fef08a" stroke-width="2"/>
              <rect x="0" y="38" width="380" height="8" fill="#fef3c7"/>
              <!-- Тёплые светящиеся окна вагона -->
              <rect x="24" y="12" width="46" height="22" rx="4" fill="#fef08a"/>
              <rect x="84" y="12" width="46" height="22" rx="4" fill="#fef08a"/>
              <rect x="144" y="12" width="46" height="22" rx="4" fill="#fef08a"/>
              <rect x="204" y="12" width="46" height="22" rx="4" fill="#fef08a"/>
              <rect x="264" y="12" width="46" height="22" rx="4" fill="#fef08a"/>
              <rect x="324" y="12" width="34" height="22" rx="4" fill="#fde047"/>
            </g>
          </svg>
        `;
        return;
      }

      if (stage && activeKey === 'snowy_onsen') {
        stage.style.filter = 'blur(1px) saturate(1.12)';
        stage.innerHTML = `
          <div style="position:absolute;inset:0;background:
            radial-gradient(ellipse 85% 45% at 50% 95%, rgba(251,191,36,0.34) 0%, rgba(56,189,248,0.22) 52%, transparent 78%),
            linear-gradient(180deg, #060b16 0%, #0e1a32 52%, #162847 82%, #0c1526 100%);"></div>

          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;opacity:0.9;">
            <!-- Заснеженные ветви сосны и тёплые деревянные фонари ротэнбуро (открытого онсэна) -->
            <ellipse cx="720" cy="830" rx="580" ry="70" fill="#0ea5e9" fill-opacity="0.22"/>
            <!-- Клубы тёплого пара над горячей водой источника -->
            <ellipse cx="480" cy="760" rx="190" ry="45" fill="#fef3c7" fill-opacity="0.16" style="filter:blur(18px);animation:floatSlowPulse 7s ease-in-out infinite;"/>
            <ellipse cx="860" cy="745" rx="220" ry="52" fill="#fde68a" fill-opacity="0.18" style="filter:blur(20px);animation:floatSlowPulse 8.5s ease-in-out infinite 1.5s;"/>

            <!-- Тёплые каменные фонари Торо у воды -->
            <g transform="translate(230, 650)">
              <circle cx="0" cy="30" r="65" fill="#fbbf24" fill-opacity="0.32" style="filter:blur(12px);"/>
              <polygon points="-28,12 28,12 18,-6 -18,-6" fill="#334155"/>
              <rect x="-14" y="12" width="28" height="32" rx="3" fill="#fef08a"/>
              <rect x="-18" y="44" width="36" height="50" fill="#1e293b"/>
            </g>
            <g transform="translate(1190, 640)">
              <circle cx="0" cy="30" r="65" fill="#fbbf24" fill-opacity="0.32" style="filter:blur(12px);"/>
              <polygon points="-28,12 28,12 18,-6 -18,-6" fill="#334155"/>
              <rect x="-14" y="12" width="28" height="32" rx="3" fill="#fef08a"/>
              <rect x="-18" y="44" width="36" height="50" fill="#1e293b"/>
            </g>
          </svg>
        `;
        return;
      }

      return false;
    }

    function _renderV13Backdrop(themeKey, morphKey) {
      const stage = document.getElementById('animeUniverseBgLayer');
      const activeKey = (morphKey && morphKey !== 'spatial') ? morphKey : themeKey;

      if (stage && activeKey === 'solo_monarch') {
        stage.style.filter = 'blur(0.5px) saturate(1.25)';
        stage.innerHTML = `
          <!-- Бездна Теневого Монарха Сон Джин-Ву: столкновение Фиолетовой Некромантии и Лазурного Окна Системы -->
          <div style="position:absolute;inset:0;background:
            radial-gradient(circle at 50% 42%, rgba(168,85,247,0.52) 0%, rgba(109,40,217,0.28) 38%, transparent 70%),
            radial-gradient(circle at 22% 38%, rgba(56,189,248,0.40) 0%, transparent 58%),
            radial-gradient(circle at 78% 38%, rgba(192,132,252,0.40) 0%, transparent 58%),
            linear-gradient(180deg, #030108 0%, #090418 50%, #04010c 100%);"></div>

          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;opacity:0.95;">
            <defs>
              <radialGradient id="monarchAbyssCore" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stop-color="#04010a" stop-opacity="0.98"/>
                <stop offset="48%" stop-color="#090318" stop-opacity="0.95"/>
                <stop offset="62%" stop-color="#e9d5ff" stop-opacity="0.95"/>
                <stop offset="74%" stop-color="#a855f7" stop-opacity="0.82"/>
                <stop offset="100%" stop-color="#581c87" stop-opacity="0"/>
              </radialGradient>
              <linearGradient id="systemManaSlash" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="#38bdf8" stop-opacity="0"/>
                <stop offset="25%" stop-color="#38bdf8" stop-opacity="0.9"/>
                <stop offset="50%" stop-color="#ffffff" stop-opacity="1"/>
                <stop offset="75%" stop-color="#a855f7" stop-opacity="0.9"/>
                <stop offset="100%" stop-color="#a855f7" stop-opacity="0"/>
              </linearGradient>
            </defs>

            <!-- Фоновые кандзи «Восстань» (起きろ) и «Монарх Теней» (影の君主) -->
            <text x="175" y="230" fill="#a855f7" fill-opacity="0.14" font-family="serif" font-weight="900" font-size="110">影の君主</text>
            <text x="1040" y="230" fill="#38bdf8" fill-opacity="0.14" font-family="monospace" font-weight="900" font-size="95">[ARISE]</text>

            <!-- Вращающийся круг призыва армии Теневого Монарха -->
            <g transform="translate(720, 395)">
              <circle cx="0" cy="0" r="245" fill="url(#monarchAbyssCore)" style="animation:floatSlowPulse 5.5s ease-in-out infinite;"/>
              <g style="animation:zoltraakSpinCW 32s linear infinite;">
                <circle cx="0" cy="0" r="285" fill="none" stroke="#a855f7" stroke-width="2.5" stroke-dasharray="22 10 6 10" opacity="0.85"/>
                <polygon points="0,-275 238,137 -238,137" fill="none" stroke="#38bdf8" stroke-width="2" opacity="0.78"/>
                <polygon points="0,275 238,-137 -238,-137" fill="none" stroke="#c084fc" stroke-width="2" opacity="0.78"/>
              </g>
              <g style="animation:zoltraakSpinCCW 20s linear infinite;">
                <circle cx="0" cy="0" r="190" fill="none" stroke="#38bdf8" stroke-width="2" stroke-dasharray="16 8" opacity="0.85"/>
                <rect x="-134" y="-134" width="268" height="268" fill="none" stroke="#e9d5ff" stroke-width="1.6" opacity="0.65"/>
                <rect x="-134" y="-134" width="268" height="268" fill="none" stroke="#a855f7" stroke-width="1.6" transform="rotate(45)" opacity="0.65"/>
              </g>
              <!-- Сияющие лазурные глаза Монарха в центре Бездны -->
              <path d="M-55,-8 Q-28,-24 -8,-4 Q-32,6 -55,-8 Z" fill="#38bdf8" filter="drop-shadow(0 0 12px #38bdf8)"/>
              <path d="M55,-8 Q28,-24 8,-4 Q32,6 55,-8 Z" fill="#a855f7" filter="drop-shadow(0 0 12px #a855f7)"/>
            </g>

            <!-- Диагональные рассечения кинжалами Камиша -->
            <line x1="90" y1="620" x2="1350" y2="170" stroke="url(#systemManaSlash)" stroke-width="4" opacity="0.85"/>
            <line x1="150" y1="190" x2="1290" y2="600" stroke="url(#systemManaSlash)" stroke-width="2.5" stroke-dasharray="20 12" opacity="0.7"/>
          </svg>
        `;
        return true;
      }

      if (stage && activeKey === 'demon_infinity') {
        stage.style.filter = 'blur(0.5px) saturate(1.22)';
        stage.innerHTML = `
          <!-- Замок Бесконечности и Огненное Кольцо Дыхания Солнца (Хиноками Кагура) -->
          <div style="position:absolute;inset:0;background:
            radial-gradient(circle at 50% 42%, rgba(249,115,22,0.50) 0%, rgba(225,29,72,0.28) 40%, transparent 72%),
            linear-gradient(180deg, #0d0302 0%, #1f0805 50%, #0b0202 100%);"></div>

          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;opacity:0.94;">
            <defs>
              <radialGradient id="hinokamiSunRing" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stop-color="#140402" stop-opacity="0.92"/>
                <stop offset="52%" stop-color="#450a0a" stop-opacity="0.85"/>
                <stop offset="68%" stop-color="#fde047" stop-opacity="0.98"/>
                <stop offset="80%" stop-color="#f97316" stop-opacity="0.88"/>
                <stop offset="92%" stop-color="#e11d48" stop-opacity="0.45"/>
                <stop offset="100%" stop-color="#9f1239" stop-opacity="0"/>
              </radialGradient>
            </defs>

            <!-- Перспективные золотые линии сёдзи Замка Бесконечности -->
            <g stroke="#fb923c" stroke-opacity="0.22" stroke-width="1.2">
              <line x1="0" y1="0" x2="720" y2="395"/><line x1="1440" y1="0" x2="720" y2="395"/>
              <line x1="0" y1="900" x2="720" y2="395"/><line x1="1440" y1="900" x2="720" y2="395"/>
              <rect x="260" y="135" width="920" height="520" fill="none"/>
              <rect x="420" y="215" width="600" height="360" fill="none"/>
            </g>

            <text x="190" y="235" fill="#fb923c" fill-opacity="0.15" font-family="serif" font-weight="900" font-size="115">ヒノカミ</text>
            <text x="1040" y="235" fill="#fde047" fill-opacity="0.15" font-family="serif" font-weight="900" font-size="115">神楽</text>

            <!-- Вращающееся огненное кольцо Дыхания Солнца Тандзиро -->
            <g transform="translate(720, 395)">
              <circle cx="0" cy="0" r="255" fill="url(#hinokamiSunRing)" style="animation:floatSlowPulse 5s ease-in-out infinite;"/>
              <g style="animation:zoltraakSpinCW 24s linear infinite;">
                <circle cx="0" cy="0" r="235" fill="none" stroke="#fde047" stroke-width="3" stroke-dasharray="36 14 10 14" opacity="0.92"/>
                <circle cx="0" cy="0" r="195" fill="none" stroke="#f97316" stroke-width="2.2" stroke-dasharray="20 12" opacity="0.85"/>
                <!-- Лучи серёжек Ханафуда (Восходящее солнце) -->
                <line x1="0" y1="-235" x2="0" y2="-135" stroke="#fde047" stroke-width="2.5"/>
                <line x1="0" y1="235" x2="0" y2="135" stroke="#fde047" stroke-width="2.5"/>
                <line x1="-235" y1="0" x2="-135" y2="0" stroke="#fde047" stroke-width="2.5"/>
                <line x1="235" y1="0" x2="135" y2="0" stroke="#fde047" stroke-width="2.5"/>
                <line x1="-166" y1="-166" x2="-95" y2="-95" stroke="#fb923c" stroke-width="2.2"/>
                <line x1="166" y1="-166" x2="95" y2="-95" stroke="#fb923c" stroke-width="2.2"/>
                <line x1="-166" y1="166" x2="-95" y2="95" stroke="#fb923c" stroke-width="2.2"/>
                <line x1="166" y1="166" x2="95" y2="95" stroke="#fb923c" stroke-width="2.2"/>
              </g>
            </g>
          </svg>
        `;
        return true;
      }

      if (stage && activeKey === 'apothecary_palace') {
        stage.style.filter = 'blur(0.5px) saturate(1.18)';
        stage.innerHTML = `
          <!-- Нефритовый Внутренний Дворец Маомао: изумрудный шёлк, золотая мандала и алые лепестки пионов -->
          <div style="position:absolute;inset:0;background:
            radial-gradient(circle at 50% 40%, rgba(16,185,129,0.42) 0%, rgba(251,191,36,0.22) 42%, transparent 72%),
            radial-gradient(circle at 80% 25%, rgba(244,63,94,0.28) 0%, transparent 55%),
            linear-gradient(180deg, #030d0a 0%, #072018 52%, #04110d 100%);"></div>

          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;opacity:0.92;">
            <g transform="translate(720, 395)">
              <g style="animation:zoltraakSpinCW 42s linear infinite;">
                <circle cx="0" cy="0" r="270" fill="none" stroke="#fbbf24" stroke-width="2" stroke-dasharray="14 8" opacity="0.72"/>
                <circle cx="0" cy="0" r="245" fill="none" stroke="#34d399" stroke-width="1.6" opacity="0.65"/>
                <rect x="-172" y="-172" width="344" height="344" rx="24" fill="none" stroke="#fbbf24" stroke-width="1.6" opacity="0.55"/>
                <rect x="-172" y="-172" width="344" height="344" rx="24" fill="none" stroke="#34d399" stroke-width="1.6" transform="rotate(45)" opacity="0.55"/>
              </g>
              <circle cx="0" cy="0" r="78" fill="#064e3b" fill-opacity="0.65" stroke="#fbbf24" stroke-width="2.2"/>
              <text x="0" y="18" text-anchor="middle" fill="#fde68a" font-family="serif" font-weight="900" font-size="54">薬</text>
            </g>
          </svg>
        `;
        return true;
      }

      if (stage && activeKey === 'bleach_bankai') {
        stage.style.filter = 'blur(0.5px) saturate(1.22)';
        stage.innerHTML = `
          <!-- Банкай Сэнбонзакура Кагэёси: ряды гигантских клинков света и вихрь из тысячи лепестков сакуры -->
          <div style="position:absolute;inset:0;background:
            radial-gradient(circle at 50% 42%, rgba(236,72,153,0.48) 0%, rgba(168,85,247,0.28) 42%, transparent 72%),
            linear-gradient(180deg, #07020b 0%, #160621 52%, #08020d 100%);"></div>

          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;opacity:0.94;">
            <text x="180" y="235" fill="#f472b6" fill-opacity="0.15" font-family="serif" font-weight="900" font-size="120">卍解</text>
            <text x="980" y="235" fill="#fbcfe8" fill-opacity="0.15" font-family="serif" font-weight="900" font-size="110">千本桜</text>

            <!-- Перспективные колонны сияющих клинков Сэнбонзакуры слева и справа -->
            <g fill="#fbcfe8" fill-opacity="0.28" stroke="#f472b6" stroke-width="1.5">
              <polygon points="140,850 165,160 190,850"/>
              <polygon points="240,850 262,210 284,850"/>
              <polygon points="335,850 354,255 373,850"/>
              <polygon points="1300,850 1275,160 1250,850"/>
              <polygon points="1200,850 1178,210 1156,850"/>
              <polygon points="1105,850 1086,255 1067,850"/>
            </g>

            <!-- Центральный вихрь лепестков Банкая -->
            <g transform="translate(720, 395)" style="animation:zoltraakSpinCW 28s linear infinite;">
              <ellipse cx="0" cy="0" rx="340" ry="120" fill="none" stroke="#f472b6" stroke-width="2.5" stroke-dasharray="28 14" opacity="0.82"/>
              <ellipse cx="0" cy="0" rx="340" ry="120" fill="none" stroke="#fbcfe8" stroke-width="2" stroke-dasharray="18 12" transform="rotate(60)" opacity="0.75"/>
              <ellipse cx="0" cy="0" rx="340" ry="120" fill="none" stroke="#c084fc" stroke-width="2" stroke-dasharray="18 12" transform="rotate(120)" opacity="0.75"/>
            </g>
          </svg>
        `;
        return true;
      }

      return false;
    }

    function _renderV5Backdrop(themeKey, morphKey) {
      const stage = document.getElementById('animeUniverseBgLayer');
      const activeKey = (morphKey && morphKey !== 'spatial') ? morphKey : themeKey;

      if (stage && activeKey === 'persona5') {
        stage.innerHTML = `
          <div style="position:absolute;inset:0;background:repeating-linear-gradient(-22deg, #090203 0px, #090203 45px, #1c0307 45px, #1c0307 90px);"></div>
          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;opacity:0.85;">
            <polygon points="1080,-40 1210,320 1540,280 1260,510 1390,880 1040,650 720,860 870,490 580,290 930,310" fill="#e60012" fill-opacity="0.28" stroke="#ffffff" stroke-width="5"/>
            <polygon points="1080,60 1170,340 1440,310 1210,490 1310,780 1050,600 810,760 920,470 700,320 960,330" fill="none" stroke="#ffffff" stroke-width="3" stroke-dasharray="18 10"/>
          </svg>
        `;
        return true;
      }
      if (stage && activeKey === 'edgerunners') {
        stage.innerHTML = `
          <div style="position:absolute;inset:0;background:radial-gradient(circle at 78% 26%, rgba(252,238,10,0.32) 0%, rgba(0,240,255,0.18) 38%, #07060f 75%);"></div>
          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;opacity:0.88;">
            <circle cx="1120" cy="240" r="170" fill="#fcee0a" fill-opacity="0.22" stroke="#fcee0a" stroke-width="2"/>
            <circle cx="1126" cy="240" r="170" fill="none" stroke="#ff003c" stroke-width="1.5" stroke-opacity="0.7"/>
            <circle cx="1114" cy="240" r="170" fill="none" stroke="#00f0ff" stroke-width="1.5" stroke-opacity="0.7"/>
          </svg>
        `;
        return true;
      }
      if (stage && activeKey === 'chainsaw') {
        stage.innerHTML = `
          <div style="position:absolute;inset:0;background:radial-gradient(circle at 20% 25%, rgba(234,88,12,0.28), transparent 60%), radial-gradient(circle at 82% 70%, rgba(163,230,53,0.22), transparent 65%), #0a0907;"></div>
          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;opacity:0.75;">
            <path d="M0,420 L1440,260" stroke="#a3e635" stroke-width="4" stroke-dasharray="28 14"/>
            <path d="M0,432 L1440,272" stroke="#ea580c" stroke-width="2"/>
          </svg>
        `;
        return true;
      }
      if (stage && activeKey === 'shaft') {
        stage.innerHTML = `
          <div style="position:absolute;inset:0;background:#09080a;"></div>
          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;opacity:0.85;">
            <circle cx="1140" cy="250" r="195" fill="#e11d48" fill-opacity="0.24"/>
            <line x1="120" y1="0" x2="120" y2="900" stroke="rgba(255,255,255,0.12)" stroke-width="1"/>
            <line x1="0" y1="720" x2="1440" y2="720" stroke="rgba(255,255,255,0.15)" stroke-width="1"/>
            <text x="150" y="700" fill="rgba(255,255,255,0.08)" font-family="serif" font-weight="900" font-size="140">【 物語 // 壱 】</text>
          </svg>
        `;
        return true;
      }
      return false;
    }

    function _renderV8Backdrop(themeKey, morphKey) {
      const stage = document.getElementById('animeUniverseBgLayer');
      const activeKey = (morphKey && morphKey !== 'spatial') ? morphKey : themeKey;

      if (stage && activeKey === 'ghibli_lanterns') {
        stage.style.filter = 'blur(1px) saturate(1.12)';
        stage.innerHTML = `
          <div style="position:absolute;inset:0;background:
            radial-gradient(ellipse 90% 55% at 50% 10%, rgba(251,146,60,0.35) 0%, rgba(180,83,9,0.22) 48%, transparent 75%),
            radial-gradient(ellipse 80% 45% at 50% 95%, rgba(245,158,11,0.28) 0%, transparent 70%),
            linear-gradient(180deg, #0d0704 0%, #1c0f08 48%, #26140b 78%, #120905 100%);"></div>

          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;opacity:0.92;">
            <defs>
              <radialGradient id="ghibliLanternGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stop-color="#fef08a" stop-opacity="0.95"/>
                <stop offset="35%" stop-color="#fb923c" stop-opacity="0.75"/>
                <stop offset="70%" stop-color="#ea580c" stop-opacity="0.28"/>
                <stop offset="100%" stop-color="#ea580c" stop-opacity="0"/>
              </radialGradient>
              <linearGradient id="lanternBodyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#ef4444"/>
                <stop offset="50%" stop-color="#fb923c"/>
                <stop offset="100%" stop-color="#fef08a"/>
              </linearGradient>
              <!-- Японский тёплый бумажный фонарик Тётин -->
              <g id="cozyLanternUnit">
                <line x1="0" y1="0" x2="0" y2="38" stroke="#78350f" stroke-width="2.5"/>
                <circle cx="0" cy="64" r="68" fill="url(#ghibliLanternGlow)"/>
                <rect x="-14" y="34" width="28" height="6" rx="2" fill="#451a03"/>
                <ellipse cx="0" cy="64" rx="24" ry="30" fill="url(#lanternBodyGrad)" stroke="#7c2d12" stroke-width="1.5"/>
                <path d="M-22,52 Q0,57 22,52 M-24,64 Q0,69 24,64 M-22,76 Q0,81 22,76" fill="none" stroke="#9a3412" stroke-width="1.2" opacity="0.65"/>
                <rect x="-12" y="91" width="24" height="5" rx="2" fill="#451a03"/>
                <line x1="0" y1="96" x2="0" y2="114" stroke="#f59e0b" stroke-width="2"/>
              </g>
            </defs>

            <!-- Тёплая деревянная балка крыши святилища сверху -->
            <path d="M-40,40 Q720,115 1480,35" fill="none" stroke="#451a03" stroke-width="14"/>
            <path d="M-40,44 Q720,119 1480,39" fill="none" stroke="#92400e" stroke-width="3" opacity="0.7"/>

            <!-- Гирлянда качающихся на вечернем ветру бумажных фонариков -->
            <g transform="translate(150, 48)"><g style="animation:lanternSway 5.5s ease-in-out infinite;"><use href="#cozyLanternUnit"/></g></g>
            <g transform="translate(370, 68) scale(0.88)"><g style="animation:lanternSway 6.2s ease-in-out infinite reverse;"><use href="#cozyLanternUnit"/></g></g>
            <g transform="translate(610, 76) scale(0.95)"><g style="animation:lanternSway 5.8s ease-in-out infinite;"><use href="#cozyLanternUnit"/></g></g>
            <g transform="translate(860, 74) scale(0.9)"><g style="animation:lanternSway 6.6s ease-in-out infinite reverse;"><use href="#cozyLanternUnit"/></g></g>
            <g transform="translate(1100, 62) scale(1.02)"><g style="animation:lanternSway 5.2s ease-in-out infinite;"><use href="#cozyLanternUnit"/></g></g>
            <g transform="translate(1310, 44) scale(0.85)"><g style="animation:lanternSway 6.0s ease-in-out infinite reverse;"><use href="#cozyLanternUnit"/></g></g>

            <!-- Силуэт традиционного красного мостика и отражения фонарей в ночной воде внизу -->
            <path d="M920,760 Q1160,685 1420,760" fill="none" stroke="#991b1b" stroke-width="12"/>
            <path d="M920,735 Q1160,660 1420,735" fill="none" stroke="#dc2626" stroke-width="5"/>
            <ellipse cx="320" cy="830" rx="180" ry="18" fill="#fb923c" fill-opacity="0.16" style="filter:blur(10px);"/>
            <ellipse cx="760" cy="845" rx="220" ry="22" fill="#fef08a" fill-opacity="0.14" style="filter:blur(12px);"/>
            <ellipse cx="1160" cy="825" rx="190" ry="20" fill="#f97316" fill-opacity="0.18" style="filter:blur(10px);"/>
          </svg>
        `;
        return true;
      }

      if (stage && activeKey === 'shinkai_twilight') {
        stage.style.filter = 'blur(1px) saturate(1.15)';
        stage.innerHTML = `
          <!-- Небо Макото Синкая: переход от глубокого звёздного индиго к нежно-розовому и золотому горизонту -->
          <div style="position:absolute;inset:0;background:
            radial-gradient(ellipse 95% 50% at 50% 95%, rgba(251,146,60,0.42) 0%, rgba(244,114,182,0.38) 42%, rgba(56,189,248,0.22) 72%, transparent 100%),
            linear-gradient(180deg, #060818 0%, #101738 36%, #2b1d4c 64%, #69295c 84%, #b5485d 100%);"></div>

          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;opacity:0.94;">
            <defs>
              <linearGradient id="cometTailBlue" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#ffffff" stop-opacity="0.98"/>
                <stop offset="25%" stop-color="#7dd3fc" stop-opacity="0.85"/>
                <stop offset="65%" stop-color="#f472b6" stop-opacity="0.35"/>
                <stop offset="100%" stop-color="#c084fc" stop-opacity="0"/>
              </linearGradient>
              <radialGradient id="cometCoreGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stop-color="#ffffff" stop-opacity="1"/>
                <stop offset="35%" stop-color="#bae6fd" stop-opacity="0.85"/>
                <stop offset="100%" stop-color="#38bdf8" stop-opacity="0"/>
              </radialGradient>
              <linearGradient id="shinkaiCloudGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#fbcfe8" stop-opacity="0.55"/>
                <stop offset="50%" stop-color="#f472b6" stop-opacity="0.35"/>
                <stop offset="100%" stop-color="#311042" stop-opacity="0.75"/>
              </linearGradient>
            </defs>

            <!-- Рассеянные мерцающие звёзды в верхнем зените -->
            <circle cx="180" cy="95" r="1.8" fill="#ffffff" opacity="0.8"/>
            <circle cx="420" cy="65" r="2.2" fill="#bae6fd" opacity="0.9"/>
            <circle cx="690" cy="110" r="1.5" fill="#ffffff" opacity="0.7"/>
            <circle cx="1040" cy="75" r="2.4" fill="#fbcfe8" opacity="0.85"/>
            <circle cx="1290" cy="130" r="1.8" fill="#ffffff" opacity="0.75"/>

            <!-- Двухвостая комета Тиамат («Твоё имя»), рассекающая сумеречное небо -->
            <path d="M 410,330 Q 760,155 1320,-30" fill="none" stroke="url(#cometTailBlue)" stroke-width="18" stroke-linecap="round" style="filter:blur(4px);"/>
            <path d="M 410,330 Q 780,195 1340,35" fill="none" stroke="#f472b6" stroke-width="8" stroke-opacity="0.55" stroke-linecap="round" style="filter:blur(5px);"/>
            <path d="M 410,330 Q 760,155 1280,-20" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/>
            <circle cx="410" cy="330" r="56" fill="url(#cometCoreGlow)"/>
            <circle cx="410" cy="330" r="6" fill="#ffffff"/>

            <!-- Анимация падающей звезды -->
            <line x1="1150" y1="120" x2="1240" y2="65" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" style="animation:shootingStarSlide 9s ease-in-out infinite;"/>

            <!-- Пышные подсвеченные закатом кучевые облака Синкая у горизонта -->
            <path d="M-80,740 Q80,620 240,680 Q380,550 560,655 Q740,560 910,665 Q1120,530 1310,645 Q1410,590 1520,670 L1520,920 L-80,920 Z" fill="url(#shinkaiCloudGrad)"/>
            <!-- Тёмный силуэт холма и кратерного озера Итомори внизу -->
            <path d="M0,835 Q320,765 640,825 Q1020,750 1440,815 L1440,910 L0,910 Z" fill="#090714"/>
          </svg>
        `;
        return true;
      }

      if (stage && activeKey === 'lofi_cafe') {
        stage.style.filter = 'blur(1px) saturate(1.1)';
        stage.innerHTML = `
          <div style="position:absolute;inset:0;background:
            radial-gradient(circle at 24% 22%, rgba(251,191,36,0.34) 0%, rgba(217,119,6,0.16) 42%, transparent 70%),
            radial-gradient(circle at 78% 72%, rgba(234,88,12,0.22) 0%, transparent 65%),
            linear-gradient(180deg, #0e0a08 0%, #1c130e 55%, #120c09 100%);"></div>

          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;opacity:0.9;">
            <defs>
              <radialGradient id="edisonLampGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stop-color="#fef3c7" stop-opacity="0.95"/>
                <stop offset="35%" stop-color="#f59e0b" stop-opacity="0.55"/>
                <stop offset="100%" stop-color="#b45309" stop-opacity="0"/>
              </radialGradient>
            </defs>

            <!-- Большое деревянное окно ночной мансарды Токио справа -->
            <g transform="translate(860, 90)" opacity="0.65">
              <rect x="0" y="0" width="460" height="580" rx="8" fill="#0b1320" stroke="#3f2718" stroke-width="14"/>
              <line x1="230" y1="0" x2="230" y2="580" stroke="#3f2718" stroke-width="10"/>
              <line x1="0" y1="290" x2="460" y2="290" stroke="#3f2718" stroke-width="10"/>
              <!-- Размытые огни ночного Токио за мокрым стеклом -->
              <circle cx="95" cy="390" r="28" fill="#fb7185" fill-opacity="0.32" style="filter:blur(8px);"/>
              <circle cx="165" cy="430" r="22" fill="#fbbf24" fill-opacity="0.38" style="filter:blur(6px);"/>
              <circle cx="330" cy="370" r="34" fill="#38bdf8" fill-opacity="0.26" style="filter:blur(9px);"/>
              <circle cx="380" cy="440" r="26" fill="#f97316" fill-opacity="0.35" style="filter:blur(7px);"/>

              <!-- Силуэт спящего кота на деревянном подоконнике -->
              <ellipse cx="135" cy="562" rx="48" ry="22" fill="#18110d"/>
              <circle cx="98" cy="552" r="16" fill="#18110d"/>
              <polygon points="86,540 92,526 101,538" fill="#18110d"/>
              <polygon points="101,538 110,526 114,541" fill="#18110d"/>

              <!-- Чашка горячего кофе с поднимающимся паром -->
              <rect x="310" y="536" width="38" height="34" rx="6" fill="#d97706"/>
              <path d="M348,544 C360,544 360,562 348,562" fill="none" stroke="#d97706" stroke-width="4"/>
              <path d="M322,528 Q316,508 326,492" fill="none" stroke="#fde68a" stroke-width="2.5" stroke-linecap="round" style="animation:steamRiseCozy 4s ease-in-out infinite;"/>
              <path d="M335,530 Q342,510 332,490" fill="none" stroke="#fde68a" stroke-width="2" stroke-linecap="round" style="animation:steamRiseCozy 4.8s ease-in-out infinite 1.2s;"/>
            </g>

            <!-- Подвесная ретро-лампа Эдисона слева с тёплым янтарным ореолом -->
            <line x1="280" y1="0" x2="280" y2="145" stroke="#451a03" stroke-width="4"/>
            <polygon points="240,145 320,145 350,175 210,175" fill="#291509" stroke="#78350f" stroke-width="2"/>
            <circle cx="280" cy="210" r="185" fill="url(#edisonLampGlow)" style="animation:floatSlowPulse 6s ease-in-out infinite;"/>
            <ellipse cx="280" cy="190" rx="16" ry="22" fill="#fef08a"/>
          </svg>
        `;
        return true;
      }

      if (stage && activeKey === 'kyoto_fireflies') {
        stage.style.filter = 'blur(1px) saturate(1.12)';
        stage.innerHTML = `
          <div style="position:absolute;inset:0;background:
            radial-gradient(circle at 80% 18%, rgba(254,249,195,0.28) 0%, rgba(52,211,153,0.16) 38%, transparent 68%),
            radial-gradient(ellipse 85% 50% at 50% 95%, rgba(132,204,22,0.22) 0%, transparent 72%),
            linear-gradient(180deg, #040c09 0%, #081c16 55%, #05110d 100%);"></div>

          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;opacity:0.9;">
            <!-- Полная тёплая луна над бамбуковой рощей Киото -->
            <circle cx="1140" cy="185" r="88" fill="#fef9c3" fill-opacity="0.88"/>
            <circle cx="1140" cy="185" r="145" fill="#fde047" fill-opacity="0.16" style="filter:blur(18px);"/>

            <!-- Стройные стволы бамбука слева и справа -->
            <g stroke="#134e4a" stroke-width="10" opacity="0.65">
              <line x1="90" y1="0" x2="110" y2="900"/>
              <line x1="155" y1="0" x2="140" y2="900"/>
              <line x1="220" y1="0" x2="235" y2="900"/>
              <line x1="1310" y1="0" x2="1290" y2="900"/>
              <line x1="1375" y1="0" x2="1390" y2="900"/>
            </g>

            <!-- Живые парящие золотисто-лаймовые светлячки -->
            <circle cx="280" cy="620" r="6" fill="#fde047" style="filter:blur(1px);animation:fireflyFloat 6s ease-in-out infinite;"/>
            <circle cx="460" cy="510" r="5" fill="#bef264" style="filter:blur(1px);animation:fireflyFloat 7.5s ease-in-out infinite 1s;"/>
            <circle cx="670" cy="690" r="7" fill="#fde047" style="filter:blur(1px);animation:fireflyFloat 5.8s ease-in-out infinite 0.5s;"/>
            <circle cx="890" cy="540" r="5.5" fill="#bef264" style="filter:blur(1px);animation:fireflyFloat 8s ease-in-out infinite 2s;"/>
            <circle cx="1060" cy="640" r="6.5" fill="#fde047" style="filter:blur(1px);animation:fireflyFloat 6.4s ease-in-out infinite 1.5s;"/>
            <circle cx="540" cy="340" r="4.5" fill="#fde047" style="filter:blur(1px);animation:fireflyFloat 7s ease-in-out infinite 2.4s;"/>
            <circle cx="980" cy="390" r="5" fill="#bef264" style="filter:blur(1px);animation:fireflyFloat 6.8s ease-in-out infinite 0.8s;"/>
          </svg>
        `;
        return true;
      }

      return false;
    }

function renderAnimeUniverseBackdropAndEmblem(themeKey, morphKey) {
  stopShaderBg();
  const stage = document.getElementById('animeUniverseBgLayer');
  if (stage) {
    stage.style.filter = '';
  }
  const activeKey = (morphKey && morphKey !== 'spatial') ? morphKey : themeKey;
  const topStatus = document.getElementById('omikujiTopStatus');
  const WORLD_TAGS = {
    winter_obsidian: 'WINTER // SNOW',
    haikyuu: 'HARUKO // COURT #1',
    horimiya: 'HORIMIYA // PAGE 14',
    jjk: 'JUJUTSU // DOMAIN',
    sao: 'AINCRAD // FLOOR 100',
    netflix: 'NETFLIX // N SERIES',
    crunchyroll: 'CRUNCHYROLL // MEGA FAN',
    nerv: 'MAGI // TERMINAL',
    manga: 'SHONEN // INK',
    ukiyoe: 'UKIYO-E // SCROLL',
    kimi: 'KOMET // 03:12',
    kintsugi: 'KINTSUGI // 金',
    frieren_moon: 'ZOLTRAAK // FRIEREN',
    solo_monarch: 'ARISE // MONARCH',
    ghibli_lanterns: 'GHIBLI // LANTERNS',
    shinkai_twilight: 'KATAWARE-DOKI'
  };
  if (topStatus) {
    topStatus.textContent = WORLD_TAGS[activeKey] || 'ОМИКУДЗИ // ДЕНЬ';
  }
  if (stage && (activeKey === 'winter_obsidian' || themeKey === 'winter_obsidian')) {
    stage.innerHTML = `
      <div style="position:absolute;inset:0;background:
        radial-gradient(ellipse 85% 40% at 50% -10%, rgba(226, 232, 240, 0.09) 0%, rgba(148, 163, 184, 0.03) 48%, transparent 74%),
        linear-gradient(180deg, #08090e 0%, #0b0d14 50%, #07080c 100%);"></div>
    `;
    syncGlobalSnowOverlay();
    return;
  }
  if (_renderV8Backdrop(themeKey, morphKey)) { syncGlobalSnowOverlay(); return; }
  if (_renderV5Backdrop(themeKey, morphKey)) { syncGlobalSnowOverlay(); return; }
  if (_renderV13Backdrop(themeKey, morphKey)) { syncGlobalSnowOverlay(); return; }
  if (_renderV10Backdrop(themeKey, morphKey)) { syncGlobalSnowOverlay(); return; }
  _renderBaseBackdrop(themeKey, morphKey);
  syncGlobalSnowOverlay();
}
