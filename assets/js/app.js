(function () {
  'use strict';

  const STORAGE_KEYS = {
    favorites: 'tatli_molasi_favorites_v2',
    categories: 'tatli_molasi_categories_v2',
    products: 'tatli_molasi_products_v2',
    business: 'tatli_molasi_business_v2',
    hasLocalOverride: 'tatli_molasi_override_v2',
  };

  const CATEGORY_TONES = [
    { value: 'pastel-pink', label: 'Pastel Pembe' },
    { value: 'candy-pink', label: 'Şeker Pembe' },
    { value: 'cream', label: 'Krem' },
    { value: 'vanilla', label: 'Vanilya' },
    { value: 'vivid-blush', label: 'Canlı Allık' },
  ];

  const CATEGORY_SHAPES = [
    { value: 'oval', label: 'Oval' },
    { value: 'round', label: 'Yuvarlak' },
    { value: 'pebble', label: 'Çakıl' },
    { value: 'cloud', label: 'Bulut' },
  ];

  const PRESET_IMAGES = [
    { value: 'assets/images/strawberry-cake.jpg', label: 'Çilekli Pasta' },
    { value: 'assets/images/cheesecake-pair.jpg', label: 'Cheesecake İkilisi' },
    { value: 'assets/images/croissant-spread.jpg', label: 'Kruvasan & Fırın' },
    { value: 'assets/images/coffee-pair.jpg', label: 'Kahve İkilisi' },
    { value: 'assets/images/cold-drink-pair.jpg', label: 'Soğuk İçecekler' },
    { value: 'assets/images/hero.jpg', label: 'Vitrin Masası' },
  ];

  const DEFAULT_FAVORITES = ['cilek-ruyasi', 'cilekli-soguk-latte'];

  const ORGANIC_OFFSETS = [
    'md:translate-y-0',
    'md:translate-y-2',
    'md:-translate-y-1',
    'md:translate-y-3',
    'md:translate-y-1',
    'md:-translate-y-2',
    'md:translate-y-2',
    'md:translate-y-0',
    'md:-translate-y-1',
    'md:translate-y-2',
  ];

  const FALLBACK = window.TATLI_FALLBACK_DATA || {
    business: {
      name: 'TATLI MOLASI',
      slogan: 'Biraz mutluluk, biraz kahve, bolca tatlı! ♡',
      address: '',
      phone: '',
      instagram: '',
      workingHours: '',
      mapUrl: '',
      storyTitle: 'TATLI MOLASI',
      storyText: '',
    },
    categoriesData: { categories: [] },
    menuData: { products: [] },
  };

  let baseBusinessInfo = clone(FALLBACK.business);
  let baseCategories = clone((FALLBACK.categoriesData && FALLBACK.categoriesData.categories) || []);
  let baseProducts = clone((FALLBACK.menuData && FALLBACK.menuData.products) || []);

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function readStorage(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (err) {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      showToast('Değişiklik tarayıcı depolamasına kaydedilemedi.');
      return false;
    }
  }

  function removeStorage(key) {
    try {
      window.localStorage.removeItem(key);
    } catch (err) {
      // ignore
    }
  }

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatPrice(price) {
    const num = Number(price);
    if (!Number.isFinite(num)) return '0 TL';
    return num.toLocaleString('tr-TR', { maximumFractionDigits: 2 }) + ' TL';
  }

  function safeHttpUrl(url, addressFallback) {
    const s = String(url || '').trim();
    if (/^https?:\/\//i.test(s)) return s;
    const query = String(addressFallback || '').trim();
    if (query) return 'https://maps.google.com/?q=' + encodeURIComponent(query);
    return 'https://maps.google.com';
  }

  function safeInstagramUrl(raw) {
    const s = String(raw || '').trim();
    if (!s) return 'https://instagram.com';
    if (/^https?:\/\//i.test(s)) return s;
    const handle = s.replace(/^@+/, '').replace(/[^a-zA-Z0-9._]/g, '');
    return handle ? 'https://instagram.com/' + encodeURIComponent(handle) : 'https://instagram.com';
  }

  function resolveAssetUrl(raw) {
    const s = String(raw || '').trim();
    if (!s) return 'assets/images/strawberry-cake.jpg';
    if (/^(https?:\/\/|data:|blob:)/i.test(s)) return s;
    if (s.startsWith('/')) {
      return s.slice(1);
    }
    return s;
  }

  function parseListInput(value) {
    return String(value || '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }

  function pruneFavorites(favList, productList) {
    const validIds = new Set(productList.map((p) => p.id));
    return (Array.isArray(favList) ? favList : []).filter((id) => validIds.has(id));
  }

  function slugify(str) {
    return String(str || '')
      .toLocaleLowerCase('tr-TR')
      .replace(/ç/g, 'c')
      .replace(/ğ/g, 'g')
      .replace(/ı/g, 'i')
      .replace(/ö/g, 'o')
      .replace(/ş/g, 's')
      .replace(/ü/g, 'u')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  const state = {
    activeTab: 'home',
    selectedCategoryId: 'all',
    searchQuery: '',
    categories: clone(baseCategories),
    products: clone(baseProducts),
    businessInfo: clone(baseBusinessInfo),
    favorites: pruneFavorites(readStorage(STORAGE_KEYS.favorites, DEFAULT_FAVORITES.slice()), baseProducts),
    hasLocalOverride: Boolean(readStorage(STORAGE_KEYS.hasLocalOverride, false)),
    detailProductId: null,
    isEditorOpen: false,
    editorTab: 'products',
    expandedProductId: null,
    expandedCategoryId: null,
    draftInfo: null,
    draftCategories: null,
    draftProducts: null,
    editorNotice: '',
    editorNoticeType: 'info',
  };

  let toastTimer = null;

  function showToast(msg) {
    const el = document.getElementById('toast-root');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.add('hidden');
    }, 2400);
  }

  function getCategoryMap() {
    const map = {};
    state.categories.forEach((c) => {
      map[c.id] = c.name;
    });
    return map;
  }

  function getProductCounts() {
    const counts = {};
    state.categories.forEach((c) => {
      counts[c.id] = 0;
    });
    state.products.forEach((p) => {
      counts[p.categoryId] = (counts[p.categoryId] || 0) + 1;
    });
    return counts;
  }

  function downloadJsonFile(filename, dataObj) {
    try {
      const json = JSON.stringify(dataObj, null, 2);
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(filename + ' indirildi.');
    } catch (err) {
      showToast('Dosya indirilemedi.');
    }
  }

  function updateDocumentMeta() {
    if (state.businessInfo && state.businessInfo.name) {
      document.title = state.businessInfo.name + ' — Butik Pastane Dijital Menü';
    }
  }

  async function loadJsonWithFallback(url) {
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  }

  async function hydrateData() {
    if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
      try {
        const [biz, catsData, menuData] = await Promise.all([
          loadJsonWithFallback('data/business.json'),
          loadJsonWithFallback('data/categories.json'),
          loadJsonWithFallback('data/menu.json'),
        ]);
        if (biz && typeof biz === 'object') baseBusinessInfo = biz;
        if (catsData && Array.isArray(catsData.categories)) baseCategories = catsData.categories;
        if (menuData && Array.isArray(menuData.products)) baseProducts = menuData.products;
      } catch (err) {
        // Fallback verileriyle devam et (ör. çevrimdışı veya eksik JSON)
      }
    }

    state.categories = clone(baseCategories);

    const hasOverride = Boolean(readStorage(STORAGE_KEYS.hasLocalOverride, false));
    state.hasLocalOverride = hasOverride;

    if (hasOverride) {
      const savedCategories = readStorage(STORAGE_KEYS.categories, null);
      const savedProducts = readStorage(STORAGE_KEYS.products, null);
      const savedBusiness = readStorage(STORAGE_KEYS.business, null);
      state.categories = Array.isArray(savedCategories) && savedCategories.length > 0 ? savedCategories : clone(baseCategories);
      state.products = Array.isArray(savedProducts) && savedProducts.length > 0 ? savedProducts : clone(baseProducts);
      state.businessInfo = savedBusiness && typeof savedBusiness === 'object' ? savedBusiness : clone(baseBusinessInfo);
    } else {
      state.categories = clone(baseCategories);
      state.products = clone(baseProducts);
      state.businessInfo = clone(baseBusinessInfo);
    }

    const storedFavs = readStorage(STORAGE_KEYS.favorites, DEFAULT_FAVORITES.slice());
    state.favorites = pruneFavorites(storedFavs, state.products);
    updateDocumentMeta();
    renderApp();
  }

  // Minimal SVG İkonlar
  const ICON = {
    heart: (filled, cls) =>
      `<svg class="${cls || 'w-5 h-5'}" viewBox="0 0 24 24" fill="${filled ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>`,
    search: `<svg class="w-5 h-5 text-[#C85E84] absolute left-5 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`,
    x: (cls) => `<svg class="${cls || 'w-5 h-5'}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`,
    arrowRight: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`,
    chevronRight: `<svg class="w-4 h-4 text-[#C85E84]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>`,
    chevronDown: `<svg class="w-4 h-4 text-[#8B6559]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`,
    arrowUp: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg>`,
    arrowDown: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`,
    grid: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="7" height="7" x="3" y="3" rx="2"/><rect width="7" height="7" x="14" y="3" rx="2"/><rect width="7" height="7" x="14" y="14" rx="2"/><rect width="7" height="7" x="3" y="14" rx="2"/></svg>`,
    sparkles: (cls) => `<svg class="${cls || 'w-4 h-4'}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/></svg>`,
    home: `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>`,
    cake: (cls) => `<svg class="${cls || 'w-5 h-5'}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="7" r="2"/><path d="M7.2 7.9 3 11v9c0 .6.4 1 1 1h16c.6 0 1-.4 1-1v-9c0-2-3-6-7-8l-3.6 2.6"/><path d="M16 13H3"/><path d="M16 17H3"/></svg>`,
    info: `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>`,
    pin: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></svg>`,
    phone: `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`,
    clock: `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
    instagram: `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>`,
    pencil: `<svg class="w-4 h-4 text-[#C85E84]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z"/></svg>`,
    alert: `<svg class="w-4 h-4 text-[#C85E84]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>`,
    utensils: `<svg class="w-4 h-4 text-[#C85E84]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m16 2-2.3 2.3a3 3 0 0 0 0 4.2l1.8 1.8a3 3 0 0 0 4.2 0L22 8"/><path d="M15 15 3.3 3.3a4.2 4.2 0 0 0 0 6l7.3 7.3c.7.7 2 .7 2.8 0L15 15Zm0 0 7 7"/><path d="m2.1 21.8 6.4-6.3"/></svg>`,
    coffee: `<svg class="w-4 h-4 text-[#C85E84] shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2v2"/><path d="M14 2v2"/><path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"/><path d="M6 2v2"/></svg>`,
    trash: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>`,
    plus: `<svg class="w-4 h-4 text-[#C85E84]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="M12 5v14"/></svg>`,
    save: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"/><path d="M7 3v4a1 1 0 0 0 1 1h7"/></svg>`,
    download: `<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>`,
    reset: `<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>`,
    external: `<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>`,
    sliders: `<svg class="w-4 h-4 text-[#C85E84]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/></svg>`,
  };

  function brandMarkSvg(cls) {
    return `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" class="${cls}" aria-hidden="true">
      <circle cx="32" cy="32" r="30" fill="#F9D6E2"/>
      <circle cx="32" cy="32" r="26.5" fill="#FFF8F0" stroke="#F4B6CC" stroke-width="1.5"/>
      <path d="M21 36.5L24.5 50.5C24.8 51.7 25.9 52.5 27.1 52.5H36.9C38.1 52.5 39.2 51.7 39.5 50.5L43 36.5H21Z" fill="#F4B6CC"/>
      <path d="M27.5 36.5L29 52.5" stroke="#E98EAF" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M36.5 36.5L35 52.5" stroke="#E98EAF" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M17.5 34.5C17.5 30.8 20.6 28 24.4 28C25.2 23.2 29.2 20 34 20C38.4 20 42.1 22.9 43.2 27C45.7 28 47.5 30.4 47.5 33.4C47.5 36.8 44.6 39 41.2 39H22.8C19.8 39 17.5 37 17.5 34.5Z" fill="#FFFFFF" stroke="#8B6559" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M24 31.8C26.5 33.6 30.2 33.6 32.5 31.8C34.8 33.6 38.5 33.6 41 31.8" stroke="#F4B6CC" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M32 13C28.8 13 27 15.3 27.6 18.1C28.2 20.6 30.4 22.2 32 23.2C33.6 22.2 35.8 20.6 36.4 18.1C37 15.3 35.2 13 32 13Z" fill="#E98EAF" stroke="#8B6559" stroke-width="1.5"/>
      <path d="M29 13.5C30.2 11.8 31.5 11.4 32 13C32.6 11.4 33.8 11.8 35 13.5" stroke="#8B6559" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="30.8" cy="17.2" r="0.8" fill="#FFF8F0"/><circle cx="33.3" cy="17.2" r="0.8" fill="#FFF8F0"/><circle cx="32" cy="19.6" r="0.7" fill="#FFF8F0"/>
    </svg>`;
  }

  function ribbonSvg(cls) {
    return `<svg viewBox="0 0 64 32" fill="none" xmlns="http://www.w3.org/2000/svg" class="${cls}" aria-hidden="true">
      <path d="M32 16C26 9 14 5 11 11.5C8.5 17 17 20 28 17.5" fill="#F9D6E2" stroke="#C85E84" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M32 16C38 9 50 5 53 11.5C55.5 17 47 20 36 17.5" fill="#F9D6E2" stroke="#C85E84" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M29.5 18L23 28.5" stroke="#C85E84" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M34.5 18L41 28.5" stroke="#C85E84" stroke-width="1.6" stroke-linecap="round"/>
      <circle cx="32" cy="16" r="4.2" fill="#F4B6CC" stroke="#C85E84" stroke-width="1.5"/>
    </svg>`;
  }

  function strawberrySvg(cls) {
    return `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" class="${cls}" aria-hidden="true">
      <path d="M16 9C11.2 9 8.2 12.6 9.3 17.5C10.3 22 13.8 25.5 16 26.8C18.2 25.5 21.7 22 22.7 17.5C23.8 12.6 20.8 9 16 9Z" fill="#F4B6CC" stroke="#C85E84" stroke-width="1.4"/>
      <path d="M12.2 9.4C13.5 6.8 15 6.5 16 8.5C17 6.5 18.5 6.8 19.8 9.4" stroke="#8B6559" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="13.5" cy="15" r="0.9" fill="#FFF8F0"/><circle cx="18.5" cy="15" r="0.9" fill="#FFF8F0"/><circle cx="16" cy="18.5" r="0.9" fill="#FFF8F0"/><circle cx="14.2" cy="21.8" r="0.8" fill="#FFF8F0"/><circle cx="17.8" cy="21.8" r="0.8" fill="#FFF8F0"/>
    </svg>`;
  }

  function sparkleSvg(cls) {
    return `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="${cls}" aria-hidden="true"><path d="M12 2L14.2 9.8L22 12L14.2 14.2L12 22L9.8 14.2L2 12L9.8 9.8L12 2Z" fill="#E98EAF"/></svg>`;
  }

  function renderSafeImg(src, alt, pos, scale, extraClass, eager) {
    const resolved = resolveAssetUrl(src);
    const stylePos = pos ? `object-position:${esc(pos)};` : '';
    const numScale = Number(scale);
    const styleTransform = Number.isFinite(numScale) && numScale !== 1
      ? `transform:scale(${numScale});transform-origin:${esc(pos || 'center center')};`
      : '';
    const loadingAttr = eager ? 'eager' : 'lazy';
    return `<img src="${esc(resolved)}" alt="${esc(alt)}" loading="${loadingAttr}" decoding="async" referrerpolicy="no-referrer" class="${extraClass || 'w-full h-full object-cover'}" style="${stylePos}${styleTransform}" data-fallback-img="true" /><div style="display:none" class="w-full h-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#F9D6E2] via-[#FFF8F0] to-[#F6EBDD] text-[#8B6559] p-4 text-center"><div class="w-11 h-11 rounded-full bg-white/80 flex items-center justify-center shadow-sm">${ICON.cake('w-5 h-5 text-[#C85E84]')}</div><span class="font-display text-xs font-medium text-[#4A332C] line-clamp-2">${esc(alt)}</span></div>`;
  }

  // Capturing error listener for broken images (works without inline onerror)
  document.addEventListener(
    'error',
    function (e) {
      const target = e.target;
      if (target && target.tagName === 'IMG' && target.hasAttribute('data-fallback-img')) {
        target.style.display = 'none';
        if (target.nextElementSibling) {
          target.nextElementSibling.style.display = 'flex';
        }
      }
    },
    true
  );

  function renderBubbleCategories() {
    const counts = getProductCounts();
    const isAllActive = state.selectedCategoryId === 'all';
    const itemsHtml = state.categories
      .map((cat, idx) => {
        const isSelected = state.selectedCategoryId === cat.id;
        const offset = ORGANIC_OFFSETS[idx % ORGANIC_OFFSETS.length];
        const useLightText = isSelected && (cat.tone === 'candy-pink' || cat.tone === 'vivid-blush');
        return `
          <button type="button" data-action="select-category" data-id="${esc(cat.id)}" aria-pressed="${isSelected}"
            class="bubble-surface bubble-tone-${esc(cat.tone || 'pastel-pink')} shape-${esc(cat.shape || 'round')} ${offset} ${isSelected ? 'is-active' : ''} group flex flex-col items-center justify-center text-center px-4 py-5 cursor-pointer select-none">
            <div class="relative w-16 h-16 sm:w-[74px] sm:h-[74px] rounded-full overflow-hidden mb-3 ring-[3px] transition-transform duration-200 group-hover:scale-105 ${isSelected ? 'ring-white shadow-[0_8px_18px_-6px_rgba(74,51,44,0.32)]' : 'ring-white/90 shadow-[0_6px_14px_-6px_rgba(139,101,89,0.28)]'}">
              ${renderSafeImg(cat.imageUrl, cat.name, cat.imagePosition, 1.32, 'w-full h-full object-cover', false)}
            </div>
            <span class="font-display text-[15px] sm:text-base font-semibold leading-snug max-w-[14ch] ${useLightText ? 'text-white' : 'text-[#4A332C]'}">${esc(cat.name)}</span>
            <span class="text-xs mt-1 leading-tight ${useLightText ? 'text-white/90' : 'text-[#8B6559]'}">${esc(cat.shortNote)} · <span class="tabular-nums">${counts[cat.id] || 0}</span></span>
          </button>`;
      })
      .join('');

    return `
      <section aria-labelledby="categories-heading" class="w-full">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <span class="font-script text-2xl text-[#C85E84] block leading-none mb-1">Bir dilim mutluluk ♡</span>
            <h2 id="categories-heading" class="font-display text-2xl sm:text-3xl font-semibold text-[#4A332C] tracking-tight">Lezzet Baloncukları</h2>
          </div>
          <button type="button" data-action="select-category" data-id="all"
            class="self-start sm:self-auto px-5 py-2.5 rounded-full text-sm font-medium transition-all duration-200 whitespace-nowrap shrink-0 min-h-[44px] flex items-center gap-2 cursor-pointer ${isAllActive ? 'bg-[#C85E84] text-white shadow-[0_10px_20px_-10px_rgba(200,94,132,0.75)]' : 'bg-white text-[#4A332C] shadow-[0_6px_16px_-10px_rgba(139,101,89,0.35)] hover:bg-[#F9D6E2]'}">
            ${ICON.sparkles('w-4 h-4')}
            <span>Tüm Menü (${state.products.length})</span>
          </button>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5 lg:gap-6 items-center py-2">
          ${itemsHtml}
        </div>
      </section>`;
  }

  function renderProductCard(product, categoryMap) {
    const isFav = state.favorites.includes(product.id);
    const catName = categoryMap[product.categoryId] || 'Tatlı Molası';
    return `
      <article class="patisserie-card flex flex-col h-full overflow-hidden group">
        <div class="relative aspect-[4/3] w-full overflow-hidden bg-[#F6EBDD]">
          <button type="button" data-action="open-detail" data-id="${esc(product.id)}" aria-label="${esc(product.name)} detaylarını görüntüle" class="w-full h-full block cursor-pointer text-left">
            ${renderSafeImg(product.imageUrl, product.name, product.imagePosition, product.imageScale, 'card-photo w-full h-full object-cover transition-transform duration-300', false)}
          </button>
          <button type="button" data-action="toggle-favorite" data-id="${esc(product.id)}" aria-label="${esc(product.name)} ${isFav ? 'favorilerden çıkar' : 'favorilere ekle'}" aria-pressed="${isFav}"
            class="absolute top-3 right-3 w-11 h-11 rounded-full flex items-center justify-center backdrop-blur-md transition-all duration-200 cursor-pointer shadow-sm active:scale-90 ${isFav ? 'bg-[#C85E84] text-white' : 'bg-white/90 text-[#8B6559] hover:bg-white hover:text-[#C85E84]'}">
            ${ICON.heart(isFav, 'w-5 h-5')}
          </button>
        </div>
        <div class="flex flex-col flex-1 p-5">
          <div class="flex items-center justify-between gap-2 text-xs text-[#8B6559] mb-1.5">
            <span class="truncate">${esc(catName)}</span>
            <span class="whitespace-nowrap shrink-0">${esc(product.portionNote || '')}</span>
          </div>
          <button type="button" data-action="open-detail" data-id="${esc(product.id)}" class="text-left cursor-pointer group/title">
            <h3 class="font-display text-lg font-semibold text-[#4A332C] group-hover/title:text-[#C85E84] transition-colors leading-snug">${esc(product.name)}</h3>
          </button>
          <p class="text-sm text-[#8B6559] leading-relaxed mt-1.5 line-clamp-2 flex-1">${esc(product.shortDescription)}</p>
          <div class="mt-4 pt-3.5 border-t border-[#F6EBDD] flex items-center justify-between gap-3">
            <span class="font-display text-xl font-semibold text-[#C85E84] tabular-nums whitespace-nowrap">${esc(formatPrice(product.price))}</span>
            <button type="button" data-action="open-detail" data-id="${esc(product.id)}"
              class="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-[#FFF8F0] hover:bg-[#F9D6E2] text-[#4A332C] text-sm font-medium transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer">
              <span>Detaylar</span>${ICON.chevronRight}
            </button>
          </div>
        </div>
      </article>`;
  }

  function renderAboutSection(isStandalonePage) {
    const info = state.businessInfo;
    const igUrl = safeInstagramUrl(info.instagram);
    const telHref = 'tel:' + String(info.phone || '').replace(/[^\d+]/g, '');
    const headingTag = isStandalonePage ? 'h1' : 'h2';
    const headingClass = isStandalonePage
      ? 'font-display text-3xl sm:text-4xl font-semibold text-[#4A332C] text-balance leading-snug'
      : 'font-display text-2xl sm:text-3xl font-semibold text-[#4A332C] text-balance leading-snug';
    return `
      <section aria-labelledby="about-heading" class="w-full space-y-10">
        <div class="bg-white rounded-[32px] p-7 sm:p-10 shadow-[0_16px_38px_-20px_rgba(139,101,89,0.28)] relative overflow-hidden">
          <div class="flex flex-col md:flex-row md:items-center gap-8">
            <div class="shrink-0 flex flex-col items-center md:items-start gap-3">
              ${brandMarkSvg('w-20 h-20')}
              ${ribbonSvg('w-16 h-8')}
            </div>
            <div class="space-y-3 flex-1">
              <span class="font-script text-2xl text-[#C85E84] block">Kahveni al, keyfine bak.</span>
              <${headingTag} id="about-heading" class="${headingClass}">${esc(info.storyTitle)}</${headingTag}>
              <p class="text-[15px] sm:text-base text-[#8B6559] leading-relaxed max-w-2xl">${esc(info.storyText)}</p>
              <div class="pt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#4A332C]">
                <span class="font-script text-xl text-[#C85E84]">Bugün tatlı kaçamağı günü!</span>
                <span aria-hidden="true" class="text-[#F4B6CC]">•</span>
                <span class="font-script text-xl text-[#8B6559]">Mutluluk bazen bir kurabiyedir.</span>
              </div>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div class="bg-[#FFFDF9] rounded-[26px] p-5 shadow-[0_10px_24px_-18px_rgba(139,101,89,0.3)] space-y-2">
            <div class="w-10 h-10 rounded-full bg-[#F9D6E2]/75 flex items-center justify-center text-[#C85E84]">${ICON.pin}</div>
            <h3 class="font-display text-base font-semibold text-[#4A332C]">Adresimiz</h3>
            <p class="text-sm text-[#8B6559] leading-relaxed">${esc(info.address)}</p>
          </div>
          <div class="bg-[#FFFDF9] rounded-[26px] p-5 shadow-[0_10px_24px_-18px_rgba(139,101,89,0.3)] space-y-2">
            <div class="w-10 h-10 rounded-full bg-[#F9D6E2]/75 flex items-center justify-center text-[#C85E84]">${ICON.phone}</div>
            <h3 class="font-display text-base font-semibold text-[#4A332C]">Telefon</h3>
            <a href="${esc(telHref)}" class="text-sm font-medium text-[#8B6559] hover:text-[#C85E84] transition-colors inline-block tabular-nums">${esc(info.phone)}</a>
          </div>
          <div class="bg-[#FFFDF9] rounded-[26px] p-5 shadow-[0_10px_24px_-18px_rgba(139,101,89,0.3)] space-y-2">
            <div class="w-10 h-10 rounded-full bg-[#F9D6E2]/75 flex items-center justify-center text-[#C85E84]">${ICON.clock}</div>
            <h3 class="font-display text-base font-semibold text-[#4A332C]">Çalışma Saatleri</h3>
            <p class="text-sm text-[#8B6559] leading-relaxed">${esc(info.workingHours)}</p>
          </div>
          <div class="bg-[#FFFDF9] rounded-[26px] p-5 shadow-[0_10px_24px_-18px_rgba(139,101,89,0.3)] space-y-2">
            <div class="w-10 h-10 rounded-full bg-[#F9D6E2]/75 flex items-center justify-center text-[#C85E84]">${ICON.instagram}</div>
            <h3 class="font-display text-base font-semibold text-[#4A332C]">Instagram</h3>
            <a href="${esc(igUrl)}" target="_blank" rel="noopener noreferrer" class="text-sm font-medium text-[#8B6559] hover:text-[#C85E84] transition-colors inline-flex items-center gap-1">
              <span>${esc(info.instagram)}</span>${ICON.external}
            </a>
          </div>
        </div>

        <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-[#F9D6E2]/45 rounded-[28px] p-5 sm:px-7">
          <div class="flex items-center gap-3">
            ${strawberrySvg('w-8 h-8 shrink-0')}
            <div>
              <p class="font-display text-base font-semibold text-[#4A332C]">${esc(info.name)} seni bekliyor!</p>
              <p class="text-xs text-[#8B6559]">${esc(info.slogan)}</p>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-3">
            <a href="${esc(safeHttpUrl(info.mapUrl, info.address))}" target="_blank" rel="noopener noreferrer"
              class="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#C85E84] hover:bg-[#B84F75] text-white text-sm font-medium transition-colors whitespace-nowrap min-h-[44px]">
              ${ICON.pin}<span>Haritada Görüntüle</span>
            </a>
            <button type="button" data-action="open-editor"
              class="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-white hover:bg-[#FFF8F0] text-[#4A332C] text-sm font-medium transition-colors whitespace-nowrap min-h-[44px] cursor-pointer shadow-sm">
              ${ICON.pencil}<span>Menü &amp; Bilgi Düzenle</span>
            </button>
          </div>
        </div>

        <footer class="text-center pt-2 pb-4 text-xs text-[#8B6559] flex flex-col items-center gap-1.5">
          <div class="inline-flex items-center gap-1.5">
            <span>${esc(info.name)}</span>
            <span aria-hidden="true">·</span>
            <span>Özenle hazırlandı</span>
            <span class="text-[#E98EAF]">${ICON.heart(true, 'w-3.5 h-3.5')}</span>
          </div>
          <p>Fiyatlarımız Türk lirası (TL) cinsindendir.</p>
          ${state.hasLocalOverride ? `<p class="text-[#C85E84] font-medium">Yerel önizleme değişiklikleri aktif · <button type="button" data-action="reset-all" class="underline hover:no-underline cursor-pointer">Canlı menüye dön</button></p>` : ''}
        </footer>
      </section>`;
  }

  function renderHeader() {
    const links = [
      { id: 'home', label: 'Ana Sayfa' },
      { id: 'menu', label: 'Menü' },
      { id: 'favorites', label: `Favoriler (${state.favorites.length})` },
      { id: 'about', label: 'Hakkımızda' },
    ];
    return `
      <header class="sticky top-0 z-30 h-14 md:h-[72px] bg-[#FFF8F0]/90 backdrop-blur-md border-b border-[#F4B6CC]/40">
        <div class="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          <button type="button" data-action="switch-tab" data-tab="home" class="font-display text-lg sm:text-xl font-bold tracking-tight text-[#4A332C] whitespace-nowrap shrink-0 cursor-pointer hover:text-[#C85E84] transition-colors">${esc(state.businessInfo.name)}</button>
          <nav aria-label="Ana navigasyon" class="hidden md:flex items-center gap-7 text-sm font-medium text-[#8B6559]">
            ${links
              .map((l) => {
                const active = state.activeTab === l.id;
                return `<button type="button" data-action="switch-tab" data-tab="${l.id}" class="relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${active ? 'text-[#C85E84] font-semibold' : 'text-[#8B6559] hover:text-[#4A332C]'}">${esc(l.label)}${active ? '<span class="absolute left-0 right-0 -bottom-0.5 h-0.5 rounded-full bg-[#E98EAF]"></span>' : ''}</button>`;
              })
              .join('')}
          </nav>
          <div class="flex items-center shrink-0">
            <button type="button" data-action="switch-tab" data-tab="menu" class="px-4 sm:px-5 py-2 rounded-full bg-[#C85E84] hover:bg-[#B84F75] text-white text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 shadow-[0_8px_18px_-10px_rgba(200,94,132,0.8)] transition-all cursor-pointer active:scale-95 min-h-[38px]">Menüyü Keşfet</button>
          </div>
        </div>
      </header>`;
  }

  function renderBottomNav() {
    const items = [
      { id: 'home', label: 'Ana Sayfa', icon: ICON.home },
      { id: 'menu', label: 'Menü', icon: ICON.cake('w-5 h-5') },
      { id: 'favorites', label: 'Favoriler', icon: ICON.heart(state.activeTab === 'favorites', 'w-5 h-5') },
      { id: 'about', label: 'Hakkımızda', icon: ICON.info },
    ];
    return `
      <nav aria-label="Alt navigasyon" class="md:hidden fixed bottom-2.5 left-3 right-3 z-40 rounded-[28px] bg-white/95 backdrop-blur-md shadow-[0_16px_38px_-14px_rgba(139,101,89,0.42),0_0_0_1px_rgba(244,182,204,0.45)] pb-safe">
        <div class="grid grid-cols-4 items-center h-[60px] px-1">
          ${items
            .map((item) => {
              const active = state.activeTab === item.id;
              return `
                <button type="button" data-action="switch-tab" data-tab="${item.id}" aria-current="${active ? 'page' : 'false'}"
                  class="relative flex flex-col items-center justify-center h-12 rounded-2xl mx-0.5 transition-all duration-200 cursor-pointer ${active ? 'bg-[#F9D6E2]/80 text-[#C85E84]' : 'text-[#8B6559]'}">
                  <div class="relative">
                    ${item.icon}
                    ${item.id === 'favorites' && state.favorites.length > 0 ? `<span class="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#C85E84] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">${state.favorites.length}</span>` : ''}
                  </div>
                  <span class="text-[10.5px] mt-0.5 leading-none whitespace-nowrap ${active ? 'font-semibold text-[#C85E84]' : 'font-medium text-[#8B6559]'}">${item.label}</span>
                </button>`;
            })
            .join('')}
        </div>
      </nav>`;
  }

  function getFilteredProducts() {
    const categoryMap = getCategoryMap();
    const q = state.searchQuery.trim().toLocaleLowerCase('tr-TR');
    return state.products.filter((p) => {
      const matchCat = state.selectedCategoryId === 'all' || p.categoryId === state.selectedCategoryId;
      if (!matchCat) return false;
      if (!q) return true;
      const hay = [
        p.name,
        p.shortDescription,
        p.description,
        categoryMap[p.categoryId] || '',
        (p.ingredients || []).join(' '),
      ]
        .join(' ')
        .toLocaleLowerCase('tr-TR');
      return hay.includes(q);
    });
  }

  function renderProductsAreaHtml() {
    const categoryMap = getCategoryMap();
    const q = state.searchQuery.trim();
    const filtered = getFilteredProducts();
    const activeCategoryName =
      state.selectedCategoryId === 'all'
        ? 'Tüm Lezzetlerimiz'
        : categoryMap[state.selectedCategoryId] || 'Seçili Kategori';

    if (state.activeTab === 'home') {
      const flagged = state.products.filter((p) => p.featured);
      const showcase = (flagged.length >= 3 ? flagged : state.products).slice(0, 6);
      return `
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span class="font-script text-2xl text-[#C85E84] block leading-none mb-1">${q ? 'Arama sonuçların' : state.selectedCategoryId === 'all' ? 'En sevilen seçkiler' : 'Özenle seçilmiş lezzetler'}</span>
            <h2 id="products-section-heading" class="font-display text-2xl sm:text-3xl font-semibold text-[#4A332C]">${q ? `"${esc(q)}" için sonuçlar` : esc(activeCategoryName)}</h2>
          </div>
          ${state.selectedCategoryId !== 'all' || q ? `<button type="button" data-action="clear-filters" class="self-start sm:self-auto px-4 py-2 rounded-full bg-white text-[#8B6559] hover:text-[#4A332C] hover:bg-[#F9D6E2]/65 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap min-h-[40px]">Filtreyi Temizle</button>` : ''}
        </div>
        ${
          state.selectedCategoryId === 'all' && !q
            ? `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">${showcase.map((p) => renderProductCard(p, categoryMap)).join('')}</div>
               <div class="text-center pt-3">
                 <button type="button" data-action="switch-tab" data-tab="menu" class="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#F9D6E2] hover:bg-[#F4B6CC] text-[#4A332C] font-display font-medium text-base transition-colors cursor-pointer min-h-[48px]">
                   ${ICON.sparkles('w-4 h-4 text-[#C85E84]')}<span>Tüm ${state.products.length} Ürünü Görüntüle</span>
                 </button>
               </div>`
            : filtered.length > 0
              ? `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">${filtered.map((p) => renderProductCard(p, categoryMap)).join('')}</div>`
              : `<div class="bg-white rounded-[32px] p-10 text-center space-y-3 shadow-[0_12px_30px_-20px_rgba(139,101,89,0.28)]">
                   <div class="flex justify-center">${strawberrySvg('w-10 h-10')}</div>
                   <h3 class="font-display text-xl font-semibold text-[#4A332C]">Aradığın lezzeti bulamadık</h3>
                   <p class="text-sm text-[#8B6559] max-w-md mx-auto">Farklı bir kelime deneyebilir veya tüm menü kategorilerimize geri dönebilirsin.</p>
                   <button type="button" data-action="clear-filters" class="mt-2 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#C85E84] text-white text-sm font-medium cursor-pointer">Tüm Menüyü Göster</button>
                 </div>`
        }`;
    }

    return `
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[#F4B6CC]/45 pb-4">
        <div>
          <h2 class="font-display text-2xl font-semibold text-[#4A332C]">${q ? `"${esc(q)}" sonuçları` : esc(activeCategoryName)}</h2>
          <p class="text-sm text-[#8B6559] tabular-nums">${filtered.length} lezzet listeleniyor</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" data-action="open-editor" data-tab="categories" class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white hover:bg-[#F9D6E2] text-[#4A332C] text-xs sm:text-sm font-medium shadow-sm transition-colors cursor-pointer min-h-[40px]">
            ${ICON.grid}<span>Kategorileri Düzenle</span>
          </button>
          <button type="button" data-action="open-editor" data-tab="products" class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white hover:bg-[#F9D6E2] text-[#4A332C] text-xs sm:text-sm font-medium shadow-sm transition-colors cursor-pointer min-h-[40px]">
            ${ICON.sliders}<span>Menüyü Düzenle</span>
          </button>
        </div>
      </div>
      ${
        filtered.length > 0
          ? `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">${filtered.map((p) => renderProductCard(p, categoryMap)).join('')}</div>`
          : `<div class="bg-white rounded-[32px] p-10 text-center space-y-3">
               <div class="flex justify-center">${strawberrySvg('w-10 h-10')}</div>
               <h3 class="font-display text-xl font-semibold text-[#4A332C]">Bu filtreye uygun ürün bulunamadı</h3>
               <button type="button" data-action="clear-filters" class="px-5 py-2.5 rounded-full bg-[#C85E84] text-white text-sm font-medium cursor-pointer">Tüm Lezzetleri Göster</button>
             </div>`
      }`;
  }

  function renderMainContent() {
    const info = state.businessInfo;
    const categoryMap = getCategoryMap();

    if (state.activeTab === 'home') {
      return `
        <section class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div class="lg:col-span-6 flex flex-col justify-center space-y-5 relative">
            <div class="flex items-center gap-3.5">
              ${brandMarkSvg('w-14 h-14 sm:w-16 sm:h-16 shrink-0')}
              <div class="min-w-0">
                <p class="font-display text-sm sm:text-base font-semibold text-[#C85E84] tracking-wide">${esc(info.name)}</p>
                <p class="font-script text-xl sm:text-2xl text-[#8B6559] leading-tight">${esc(info.slogan)}</p>
              </div>
            </div>
            <h1 class="font-display text-[clamp(2.15rem,4.4vw,3.65rem)] font-semibold text-[#4A332C] leading-[1.09] tracking-tight text-balance">
              Bugün kendini biraz şımartmaya ne dersin? <span class="text-[#E98EAF]">♡</span>
            </h1>
            <p class="text-base sm:text-lg text-[#8B6559] leading-relaxed max-w-xl">
              En güzel tatlılar, sıcacık kahveler ve keyifli anlar seni bekliyor.
            </p>
            <div class="flex flex-wrap items-center gap-3 pt-1">
              <button type="button" data-action="select-category" data-id="all"
                class="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#C85E84] hover:bg-[#B84F75] text-white font-display font-medium text-base shadow-[0_14px_28px_-12px_rgba(200,94,132,0.72)] transition-all cursor-pointer active:scale-95 min-h-[48px]">
                <span>Tatlılara Göz At</span>${ICON.arrowRight}
              </button>
              <button type="button" data-action="switch-tab" data-tab="favorites"
                class="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white hover:bg-[#F9D6E2]/65 text-[#4A332C] font-medium text-sm shadow-[0_8px_20px_-12px_rgba(139,101,89,0.3)] transition-all cursor-pointer min-h-[48px]">
                <span class="text-[#C85E84]">${ICON.heart(false, 'w-4 h-4')}</span>
                <span>Favorilerim (${state.favorites.length})</span>
              </button>
            </div>
            <div class="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-[#8B6559]">
              <span class="inline-flex items-center gap-1.5 font-script text-xl text-[#C85E84]">${sparkleSvg('w-3.5 h-3.5')}Bugün tatlı kaçamağı günü!</span>
              <span class="inline-flex items-center gap-1.5 font-script text-xl text-[#8B6559]">${strawberrySvg('w-5 h-5')}Kahveni al, keyfine bak.</span>
            </div>
          </div>
          <div class="lg:col-span-6 relative">
            <div class="relative h-full min-h-[260px] sm:min-h-[360px] rounded-[34px] overflow-hidden shadow-[0_24px_54px_-22px_rgba(139,101,89,0.42)] ring-4 ring-white bg-[#F6EBDD]">
              ${renderSafeImg('assets/images/hero.jpg', 'Tatlı Molası vitrin masası', 'center center', 1, 'w-full h-full object-cover', true)}
              <div class="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#4A332C]/55 via-[#4A332C]/20 to-transparent pointer-events-none"></div>
              <div class="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-3">
                <div>
                  <p class="font-script text-2xl text-white leading-none">Bir dilim mutluluk ♡</p>
                  <p class="text-xs sm:text-sm text-white/90 mt-1">Her sabah taze pişen pastalar ve butik kahveler</p>
                </div>
                <div class="hidden sm:block shrink-0">${ribbonSvg('w-12 h-6')}</div>
              </div>
            </div>
          </div>
        </section>

        <section aria-label="Menüde arama" class="max-w-2xl mx-auto w-full">
          <label for="menu-search-input" class="font-display text-lg sm:text-xl font-semibold text-[#4A332C] text-center block mb-3">Canın bugün ne çekiyor?</label>
          <div class="relative flex items-center">
            ${ICON.search}
            <input id="menu-search-input" type="search" value="${esc(state.searchQuery)}" placeholder="Çilekli pasta, latte, kruvasan, milkshake ara..."
              class="search-input w-full pl-12 pr-12 py-4 rounded-full bg-white text-[#4A332C] placeholder:text-[#8B6559]/70 text-[15px] transition-shadow" />
            <button type="button" id="clear-search-btn" data-action="clear-search" aria-label="Aramayı temizle"
              class="${state.searchQuery ? 'flex' : 'hidden'} absolute right-3 w-9 h-9 rounded-full bg-[#FFF8F0] hover:bg-[#F9D6E2] text-[#8B6559] items-center justify-center cursor-pointer">
              ${ICON.x('w-4 h-4')}
            </button>
          </div>
        </section>

        <div id="bubbles-slot">${renderBubbleCategories()}</div>
        <section id="urunler-alani" aria-labelledby="products-section-heading" class="scroll-mt-24 space-y-6">${renderProductsAreaHtml()}</section>
        ${renderAboutSection(false)}`;
    }

    if (state.activeTab === 'menu') {
      return `
        <div class="space-y-10 animate-fade-rise">
          <section class="space-y-4 text-center max-w-2xl mx-auto">
            <span class="font-script text-2xl text-[#C85E84] block">Mutluluk bazen bir kurabiyedir.</span>
            <h1 class="font-display text-3xl sm:text-4xl font-semibold text-[#4A332C]">Dijital Menümüz</h1>
            <label for="menu-search-input" class="block text-base font-medium text-[#8B6559] pt-1">Canın bugün ne çekiyor?</label>
            <div class="relative flex items-center">
              ${ICON.search}
              <input id="menu-search-input" type="search" value="${esc(state.searchQuery)}" placeholder="Pasta, kahve, kruvasan veya içindekilere göre ara..."
                class="search-input w-full pl-12 pr-12 py-3.5 rounded-full bg-white text-[#4A332C] placeholder:text-[#8B6559]/70 text-[15px]" />
              <button type="button" id="clear-search-btn" data-action="clear-search" aria-label="Aramayı temizle"
                class="${state.searchQuery ? 'flex' : 'hidden'} absolute right-3 w-9 h-9 rounded-full bg-[#FFF8F0] hover:bg-[#F9D6E2] text-[#8B6559] items-center justify-center cursor-pointer">
                ${ICON.x('w-4 h-4')}
              </button>
            </div>
          </section>
          <div id="bubbles-slot">${renderBubbleCategories()}</div>
          <section id="urunler-alani" class="scroll-mt-24 space-y-6">${renderProductsAreaHtml()}</section>
        </div>`;
    }

    if (state.activeTab === 'favorites') {
      const favProducts = state.products.filter((p) => state.favorites.includes(p.id));
      return `
        <section class="space-y-8 animate-fade-rise">
          <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#F4B6CC]/45 pb-5">
            <div>
              <span class="font-script text-2xl text-[#C85E84] block leading-none mb-1">Senin tatlı listen ♡</span>
              <h1 class="font-display text-3xl sm:text-4xl font-semibold text-[#4A332C]">Favorilerim</h1>
              <p class="text-sm text-[#8B6559] mt-1 tabular-nums">Beğendiğin ${favProducts.length} lezzet burada saklanıyor</p>
            </div>
            ${favProducts.length > 0 ? `<button type="button" data-action="clear-favorites" class="self-start sm:self-auto px-4 py-2.5 rounded-full bg-white hover:bg-[#F9D6E2] text-[#8B6559] hover:text-[#4A332C] text-sm font-medium transition-colors cursor-pointer">Tümünü Temizle</button>` : ''}
          </div>
          ${
            favProducts.length > 0
              ? `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">${favProducts.map((p) => renderProductCard(p, categoryMap)).join('')}</div>`
              : `<div class="bg-white rounded-[34px] p-10 sm:p-14 text-center space-y-4 shadow-[0_14px_34px_-20px_rgba(139,101,89,0.28)] max-w-xl mx-auto">
                   <div class="w-16 h-16 rounded-full bg-[#F9D6E2]/70 flex items-center justify-center mx-auto text-[#C85E84]">${ICON.heart(false, 'w-7 h-7')}</div>
                   <h2 class="font-display text-2xl font-semibold text-[#4A332C]">Favori listen henüz boş</h2>
                   <p class="text-sm sm:text-base text-[#8B6559] leading-relaxed">Menüdeki ürünlerin üzerindeki kalp simgesine dokunarak en sevdiğin tatlı ve kahveleri burada biriktirebilirsin.</p>
                   <button type="button" data-action="switch-tab" data-tab="menu" class="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#C85E84] hover:bg-[#B84F75] text-white font-display font-medium text-base cursor-pointer transition-colors">
                     <span>Menüye Göz At</span>${ICON.arrowRight}
                   </button>
                 </div>`
          }
        </section>`;
    }

    return `<div class="animate-fade-rise">${renderAboutSection(true)}</div>`;
  }

  function renderApp() {
    const appEl = document.getElementById('app');
    if (!appEl) return;

    const prevSearch = document.getElementById('menu-search-input');
    const wasSearchFocused = prevSearch && document.activeElement === prevSearch;
    const selStart = wasSearchFocused ? prevSearch.selectionStart : null;
    const selEnd = wasSearchFocused ? prevSearch.selectionEnd : null;

    appEl.innerHTML = `
      ${renderHeader()}
      <main class="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-9 pb-28 md:pb-16 space-y-12 sm:space-y-16">
        ${renderMainContent()}
      </main>
      ${renderBottomNav()}`;

    const searchEl = document.getElementById('menu-search-input');
    if (searchEl) {
      if (wasSearchFocused) {
        searchEl.focus();
        if (selStart !== null && selEnd !== null) {
          try {
            searchEl.setSelectionRange(selStart, selEnd);
          } catch (err) {
            // ignore unsupported input type
          }
        }
      }
      searchEl.addEventListener('input', function (e) {
        state.searchQuery = e.target.value;
        const clearBtn = document.getElementById('clear-search-btn');
        if (clearBtn) {
          clearBtn.classList.toggle('hidden', !state.searchQuery);
          clearBtn.classList.toggle('flex', Boolean(state.searchQuery));
        }
        const listSection = document.getElementById('urunler-alani');
        if (listSection) {
          listSection.innerHTML = renderProductsAreaHtml();
        }
      });
    }
  }

  function renderDetailModal() {
    const root = document.getElementById('modal-root');
    if (!root) return;
    if (!state.detailProductId) {
      root.innerHTML = '';
      if (!state.isEditorOpen) document.body.style.overflow = '';
      return;
    }
    const product = state.products.find((p) => p.id === state.detailProductId);
    if (!product) {
      state.detailProductId = null;
      root.innerHTML = '';
      if (!state.isEditorOpen) document.body.style.overflow = '';
      return;
    }
    document.body.style.overflow = 'hidden';
    const catName = getCategoryMap()[product.categoryId] || 'Tatlı Molası';
    const isFav = state.favorites.includes(product.id);
    const allergens = Array.isArray(product.allergens) && product.allergens.length > 0
      ? product.allergens
      : ['Alerjen bilgisi için ekibimize danışabilirsiniz'];
    const hasAllergens = !(allergens.length === 1 && allergens[0].toLocaleLowerCase('tr-TR').includes('içermez'));

    root.innerHTML = `
      <div data-action="close-modal" class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6 bg-[#4A332C]/45 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="detail-modal-title">
        <div data-stop-propagation="true" class="relative w-full max-w-2xl max-h-[90dvh] overflow-y-auto bg-[#FFF8F0] rounded-t-[32px] sm:rounded-[32px] shadow-[0_28px_70px_-20px_rgba(74,51,44,0.45)] animate-fade-rise">
          <div class="sm:hidden w-12 h-1.5 rounded-full bg-[#E98EAF]/45 mx-auto mt-3 mb-1"></div>
          <button type="button" data-action="close-modal" aria-label="Detay penceresini kapat" class="absolute top-4 right-4 z-10 w-11 h-11 rounded-full bg-white/90 hover:bg-white text-[#4A332C] flex items-center justify-center shadow-sm transition-transform active:scale-95 cursor-pointer">
            ${ICON.x('w-5 h-5')}
          </button>
          <div class="relative aspect-[4/3] sm:aspect-[16/10] w-full overflow-hidden bg-[#F6EBDD] sm:rounded-t-[32px]">
            ${renderSafeImg(product.imageUrl, product.name, product.imagePosition, product.imageScale, 'w-full h-full object-cover', true)}
            <div class="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#4A332C]/30 to-transparent pointer-events-none"></div>
          </div>
          <div class="p-6 sm:p-8 space-y-6">
            <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div class="space-y-1">
                <div class="flex items-center gap-2 text-xs font-medium text-[#8B6559]">
                  <span>${esc(catName)}</span>${product.portionNote ? `<span aria-hidden="true">·</span><span>${esc(product.portionNote)}</span>` : ''}
                </div>
                <h2 id="detail-modal-title" class="font-display text-2xl sm:text-3xl font-semibold text-[#4A332C] leading-tight">${esc(product.name)}</h2>
              </div>
              <div class="font-display text-3xl font-semibold text-[#C85E84] tabular-nums whitespace-nowrap shrink-0">${esc(formatPrice(product.price))}</div>
            </div>
            <p class="text-[15px] sm:text-base text-[#4A332C]/90 leading-relaxed">${esc(product.description)}</p>
            <div class="bg-white rounded-3xl p-5 shadow-[0_8px_24px_-18px_rgba(139,101,89,0.3)] space-y-3">
              <div class="flex items-center gap-2 text-[#4A332C]">${ICON.utensils}<h3 class="font-display text-base font-semibold">İçindekiler</h3></div>
              <p class="text-sm text-[#8B6559] leading-relaxed">${esc((product.ingredients || []).join(' · ') || 'Günlük taze malzemeler')}</p>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div class="rounded-3xl p-4 space-y-1.5 ${hasAllergens ? 'bg-[#F9D6E2]/55' : 'bg-[#F6EBDD]/75'}">
                <div class="flex items-center gap-2 text-[#4A332C]">${ICON.alert}<h3 class="font-display text-sm font-semibold">Alerjen Bilgisi</h3></div>
                <p class="text-sm text-[#4A332C]/85 leading-relaxed">${esc(allergens.join(', '))}</p>
              </div>
              <div class="rounded-3xl p-4 bg-[#F6EBDD]/75 space-y-1.5">
                <div class="flex items-center gap-2 text-[#4A332C]"><span class="text-[#C85E84]">${ICON.clock}</span><h3 class="font-display text-sm font-semibold">Hazırlanış Notu</h3></div>
                <p class="text-sm text-[#4A332C]/85 leading-relaxed">${esc(product.prepNote || 'Günlük taze hazırlanır')}</p>
              </div>
            </div>
            ${product.pairingSuggestion ? `<div class="flex items-start gap-3 px-4 py-3.5 rounded-2xl bg-[#FFFDF9] border border-[#F4B6CC]/55">${ICON.coffee}<div class="text-sm text-[#4A332C]"><span class="font-medium">Servis Önerisi: </span><span class="text-[#8B6559]">${esc(product.pairingSuggestion)}</span></div></div>` : ''}
            <div class="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button type="button" data-action="toggle-favorite" data-id="${esc(product.id)}"
                class="flex-1 min-h-[48px] px-6 py-3 rounded-full font-display font-medium text-base flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.98] ${isFav ? 'bg-[#F9D6E2] text-[#C85E84]' : 'bg-[#C85E84] text-white shadow-[0_12px_24px_-12px_rgba(200,94,132,0.75)] hover:bg-[#B84F75]'}">
                ${ICON.heart(isFav, 'w-5 h-5')}<span>${isFav ? 'Favorilerimde Kayıtlı' : 'Favorilere Ekle'}</span>
              </button>
              <button type="button" data-action="close-modal" class="min-h-[48px] px-6 py-3 rounded-full bg-white text-[#4A332C] font-medium text-sm hover:bg-[#F6EBDD] transition-colors flex items-center justify-center gap-2 cursor-pointer">
                ${sparkleSvg('w-3.5 h-3.5')}<span>Menüye Dön</span>
              </button>
            </div>
          </div>
        </div>
      </div>`;
  }

  function renderEditorModal() {
    const root = document.getElementById('editor-root');
    if (!root) return;
    if (!state.isEditorOpen) {
      root.innerHTML = '';
      if (!state.detailProductId) document.body.style.overflow = '';
      return;
    }
    document.body.style.overflow = 'hidden';
    const dInfo = state.draftInfo;
    const dCats = state.draftCategories;
    const dProds = state.draftProducts;
    const noticeClass =
      state.editorNoticeType === 'error'
        ? 'bg-[#C85E84] text-white'
        : 'bg-[#F9D6E2] text-[#4A332C]';

    const draftCatCounts = {};
    dCats.forEach((c) => {
      draftCatCounts[c.id] = 0;
    });
    dProds.forEach((p) => {
      draftCatCounts[p.categoryId] = (draftCatCounts[p.categoryId] || 0) + 1;
    });

    const presetOptionsHtml = PRESET_IMAGES.map(
      (img) => `<option value="${esc(img.value)}">${esc(img.label)}</option>`
    ).join('');

    let tabBodyHtml = '';
    if (state.editorTab === 'products') {
      tabBodyHtml = `
        <div class="bg-white rounded-3xl p-4 sm:p-5 space-y-3 shadow-[0_8px_22px_-16px_rgba(139,101,89,0.28)]">
          <h3 class="font-display text-base font-semibold text-[#4A332C]">Yeni Ürün Ekle</h3>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input id="new-prod-name" type="text" placeholder="Ürün adı (örn. Vişneli Tart)" class="sm:col-span-2 px-4 py-2.5 rounded-2xl bg-[#FFF8F0] border border-[#F4B6CC]/55 text-sm text-[#4A332C]" />
            <input id="new-prod-price" type="number" min="1" step="any" value="145" placeholder="Fiyat (TL)" class="px-4 py-2.5 rounded-2xl bg-[#FFF8F0] border border-[#F4B6CC]/55 text-sm text-[#4A332C] tabular-nums" />
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select id="new-prod-cat" class="px-4 py-2.5 rounded-2xl bg-[#FFF8F0] border border-[#F4B6CC]/55 text-sm text-[#4A332C]">
              ${dCats.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}
            </select>
            <input id="new-prod-desc" type="text" placeholder="Kısa iştah açıcı açıklama" class="sm:col-span-2 px-4 py-2.5 rounded-2xl bg-[#FFF8F0] border border-[#F4B6CC]/55 text-sm text-[#4A332C]" />
          </div>
          <button type="button" data-action="add-product" class="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F9D6E2] hover:bg-[#F4B6CC] text-[#4A332C] text-sm font-medium transition-colors cursor-pointer">${ICON.plus}<span>Listeye Ekle</span></button>
        </div>
        <div class="space-y-3">
          ${dProds
            .map((item) => {
              const isExpanded = state.expandedProductId === item.id;
              return `
            <div class="bg-white rounded-2xl p-3.5 shadow-[0_6px_16px_-14px_rgba(139,101,89,0.28)] space-y-3">
              <div class="flex flex-col sm:flex-row sm:items-center gap-2.5">
                <input type="text" data-draft-id="${esc(item.id)}" data-draft-field="name" value="${esc(item.name)}" aria-label="${esc(item.name)} ürün adı" class="flex-1 px-3 py-2 rounded-xl bg-[#FFF8F0] text-sm font-medium text-[#4A332C]" />
                <div class="flex items-center gap-2 shrink-0">
                  <input type="number" min="1" step="any" data-draft-id="${esc(item.id)}" data-draft-field="price" value="${Number(item.price)}" aria-label="${esc(item.name)} fiyatı" class="w-24 px-3 py-2 rounded-xl bg-[#FFF8F0] text-sm font-semibold text-[#C85E84] tabular-nums text-right" />
                  <span class="text-xs font-medium text-[#8B6559]">TL</span>
                  <button type="button" data-action="toggle-expand-product" data-id="${esc(item.id)}" aria-expanded="${isExpanded}" aria-label="${esc(item.name)} detaylarını düzenle" class="w-9 h-9 rounded-full hover:bg-[#F9D6E2] flex items-center justify-center transition-transform cursor-pointer ${isExpanded ? 'rotate-180' : ''}">${ICON.chevronDown}</button>
                  <button type="button" data-action="delete-product" data-id="${esc(item.id)}" aria-label="${esc(item.name)} ürününü sil" class="w-9 h-9 rounded-full hover:bg-[#F9D6E2] text-[#8B6559] hover:text-[#C85E84] flex items-center justify-center transition-colors cursor-pointer">${ICON.trash}</button>
                </div>
              </div>
              ${
                isExpanded
                  ? `
                <div class="pt-3 border-t border-[#F6EBDD] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <label class="block space-y-1">
                    <span class="font-medium text-[#8B6559]">Kategori</span>
                    <select data-draft-id="${esc(item.id)}" data-draft-field="categoryId" class="w-full px-3 py-2 rounded-xl bg-[#FFF8F0] text-sm text-[#4A332C]">
                      ${dCats.map((c) => `<option value="${esc(c.id)}" ${item.categoryId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
                    </select>
                  </label>
                  <label class="block space-y-1">
                    <span class="font-medium text-[#8B6559]">Porsiyon Notu</span>
                    <input type="text" data-draft-id="${esc(item.id)}" data-draft-field="portionNote" value="${esc(item.portionNote || '')}" class="w-full px-3 py-2 rounded-xl bg-[#FFF8F0] text-sm text-[#4A332C]" />
                  </label>
                  <label class="sm:col-span-2 block space-y-1">
                    <span class="font-medium text-[#8B6559]">Kısa Açıklama</span>
                    <input type="text" data-draft-id="${esc(item.id)}" data-draft-field="shortDescription" value="${esc(item.shortDescription || '')}" class="w-full px-3 py-2 rounded-xl bg-[#FFF8F0] text-sm text-[#4A332C]" />
                  </label>
                  <label class="sm:col-span-2 block space-y-1">
                    <span class="font-medium text-[#8B6559]">Detaylı Açıklama</span>
                    <textarea rows="2" data-draft-id="${esc(item.id)}" data-draft-field="description" class="w-full px-3 py-2 rounded-xl bg-[#FFF8F0] text-sm text-[#4A332C]">${esc(item.description || '')}</textarea>
                  </label>
                  <label class="block space-y-1">
                    <span class="font-medium text-[#8B6559]">İçindekiler (virgülle ayırın)</span>
                    <input type="text" data-draft-id="${esc(item.id)}" data-draft-field="ingredients" value="${esc((item.ingredients || []).join(', '))}" class="w-full px-3 py-2 rounded-xl bg-[#FFF8F0] text-sm text-[#4A332C]" />
                  </label>
                  <label class="block space-y-1">
                    <span class="font-medium text-[#8B6559]">Alerjenler (virgülle ayırın)</span>
                    <input type="text" data-draft-id="${esc(item.id)}" data-draft-field="allergens" value="${esc((item.allergens || []).join(', '))}" class="w-full px-3 py-2 rounded-xl bg-[#FFF8F0] text-sm text-[#4A332C]" />
                  </label>
                  <label class="block space-y-1">
                    <span class="font-medium text-[#8B6559]">Hazırlanış Notu</span>
                    <input type="text" data-draft-id="${esc(item.id)}" data-draft-field="prepNote" value="${esc(item.prepNote || '')}" class="w-full px-3 py-2 rounded-xl bg-[#FFF8F0] text-sm text-[#4A332C]" />
                  </label>
                  <label class="block space-y-1">
                    <span class="font-medium text-[#8B6559]">Servis Önerisi</span>
                    <input type="text" data-draft-id="${esc(item.id)}" data-draft-field="pairingSuggestion" value="${esc(item.pairingSuggestion || '')}" class="w-full px-3 py-2 rounded-xl bg-[#FFF8F0] text-sm text-[#4A332C]" />
                  </label>
                  <label class="block space-y-1">
                    <span class="font-medium text-[#8B6559]">Görsel Yolu / URL</span>
                    <input type="text" list="preset-image-list" data-draft-id="${esc(item.id)}" data-draft-field="imageUrl" value="${esc(item.imageUrl || '')}" class="w-full px-3 py-2 rounded-xl bg-[#FFF8F0] text-sm text-[#4A332C]" />
                  </label>
                  <label class="flex items-center gap-2 pt-5 text-sm font-medium text-[#4A332C] cursor-pointer">
                    <input type="checkbox" data-draft-id="${esc(item.id)}" data-draft-field="featured" ${item.featured ? 'checked' : ''} class="w-4 h-4 accent-[#C85E84]" />
                    <span>Ana sayfada öne çıkar</span>
                  </label>
                </div>`
                  : ''
              }
            </div>`;
            })
            .join('')}
        </div>`;
    } else if (state.editorTab === 'categories') {
      tabBodyHtml = `
        <div class="bg-white rounded-3xl p-4 sm:p-5 space-y-3 shadow-[0_8px_22px_-16px_rgba(139,101,89,0.28)]">
          <h3 class="font-display text-base font-semibold text-[#4A332C]">Yeni Kategori Ekle</h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input id="new-cat-name" type="text" placeholder="Kategori adı (örn. Dondurmalar)" class="px-4 py-2.5 rounded-2xl bg-[#FFF8F0] border border-[#F4B6CC]/55 text-sm text-[#4A332C]" />
            <input id="new-cat-note" type="text" placeholder="Kısa not (örn. El yapımı & serin)" class="px-4 py-2.5 rounded-2xl bg-[#FFF8F0] border border-[#F4B6CC]/55 text-sm text-[#4A332C]" />
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select id="new-cat-tone" aria-label="Kategori renk tonu" class="px-4 py-2.5 rounded-2xl bg-[#FFF8F0] border border-[#F4B6CC]/55 text-sm text-[#4A332C]">
              ${CATEGORY_TONES.map((t) => `<option value="${esc(t.value)}">${esc(t.label)}</option>`).join('')}
            </select>
            <select id="new-cat-shape" aria-label="Kategori baloncuk şekli" class="px-4 py-2.5 rounded-2xl bg-[#FFF8F0] border border-[#F4B6CC]/55 text-sm text-[#4A332C]">
              ${CATEGORY_SHAPES.map((s) => `<option value="${esc(s.value)}">${esc(s.label)}</option>`).join('')}
            </select>
            <input id="new-cat-image" type="text" list="preset-image-list" value="assets/images/strawberry-cake.jpg" placeholder="Görsel yolu / URL" class="px-4 py-2.5 rounded-2xl bg-[#FFF8F0] border border-[#F4B6CC]/55 text-sm text-[#4A332C]" />
          </div>
          <button type="button" data-action="add-category" class="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F9D6E2] hover:bg-[#F4B6CC] text-[#4A332C] text-sm font-medium transition-colors cursor-pointer">${ICON.plus}<span>Kategori Ekle</span></button>
        </div>
        <div class="space-y-3">
          ${dCats
            .map((cat, idx) => {
              const isExpanded = state.expandedCategoryId === cat.id;
              const productCount = draftCatCounts[cat.id] || 0;
              const isFirst = idx === 0;
              const isLast = idx === dCats.length - 1;
              return `
            <div class="bg-white rounded-2xl p-3.5 shadow-[0_6px_16px_-14px_rgba(139,101,89,0.28)] space-y-3">
              <div class="flex flex-col sm:flex-row sm:items-center gap-2.5">
                <div class="flex items-center gap-2.5 flex-1 min-w-0">
                  <div class="bubble-surface bubble-tone-${esc(cat.tone || 'pastel-pink')} shape-${esc(cat.shape || 'round')} w-11 h-11 min-h-[44px] shrink-0 flex items-center justify-center p-1 pointer-events-none" aria-hidden="true">
                    <div class="w-8 h-8 rounded-full overflow-hidden ring-2 ring-white">
                      ${renderSafeImg(cat.imageUrl, cat.name, cat.imagePosition, 1.25, 'w-full h-full object-cover', false)}
                    </div>
                  </div>
                  <input type="text" data-draft-cat-id="${esc(cat.id)}" data-draft-cat-field="name" value="${esc(cat.name)}" aria-label="${esc(cat.name)} kategori adı" class="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[#FFF8F0] text-sm font-medium text-[#4A332C]" />
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <span class="px-2.5 py-1 rounded-full bg-[#FFF8F0] text-[11px] font-medium text-[#8B6559] tabular-nums whitespace-nowrap">${productCount} ürün</span>
                  <button type="button" data-action="move-category" data-id="${esc(cat.id)}" data-dir="up" ${isFirst ? 'disabled' : ''} aria-label="${esc(cat.name)} kategorisini yukarı taşı" class="w-8 h-8 rounded-full hover:bg-[#F9D6E2] text-[#8B6559] hover:text-[#4A332C] flex items-center justify-center transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed">${ICON.arrowUp}</button>
                  <button type="button" data-action="move-category" data-id="${esc(cat.id)}" data-dir="down" ${isLast ? 'disabled' : ''} aria-label="${esc(cat.name)} kategorisini aşağı taşı" class="w-8 h-8 rounded-full hover:bg-[#F9D6E2] text-[#8B6559] hover:text-[#4A332C] flex items-center justify-center transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed">${ICON.arrowDown}</button>
                  <button type="button" data-action="toggle-expand-category" data-id="${esc(cat.id)}" aria-expanded="${isExpanded}" aria-label="${esc(cat.name)} kategori detaylarını düzenle" class="w-9 h-9 rounded-full hover:bg-[#F9D6E2] flex items-center justify-center transition-transform cursor-pointer ${isExpanded ? 'rotate-180' : ''}">${ICON.chevronDown}</button>
                  <button type="button" data-action="delete-category" data-id="${esc(cat.id)}" aria-label="${esc(cat.name)} kategorisini sil" class="w-9 h-9 rounded-full hover:bg-[#F9D6E2] text-[#8B6559] hover:text-[#C85E84] flex items-center justify-center transition-colors cursor-pointer">${ICON.trash}</button>
                </div>
              </div>
              ${
                isExpanded
                  ? `
                <div class="pt-3 border-t border-[#F6EBDD] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <label class="block space-y-1">
                    <span class="font-medium text-[#8B6559]">Kısa Not (baloncuk alt yazısı)</span>
                    <input type="text" data-draft-cat-id="${esc(cat.id)}" data-draft-cat-field="shortNote" value="${esc(cat.shortNote || '')}" class="w-full px-3 py-2 rounded-xl bg-[#FFF8F0] text-sm text-[#4A332C]" />
                  </label>
                  <label class="block space-y-1">
                    <span class="font-medium text-[#8B6559]">Kategori Kodu (id)</span>
                    <input type="text" value="${esc(cat.id)}" disabled class="w-full px-3 py-2 rounded-xl bg-[#F6EBDD]/60 text-sm text-[#8B6559]" />
                  </label>
                  <label class="block space-y-1">
                    <span class="font-medium text-[#8B6559]">Renk Tonu</span>
                    <select data-draft-cat-id="${esc(cat.id)}" data-draft-cat-field="tone" class="w-full px-3 py-2 rounded-xl bg-[#FFF8F0] text-sm text-[#4A332C]">
                      ${CATEGORY_TONES.map((t) => `<option value="${esc(t.value)}" ${cat.tone === t.value ? 'selected' : ''}>${esc(t.label)}</option>`).join('')}
                    </select>
                  </label>
                  <label class="block space-y-1">
                    <span class="font-medium text-[#8B6559]">Baloncuk Şekli</span>
                    <select data-draft-cat-id="${esc(cat.id)}" data-draft-cat-field="shape" class="w-full px-3 py-2 rounded-xl bg-[#FFF8F0] text-sm text-[#4A332C]">
                      ${CATEGORY_SHAPES.map((s) => `<option value="${esc(s.value)}" ${cat.shape === s.value ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
                    </select>
                  </label>
                  <label class="block space-y-1">
                    <span class="font-medium text-[#8B6559]">Görsel Yolu / URL</span>
                    <input type="text" list="preset-image-list" data-draft-cat-id="${esc(cat.id)}" data-draft-cat-field="imageUrl" value="${esc(cat.imageUrl || '')}" class="w-full px-3 py-2 rounded-xl bg-[#FFF8F0] text-sm text-[#4A332C]" />
                  </label>
                  <label class="block space-y-1">
                    <span class="font-medium text-[#8B6559]">Görsel Odak Noktası</span>
                    <input type="text" data-draft-cat-id="${esc(cat.id)}" data-draft-cat-field="imagePosition" value="${esc(cat.imagePosition || 'center center')}" placeholder="center center" class="w-full px-3 py-2 rounded-xl bg-[#FFF8F0] text-sm text-[#4A332C]" />
                  </label>
                </div>`
                  : ''
              }
            </div>`;
            })
            .join('')}
        </div>`;
    } else {
      tabBodyHtml = `
        <div class="bg-white rounded-3xl p-5 space-y-4 shadow-[0_8px_22px_-16px_rgba(139,101,89,0.28)]">
          <label class="block space-y-1.5"><span class="text-xs font-medium text-[#8B6559]">İşletme Adı</span><input data-draft-info="name" type="text" value="${esc(dInfo.name)}" class="w-full px-4 py-2.5 rounded-2xl bg-[#FFF8F0] border border-[#F4B6CC]/55 text-sm text-[#4A332C]" /></label>
          <label class="block space-y-1.5"><span class="text-xs font-medium text-[#8B6559]">Slogan</span><input data-draft-info="slogan" type="text" value="${esc(dInfo.slogan)}" class="w-full px-4 py-2.5 rounded-2xl bg-[#FFF8F0] border border-[#F4B6CC]/55 text-sm text-[#4A332C]" /></label>
          <label class="block space-y-1.5"><span class="text-xs font-medium text-[#8B6559]">Adres</span><textarea data-draft-info="address" rows="2" class="w-full px-4 py-2.5 rounded-2xl bg-[#FFF8F0] border border-[#F4B6CC]/55 text-sm text-[#4A332C]">${esc(dInfo.address)}</textarea></label>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label class="block space-y-1.5"><span class="text-xs font-medium text-[#8B6559]">Telefon</span><input data-draft-info="phone" type="text" value="${esc(dInfo.phone)}" class="w-full px-4 py-2.5 rounded-2xl bg-[#FFF8F0] border border-[#F4B6CC]/55 text-sm text-[#4A332C]" /></label>
            <label class="block space-y-1.5"><span class="text-xs font-medium text-[#8B6559]">Instagram Hesabı</span><input data-draft-info="instagram" type="text" value="${esc(dInfo.instagram)}" class="w-full px-4 py-2.5 rounded-2xl bg-[#FFF8F0] border border-[#F4B6CC]/55 text-sm text-[#4A332C]" /></label>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label class="block space-y-1.5"><span class="text-xs font-medium text-[#8B6559]">Çalışma Saatleri</span><input data-draft-info="workingHours" type="text" value="${esc(dInfo.workingHours)}" class="w-full px-4 py-2.5 rounded-2xl bg-[#FFF8F0] border border-[#F4B6CC]/55 text-sm text-[#4A332C]" /></label>
            <label class="block space-y-1.5"><span class="text-xs font-medium text-[#8B6559]">Harita Bağlantısı</span><input data-draft-info="mapUrl" type="url" value="${esc(dInfo.mapUrl)}" class="w-full px-4 py-2.5 rounded-2xl bg-[#FFF8F0] border border-[#F4B6CC]/55 text-sm text-[#4A332C]" /></label>
          </div>
          <label class="block space-y-1.5"><span class="text-xs font-medium text-[#8B6559]">Hikâye Başlığı</span><input data-draft-info="storyTitle" type="text" value="${esc(dInfo.storyTitle)}" class="w-full px-4 py-2.5 rounded-2xl bg-[#FFF8F0] border border-[#F4B6CC]/55 text-sm text-[#4A332C]" /></label>
          <label class="block space-y-1.5"><span class="text-xs font-medium text-[#8B6559]">Marka Hikâyesi</span><textarea data-draft-info="storyText" rows="3" class="w-full px-4 py-2.5 rounded-2xl bg-[#FFF8F0] border border-[#F4B6CC]/55 text-sm text-[#4A332C]">${esc(dInfo.storyText)}</textarea></label>
        </div>`;
    }

    root.innerHTML = `
      <datalist id="preset-image-list">${presetOptionsHtml}</datalist>
      <div data-action="close-editor" class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6 bg-[#4A332C]/45 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="editor-modal-title">
        <div data-stop-propagation="true" class="w-full max-w-3xl max-h-[90dvh] flex flex-col bg-[#FFF8F0] rounded-t-[32px] sm:rounded-[32px] shadow-[0_28px_70px_-20px_rgba(74,51,44,0.45)] overflow-hidden">
          <div class="flex items-center justify-between gap-4 px-6 py-5 bg-white border-b border-[#F6EBDD]">
            <div>
              <h2 id="editor-modal-title" class="font-display text-xl sm:text-2xl font-semibold text-[#4A332C]">İşletme Düzenleme Paneli</h2>
              <p class="text-xs text-[#8B6559] mt-0.5">Buradaki kayıt bu cihazda yerel önizleme olarak saklanır. Kalıcı yayın için <a href="admin/index.html" class="text-[#C85E84] font-semibold underline hover:no-underline">CMS Paneli</a> veya JSON dışa aktarımı kullanın.</p>
            </div>
            <button type="button" data-action="close-editor" aria-label="Düzenleme panelini kapat" class="w-11 h-11 rounded-full bg-[#FFF8F0] hover:bg-[#F9D6E2] text-[#4A332C] flex items-center justify-center cursor-pointer transition-colors shrink-0">${ICON.x('w-5 h-5')}</button>
          </div>

          <div class="px-6 pt-4 pb-2 flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-2">
              <button type="button" data-action="editor-tab" data-tab="products" class="flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${state.editorTab === 'products' ? 'bg-[#C85E84] text-white' : 'bg-white text-[#4A332C] hover:bg-[#F9D6E2]'}">${ICON.cake('w-4 h-4')}<span>Ürünler (${dProds.length})</span></button>
              <button type="button" data-action="editor-tab" data-tab="categories" class="flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${state.editorTab === 'categories' ? 'bg-[#C85E84] text-white' : 'bg-white text-[#4A332C] hover:bg-[#F9D6E2]'}">${ICON.grid}<span>Kategoriler (${dCats.length})</span></button>
              <button type="button" data-action="editor-tab" data-tab="business" class="flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${state.editorTab === 'business' ? 'bg-[#C85E84] text-white' : 'bg-white text-[#4A332C] hover:bg-[#F9D6E2]'}"><span>İşletme Bilgileri</span></button>
            </div>
            <div class="flex flex-wrap items-center gap-1.5">
              <button type="button" data-action="export-menu" class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white hover:bg-[#F9D6E2] text-[#4A332C] text-[11px] font-medium cursor-pointer shadow-sm">${ICON.download}<span>menu.json</span></button>
              <button type="button" data-action="export-categories" class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white hover:bg-[#F9D6E2] text-[#4A332C] text-[11px] font-medium cursor-pointer shadow-sm">${ICON.download}<span>categories.json</span></button>
              <button type="button" data-action="export-business" class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white hover:bg-[#F9D6E2] text-[#4A332C] text-[11px] font-medium cursor-pointer shadow-sm">${ICON.download}<span>business.json</span></button>
            </div>
          </div>

          ${state.editorNotice ? `<div role="alert" class="mx-6 mt-2 px-4 py-2.5 rounded-2xl text-sm font-medium ${noticeClass}">${esc(state.editorNotice)}</div>` : ''}

          <div class="flex-1 overflow-y-auto px-6 py-4 space-y-5">
            ${tabBodyHtml}
          </div>

          <div class="px-6 py-4 bg-white border-t border-[#F6EBDD] flex flex-wrap items-center justify-between gap-3">
            <button type="button" data-action="reset-all" class="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-medium text-[#8B6559] hover:text-[#4A332C] hover:bg-[#FFF8F0] transition-colors cursor-pointer">${ICON.reset}<span>Varsayılana Sıfırla</span></button>
            <div class="flex items-center gap-2">
              <button type="button" data-action="close-editor" class="px-5 py-2.5 rounded-full text-sm font-medium text-[#4A332C] hover:bg-[#FFF8F0] transition-colors cursor-pointer">Vazgeç</button>
              <button type="button" data-action="save-editor" class="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#C85E84] hover:bg-[#B84F75] text-white text-sm font-medium shadow-[0_10px_20px_-10px_rgba(200,94,132,0.75)] transition-all cursor-pointer">${ICON.save}<span>Kaydet</span></button>
            </div>
          </div>
        </div>
      </div>`;
  }

  function setEditorNotice(message, type) {
    state.editorNotice = message;
    state.editorNoticeType = type || 'info';
  }

  function updateDraftField(el) {
    if (!state.isEditorOpen || !el) return;
    if (el.hasAttribute('data-draft-id')) {
      const id = el.getAttribute('data-draft-id');
      const field = el.getAttribute('data-draft-field');
      const p = state.draftProducts.find((item) => item.id === id);
      if (!p || !field) return;
      if (field === 'price') {
        p.price = Number(el.value);
      } else if (field === 'featured') {
        p.featured = Boolean(el.checked);
      } else if (field === 'ingredients' || field === 'allergens') {
        p[field] = parseListInput(el.value);
      } else {
        p[field] = el.value;
      }
    } else if (el.hasAttribute('data-draft-cat-id')) {
      const id = el.getAttribute('data-draft-cat-id');
      const field = el.getAttribute('data-draft-cat-field');
      const c = state.draftCategories.find((item) => item.id === id);
      if (!c || !field) return;
      c[field] = el.value;
    } else if (el.hasAttribute('data-draft-info')) {
      const field = el.getAttribute('data-draft-info');
      if (state.draftInfo && Object.prototype.hasOwnProperty.call(state.draftInfo, field)) {
        state.draftInfo[field] = el.value;
      }
    }
  }

  // Merkezi tıklama yönlendirici
  document.addEventListener('click', function (e) {
    const trigger = e.target.closest('[data-action]');
    if (!trigger) return;

    const action = trigger.getAttribute('data-action');

    // Backdrop'a değil modal içeriğine tıklandıysa yoksay
    if (
      (action === 'close-modal' || action === 'close-editor') &&
      e.target.closest('[data-stop-propagation]') &&
      !trigger.matches('button')
    ) {
      return;
    }

    if (action === 'switch-tab') {
      state.activeTab = trigger.getAttribute('data-tab') || 'home';
      renderApp();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (action === 'select-category') {
      const id = trigger.getAttribute('data-id') || 'all';
      state.selectedCategoryId = id !== 'all' && state.selectedCategoryId === id ? 'all' : id;
      if (state.activeTab !== 'home' && state.activeTab !== 'menu') state.activeTab = 'menu';
      renderApp();
      setTimeout(() => {
        const target = document.getElementById('urunler-alani');
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
      return;
    }

    if (action === 'clear-search') {
      state.searchQuery = '';
      renderApp();
      const input = document.getElementById('menu-search-input');
      if (input) input.focus();
      return;
    }

    if (action === 'clear-filters') {
      state.searchQuery = '';
      state.selectedCategoryId = 'all';
      renderApp();
      return;
    }

    if (action === 'toggle-favorite') {
      const id = trigger.getAttribute('data-id');
      const item = state.products.find((p) => p.id === id);
      const idx = state.favorites.indexOf(id);
      if (idx >= 0) {
        state.favorites.splice(idx, 1);
        showToast(item ? `${item.name} favorilerden çıkarıldı` : 'Favorilerden çıkarıldı');
      } else {
        state.favorites.push(id);
        showToast(item ? `${item.name} favorilere eklendi ♡` : 'Favorilere eklendi ♡');
      }
      writeStorage(STORAGE_KEYS.favorites, state.favorites);
      renderApp();
      if (state.detailProductId) renderDetailModal();
      return;
    }

    if (action === 'clear-favorites') {
      state.favorites = [];
      writeStorage(STORAGE_KEYS.favorites, state.favorites);
      showToast('Favori listen temizlendi');
      renderApp();
      return;
    }

    if (action === 'open-detail') {
      state.detailProductId = trigger.getAttribute('data-id');
      renderDetailModal();
      return;
    }

    if (action === 'close-modal') {
      state.detailProductId = null;
      renderDetailModal();
      return;
    }

    if (action === 'open-editor') {
      state.isEditorOpen = true;
      state.editorTab = trigger.getAttribute('data-tab') || 'products';
      state.expandedProductId = null;
      state.expandedCategoryId = null;
      setEditorNotice('', 'info');
      state.draftInfo = clone(state.businessInfo);
      state.draftCategories = clone(state.categories);
      state.draftProducts = clone(state.products);
      renderEditorModal();
      return;
    }

    if (action === 'close-editor') {
      state.isEditorOpen = false;
      renderEditorModal();
      return;
    }

    if (action === 'editor-tab') {
      state.editorTab = trigger.getAttribute('data-tab') || 'products';
      setEditorNotice('', 'info');
      renderEditorModal();
      return;
    }

    if (action === 'toggle-expand-product') {
      const id = trigger.getAttribute('data-id');
      state.expandedProductId = state.expandedProductId === id ? null : id;
      renderEditorModal();
      return;
    }

    if (action === 'toggle-expand-category') {
      const id = trigger.getAttribute('data-id');
      state.expandedCategoryId = state.expandedCategoryId === id ? null : id;
      renderEditorModal();
      return;
    }

    if (action === 'add-category') {
      const nameInput = document.getElementById('new-cat-name');
      const noteInput = document.getElementById('new-cat-note');
      const toneInput = document.getElementById('new-cat-tone');
      const shapeInput = document.getElementById('new-cat-shape');
      const imageInput = document.getElementById('new-cat-image');
      const name = nameInput ? nameInput.value.trim() : '';
      const shortNote = noteInput ? noteInput.value.trim() : '';
      const tone = toneInput ? toneInput.value : 'pastel-pink';
      const shape = shapeInput ? shapeInput.value : 'round';
      const imageUrl = imageInput ? imageInput.value.trim() : '';

      if (!name) {
        setEditorNotice('Lütfen yeni kategori için bir ad girin.', 'error');
        renderEditorModal();
        return;
      }

      const existingIds = new Set(state.draftCategories.map((c) => c.id));
      let baseId = slugify(name) || 'kategori';
      let newId = baseId;
      let suffix = 2;
      while (existingIds.has(newId)) {
        newId = baseId + '-' + suffix;
        suffix++;
      }

      state.draftCategories.push({
        id: newId,
        name: name,
        shortNote: shortNote || 'Günün seçkisi',
        tone: tone,
        shape: shape,
        imageUrl: imageUrl || 'assets/images/strawberry-cake.jpg',
        imagePosition: 'center center',
      });
      state.expandedCategoryId = newId;
      setEditorNotice('Yeni kategori taslağa eklendi. Değişiklikleri kaydetmeyi unutmayın.', 'info');
      renderEditorModal();
      return;
    }

    if (action === 'move-category') {
      const id = trigger.getAttribute('data-id');
      const dir = trigger.getAttribute('data-dir');
      const idx = state.draftCategories.findIndex((c) => c.id === id);
      if (idx < 0) return;
      const targetIdx = dir === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= state.draftCategories.length) return;
      const temp = state.draftCategories[idx];
      state.draftCategories[idx] = state.draftCategories[targetIdx];
      state.draftCategories[targetIdx] = temp;
      renderEditorModal();
      return;
    }

    if (action === 'delete-category') {
      const id = trigger.getAttribute('data-id');
      if (state.draftCategories.length <= 1) {
        setEditorNotice('En az 1 kategori bulunmalıdır.', 'error');
        renderEditorModal();
        return;
      }
      const usedCount = state.draftProducts.filter((p) => p.categoryId === id).length;
      if (usedCount > 0) {
        setEditorNotice(
          `Bu kategoride ${usedCount} ürün bulunuyor. Silmeden önce ürünleri başka bir kategoriye taşıyın veya silin.`,
          'error'
        );
        renderEditorModal();
        return;
      }
      state.draftCategories = state.draftCategories.filter((c) => c.id !== id);
      if (state.expandedCategoryId === id) state.expandedCategoryId = null;
      setEditorNotice('Kategori taslaktan kaldırıldı. Kaydedince geçerli olur.', 'info');
      renderEditorModal();
      return;
    }

    if (action === 'add-product') {
      const nameInput = document.getElementById('new-prod-name');
      const priceInput = document.getElementById('new-prod-price');
      const catInput = document.getElementById('new-prod-cat');
      const descInput = document.getElementById('new-prod-desc');
      const name = nameInput ? nameInput.value.trim() : '';
      const price = priceInput ? Number(priceInput.value) : 0;
      const catId = catInput ? catInput.value : (state.draftCategories[0] ? state.draftCategories[0].id : 'pastalar');
      const desc = descInput ? descInput.value.trim() : '';

      if (!name) {
        setEditorNotice('Lütfen yeni ürün için bir ad girin.', 'error');
        renderEditorModal();
        return;
      }
      if (!Number.isFinite(price) || price <= 0) {
        setEditorNotice('Lütfen 0’dan büyük geçerli bir fiyat girin.', 'error');
        renderEditorModal();
        return;
      }

      const cat = state.draftCategories.find((c) => c.id === catId);
      const baseId = slugify(name) || 'ozel-urun';
      const newId = baseId + '-' + Date.now().toString(36);
      state.draftProducts.unshift({
        id: newId,
        categoryId: catId,
        name: name,
        shortDescription: desc || 'Özenle hazırlanan günlük butik lezzet.',
        description: desc || `${name}: Günlük taze malzemelerle butik mutfağımızda hazırlanan özel lezzetimiz.`,
        price: price,
        imageUrl: cat ? cat.imageUrl : 'assets/images/strawberry-cake.jpg',
        imagePosition: cat ? cat.imagePosition : 'center center',
        imageScale: 1.15,
        ingredients: ['Günlük taze malzemeler'],
        allergens: ['İçerik bilgisi için lütfen ekibimize danışın'],
        portionNote: '1 porsiyon',
        prepNote: 'Günlük taze hazırlanır',
        featured: false,
        pairingSuggestion: '',
      });
      state.expandedProductId = newId;
      setEditorNotice('Yeni ürün taslağa eklendi. Değişiklikleri kaydetmeyi unutmayın.', 'info');
      renderEditorModal();
      return;
    }

    if (action === 'delete-product') {
      const id = trigger.getAttribute('data-id');
      state.draftProducts = state.draftProducts.filter((p) => p.id !== id);
      if (state.expandedProductId === id) state.expandedProductId = null;
      setEditorNotice('Ürün taslaktan kaldırıldı. Kaydedince geçerli olur.', 'info');
      renderEditorModal();
      return;
    }

    if (action === 'export-menu') {
      downloadJsonFile('menu.json', { products: state.draftProducts });
      return;
    }

    if (action === 'export-categories') {
      downloadJsonFile('categories.json', { categories: state.draftCategories });
      return;
    }

    if (action === 'export-business') {
      downloadJsonFile('business.json', state.draftInfo);
      return;
    }

    if (action === 'save-editor') {
      const invalidCat = state.draftCategories.find((c) => !String(c.name || '').trim());
      if (invalidCat) {
        state.editorTab = 'categories';
        setEditorNotice('Tüm kategorilerin adı dolu olmalıdır.', 'error');
        renderEditorModal();
        return;
      }

      const invalidProduct = state.draftProducts.find(
        (p) => !String(p.name || '').trim() || !Number.isFinite(Number(p.price)) || Number(p.price) <= 0
      );
      if (invalidProduct) {
        state.editorTab = 'products';
        setEditorNotice('Tüm ürünlerin adı dolu ve fiyatı 0’dan büyük olmalıdır.', 'error');
        renderEditorModal();
        return;
      }

      if (!String(state.draftInfo.name || '').trim()) {
        state.editorTab = 'business';
        setEditorNotice('İşletme adı boş bırakılamaz.', 'error');
        renderEditorModal();
        return;
      }

      state.businessInfo = clone(state.draftInfo);
      state.categories = clone(state.draftCategories);
      state.products = clone(state.draftProducts);
      if (state.selectedCategoryId !== 'all' && !state.categories.some((c) => c.id === state.selectedCategoryId)) {
        state.selectedCategoryId = 'all';
      }
      state.favorites = pruneFavorites(state.favorites, state.products);
      state.hasLocalOverride = true;

      const ok1 = writeStorage(STORAGE_KEYS.business, state.businessInfo);
      const ok2 = writeStorage(STORAGE_KEYS.categories, state.categories);
      const ok3 = writeStorage(STORAGE_KEYS.products, state.products);
      const ok4 = writeStorage(STORAGE_KEYS.hasLocalOverride, true);
      writeStorage(STORAGE_KEYS.favorites, state.favorites);

      updateDocumentMeta();
      state.isEditorOpen = false;
      renderEditorModal();
      renderApp();
      if (ok1 && ok2 && ok3 && ok4) {
        showToast('Menü, kategoriler ve işletme bilgileri bu cihazda güncellendi.');
      }
      return;
    }

    if (action === 'reset-all') {
      state.businessInfo = clone(baseBusinessInfo);
      state.categories = clone(baseCategories);
      state.products = clone(baseProducts);
      state.favorites = pruneFavorites(state.favorites, state.products);
      state.selectedCategoryId = 'all';
      state.searchQuery = '';
      state.hasLocalOverride = false;
      removeStorage(STORAGE_KEYS.business);
      removeStorage(STORAGE_KEYS.categories);
      removeStorage(STORAGE_KEYS.products);
      removeStorage(STORAGE_KEYS.hasLocalOverride);
      writeStorage(STORAGE_KEYS.favorites, state.favorites);
      updateDocumentMeta();
      state.isEditorOpen = false;
      renderEditorModal();
      renderApp();
      showToast('Menü, kategoriler ve işletme bilgileri canlı sürüme sıfırlandı.');
      return;
    }
  });

  // Editör içi canlı taslak güncelleme (input + change for select/checkbox)
  document.addEventListener('input', function (e) {
    updateDraftField(e.target);
  });

  document.addEventListener('change', function (e) {
    updateDraftField(e.target);
    const t = e.target;
    if (
      state.isEditorOpen &&
      t &&
      t.hasAttribute('data-draft-cat-id') &&
      (t.getAttribute('data-draft-cat-field') === 'tone' ||
        t.getAttribute('data-draft-cat-field') === 'shape' ||
        t.getAttribute('data-draft-cat-field') === 'imageUrl')
    ) {
      renderEditorModal();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (state.isEditorOpen) {
        state.isEditorOpen = false;
        renderEditorModal();
      } else if (state.detailProductId) {
        state.detailProductId = null;
        renderDetailModal();
      }
    }
  });

  // İlk çizim yedek veriyle anında yapılır, ardından canlı JSON dosyaları yüklenir
  renderApp();
  hydrateData();
})();
