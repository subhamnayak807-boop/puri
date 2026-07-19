const DEFAULT_PRODUCTS = [
  { id: "khaja", name: "Khaja", description: "Crisp, layered and gently sweet — a cherished dry Prasad from Puri.", image: "assets/khaja.png", active: true, variants: [{ label: "500 g", price: 250 }, { label: "1 kg", price: 500 }] },
  { id: "gaja", name: "Gaja", description: "Rich, crisp layered squares with a traditional sweetness from Shree Jagannath Dham.", image: "assets/gaja.png", active: true, variants: [{ label: "500 g", price: 250 }, { label: "1 kg", price: 500 }] },
  { id: "chuda", name: "Chuda", description: "A sacred dry preparation of flattened rice, offered with traditional flavours and devotion.", image: "assets/chuda.png", active: true, variants: [{ label: "500 g", price: 250 }, { label: "1 kg", price: 500 }] },
  { id: "ladu", name: "Ladu", description: "Traditional sweet Ladu prepared as a blessed offering from the holy city of Puri.", image: "assets/ladu.png", active: true, variants: [{ label: "500 g", price: 250 }, { label: "1 kg", price: 500 }] }
];

const STORE = {
  products: "nilachal_products",
  cart: "nilachal_cart",
  orders: "nilachal_orders",
  catalogVersion: "nilachal_catalog_version"
};

const read = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};
const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));
function syncCatalog() {
  if (!localStorage.getItem(STORE.products)) {
    write(STORE.products, DEFAULT_PRODUCTS); write(STORE.catalogVersion, 3); return;
  }
  const catalogVersion = Number(read(STORE.catalogVersion, 1));
  if (catalogVersion >= 3) return;
  const savedProducts = read(STORE.products, []);
  if (catalogVersion < 2) {
    const feniIndex = savedProducts.findIndex(product => product.id === "feni");
    const gaja = DEFAULT_PRODUCTS.find(product => product.id === "gaja");
    if (feniIndex >= 0) savedProducts.splice(feniIndex, 1, gaja);
    else if (!savedProducts.some(product => product.id === "gaja")) savedProducts.push(gaja);
    ["chuda", "ladu"].forEach(id => {
      if (!savedProducts.some(product => product.id === id)) savedProducts.push(DEFAULT_PRODUCTS.find(product => product.id === id));
    });
  }
  savedProducts.forEach(product => { product.name = product.name.replace(/\s+Prasad$/i, ""); });
  write(STORE.products, savedProducts); write(STORE.catalogVersion, 3);
}
syncCatalog();

let products = read(STORE.products, DEFAULT_PRODUCTS).filter(product => product.active !== false);
let cart = read(STORE.cart, []);
if (cart.some(item => item.productId === "feni")) {
  const gaja = DEFAULT_PRODUCTS.find(product => product.id === "gaja");
  cart = cart.map(item => item.productId === "feni" ? { ...item, productId: "gaja", key: `gaja-${item.variant}`, name: gaja.name, image: gaja.image } : item);
  write(STORE.cart, cart);
}
cart = cart.map(item => ({ ...item, name: item.name.replace(/\s+Prasad$/i, "") }));
write(STORE.cart, cart);
const money = value => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);

const els = {
  grid: document.querySelector("#productGrid"), cart: document.querySelector("#cartDrawer"), overlay: document.querySelector("#overlay"),
  items: document.querySelector("#cartItems"), count: document.querySelector("#cartCount"), subtotal: document.querySelector("#cartSubtotal"),
  progress: document.querySelector("#offerProgress"), more: document.querySelector("#continueShopping"),
  checkout: document.querySelector("#checkoutModal"), toast: document.querySelector("#toast")
};

function renderProducts() {
  els.grid.innerHTML = products.map((product, index) => `
    <article class="product-card">
      <div class="product-image">
        <img src="${product.image}" alt="${product.name}" loading="${index ? "lazy" : "eager"}">
        <span class="product-badge">DRY PRASAD</span>
      </div>
      <div class="product-info">
        <div class="product-title-row">
          <div><h3>${product.name}</h3><p>${product.description}</p></div>
        </div>
        <div class="product-actions">
          <select id="variant-${product.id}" aria-label="Select pack size for ${product.name}">
            ${product.variants.map((variant, i) => `<option value="${i}">${variant.label} · ${money(variant.price)}</option>`).join("")}
          </select>
          <button class="button primary add-button" data-id="${product.id}">Add to cart</button>
        </div>
      </div>
    </article>`).join("");
  document.querySelectorAll(".add-button").forEach(button => button.addEventListener("click", () => addToCart(button.dataset.id)));
}

function addToCart(productId) {
  const product = products.find(item => item.id === productId);
  const variantIndex = Number(document.querySelector(`#variant-${productId}`).value);
  const variant = product.variants[variantIndex];
  const key = `${productId}-${variant.label}`;
  const existing = cart.find(item => item.key === key);
  if (existing) existing.quantity += 1;
  else cart.push({ key, productId, name: product.name, image: product.image, variant: variant.label, price: variant.price, quantity: 1 });
  persistCart();
  showToast(`${product.name} added to your cart`);
  openCart();
}

function persistCart() { write(STORE.cart, cart); renderCart(); }
function subtotal() { return cart.reduce((sum, item) => sum + item.price * item.quantity, 0); }

function renderCart() {
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const total = subtotal();
  const allProducts = read(STORE.products, DEFAULT_PRODUCTS);
  els.count.textContent = totalItems;
  els.subtotal.textContent = money(total);
  els.more.hidden = !cart.length;
  els.items.innerHTML = cart.length ? cart.map((item, index) => {
    const product = allProducts.find(productItem => productItem.id === item.productId);
    const variants = product?.variants?.length ? product.variants : [{ label: item.variant, price: item.price }];
    return `
    <div class="cart-item">
      <img src="${item.image}" alt="">
      <div class="cart-item-details">
        <h4>${item.name}</h4>
        <select class="cart-variant" data-cart-variant="${index}" aria-label="Pack size for ${item.name}">
          ${variants.map((variant, variantIndex) => `<option value="${variantIndex}" ${variant.label === item.variant ? "selected" : ""}>${variant.label} · ${money(variant.price)}</option>`).join("")}
        </select>
        <div class="item-controls">
          <div class="quantity-picker" aria-label="Quantity">
            <button data-cart-quantity="${index}" data-delta="-1" ${item.quantity === 1 ? "disabled" : ""} aria-label="Decrease quantity">−</button>
            <span>${item.quantity}</span>
            <button data-cart-quantity="${index}" data-delta="1" aria-label="Increase quantity">+</button>
          </div>
          <button class="remove-item" data-remove="${item.key}">Remove</button>
        </div>
      </div>
      <strong>${money(item.price * item.quantity)}</strong>
    </div>`;
  }).join("") : `<div class="empty-cart"><p>Your cart is waiting for a blessing.</p><a href="#products" class="text-link" id="emptyShop">Explore Prasad</a></div>`;
  document.querySelectorAll("[data-cart-variant]").forEach(select => select.addEventListener("change", () => {
    changeCartVariant(Number(select.dataset.cartVariant), Number(select.value));
  }));
  document.querySelectorAll("[data-cart-quantity]").forEach(button => button.addEventListener("click", () => {
    changeCartQuantity(Number(button.dataset.cartQuantity), Number(button.dataset.delta));
  }));
  document.querySelectorAll("[data-remove]").forEach(button => button.addEventListener("click", () => {
    cart = cart.filter(item => item.key !== button.dataset.remove); persistCart();
  }));
  document.querySelector("#emptyShop")?.addEventListener("click", closeCart);
  if (total >= 1000) {
    els.progress.className = "offer-progress unlocked";
    els.progress.innerHTML = "<strong>🚩 Free flag unlocked!</strong>Your complimentary Puri Mandir Flag has been added automatically.";
  } else {
    const remaining = 1000 - total;
    els.progress.className = "offer-progress";
    els.progress.innerHTML = `<strong>🚩 Complimentary Puri Mandir Flag</strong>Add ${money(remaining)} more to unlock your free flag.<div class="progress-track"><span style="width:${Math.min(total / 10, 100)}%"></span></div>`;
  }
}

function changeCartQuantity(index, change) {
  const item = cart[index];
  if (!item) return;
  item.quantity = Math.max(1, item.quantity + change);
  persistCart();
}

function changeCartVariant(index, variantIndex) {
  const item = cart[index];
  const product = read(STORE.products, DEFAULT_PRODUCTS).find(productItem => productItem.id === item?.productId);
  const variant = product?.variants?.[variantIndex];
  if (!item || !variant || variant.label === item.variant) return;
  const newKey = `${item.productId}-${variant.label}`;
  const matchingItem = cart.find((cartItem, cartIndex) => cartIndex !== index && cartItem.key === newKey);
  if (matchingItem) {
    matchingItem.quantity += item.quantity;
    cart.splice(index, 1);
  } else {
    item.key = newKey;
    item.variant = variant.label;
    item.price = variant.price;
  }
  persistCart();
}

function openCart() {
  els.cart.classList.add("open"); els.overlay.classList.add("open");
  els.cart.setAttribute("aria-hidden", "false");
  document.querySelector("#openCart").setAttribute("aria-expanded", "true");
  document.body.classList.add("locked");
}
function closeCart() {
  els.cart.classList.remove("open"); els.overlay.classList.remove("open");
  els.cart.setAttribute("aria-hidden", "true");
  document.querySelector("#openCart").setAttribute("aria-expanded", "false");
  document.body.classList.remove("locked");
}
function toggleCart() { els.cart.classList.contains("open") ? closeCart() : openCart(); }
function openCheckout() {
  if (!cart.length) return showToast("Please add Prasad to your cart first");
  closeCart(); els.checkout.classList.add("open"); els.checkout.setAttribute("aria-hidden", "false"); document.body.classList.add("locked");
}
function closeCheckout() { els.checkout.classList.remove("open"); els.checkout.setAttribute("aria-hidden", "true"); document.body.classList.remove("locked"); }
function showToast(message) { els.toast.textContent = message; els.toast.classList.add("show"); setTimeout(() => els.toast.classList.remove("show"), 2300); }

document.querySelector("#openCart").addEventListener("click", toggleCart);
document.querySelector("#closeCart").addEventListener("click", closeCart);
document.querySelector("#continueShopping").addEventListener("click", () => {
  closeCart();
  document.querySelector("#products").scrollIntoView({ behavior: "smooth" });
});
els.overlay.addEventListener("click", closeCart);
document.querySelector("#checkoutButton").addEventListener("click", openCheckout);
document.querySelector("#closeCheckout").addEventListener("click", closeCheckout);
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && els.cart.classList.contains("open")) closeCart();
});

document.querySelector("#checkoutForm").addEventListener("submit", event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.currentTarget));
  const total = subtotal();
  const order = {
    id: `NP${String(Date.now()).slice(-6)}`,
    date: new Date().toISOString(),
    customer: data,
    items: cart.map(item => ({ ...item })),
    subtotal: total,
    freeFlag: total >= 1000,
    status: "Picked"
  };
  const orders = read(STORE.orders, []);
  orders.unshift(order); write(STORE.orders, orders);
  cart = []; persistCart();
  document.querySelector("#checkoutFormWrap").hidden = true;
  const success = document.querySelector("#orderSuccess");
  success.hidden = false;
  const whatsappText = encodeURIComponent(`Jai Jagannath! I placed order ${order.id} on Nilachal Prasad. Please confirm my order.`);
  success.innerHTML = `<div class="success-icon">✓</div><p class="eyebrow">ORDER RECEIVED</p><h2>Thank you, ${data.name.split(" ")[0]}.</h2><p>Keep this order number to track your Prasad:</p><div class="order-number">${order.id}</div><p>We will review the order and confirm shipping and payment details.</p><a class="button primary" target="_blank" rel="noreferrer" href="https://wa.me/917978007482?text=${whatsappText}">Confirm on WhatsApp</a>`;
});

document.querySelector("#trackForm").addEventListener("submit", event => {
  event.preventDefault();
  const id = document.querySelector("#trackId").value.trim().toUpperCase();
  const phone = document.querySelector("#trackPhone").value.replace(/\D/g, "").slice(-10);
  const order = read(STORE.orders, []).find(item => item.id === id && item.customer.phone.replace(/\D/g, "").slice(-10) === phone);
  const result = document.querySelector("#trackingResult");
  if (!order) { result.innerHTML = `<div class="tracking-card"><strong>Order not found</strong><p>Please check the order number and mobile number, or contact us on WhatsApp.</p></div>`; return; }
  result.innerHTML = renderTrackingTimeline(order);
});

function renderTrackingTimeline(order) {
  const stages = [
    { name: "Picked", icon: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 7 8-4 8 4-8 4-8-4Zm0 0v10l8 4 8-4V7M12 11v10"/></svg>` },
    { name: "Shipped", icon: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h11v12H3V5Zm11 5h4l3 3v4h-7v-7ZM7 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm11 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z"/></svg>` },
    { name: "Out for delivery", icon: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s6-5.3 6-11a6 6 0 1 0-12 0c0 5.7 6 11 6 11Zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z"/></svg>` },
    { name: "Delivered", icon: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 11 9-8 9 8v10H3V11Zm5 2 3 3 5-6"/></svg>` }
  ];
  const legacyStatuses = { "Order received": "Picked", "Confirmed": "Picked", "Packed": "Picked" };
  const currentStatus = legacyStatuses[order.status] || order.status;
  const orderDate = new Date(order.date).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
  const summary = `${order.items.map(item => `${item.name} (${item.variant}) × ${item.quantity}`).join(", ")}${order.freeFlag ? " + Complimentary Flag" : ""}`;
  if (currentStatus === "Cancelled") {
    return `<div class="tracking-card tracking-cancelled"><div class="cancelled-icon">×</div><div><strong>Order cancelled</strong><p>Order ${order.id} · ${orderDate}</p><p>${summary}</p></div></div>`;
  }
  const currentIndex = Math.max(0, stages.findIndex(stage => stage.name === currentStatus));
  const progress = `${(currentIndex / (stages.length - 1)) * 100}%`;
  return `<div class="tracking-card">
    <div class="tracking-card-head">
      <div><span class="tracking-kicker">ORDER ${order.id}</span><strong>${stages[currentIndex].name}</strong></div>
      <span>${orderDate}</span>
    </div>
    <div class="tracking-timeline" style="--tracking-progress:${progress}">
      <div class="tracking-line"><span></span></div>
      ${stages.map((stage, index) => `<div class="tracking-stage ${index <= currentIndex ? "completed" : ""} ${index === currentIndex ? "current" : ""}" style="--stage-delay:${index * .14}s"><span class="stage-dot">${stage.icon}${index < currentIndex ? `<i>✓</i>` : ""}</span><span class="stage-name">${stage.name}</span></div>`).join("")}
    </div>
    <p class="tracking-summary">${summary}</p>
  </div>`;
}

document.querySelector("#year").textContent = new Date().getFullYear();
renderProducts(); renderCart();
