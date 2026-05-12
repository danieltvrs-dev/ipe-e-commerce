/* IpêMercado, filters.js
 * Lógica pura de busca por nome, filtro de categoria e ordenação.
 */

const IpeFilters = {
  /* Aplica busca + categoria + ordenação a uma lista de produtos. */
  apply(products, { query = '', category = '', sort = 'default' } = {}) {
    let out = products;

    if (category) {
      out = out.filter((p) => p.category === category);
    }

    if (query) {
      const q = query.trim().toLowerCase();
      if (q) {
        out = out.filter((p) => {
          const title = (p.title || '').toLowerCase();
          const desc = (p.description || '').toLowerCase();
          const cat = (p.category || '').toLowerCase();
          const labelPt = IpeAPI.labelForCategory(p.category).toLowerCase();
          return title.includes(q) || desc.includes(q) || cat.includes(q) || labelPt.includes(q);
        });
      }
    }

    out = this.sort(out, sort);
    return out;
  },

  sort(products, mode) {
    const arr = products.slice();
    switch (mode) {
      case 'price-asc':
        return arr.sort((a, b) => a.price - b.price);
      case 'price-desc':
        return arr.sort((a, b) => b.price - a.price);
      case 'rating':
        return arr.sort((a, b) => (b.rating?.rate ?? 0) - (a.rating?.rate ?? 0));
      case 'title':
        return arr.sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'));
      default:
        return arr;
    }
  },

  /* Debounce simples para o input de busca. */
  debounce(fn, wait = 200) {
    let t;
    return function debounced(...args) {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), wait);
    };
  },
};

window.IpeFilters = IpeFilters;
