import { useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  GitCompare,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import { STORE_DEMO_IMAGES } from '../../lib/siteData';

interface TechProduct {
  id: string;
  name: string;
  category: 'Teléfonos' | 'Laptops' | 'Tablets' | 'Smartwatch' | 'Audio';
  baseUsd: number;
  image: string;
  variants: Array<{ label: string; deltaUsd: number }>;
  specs: { chip: string; pantalla: string; bateria: string; camara: string };
  badge?: string;
}

interface TechCartItem {
  key: string;
  product: TechProduct;
  variant: string;
  unitPrice: number;
  warranty: boolean;
  qty: number;
}

const TECH_PRODUCTS: TechProduct[] = [
  {
    id: 'titan-pro-16',
    name: 'Titan Pro 16 Max',
    category: 'Teléfonos',
    baseUsd: 1099,
    image: STORE_DEMO_IMAGES.techPhone,
    variants: [
      { label: '256 GB', deltaUsd: 0 },
      { label: '512 GB', deltaUsd: 180 },
      { label: '1 TB', deltaUsd: 350 },
    ],
    specs: {
      chip: 'Octa-Core 3nm Pro',
      pantalla: '6.7" OLED 120 Hz',
      bateria: '5,000 mAh · Carga rápida',
      camara: 'Triple 48 MP + Telefoto',
    },
    badge: 'Entrega hoy',
  },
  {
    id: 'airbook-14-m',
    name: 'AirBook Aluminum 14',
    category: 'Laptops',
    baseUsd: 1249,
    image: STORE_DEMO_IMAGES.techLaptop,
    variants: [
      { label: '16GB / 512GB', deltaUsd: 0 },
      { label: '24GB / 1TB', deltaUsd: 260 },
    ],
    specs: {
      chip: 'Serie M Ultra eficiente',
      pantalla: '14.2" Retina antirreflejo',
      bateria: 'Hasta 18 horas',
      camara: 'WebCam 1080p estudio',
    },
    badge: 'Cuotas 0%',
  },
  {
    id: 'slatepad-pro-11',
    name: 'SlatePad Pro 11 + Stylus',
    category: 'Tablets',
    baseUsd: 699,
    image: STORE_DEMO_IMAGES.techTablet,
    variants: [
      { label: '128 GB Wi-Fi', deltaUsd: 0 },
      { label: '256 GB Wi-Fi', deltaUsd: 120 },
      { label: '512 GB + 5G', deltaUsd: 280 },
    ],
    specs: {
      chip: 'Octa-Core Studio M3',
      pantalla: '11" Liquid 120 Hz',
      bateria: '12 horas continuas',
      camara: '12 MP ultra angular',
    },
    badge: 'Incluye lápiz',
  },
  {
    id: 'chronox-titan-watch',
    name: 'ChronoX Titanium Watch',
    category: 'Smartwatch',
    baseUsd: 349,
    image: STORE_DEMO_IMAGES.techWatch,
    variants: [
      { label: '41 mm GPS', deltaUsd: 0 },
      { label: '45 mm GPS + LTE', deltaUsd: 90 },
    ],
    specs: {
      chip: 'Dual-Core Salud HD',
      pantalla: 'AMOLED zafiro 2,000 nits',
      bateria: 'Hasta 72 horas',
      camara: 'Sensores ECG + SpO2',
    },
    badge: 'Nuevo',
  },
  {
    id: 'sonora-anc-studio',
    name: 'Sonora Studio ANC',
    category: 'Audio',
    baseUsd: 289,
    image: STORE_DEMO_IMAGES.techAudio,
    variants: [
      { label: 'Negro mate', deltaUsd: 0 },
      { label: 'Titanio gris', deltaUsd: 15 },
    ],
    specs: {
      chip: 'Procesador de audio HD',
      pantalla: 'Controles táctiles',
      bateria: '40 horas con ANC',
      camara: '6 micrófonos adaptativos',
    },
  },
  {
    id: 'pulse-buds-air',
    name: 'Pulse Buds Pro Wireless',
    category: 'Audio',
    baseUsd: 179,
    image: STORE_DEMO_IMAGES.techEarbuds,
    variants: [
      { label: 'Blanco perla', deltaUsd: 0 },
      { label: 'Grafito', deltaUsd: 10 },
    ],
    specs: {
      chip: 'Bluetooth 5.4 Low Latency',
      pantalla: 'Estuche USB-C inalámbrico',
      bateria: '32 h totales con estuche',
      camara: 'Cancelación activa 42 dB',
    },
    badge: 'Más vendido',
  },
  {
    id: 'nova-5g-lite',
    name: 'Nova 5G 128 GB',
    category: 'Teléfonos',
    baseUsd: 469,
    image: STORE_DEMO_IMAGES.techPhone,
    variants: [
      { label: '128 GB', deltaUsd: 0 },
      { label: '256 GB', deltaUsd: 70 },
    ],
    specs: {
      chip: 'Snap Series 7 5G',
      pantalla: '6.5" AMOLED 90 Hz',
      bateria: '5,200 mAh',
      camara: 'Dual 50 MP nocturna',
    },
  },
  {
    id: 'titan-air-15',
    name: 'Titan Air 15 Slim',
    category: 'Teléfonos',
    baseUsd: 789,
    image: STORE_DEMO_IMAGES.techPhone,
    variants: [
      { label: '256 GB', deltaUsd: 0 },
      { label: '512 GB', deltaUsd: 140 },
    ],
    specs: {
      chip: 'Flagship 4nm Lite',
      pantalla: '6.3" OLED HDR',
      bateria: '4,600 mAh · Carga Mag',
      camara: 'Triple 48 MP cine',
    },
  },
  {
    id: 'workstation-pro-16',
    name: 'WorkBook Pro 16" Studio',
    category: 'Laptops',
    baseUsd: 1899,
    image: STORE_DEMO_IMAGES.techLaptop,
    variants: [
      { label: '32GB / 1TB', deltaUsd: 0 },
      { label: '64GB / 2TB', deltaUsd: 420 },
    ],
    specs: {
      chip: '14-Core Workstation Pro',
      pantalla: '16.2" Mini-LED 120 Hz',
      bateria: 'Hasta 20 horas',
      camara: '3 puertos Thunderbolt + HDMI',
    },
    badge: 'Para creadores',
  },
  {
    id: 'ultrabook-go-13',
    name: 'Ultrabook Go 13 Escolar',
    category: 'Laptops',
    baseUsd: 649,
    image: STORE_DEMO_IMAGES.techLaptop,
    variants: [
      { label: '8GB / 256GB', deltaUsd: 0 },
      { label: '16GB / 512GB', deltaUsd: 130 },
    ],
    specs: {
      chip: 'Intel Core Ultra 5',
      pantalla: '13.3" IPS Full HD',
      bateria: '14 horas ligeras',
      camara: 'Peso pluma 1.15 kg',
    },
  },
  {
    id: 'slatepad-air-13',
    name: 'SlatePad Max 13 OLED',
    category: 'Tablets',
    baseUsd: 979,
    image: STORE_DEMO_IMAGES.techTablet,
    variants: [
      { label: '256 GB', deltaUsd: 0 },
      { label: '512 GB', deltaUsd: 180 },
    ],
    specs: {
      chip: 'Serie M Pro 10-Core',
      pantalla: '13" Tandem OLED',
      bateria: '14 horas productividad',
      camara: 'Compatible teclado magnético',
    },
  },
  {
    id: 'tabnote-mini-8',
    name: 'TabNote Mini 8.5"',
    category: 'Tablets',
    baseUsd: 389,
    image: STORE_DEMO_IMAGES.techTablet,
    variants: [
      { label: '64 GB', deltaUsd: 0 },
      { label: '128 GB', deltaUsd: 80 },
    ],
    specs: {
      chip: 'Hexa-Core eficiente',
      pantalla: '8.5" Antirreflejo lectura',
      bateria: '11 horas lectura/video',
      camara: 'Ideal viajes y notas',
    },
  },
  {
    id: 'chronox-active-sport',
    name: 'ChronoX Active Trail',
    category: 'Smartwatch',
    baseUsd: 219,
    image: STORE_DEMO_IMAGES.techWatch,
    variants: [
      { label: '42 mm Negro', deltaUsd: 0 },
      { label: '44 mm Titanio', deltaUsd: 40 },
    ],
    specs: {
      chip: 'GPS Doble Frecuencia',
      pantalla: 'Always-On 5 ATM agua',
      bateria: '10 días por carga',
      camara: 'Ritmo cardíaco y sueño',
    },
  },
  {
    id: 'pulse-buds-lite',
    name: 'Pulse Buds Lite Sport',
    category: 'Audio',
    baseUsd: 95,
    image: STORE_DEMO_IMAGES.techEarbuds,
    variants: [
      { label: 'Blanco perla', deltaUsd: 0 },
      { label: 'Negro carbón', deltaUsd: 0 },
    ],
    specs: {
      chip: 'Audio dinámico IPX5',
      pantalla: 'Resistencia sudor/lluvia',
      bateria: '28 h con estuche',
      camara: 'Modo transparencia',
    },
  },
  {
    id: 'sonora-desk-headset',
    name: 'Sonora Office ANC Pro',
    category: 'Audio',
    baseUsd: 229,
    image: STORE_DEMO_IMAGES.techAudio,
    variants: [
      { label: 'USB-C + Bluetooth', deltaUsd: 0 },
      { label: 'Con base de carga', deltaUsd: 35 },
    ],
    specs: {
      chip: 'Voz HD con filtro de ruido',
      pantalla: 'Multipunto 2 equipos',
      bateria: '36 horas llamadas',
      camara: 'Ideal teletrabajo',
    },
  },
];

const TECH_CATEGORIES = ['Todo', 'Teléfonos', 'Laptops', 'Tablets', 'Smartwatch', 'Audio'] as const;

export function TechStoreDemo({ isMobile }: { isMobile: boolean }) {
  const [category, setCategory] = useState<(typeof TECH_CATEGORIES)[number]>('Todo');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'destacados' | 'menor' | 'mayor'>('destacados');
  const [variantChoice, setVariantChoice] = useState<Record<string, number>>({});
  const [compareIds, setCompareIds] = useState<string[]>(['titan-pro-16', 'airbook-14-m']);
  const [compareOpen, setCompareOpen] = useState(false);
  const [months, setMonths] = useState<6 | 12>(12);

  const [cart, setCart] = useState<TechCartItem[]>([
    {
      key: 'titan-pro-16-256 GB',
      product: TECH_PRODUCTS[0],
      variant: '256 GB',
      unitPrice: 1099,
      warranty: false,
      qty: 1,
    },
  ]);
  const [cartOpen, setCartOpen] = useState(false);
  const [promoInput, setPromoInput] = useState('');
  const [promoOk, setPromoOk] = useState(false);
  const [checkoutMode, setCheckoutMode] = useState(false);
  const [buyerName, setBuyerName] = useState('');
  const [deliveryMode, setDeliveryMode] = useState<'express' | 'retiro'>('express');
  const [orderId, setOrderId] = useState<string | null>(null);
  const [toast, setToast] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2200);
  };

  const visibleProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = TECH_PRODUCTS.filter((p) => {
      const catOk = category === 'Todo' || p.category === category;
      const qOk = !q || p.name.toLowerCase().includes(q) || p.specs.chip.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
      return catOk && qOk;
    });
    if (sortBy === 'menor') return [...list].sort((a, b) => a.baseUsd - b.baseUsd);
    if (sortBy === 'mayor') return [...list].sort((a, b) => b.baseUsd - a.baseUsd);
    return list;
  }, [category, search, sortBy]);

  const addToCart = (p: TechProduct) => {
    const idx = variantChoice[p.id] || 0;
    const v = p.variants[idx] || p.variants[0];
    const unitPrice = p.baseUsd + v.deltaUsd;
    const key = `${p.id}-${v.label}`;
    setCart((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) => (i.key === key ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { key, product: p, variant: v.label, unitPrice, warranty: false, qty: 1 }];
    });
    showToast(`${p.name} (${v.label}) añadido`);
  };

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const subtotal = cart.reduce(
    (sum, i) => sum + (i.unitPrice + (i.warranty ? 59 : 0)) * i.qty,
    0
  );
  const discount = promoOk ? Math.round(subtotal * 0.05) : 0;
  const shipping = deliveryMode === 'express' && subtotal > 0 ? 10 : 0;
  const total = Math.max(0, subtotal - discount + shipping);
  const itemCount = cart.reduce((sum, i) => sum + i.qty, 0);

  const handleConfirmOrder = (e: FormEvent) => {
    e.preventDefault();
    setOrderId(`TZ-${Math.floor(10000 + Math.random() * 89999)}`);
    setCart([]);
    setPromoOk(false);
  };

  const comparedItems = TECH_PRODUCTS.filter((p) => compareIds.includes(p.id));

  return (
    <div className="relative bg-[#F5F7FB] text-slate-900 min-h-[600px]">
      <header className="sticky top-0 z-10 bg-[#0B1220] text-white px-4 py-3 border-b border-white/10">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-display text-base font-extrabold tracking-tight whitespace-nowrap">
              TechZone CR
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-white/15 px-2.5 text-xs font-medium text-slate-200 hover:bg-white/10"
            >
              <GitCompare className="h-3.5 w-3.5" />
              <span className="font-mono">{compareIds.length}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOrderId(null);
                setCartOpen(true);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 text-xs font-semibold text-white hover:bg-[#1D4ED8] whitespace-nowrap"
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              <span className="font-mono tabular-nums">{itemCount}</span>
              {!isMobile && <span className="font-mono tabular-nums">· ${total.toLocaleString()}</span>}
            </button>
          </div>
        </div>
      </header>

      {/* Banner principal */}
      <div className={`bg-[#0B1220] text-white px-5 ${isMobile ? 'py-6' : 'py-10 px-8'} grid ${isMobile ? 'grid-cols-1 gap-5' : 'grid-cols-12 gap-8 items-center'}`}>
        <div className={isMobile ? '' : 'col-span-7'}>
          <p className="text-xs font-medium text-sky-300">Tecnología original · Garantía local 12 meses</p>
          <h2 className={`mt-2 font-display font-extrabold tracking-tight leading-[1.08] ${isMobile ? 'text-2xl' : 'text-4xl'}`}>
            Teléfonos, laptops y audio con cuotas y entrega rápida
          </h2>
          <p className="mt-2.5 text-xs sm:text-sm text-slate-300 leading-relaxed">
            Compara especificaciones, elige capacidad de almacenamiento y calcula tus cuotas mensuales sin salir del catálogo. Usa <span className="font-mono text-sky-300">TECH5</span> para 5% en demo.
          </p>
          <div className="mt-4 inline-flex items-center gap-1 rounded-lg bg-white/10 p-1 text-xs">
            <button
              type="button"
              onClick={() => setMonths(6)}
              className={`rounded-md px-3 py-1 font-medium ${months === 6 ? 'bg-white text-slate-900' : 'text-slate-200'}`}
            >
              6 cuotas 0%
            </button>
            <button
              type="button"
              onClick={() => setMonths(12)}
              className={`rounded-md px-3 py-1 font-medium ${months === 12 ? 'bg-white text-slate-900' : 'text-slate-200'}`}
            >
              12 cuotas 0%
            </button>
          </div>
        </div>
        <div className={`${isMobile ? 'h-44' : 'col-span-5 h-60'} overflow-hidden rounded-2xl bg-slate-900 border border-white/10`}>
          <img
            src={STORE_DEMO_IMAGES.techPhone}
            alt="Titan Pro 16 Max"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        </div>
      </div>

      {/* Controles y catálogo */}
      <div className="px-4 py-6 space-y-4">
        <div className={`flex ${isMobile ? 'flex-col gap-3' : 'items-center justify-between gap-4'}`}>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {TECH_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  category === cat
                    ? 'bg-[#1D4ED8] text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className={`flex items-center gap-2 ${isMobile ? 'w-full' : ''}`}>
            <div className={`relative ${isMobile ? 'flex-1' : 'w-56'}`}>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar equipo o chip..."
                className="w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 py-2 text-xs focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'destacados' | 'menor' | 'mayor')}
              aria-label="Ordenar equipos"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-700 focus:border-[#1D4ED8] focus:outline-none"
            >
              <option value="destacados">Destacados</option>
              <option value="menor">Menor precio</option>
              <option value="mayor">Mayor precio</option>
            </select>
          </div>
        </div>

        <p className="text-xs text-slate-500">
          Mostrando <span className="font-mono font-semibold text-slate-900">{visibleProducts.length}</span> de <span className="font-mono">{TECH_PRODUCTS.length}</span> equipos tecnológicos
        </p>

        <div className={`grid gap-4 ${isMobile ? 'grid-cols-1' : 'grid-cols-3'}`}>
          {visibleProducts.map((product) => {
            const idx = variantChoice[product.id] || 0;
            const currentVar = product.variants[idx] || product.variants[0];
            const finalPrice = product.baseUsd + currentVar.deltaUsd;
            const monthly = Math.ceil(finalPrice / months);
            const isCompared = compareIds.includes(product.id);

            return (
              <article
                key={product.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white"
              >
                <div className="relative aspect-square bg-slate-900 overflow-hidden">
                  <img
                    src={product.image}
                    alt={product.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  {product.badge && (
                    <span className="absolute left-3 top-3 rounded bg-[#1D4ED8] px-2 py-0.5 text-[10px] font-semibold text-white">
                      {product.badge}
                    </span>
                  )}
                </div>

                <div className="p-4 flex flex-1 flex-col gap-3">
                  <div>
                    <p className="text-[11px] text-slate-500">{product.category}</p>
                    <h3 className="text-base font-bold text-slate-900">{product.name}</h3>
                    <p className="text-xs text-slate-600 mt-0.5">{product.specs.chip} · {product.specs.pantalla}</p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {product.variants.map((v, vIdx) => (
                      <button
                        key={v.label}
                        type="button"
                        onClick={() => setVariantChoice((prev) => ({ ...prev, [product.id]: vIdx }))}
                        className={`rounded-md border px-2.5 py-1 text-[11px] font-mono font-medium transition-colors ${
                          idx === vIdx
                            ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#1D4ED8]'
                            : 'border-slate-200 text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        {v.label}
                      </button>
                    ))}
                  </div>

                  <div className="border-t border-slate-100 pt-3">
                    <p className="font-mono text-xl font-bold text-slate-900 tabular-nums">
                      ${finalPrice.toLocaleString()} <span className="text-xs font-normal text-slate-500">USD</span>
                    </p>
                    <p className="text-[11px] text-[#1D4ED8] font-medium tabular-nums">
                      O {months} cuotas de ${monthly}/mes sin interés
                    </p>
                  </div>

                  <div className="mt-auto flex gap-2">
                    <button
                      type="button"
                      onClick={() => addToCart(product)}
                      className="flex-1 rounded-lg bg-[#0B1220] py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
                    >
                      Añadir
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCompare(product.id)}
                      className={`rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors ${
                        isCompared
                          ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#1D4ED8]'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {isCompared ? 'Comparando' : 'Comparar'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Modal comparador */}
      {compareOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4" onClick={() => setCompareOpen(false)}>
          <div className="w-full max-w-xl rounded-2xl bg-white p-5 shadow-2xl space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h4 className="font-display text-base font-bold">Comparador de equipos</h4>
              <button type="button" onClick={() => setCompareOpen(false)} aria-label="Cerrar"><X className="h-4 w-4" /></button>
            </div>
            {comparedItems.length < 2 ? (
              <p className="text-xs text-slate-500">Selecciona 2 equipos con el botón "Comparar".</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-2 pr-3">Especificación</th>
                      {comparedItems.map((c) => (
                        <th key={c.id} className="py-2 px-2 font-bold text-slate-900">{c.name}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr>
                      <td className="py-2.5 pr-3 text-slate-500">Precio base</td>
                      {comparedItems.map((c) => (
                        <td key={c.id} className="py-2.5 px-2 font-mono font-bold tabular-nums">${c.baseUsd} USD</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-3 text-slate-500">Procesador</td>
                      {comparedItems.map((c) => <td key={c.id} className="py-2.5 px-2">{c.specs.chip}</td>)}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-3 text-slate-500">Pantalla</td>
                      {comparedItems.map((c) => <td key={c.id} className="py-2.5 px-2">{c.specs.pantalla}</td>)}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-3 text-slate-500">Batería</td>
                      {comparedItems.map((c) => <td key={c.id} className="py-2.5 px-2">{c.specs.bateria}</td>)}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-3 text-slate-500">Cámara</td>
                      {comparedItems.map((c) => <td key={c.id} className="py-2.5 px-2">{c.specs.camara}</td>)}
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Drawer de carrito y checkout */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/55" onClick={() => { setCartOpen(false); setCheckoutMode(false); }}>
          <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h4 className="font-display text-base font-bold">
                {orderId ? 'Orden generada' : checkoutMode ? 'Finalizar compra (Demo)' : `Carrito (${itemCount})`}
              </h4>
              <button type="button" onClick={() => { setCartOpen(false); setCheckoutMode(false); }} aria-label="Cerrar"><X className="h-4 w-4" /></button>
            </div>

            {orderId ? (
              <div className="p-6 my-auto text-center space-y-4">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                  <Check className="h-6 w-6" />
                </span>
                <p className="font-bold text-slate-900">Pedido demo {orderId} confirmado</p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Gracias {buyerName || 'cliente'}. Modalidad elegida: {deliveryMode === 'express' ? 'Envío exprés' : 'Retiro en tienda'}. Listo para integrar pasarela bancaria o SINPE Móvil.
                </p>
                <button type="button" onClick={() => { setOrderId(null); setCheckoutMode(false); setCartOpen(false); }} className="rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-xs font-semibold text-white">
                  Volver al catálogo
                </button>
              </div>
            ) : checkoutMode ? (
              <form onSubmit={handleConfirmOrder} className="flex-1 overflow-y-auto p-5 space-y-4">
                <input
                  type="text"
                  required
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder="Tu nombre completo"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDeliveryMode('express')}
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold ${deliveryMode === 'express' ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#1D4ED8]' : 'border-slate-200'}`}
                  >
                    Envío exprés (+$10)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryMode('retiro')}
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold ${deliveryMode === 'retiro' ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#1D4ED8]' : 'border-slate-200'}`}
                  >
                    Retiro gratis
                  </button>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-3 text-sm font-bold">
                  <span>Total</span>
                  <span className="font-mono tabular-nums">${total.toLocaleString()} USD</span>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setCheckoutMode(false)} className="rounded-lg border border-slate-300 px-4 py-2.5 text-xs font-semibold">Atrás</button>
                  <button type="submit" className="flex-1 rounded-lg bg-[#1D4ED8] py-2.5 text-xs font-semibold text-white">Confirmar demo</button>
                </div>
              </form>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto p-5 space-y-4">
                  {cart.length === 0 ? (
                    <p className="py-12 text-center text-xs text-slate-500">Tu carrito está vacío.</p>
                  ) : (
                    cart.map((item) => (
                      <div key={item.key} className="border-b border-slate-100 pb-4 space-y-2">
                        <div className="flex gap-3">
                          <img src={item.product.image} alt={item.product.name} referrerPolicy="no-referrer" className="h-14 w-14 rounded-lg object-cover bg-slate-900 shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-slate-900 truncate">{item.product.name}</p>
                            <p className="text-[11px] font-mono text-slate-500">{item.variant}</p>
                            <div className="mt-1.5 flex items-center justify-between">
                              <div className="inline-flex items-center gap-1 rounded border border-slate-200 px-1 py-0.5">
                                <button type="button" onClick={() => setCart((p) => p.map((x) => x.key === item.key ? { ...x, qty: x.qty - 1 } : x).filter((x) => x.qty > 0))}><Minus className="h-3 w-3" /></button>
                                <span className="font-mono text-xs px-1.5">{item.qty}</span>
                                <button type="button" onClick={() => setCart((p) => p.map((x) => x.key === item.key ? { ...x, qty: x.qty + 1 } : x))}><Plus className="h-3 w-3" /></button>
                              </div>
                              <span className="font-mono text-xs font-bold tabular-nums">${((item.unitPrice + (item.warranty ? 59 : 0)) * item.qty).toLocaleString()}</span>
                            </div>
                          </div>
                          <button type="button" onClick={() => setCart((p) => p.filter((x) => x.key !== item.key))} className="text-slate-400 hover:text-rose-600 self-start">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => setCart((p) => p.map((x) => x.key === item.key ? { ...x, warranty: !x.warranty } : x))}
                          className={`flex w-full items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium ${
                            item.warranty ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-slate-200 text-slate-600'
                          }`}
                        >
                          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                          <span>{item.warranty ? 'Protección contra accidentes incluida (+$59)' : 'Agregar garantía extendida (+$59)'}</span>
                        </button>
                      </div>
                    ))
                  )}

                  {cart.length > 0 && (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value)}
                        placeholder="Cupón (TECH5)"
                        className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-mono uppercase"
                      />
                      <button
                        type="button"
                        onClick={() => setPromoOk(promoInput.trim().toUpperCase() === 'TECH5')}
                        className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold"
                      >
                        Aplicar
                      </button>
                    </div>
                  )}
                </div>

                {cart.length > 0 && (
                  <div className="border-t border-slate-200 p-5 space-y-2 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span>Subtotal</span>
                      <span className="font-mono tabular-nums">${subtotal.toLocaleString()}</span>
                    </div>
                    {discount > 0 && (
                      <div className="flex justify-between text-emerald-700">
                        <span>Cupón TECH5 (5%)</span>
                        <span className="font-mono tabular-nums">-${discount}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-sm font-bold text-slate-900 border-t border-slate-200 pt-2">
                      <span>Total</span>
                      <span className="font-mono tabular-nums">${total.toLocaleString()} USD</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCheckoutMode(true)}
                      className="mt-2 w-full rounded-lg bg-[#1D4ED8] py-3 text-xs font-semibold text-white hover:bg-[#1E40AF]"
                    >
                      Proceder al pago (Demo)
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#0B1220] px-4 py-2 text-xs font-semibold text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
