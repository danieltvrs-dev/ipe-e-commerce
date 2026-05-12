/* IpêMercado, orders.js
 * Storage de pedidos confirmados em localStorage. Status dinâmico
 * calculado pela idade do pedido (separando → a caminho → entregue).
 *
 * Schema:
 *   {
 *     id: 'IPE-XXXXX-AB12',
 *     createdAt: 1730000000000,
 *     items: [{ id, title, price, image, category, qty }],
 *     subtotal, shipping, discount, total, coupon,
 *     address: { cep, rua, num, complemento, bairro, cidade, uf },
 *     payment: { method: 'pix'|'credit'|'boleto', last4?: '1234', name?: '...' },
 *     etaDays: 3
 *   }
 *
 * Status é COMPUTADO no momento da leitura:
 *   - createdAt < 30min          → 'separando'
 *   - 30min ≤ createdAt < 2 dias → 'a_caminho'
 *   - createdAt ≥ 2 dias         → 'entregue'
 */

const ORDERS_KEY = 'ipemercado:orders';

const STATUS_LABELS = {
  separando: 'Em separação',
  a_caminho: 'A caminho',
  entregue: 'Entregue',
};

const STATUS_STEPS = ['separando', 'a_caminho', 'entregue'];

const IpeOrders = {
  read() {
    try {
      const raw = localStorage.getItem(ORDERS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },

  write(orders) {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
    window.dispatchEvent(new CustomEvent('ipe:orders-changed', { detail: { orders } }));
  },

  save(order) {
    const orders = this.read();
    orders.unshift(order); // mais recente primeiro
    this.write(orders);
    return order;
  },

  byId(id) {
    return this.read().find((o) => o.id === id) || null;
  },

  count() {
    return this.read().length;
  },

  /* Total já gasto em todos os pedidos (em BRL, considerando que total já tá em BRL). */
  totalSpent() {
    return this.read().reduce((sum, o) => sum + (o.total || 0), 0);
  },

  /* Status computado pela idade do pedido (efeito demo de pedido andando) */
  computeStatus(order) {
    if (!order || !order.createdAt) return 'separando';
    const ageMs = Date.now() - order.createdAt;
    const HALF_HOUR = 30 * 60 * 1000;
    const TWO_DAYS = 2 * 24 * 60 * 60 * 1000;
    if (ageMs < HALF_HOUR) return 'separando';
    if (ageMs < TWO_DAYS) return 'a_caminho';
    return 'entregue';
  },

  statusLabel(status) { return STATUS_LABELS[status] || status; },
  statusSteps() { return STATUS_STEPS.slice(); },
  statusIndex(status) { return STATUS_STEPS.indexOf(status); },

  /* Gera ID único legível */
  generateId() {
    const ts = Date.now().toString(36).toUpperCase();
    const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
    return `IPE-${ts}-${rand}`;
  },

  /* Limpa tudo (usado em "esquecer pedidos" do conta) */
  clear() { this.write([]); },
};

window.IpeOrders = IpeOrders;
