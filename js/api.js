/* IpêMercado, api.js
 * Wrapper da DummyJSON normalizado para a estrutura usada no projeto.
 * Doc: https://dummyjson.com/docs/products
 *
 * Por que DummyJSON e não Fake Store?
 *  - 194 produtos (vs. 20)
 *  - 24 categorias (vs. 4)
 *  - desconto, estoque, marca, galeria de imagens, reviews
 *
 * Aqui a gente normaliza para o shape esperado pelo resto do projeto:
 *  { id, title, description, category, price, image, images,
 *    rating: { rate, count }, discountPercentage, stock, brand, reviews }
 */

const API_BASE = 'https://dummyjson.com';

/* Tradução de categorias da API (slug) -> rótulos em PT-BR. */
const CATEGORY_LABELS = {
  'beauty': 'Beleza',
  'fragrances': 'Perfumes',
  'furniture': 'Móveis',
  'groceries': 'Mercearia',
  'home-decoration': 'Decoração',
  'kitchen-accessories': 'Cozinha',
  'laptops': 'Notebooks',
  'mens-shirts': 'Camisas masculinas',
  'mens-shoes': 'Calçados masculinos',
  'mens-watches': 'Relógios masculinos',
  'mobile-accessories': 'Acessórios celular',
  'motorcycle': 'Motocicletas',
  'skin-care': 'Cuidados com a pele',
  'smartphones': 'Smartphones',
  'sports-accessories': 'Esportes',
  'sunglasses': 'Óculos de sol',
  'tablets': 'Tablets',
  'tops': 'Blusas',
  'vehicle': 'Automotivo',
  'womens-bags': 'Bolsas',
  'womens-dresses': 'Vestidos',
  'womens-jewellery': 'Joias',
  'womens-shoes': 'Calçados femininos',
  'womens-watches': 'Relógios femininos',
};

function normalizeProduct(p) {
  if (!p || !p.id) return null;
  return {
    id: p.id,
    title: p.title,
    description: p.description,
    category: p.category,
    price: p.price,
    image: p.thumbnail || (p.images && p.images[0]) || '',
    images: Array.isArray(p.images) && p.images.length ? p.images : [p.thumbnail].filter(Boolean),
    rating: {
      rate: typeof p.rating === 'number' ? p.rating : (p.rating?.rate ?? 0),
      count: Array.isArray(p.reviews) ? p.reviews.length : (p.rating?.count ?? 0),
    },
    discountPercentage: p.discountPercentage || 0,
    stock: typeof p.stock === 'number' ? p.stock : 0,
    brand: p.brand || null,
    reviews: Array.isArray(p.reviews) ? p.reviews : [],
    availabilityStatus: p.availabilityStatus || null,
    sku: p.sku || null,
    warranty: p.warrantyInformation || null,
    shippingInformation: p.shippingInformation || null,
    returnPolicy: p.returnPolicy || null,
    tags: Array.isArray(p.tags) ? p.tags : [],
  };
}

const IpeAPI = {
  async getProducts() {
    const res = await fetch(`${API_BASE}/products?limit=0`);
    if (!res.ok) throw new Error(`Falha ao buscar produtos (${res.status})`);
    const data = await res.json();
    const products = (data.products || []).map(normalizeProduct).filter(Boolean);
    return products;
  },

  async getCategories() {
    const res = await fetch(`${API_BASE}/products/category-list`);
    if (!res.ok) throw new Error(`Falha ao buscar categorias (${res.status})`);
    const list = await res.json();
    /* Garante que seja array de strings (slugs). */
    return Array.isArray(list) ? list.map((c) => (typeof c === 'string' ? c : c.slug)) : [];
  },

  async getProduct(id) {
    const res = await fetch(`${API_BASE}/products/${encodeURIComponent(id)}`);
    if (!res.ok) throw new Error(`Produto ${id} não encontrado (${res.status})`);
    const p = await res.json();
    const normalized = normalizeProduct(p);
    if (!normalized) throw new Error('Produto inválido');
    return normalized;
  },

  labelForCategory(cat) {
    return CATEGORY_LABELS[cat] || cat;
  },

  /* === TRADUÇÃO ===
   * Usa a MyMemory API (https://mymemory.translated.net/doc/spec.php).
   * Free tier: 1000 chars/dia/IP sem email, 50k com email.
   * Cache em localStorage por hash do texto fonte, primeira visita
   * traduz, próximas são instantâneas e não consomem cota.
   *
   * Retorna: { text, translated: bool }
   *  - text:        o texto final (traduzido ou original)
   *  - translated:  true se veio do cache OU da API com sucesso
   */
  async translate(text, { from = 'en', to = 'pt-BR' } = {}) {
    if (!text || typeof text !== 'string' || text.length < 2) {
      return { text, translated: false };
    }

    const key = TRANSLATE_KEY_PREFIX + simpleHash(text);

    /* Cache hit */
    try {
      const cached = localStorage.getItem(key);
      if (cached) return { text: cached, translated: true };
    } catch {}

    /* API call */
    try {
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(from)}|${encodeURIComponent(to)}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Tradução: ${res.status}`);
      const data = await res.json();
      const translated = data?.responseData?.translatedText;
      const ok = translated && Number(data.responseStatus) === 200 && translated.toLowerCase() !== text.toLowerCase();
      if (ok) {
        try { localStorage.setItem(key, translated); } catch {}
        return { text: translated, translated: true };
      }
    } catch (err) {
      console.warn('[Ipê] Tradução falhou:', err.message);
    }
    return { text, translated: false };
  },
};

const TRANSLATE_KEY_PREFIX = 'ipemercado:tr:';

/* Hash determinístico curto pra usar como chave de cache. */
function simpleHash(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  }
  return Math.abs(h).toString(36);
}

window.IpeAPI = IpeAPI;
