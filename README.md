<div align="center">

<img src="design-system/assets/logo-preto.png" alt="IpêMercado" height="100" />

# IpêMercado

**Simulação completa de e-commerce/marketplace brasileiro construída do zero em HTML, CSS e JavaScript puros.**

Projeto de portfólio com 10 páginas, ~3.500 linhas de JS, ~4.000 linhas de CSS, **zero framework e zero dependência de build**.

</div>

---

## 📖 Sobre o projeto

IpêMercado é uma simulação realista de marketplace generalista brasileiro inspirado em Mercado Livre e Amazon BR. O nome é um trocadilho com **HiperMercado** (Ipê ≈ Híper), uma loja de tudo, com identidade visual própria baseada na cor amarela do ipê (árvore símbolo do Brasil).

O foco do projeto não foi só construir telas bonitas, mas implementar **fluxos completos** que um e-commerce real tem: do catálogo até o pedido confirmado e o histórico de compras, passando por carrinho, cupons, frete, autenticação e checkout multi-step.

---

## 🎓 O que eu aprendi construindo esse projeto

### Fundamentos de JavaScript que solidifiquei

- **Manipulação direta de DOM** sem jQuery nem framework. Usar `querySelector`, `createElement`, `classList.toggle`, `addEventListener` de forma idiomática.
- **`async`/`await` e Promises** com `fetch()` pra consumir API REST (DummyJSON).
- **Event delegation**, em vez de adicionar listener em cada produto, adiciono no container e uso `e.target.closest('[data-action]')` pra capturar.
- **Custom events** com `CustomEvent` e `dispatchEvent` pra comunicação entre módulos (`ipe:cart-changed`, `ipe:fav-changed`, `ipe:orders-changed`).
- **Debouncing** pra evitar 100 chamadas ao digitar no search (uma função utilitária em `filters.js`).
- **Padrão Module com IIFE**, encapsular código em `(function () { ... })()` pra não vazar variáveis no escopo global.

### Browser APIs que entendi a fundo

| API | Onde usei |
|---|---|
| **`fetch()`** | Consumir DummyJSON pra produtos e categorias |
| **`localStorage`** | Carrinho, favoritos, pedidos, cache de traduções (persiste entre sessões) |
| **`sessionStorage`** | Splash já visto, intent de login (some quando fecha a aba) |
| **`IntersectionObserver`** | Scroll reveals e disparar counters quando entram no viewport (sem listener de scroll, muito mais performático) |
| **`MediaQueryList`** | Detectar `(hover: hover)` pra ativar pause-on-hover só em desktop |
| **`Element.scrollIntoView()`** | Scroll suave pra seções |
| **`document.fonts.ready`** | Dismiss do splash só depois das fontes carregarem |
| **`history.replaceState`** | URL state do catálogo (`?q=&cat=&price=`) sincronizado sem reload |
| **`document.visibilityState`** | Pausar animações quando a aba fica oculta |

### CSS moderno que pratiquei

- **CSS Custom Properties (`--var`)** pra design tokens (cores, espaçamento, fontes). Mudou tudo: 1 linha pra trocar a cor principal do site.
- **`clamp(min, val, max)`** pra tipografia responsiva sem media queries: `font-size: clamp(40px, 6.8vw, 116px)`.
- **CSS Grid** assimétrico com `grid-column: span N` pro layout editorial de moments.
- **Flexbox** pra layouts de cards, navs, listas.
- **`aspect-ratio`** pra cards quadrados perfeitos.
- **`object-fit: contain`** pra imagens de produto.
- **Container queries** (consideradas, mas optei por media queries por compat).
- **Animations + Keyframes**, entries cascade (heroRise, heroFadeUp), pulse, marquee, progress bar do slider.
- **Pseudo-elementos** (`::before`, `::after`) pra decoração sem poluir o HTML.
- **`prefers-reduced-motion`** pra respeitar quem desabilita animações no SO.
- **`prefers-color-scheme: dark`** dentro de SVG pra favicon adaptativo.
- **Logical operators no CSS** com `:not()`, `:nth-child()`, `:placeholder-shown`.

### Padrões de UX que implementei

- **Auth gate com intent**, usuário clica "Pôr no carrinho" sem login → salva intent em `sessionStorage` → redireciona pra login com `?next=` → após login, recupera intent e executa.
- **Cart drawer + cart page**, drawer lateral pro peek rápido, página completa pro checkout. Padrão Amazon.
- **Search autocomplete client-side**, todos os 194 produtos carregam uma vez, filtro acontece no JS (sem API call por keystroke).
- **Page transitions**, fade-out de 200ms antes da navegação. Sensação de SPA mesmo sendo MPA.
- **Splash screen** com session storage flag (aparece só na primeira visita da sessão).
- **Toast system** com 5 variantes e ações (`{ label, onClick }`).
- **Optimistic UI**, quando adiciona ao carrinho, atualiza badge instantaneamente, dispatcha evento, outras partes do site reagem.

### Arquitetura sem framework

Sem React/Vue, eu tive que pensar em **organização de código manualmente**:

- **Separação por responsabilidade**, cada arquivo JS tem uma função clara (api.js só faz fetch, render.js só desenha HTML, cart.js só gerencia carrinho).
- **Globais controlados em `window`**, `window.IpeAPI`, `window.IpeCart`, `window.IpeAuth`, etc. Acessíveis de qualquer página.
- **Page controllers**, cada página tem seu `*-page.js` que faz boot e wire dos eventos específicos.
- **CSS modular**, `reset.css`, `variables.css`, `global.css` pra base; depois um arquivo por página (`home.css`, `produto.css`, etc.).
- **Multi-page architecture**, cada rota é um HTML real, não SPA. Mais simples, melhor SEO, links nativos.

### Conceitos de produto que entendi

- **Onboarding sem fricção**, vitrine pública, login só quando precisa (estilo Amazon/ML).
- **Loops fechados**, checkout salva pedido, pedido aparece em `/pedidos`, conta mostra stats. Sem becos sem saída.
- **Estados vazios humanos**, toda lista vazia tem ilustração + microcopy + CTA pra preencher.
- **Microcopy importa**, "Pôr no carrinho" soa diferente de "Adicionar ao carrinho". Tom brasileiro descontraído consistente em 100% do site.
- **Acessibilidade básica**, `aria-label`, `aria-hidden`, `aria-live`, `focus-visible`, `prefers-reduced-motion`.
- **Mobile-first responsivo**, bottom nav, hamburger drawer, breakpoints em 720px e 920px.

---

## 🧱 Tecnologias usadas

### Stack principal

| Tech | Versão | Por quê |
|---|---|---|
| **HTML5** | – | Semântico (`<article>`, `<section>`, `<nav>`, `<aside>`, `<main>`) |
| **CSS3** | – | Vanilla com custom properties, grid, flexbox, `clamp()`, `aspect-ratio` |
| **JavaScript** | ES2020+ | `async`/`await`, optional chaining, template literals, arrow functions |

**Sem framework. Sem build tooling. Sem dependências de runtime.** O projeto roda 100% no navegador, abrindo direto o HTML.

### APIs externas

| Serviço | Uso | Free tier |
|---|---|---|
| **[DummyJSON](https://dummyjson.com)** | Catálogo de 194 produtos em 24 categorias com fotos, ratings, reviews, estoque, desconto | Ilimitado |
| **[MyMemory Translation](https://mymemory.translated.net)** | Traduz descrições de produto EN → PT-BR automaticamente | 1.000 chars/dia (cache em localStorage mitiga) |
| **[Google Fonts](https://fonts.google.com)** | Space Grotesk, JetBrains Mono, Instrument Serif | Ilimitado |

### Fontes

- **Space Grotesk** (display + body): humanista geométrica, brasileira de coração
- **JetBrains Mono** (labels, UI, dados): mono uppercase com tracking
- **Instrument Serif** (itálico editorial): pra acentos poéticos ("uma história", "achadinhos")

---

## ⚙️ Como o sistema funciona

### Fluxo de dados

```
[Usuário abre página]
        ↓
[HTML carrega + CSS aplica]
        ↓
[JS scripts rodam em ordem]
   api.js → favorites.js → render.js → cart.js → auth.js → ui.js → page-specific.js → polish.js
        ↓
[Page controller faz boot]
   • Lê estado do localStorage (carrinho, favoritos, recém-vistos, pedidos)
   • Chama IpeAPI.getProducts() → fetch DummyJSON
   • IpeRender.productGrid() desenha o HTML
   • Wire dos eventos (clicks, search, drawers)
        ↓
[Usuário interage]
   • Clica "Pôr no carrinho" → IpeCart.add() → dispatchEvent('ipe:cart-changed')
   • Outras partes do site escutam o evento e atualizam (badge, drawer, ribbons)
   • Tudo persiste em localStorage
```

### Persistência (localStorage)

Tudo que precisa sobreviver entre páginas/sessões fica em `localStorage`:

```
ipemercado:cart              ← itens do carrinho (id, qty, price, image, etc)
ipemercado:user              ← usuário logado (fake)
ipemercado:favorites         ← IDs de produtos favoritos
ipemercado:orders            ← histórico de pedidos confirmados
ipemercado:recent            ← últimos 8 produtos vistos
ipemercado:address           ← endereço salvo no checkout
ipemercado:tr:HASH           ← cache de traduções (1 entrada por descrição)
ipemercado:cookies-accepted  ← aceitou cookies LGPD
ipemercado:newsletter        ← e-mail do newsletter signup
```

### Como o slider do hero funciona

```js
// Pseudocódigo do hero-slider.js

show(0)                              // mostra slide 0
↓
setTimeout(() => show(1), 6000ms)    // agenda próximo
↓
6 segundos depois...
↓
show(1) → atualiza .is-active classes em slides+dots
       → re-trigga animações via reset de style.animation
       → agenda show(2) pra dali 6s
```

O segredo do reset de animação: tirar e botar a classe `is-progress` no dot força o navegador a reiniciar a animação CSS (`heroProgress 6s linear`).

### Como o auth gate funciona

Quando o usuário tenta uma ação que exige login (ex: pôr no carrinho):

```js
IpeAuth.requireLogin(
  () => IpeCart.add(product),           // o que fazer se já tá logado
  { type: 'add-to-cart', productId: 5 } // intent pra salvar se não tá
)
```

Por baixo:

```js
if (isLoggedIn()) {
  onAllow()
  return
}
// Salva intent no sessionStorage
sessionStorage.setItem('ipemercado:pending-intent', JSON.stringify(intent))
// Redireciona com ?next= pra voltar ao mesmo lugar
location.href = `login.html?next=${encodeURIComponent(location.pathname)}`
```

Depois do login, a página pra onde voltou (ex: PDP) chama `IpeAuth.takeIntent()` e re-executa a ação. Usuário nem percebe que logou no meio do caminho.

### Como o checkout funciona

Multi-step com state local:

```
State no JS (objeto state):
  step: 1
  address: { cep, rua, num, bairro, cidade, uf }
  payment: { method: 'pix' | 'credit' | 'boleto', ...details }

Step 1 (Endereço): valida campos → state.address = formData
Step 2 (Pagamento): seleciona método → state.payment = formData
Step 3 (Revisão): mostra resumo + checkbox de termos
↓
Confirmar:
  order = { id, items, totals, address, payment, createdAt }
  IpeOrders.save(order) → localStorage
  IpeCart.clear()
  Mostra modal de sucesso
  Redireciona pra /pedidos
```

### Como o status do pedido é "dinâmico"

Não tem servidor, mas mesmo assim o status muda. Por idade:

```js
// orders.js
computeStatus(order) {
  const age = Date.now() - order.createdAt
  if (age < 30 * 60 * 1000) return 'separando'
  if (age < 2 * 24 * 60 * 60 * 1000) return 'a_caminho'
  return 'entregue'
}
```

Compra agora → "separando". Volta amanhã → "a caminho". Volta depois de 2 dias → "entregue". Efeito demo realista sem backend.

### Como a tradução automática funciona

```js
async translate(text) {
  const key = `ipemercado:tr:${simpleHash(text)}`

  // 1. Cache primeiro
  const cached = localStorage.getItem(key)
  if (cached) return cached

  // 2. Senão, MyMemory API
  const res = await fetch(`https://api.mymemory.translated.net/get?q=${text}&langpair=en|pt-BR`)
  const data = await res.json()
  const translated = data?.responseData?.translatedText

  // 3. Salva no cache pra próxima visita ser instantânea
  localStorage.setItem(key, translated)
  return translated
}
```

Primeira visita à PDP traduz e cacheia. Próximas visitas são instantâneas. Quando a cota diária estoura, cache cobre o que já foi visto.

---

## 📂 Estrutura de pastas

```
ipemercado/
├── index.html              ← home
├── catalogo.html           ← catálogo com filtros
├── produto.html            ← PDP
├── carrinho.html           ← carrinho
├── checkout.html           ← checkout 3-step
├── pedidos.html            ← histórico
├── conta.html              ← perfil
├── favoritos.html          ← wishlist
├── login.html              ← entrar/cadastrar
├── 404.html                ← página de erro
├── manifest.json           ← PWA manifest
│
├── css/
│   ├── reset.css           ← reset CSS enxuto
│   ├── variables.css       ← design tokens (cores, fontes, espaçamento)
│   ├── global.css          ← nav, footer, drawers, toast, btns, utilities
│   └── [page].css          ← um arquivo por página
│
├── js/
│   ├── api.js              ← wrapper DummyJSON + tradução + categorias
│   ├── render.js           ← cards, skeletons, mini-cards
│   ├── filters.js          ← busca/cat/sort puros + debounce
│   ├── cart.js             ← IpeCart (CRUD)
│   ├── orders.js           ← IpeOrders (histórico + status)
│   ├── favorites.js        ← IpeFavorites
│   ├── auth.js             ← IpeAuth + intent stash
│   ├── ui.js               ← IpeUI (toasts, drawers, helpers)
│   ├── polish.js           ← scroll reveals, counters, transitions
│   ├── hero-slider.js      ← slider do hero
│   ├── main.js             ← controller da home
│   └── [page]-page.js      ← controller de cada página
│
└── design-system/
    ├── README.md           ← documentação visual da marca
    └── assets/             ← logos PNG + SVG, favicon
```

---

## 🚀 Como rodar localmente

O projeto não tem build step. **Abre `index.html` no navegador e funciona**, exceto que alguns browsers bloqueiam `fetch()` em `file://`. Por isso recomendo um servidor local simples:

### Opção 1: Python (já vem no macOS/Linux)

```bash
python -m http.server 8000
# Acessa: http://localhost:8000
```

### Opção 2: Node (se você já tem)

```bash
npx serve .
```

### Opção 3: VS Code Live Server (recomendado)

Instala a extensão **Live Server** → clica em "Go Live" no rodapé. Hot-reload incluso.

---

## 💡 Decisões técnicas

### Por que sem framework?

Decisão consciente pra:
1. **Provar fundamentos**, saber resolver problemas sem `useState`/`computed`/etc. Quem entende vanilla entende framework.
2. **Performance**, zero bundle, zero hidratação, zero overhead. Carrega em ~200ms.
3. **Simplicidade**, sem npm install, sem build, sem versionamento de deps. Abre HTML e roda.

### Por que multi-page (não SPA)?

1. **SEO nativo**, cada página tem URL real, meta tags, JSON-LD.
2. **Links nativos**, botão voltar do browser funciona, abrir em nova aba funciona, bookmark funciona.
3. **Carregamento incremental**, não precisa baixar todo o app, só a página atual.

### Por que `localStorage`?

1. **Sem backend**, tudo client-side, simulação realista.
2. **Persistente**, sobrevive entre sessões.
3. **Sync**, `storage` event permite sync entre abas (carrinho atualiza em outra aba aberta).

### Por que tradução com cache?

MyMemory free tier é 1.000 chars/dia. Sem cache, 4-5 visitas a PDPs estouram a cota. Com cache em `localStorage`, primeira visita usa a cota, próximas são instantâneas e grátis.

---

## ⚠️ Limitações conscientes

- **Auth é fake**, qualquer e-mail/senha "passa". Salva em localStorage, não em servidor.
- **Pedidos não existem de verdade**, checkout é simulação, ninguém recebe nada.
- **Preço em BRL** = USD da API × 5,2 (taxa hardcoded). Valores não refletem mercado real.
- **Sem testes automatizados**, projeto de portfólio, escopo limitado.
- **Sem deploy/CI**, abre local e roda. Pode ser hospedado em qualquer static host (Netlify, Vercel, GitHub Pages).

---

## 🎯 O que eu faria diferente (próxima iteração)

- **Migrar pra ES Modules** com `import`/`export` em vez de globais em `window`. Hoje é window.IpeAPI, window.IpeCart, etc. Funcional mas não moderno.
- **Adicionar testes** (Jest ou Vitest) pra funções puras como filters/sort/totals.
- **Backend real** (Node + SQLite ou Firebase) pra persistir entre dispositivos.
- **Deploy** com CI no GitHub Actions.
- **TypeScript** pra type safety.
- **Service Worker** pra cache offline (PWA real).

---

## 📚 Recursos que consultei

- [MDN Web Docs](https://developer.mozilla.org), referência principal pra DOM/CSS/JS
- [web.dev](https://web.dev), performance, acessibilidade, PWA
- [CSS-Tricks](https://css-tricks.com), padrões CSS
- [Smashing Magazine](https://smashingmagazine.com), design patterns
- [Schema.org](https://schema.org/Product), JSON-LD pra structured data
- [LGPD oficial](https://www.gov.br/anpd/pt-br/assuntos/noticias/aplicacao-da-lei-geral-de-protecao-de-dados-pessoais), compliance brasileiro

---

## 📜 Créditos

- **Design system** entregue por Claude Design (estética neo-brutalista IpêMercado)
- **Dados** via [DummyJSON](https://dummyjson.com)
- **Tradução** via [MyMemory API](https://mymemory.translated.net)
- **Fontes** via [Google Fonts](https://fonts.google.com)

---

<div align="center">

**Projeto de portfólio frontend** · vanilla HTML, CSS, JavaScript

Feito por <h3>Daniel Tavares</h3>

</div>
