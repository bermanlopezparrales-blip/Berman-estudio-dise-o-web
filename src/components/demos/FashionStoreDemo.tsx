import { useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  Heart,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { STORE_DEMO_IMAGES } from '../../lib/siteData';

interface FashionProduct {
  id: string;
  name: string;
  category: 'Camisas' | 'Vestidos' | 'Pantalones' | 'Sastrería' | 'Básicos' | 'Accesorios';
  priceUsd: number;
  image: string;
  colors: string[];
  sizes: string[];
  fabric: string;
  tag?: string;
}

interface CartItem {
  key: string;
  product: FashionProduct;
  size: string;
  color: string;
  qty: number;
}

const PRODUCTS: FashionProduct[] = [
  {
    id: 'camisa-lino-marfil',
    name: 'Camisa Lino Marfil',
    category: 'Camisas',
    priceUsd: 68,
    image: STORE_DEMO_IMAGES.fashionShirt,
    colors: ['Marfil', 'Arena', 'Blanco puro'],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    fabric: '100% lino europeo lavado',
    tag: 'Más vendida',
  },
  {
    id: 'vestido-midi-arena',
    name: 'Vestido Midi Cruzado Arena',
    category: 'Vestidos',
    priceUsd: 94,
    image: STORE_DEMO_IMAGES.fashionDress,
    colors: ['Arena', 'Salvia', 'Negro'],
    sizes: ['XS', 'S', 'M', 'L'],
    fabric: 'Mezcla fresca de lino y algodón',
    tag: 'Nueva colección',
  },
  {
    id: 'pantalon-plisado-oliva',
    name: 'Pantalón Plisado Oliva',
    category: 'Pantalones',
    priceUsd: 82,
    image: STORE_DEMO_IMAGES.fashionPants,
    colors: ['Oliva', 'Piedra', 'Caqui'],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    fabric: 'Lino de peso medio con pinzas',
    tag: 'Tendencia',
  },
  {
    id: 'bolso-tote-cognac',
    name: 'Bolso Tote Cuero Cognac',
    category: 'Accesorios',
    priceUsd: 118,
    image: STORE_DEMO_IMAGES.fashionBag,
    colors: ['Cognac', 'Negro', 'Espresso'],
    sizes: ['Única'],
    fabric: 'Cuero genuino curtido vegetal',
    tag: 'Edición limitada',
  },
  {
    id: 'sobrecamisa-sarga-grafito',
    name: 'Sobrecamisa Sarga Grafito',
    category: 'Sastrería',
    priceUsd: 89,
    image: STORE_DEMO_IMAGES.fashionJacket,
    colors: ['Grafito', 'Arena', 'Oliva oscuro'],
    sizes: ['S', 'M', 'L', 'XL'],
    fabric: 'Sarga de algodón orgánico 280 g',
  },
  {
    id: 'blazer-estructurado',
    name: 'Blazer Sastrero Natural',
    category: 'Sastrería',
    priceUsd: 138,
    image: STORE_DEMO_IMAGES.fashionHero,
    colors: ['Avena', 'Grafito', 'Oliva'],
    sizes: ['S', 'M', 'L', 'XL'],
    fabric: 'Sarga italiana transpirable',
    tag: 'Premium',
  },
  {
    id: 'polo-pique-marino',
    name: 'Polo Piqué Azul Marino',
    category: 'Básicos',
    priceUsd: 49,
    image: STORE_DEMO_IMAGES.uniforms,
    colors: ['Azul marino', 'Negro', 'Piedra'],
    sizes: ['S', 'M', 'L', 'XL'],
    fabric: 'Algodón peinado de 210 g',
  },
  {
    id: 'camisa-cuello-mao',
    name: 'Camisa Resort Cuello Mao',
    category: 'Camisas',
    priceUsd: 62,
    image: STORE_DEMO_IMAGES.fashionShirt,
    colors: ['Blanco hueso', 'Celeste claro', 'Arena'],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    fabric: 'Lino suave con lavado enzimático',
  },
  {
    id: 'vestido-lino-cinturon',
    name: 'Vestido Camisero con Lazo',
    category: 'Vestidos',
    priceUsd: 88,
    image: STORE_DEMO_IMAGES.fashionDress,
    colors: ['Crema', 'Terracota suave', 'Oliva'],
    sizes: ['XS', 'S', 'M', 'L'],
    fabric: 'Lino belga 165 g',
  },
  {
    id: 'pantalon-chino-arena',
    name: 'Pantalón Chino Corte Recto',
    category: 'Pantalones',
    priceUsd: 74,
    image: STORE_DEMO_IMAGES.fashionPants,
    colors: ['Arena', 'Azul noche', 'Verde musgo'],
    sizes: ['28', '30', '32', '34', '36'],
    fabric: 'Gabardina ligera con 2% elastano',
  },
  {
    id: 'chaqueta-campo-beige',
    name: 'Chaqueta Ligera de Viaje',
    category: 'Sastrería',
    priceUsd: 112,
    image: STORE_DEMO_IMAGES.fashionJacket,
    colors: ['Carbón', 'Taupe', 'Verde pino'],
    sizes: ['S', 'M', 'L', 'XL'],
    fabric: 'Twill hidrofóbico respirable',
  },
  {
    id: 'crossbody-urbano-piel',
    name: 'Cartera Crossbody Compacta',
    category: 'Accesorios',
    priceUsd: 79,
    image: STORE_DEMO_IMAGES.fashionBag,
    colors: ['Cognac', 'Canela', 'Negro mate'],
    sizes: ['Única'],
    fabric: 'Cuero liso con herrajes dorados',
  },
  {
    id: 'camisa-oxford-premium',
    name: 'Camisa Oxford Manga Larga',
    category: 'Camisas',
    priceUsd: 71,
    image: STORE_DEMO_IMAGES.fashionShirt,
    colors: ['Marfil', 'Gris perla', 'Azul cielo'],
    sizes: ['S', 'M', 'L', 'XL'],
    fabric: 'Algodón Oxford doble hilo',
  },
  {
    id: 'delantal-atelier-lino',
    name: 'Delantal Editorial en Lino',
    category: 'Accesorios',
    priceUsd: 42,
    image: STORE_DEMO_IMAGES.uniforms,
    colors: ['Natural crudo', 'Arena', 'Grafito'],
    sizes: ['Única'],
    fabric: 'Lino grueso para café y cocina',
  },
  {
    id: 'conjunto-sastreria-relax',
    name: 'Set Sastrería Relaxed Fit',
    category: 'Básicos',
    priceUsd: 149,
    image: STORE_DEMO_IMAGES.fashionHero,
    colors: ['Beige natural', 'Negro', 'Hueso'],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    fabric: 'Blazer + pantalón en lino mezcla',
    tag: 'Ahorra 15%',
  },
];

const CATEGORIES = ['Todo', 'Camisas', 'Vestidos', 'Pantalones', 'Sastrería', 'Básicos', 'Accesorios'] as const;

export function FashionStoreDemo({ isMobile }: { isMobile: boolean }) {
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('Todo');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'destacados' | 'menor' | 'mayor'>('destacados');
  const [wishlist, setWishlist] = useState<string[]>(['vestido-midi-arena']);
  const [showWishlistOnly, setShowWishlistOnly] = useState(false);

  const [selectedProduct, setSelectedProduct] = useState<FashionProduct | null>(null);
  const [pickSize, setPickSize] = useState('M');
  const [pickColor, setPickColor] = useState('');

  const [cart, setCart] = useState<CartItem[]>([
    {
      key: 'camisa-lino-marfil-M-Marfil',
      product: PRODUCTS[0],
      size: 'M',
      color: 'Marfil',
      qty: 1,
    },
  ]);
  const [cartOpen, setCartOpen] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [couponApplied, setCouponApplied] = useState(false);
  const [couponMsg, setCouponMsg] = useState('');

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'sinpe' | 'tarjeta' | 'contraentrega'>('sinpe');
  const [orderConfirmed, setOrderConfirmed] = useState<string | null>(null);
  const [toast, setToast] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2200);
  };

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = PRODUCTS.filter((p) => {
      const catOk = category === 'Todo' || p.category === category;
      const wishOk = !showWishlistOnly || wishlist.includes(p.id);
      const qOk = !q || p.name.toLowerCase().includes(q) || p.fabric.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
      return catOk && wishOk && qOk;
    });
    if (sortBy === 'menor') return [...list].sort((a, b) => a.priceUsd - b.priceUsd);
    if (sortBy === 'mayor') return [...list].sort((a, b) => b.priceUsd - a.priceUsd);
    return list;
  }, [category, search, showWishlistOnly, sortBy, wishlist]);

  const totalItems = cart.reduce((acc, item) => acc + item.qty, 0);
  const subtotal = cart.reduce((acc, item) => acc + item.product.priceUsd * item.qty, 0);
  const discount = couponApplied ? Math.round(subtotal * 0.1) : 0;
  const shipping = subtotal - discount >= 120 || subtotal === 0 ? 0 : 7;
  const total = Math.max(0, subtotal - discount + shipping);

  const toggleWishlist = (id: string) => {
    setWishlist((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      showToast(prev.includes(id) ? 'Eliminado de favoritos' : 'Guardado en favoritos');
      return next;
    });
  };

  const addToCart = (product: FashionProduct, size: string, color: string) => {
    const key = `${product.id}-${size}-${color}`;
    setCart((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) => (i.key === key ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { key, product, size, color, qty: 1 }];
    });
    setSelectedProduct(null);
    showToast(`${product.name} (${size}) añadido`);
  };

  const updateQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.key === key ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  };

  const applyCoupon = () => {
    if (couponInput.trim().toUpperCase() === 'BERMAN10') {
      setCouponApplied(true);
      setCouponMsg('Cupón BERMAN10 aplicado: 10% de descuento.');
    } else {
      setCouponApplied(false);
      setCouponMsg('Prueba el código BERMAN10 para obtener 10%.');
    }
  };

  const handleCheckout = (e: FormEvent) => {
    e.preventDefault();
    const orderNum = `AW-${Math.floor(10000 + Math.random() * 89999)}`;
    setOrderConfirmed(orderNum);
    setCart([]);
    setCouponApplied(false);
  };

  return (
    <div className="relative bg-[#FAF8F5] text-stone-900 min-h-[600px]">
      {/* Barra promocional */}
      <div className="bg-stone-900 px-4 py-2 text-center text-[11px] font-medium text-stone-100">
        Envío gratis desde $120 · Usa el código <span className="font-mono text-amber-300">BERMAN10</span> para 10% off
      </div>

      {/* Header de la tienda */}
      <header className="sticky top-0 z-10 border-b border-stone-200 bg-white/95 px-4 py-3 backdrop-blur-sm">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setCategory('Todo');
              setShowWishlistOnly(false);
              setSearch('');
            }}
            className="font-display text-base font-extrabold tracking-tight text-stone-900 whitespace-nowrap"
          >
            Aura Wear
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowWishlistOnly((v) => !v)}
              className={`inline-flex h-9 items-center gap-1 rounded-full border px-2.5 text-xs font-medium transition-colors ${
                showWishlistOnly
                  ? 'border-stone-900 bg-stone-900 text-white'
                  : 'border-stone-200 text-stone-700 hover:bg-stone-100'
              }`}
              aria-label="Ver favoritos"
            >
              <Heart className={`h-3.5 w-3.5 ${showWishlistOnly ? 'fill-current' : ''}`} />
              <span className="font-mono tabular-nums">{wishlist.length}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setOrderConfirmed(null);
                setCartOpen(true);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-stone-900 px-3 text-xs font-semibold text-white hover:bg-stone-700 transition-colors whitespace-nowrap"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span className="font-mono tabular-nums">{totalItems}</span>
              {!isMobile && <span className="font-mono tabular-nums">· ${total}</span>}
            </button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <div className={`grid ${isMobile ? 'grid-cols-1' : 'grid-cols-12'} bg-white border-b border-stone-200`}>
        <div className={`${isMobile ? 'p-5' : 'col-span-6 p-10'} flex flex-col justify-center`}>
          <p className="text-xs font-medium text-amber-800">Colección Temporada 2026</p>
          <h2 className={`mt-2 font-display font-bold tracking-tight text-stone-900 leading-[1.08] ${isMobile ? 'text-2xl' : 'text-4xl'}`}>
            Moda atemporal diseñada para el clima tropical
          </h2>
          <p className="mt-2.5 text-xs sm:text-sm leading-relaxed text-stone-600">
            Lino europeo, sastrería ligera y básicos esenciales con compra directa por SINPE Móvil, tarjeta o WhatsApp.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCategory('Vestidos')}
              className="rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-700"
            >
              Ver vestidos
            </button>
            <button
              type="button"
              onClick={() => setCategory('Camisas')}
              className="rounded-lg border border-stone-300 px-4 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-100"
            >
              Ver camisas
            </button>
          </div>
        </div>
        <div className={`${isMobile ? 'h-48' : 'col-span-6 h-80'} relative overflow-hidden bg-stone-200`}>
          <img
            src={STORE_DEMO_IMAGES.fashionHero}
            alt="Colección Aura Wear"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        </div>
      </div>

      {/* Filtros y búsqueda */}
      <div className="px-4 py-5 space-y-4">
        <div className={`flex ${isMobile ? 'flex-col gap-3' : 'items-center justify-between gap-4'}`}>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  setShowWishlistOnly(false);
                }}
                className={`rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  category === cat && !showWishlistOnly
                    ? 'bg-stone-900 text-white'
                    : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className={`flex items-center gap-2 ${isMobile ? 'w-full' : ''}`}>
            <div className={`relative ${isMobile ? 'flex-1' : 'w-56'}`}>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar prenda o tela..."
                className="w-full rounded-lg border border-stone-200 bg-white pl-8 pr-3 py-2 text-xs focus:border-stone-900 focus:outline-none"
              />
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'destacados' | 'menor' | 'mayor')}
              aria-label="Ordenar prendas"
              className="rounded-lg border border-stone-200 bg-white px-2.5 py-2 text-xs text-stone-700 focus:border-stone-900 focus:outline-none"
            >
              <option value="destacados">Destacados</option>
              <option value="menor">Menor precio</option>
              <option value="mayor">Mayor precio</option>
            </select>
          </div>
        </div>

        <p className="text-xs text-stone-500">
          Mostrando <span className="font-mono font-semibold text-stone-900">{filteredProducts.length}</span> de <span className="font-mono">{PRODUCTS.length}</span> prendas disponibles
        </p>

        {/* Grilla de productos */}
        {filteredProducts.length === 0 ? (
          <div className="rounded-xl border border-stone-200 bg-white p-10 text-center text-xs text-stone-500">
            No encontramos prendas con ese filtro.
          </div>
        ) : (
          <div className={`grid gap-4 ${isMobile ? 'grid-cols-1' : 'grid-cols-2 lg:grid-cols-4'}`}>
            {filteredProducts.map((product) => {
              const liked = wishlist.includes(product.id);
              return (
                <article
                  key={product.id}
                  className="overflow-hidden rounded-xl border border-stone-200 bg-white flex flex-col"
                >
                  <div className="relative aspect-square bg-stone-100 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedProduct(product);
                        setPickSize(product.sizes.includes('M') ? 'M' : product.sizes[0]);
                        setPickColor(product.colors[0]);
                      }}
                      className="h-full w-full block"
                    >
                      <img
                        src={product.image}
                        alt={product.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover hover:scale-105 transition-transform duration-300"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleWishlist(product.id)}
                      aria-label="Guardar en favoritos"
                      className="absolute right-2.5 top-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-stone-800 shadow-sm hover:bg-white"
                    >
                      <Heart className={`h-4 w-4 ${liked ? 'fill-rose-600 text-rose-600' : ''}`} />
                    </button>
                    {product.tag && (
                      <span className="absolute left-2.5 top-2.5 rounded bg-stone-900/90 px-2 py-0.5 text-[10px] font-semibold text-white">
                        {product.tag}
                      </span>
                    )}
                  </div>

                  <div className="p-3.5 flex flex-1 flex-col">
                    <p className="text-[11px] text-stone-500">{product.category} · {product.colors.length} tonos</p>
                    <h3 className="mt-0.5 text-sm font-semibold text-stone-900">{product.name}</h3>
                    <p className="mt-1 font-mono text-sm font-bold text-stone-900 tabular-nums">${product.priceUsd} USD</p>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedProduct(product);
                        setPickSize(product.sizes.includes('M') ? 'M' : product.sizes[0]);
                        setPickColor(product.colors[0]);
                      }}
                      className="mt-auto pt-3 w-full"
                    >
                      <span className="block w-full rounded-lg bg-stone-900 py-2 text-center text-xs font-semibold text-white hover:bg-stone-700 transition-colors">
                        Elegir talla y añadir
                      </span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal de selección de talla y color */}
      {selectedProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          onClick={() => setSelectedProduct(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-52 bg-stone-100">
              <img src={selectedProduct.image} alt={selectedProduct.name} referrerPolicy="no-referrer" className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                aria-label="Cerrar"
                className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-stone-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <p className="text-xs text-stone-500">{selectedProduct.fabric}</p>
                <div className="mt-0.5 flex items-baseline justify-between gap-2">
                  <h4 className="text-lg font-bold text-stone-900">{selectedProduct.name}</h4>
                  <span className="font-mono text-base font-bold tabular-nums">${selectedProduct.priceUsd}</span>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-stone-700 mb-1.5">Color</p>
                <div className="flex flex-wrap gap-1.5">
                  {selectedProduct.colors.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setPickColor(c)}
                      className={`rounded-md border px-3 py-1.5 text-xs font-medium ${
                        pickColor === c ? 'border-stone-900 bg-stone-900 text-white' : 'border-stone-200 text-stone-700'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-stone-700 mb-1.5">Talla</p>
                <div className="flex flex-wrap gap-1.5">
                  {selectedProduct.sizes.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setPickSize(s)}
                      className={`min-w-[40px] rounded-md border px-2.5 py-1.5 text-xs font-mono font-semibold ${
                        pickSize === s ? 'border-stone-900 bg-stone-900 text-white' : 'border-stone-200 text-stone-700'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => addToCart(selectedProduct, pickSize, pickColor || selectedProduct.colors[0])}
                className="w-full rounded-lg bg-stone-900 py-3 text-xs font-semibold text-white hover:bg-stone-700"
              >
                Agregar al carrito · ${selectedProduct.priceUsd} USD
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Drawer / Modal de carrito y checkout simulado */}
      {cartOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/55"
          onClick={() => {
            setCartOpen(false);
            setCheckoutOpen(false);
          }}
        >
          <div
            className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
              <h4 className="font-display text-base font-bold">
                {orderConfirmed ? 'Pedido confirmado' : checkoutOpen ? 'Finalizar compra (Demo)' : `Tu carrito (${totalItems})`}
              </h4>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  setCheckoutOpen(false);
                }}
                aria-label="Cerrar carrito"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-stone-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {orderConfirmed ? (
              <div className="p-6 my-auto text-center space-y-4">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                  <Check className="h-6 w-6" />
                </span>
                <h5 className="text-lg font-bold">¡Gracias por probar el flujo!</h5>
                <p className="text-xs leading-relaxed text-stone-600">
                  Orden de demostración <span className="font-mono font-semibold">{orderConfirmed}</span> registrada para <span className="font-semibold">{customerName || 'cliente'}</span>. En la versión final se conecta con tu pasarela o SINPE Móvil.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setOrderConfirmed(null);
                    setCheckoutOpen(false);
                    setCartOpen(false);
                  }}
                  className="rounded-lg bg-stone-900 px-5 py-2.5 text-xs font-semibold text-white"
                >
                  Seguir explorando
                </button>
              </div>
            ) : checkoutOpen ? (
              <form onSubmit={handleCheckout} className="flex-1 overflow-y-auto p-5 space-y-4">
                <p className="text-xs text-stone-500">
                  Simulación interactiva sin cargo real. Completa los campos para ver la confirmación.
                </p>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nombre completo"
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Teléfono / WhatsApp"
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-stone-700">Método de pago</p>
                  {(
                    [
                      ['sinpe', 'SINPE Móvil (Costa Rica)'],
                      ['tarjeta', 'Tarjeta de crédito / débito'],
                      ['contraentrega', 'Pago contra entrega'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setPaymentMethod(val)}
                      className={`w-full rounded-lg border px-3 py-2.5 text-left text-xs font-medium ${
                        paymentMethod === val ? 'border-stone-900 bg-stone-900 text-white' : 'border-stone-200 text-stone-700'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="border-t border-stone-200 pt-3 flex justify-between text-sm font-bold">
                  <span>Total a pagar</span>
                  <span className="font-mono tabular-nums">${total} USD</span>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setCheckoutOpen(false)}
                    className="rounded-lg border border-stone-300 px-4 py-2.5 text-xs font-semibold text-stone-700"
                  >
                    Atrás
                  </button>
                  <button
                    type="submit"
                    className="flex-1 rounded-lg bg-stone-900 py-2.5 text-xs font-semibold text-white hover:bg-stone-700"
                  >
                    Confirmar pedido demo
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto p-5 space-y-4">
                  {cart.length === 0 ? (
                    <p className="py-12 text-center text-xs text-stone-500">
                      Tu carrito está vacío. Agrega una prenda para probar el checkout.
                    </p>
                  ) : (
                    cart.map((item) => (
                      <div key={item.key} className="flex gap-3 border-b border-stone-100 pb-4">
                        <img
                          src={item.product.image}
                          alt={item.product.name}
                          referrerPolicy="no-referrer"
                          className="h-16 w-16 rounded-lg object-cover bg-stone-100 shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-stone-900 truncate">{item.product.name}</p>
                          <p className="text-[11px] text-stone-500">Talla {item.size} · {item.color}</p>
                          <div className="mt-2 flex items-center justify-between">
                            <div className="inline-flex items-center gap-1 rounded-md border border-stone-200 px-1 py-0.5">
                              <button type="button" onClick={() => updateQty(item.key, -1)} className="p-0.5" aria-label="Menos">
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="font-mono text-xs px-1.5 tabular-nums">{item.qty}</span>
                              <button type="button" onClick={() => updateQty(item.key, 1)} className="p-0.5" aria-label="Más">
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                            <span className="font-mono text-xs font-bold tabular-nums">${item.product.priceUsd * item.qty}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => updateQty(item.key, -item.qty)}
                          aria-label="Eliminar"
                          className="text-stone-400 hover:text-rose-600 self-start"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))
                  )}

                  {cart.length > 0 && (
                    <div className="space-y-2 pt-2">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={couponInput}
                          onChange={(e) => setCouponInput(e.target.value)}
                          placeholder="Cupón (ej. BERMAN10)"
                          className="flex-1 rounded-lg border border-stone-300 px-3 py-1.5 text-xs uppercase font-mono"
                        />
                        <button
                          type="button"
                          onClick={applyCoupon}
                          className="rounded-lg bg-stone-100 px-3 py-1.5 text-xs font-semibold text-stone-800 hover:bg-stone-200"
                        >
                          Aplicar
                        </button>
                      </div>
                      {couponMsg && <p className="text-[11px] text-amber-800">{couponMsg}</p>}
                    </div>
                  )}
                </div>

                {cart.length > 0 && (
                  <div className="border-t border-stone-200 p-5 space-y-2 text-xs">
                    <div className="flex justify-between text-stone-600">
                      <span>Subtotal</span>
                      <span className="font-mono tabular-nums">${subtotal} USD</span>
                    </div>
                    {discount > 0 && (
                      <div className="flex justify-between text-emerald-700">
                        <span>Descuento (10%)</span>
                        <span className="font-mono tabular-nums">-${discount} USD</span>
                      </div>
                    )}
                    <div className="flex justify-between text-stone-600">
                      <span className="inline-flex items-center gap-1"><Truck className="h-3.5 w-3.5" /> Envío</span>
                      <span className="font-mono tabular-nums">{shipping === 0 ? 'Gratis' : `$${shipping} USD`}</span>
                    </div>
                    <div className="flex justify-between border-t border-stone-200 pt-2 text-sm font-bold text-stone-900">
                      <span>Total</span>
                      <span className="font-mono tabular-nums">${total} USD</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCheckoutOpen(true)}
                      className="mt-2 w-full rounded-lg bg-stone-900 py-3 text-xs font-semibold text-white hover:bg-stone-700"
                    >
                      Ir a pagar (Demo)
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-stone-900 px-4 py-2 text-xs font-semibold text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
