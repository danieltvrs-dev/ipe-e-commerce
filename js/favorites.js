/* IpêMercado, favorites.js
 * Wishlist persistida em localStorage.
 */

const FAV_KEY = 'ipemercado:favorites';

const IpeFavorites = {
  read() {
    try {
      const raw = localStorage.getItem(FAV_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },

  write(ids) {
    localStorage.setItem(FAV_KEY, JSON.stringify(ids));
    window.dispatchEvent(new CustomEvent('ipe:fav-changed', { detail: { ids } }));
  },

  has(productId) {
    return this.read().includes(Number(productId));
  },

  toggle(productId) {
    const id = Number(productId);
    const list = this.read();
    const idx = list.indexOf(id);
    if (idx >= 0) {
      list.splice(idx, 1);
    } else {
      list.push(id);
    }
    this.write(list);
    return list.includes(id);
  },

  remove(productId) {
    const id = Number(productId);
    this.write(this.read().filter((x) => x !== id));
  },

  count() {
    return this.read().length;
  },
};

window.IpeFavorites = IpeFavorites;

window.addEventListener('storage', (e) => {
  if (e.key === FAV_KEY) {
    window.dispatchEvent(new CustomEvent('ipe:fav-changed', { detail: { ids: IpeFavorites.read() } }));
  }
});
