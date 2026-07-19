const STORE = { products: "nilachal_products", cart: "nilachal_cart", orders: "nilachal_orders", catalogVersion: "nilachal_catalog_version" };
const ADMIN_SESSION = "nilachal_admin_authenticated";
const ADMIN_USERNAME = "admin";
const ADMIN_PASSWORD = "admin";
const read = (key, fallback = []) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));
const money = value => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);
const orderDateTime = value => new Date(value).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true });
const DEFAULT_PRODUCTS = [
  { id: "khaja", name: "Khaja", description: "Crisp, layered and gently sweet — a cherished dry Prasad from Puri.", image: "assets/khaja.png", active: true, variants: [{ label: "500 g", price: 250 }, { label: "1 kg", price: 500 }] },
  { id: "gaja", name: "Gaja", description: "Rich, crisp layered squares with a traditional sweetness from Shree Jagannath Dham.", image: "assets/gaja.png", active: true, variants: [{ label: "500 g", price: 250 }, { label: "1 kg", price: 500 }] },
  { id: "chuda", name: "Chuda", description: "A sacred dry preparation of flattened rice, offered with traditional flavours and devotion.", image: "assets/chuda.png", active: true, variants: [{ label: "500 g", price: 250 }, { label: "1 kg", price: 500 }] },
  { id: "ladu", name: "Ladu", description: "Traditional sweet Ladu prepared as a blessed offering from the holy city of Puri.", image: "assets/ladu.png", active: true, variants: [{ label: "500 g", price: 250 }, { label: "1 kg", price: 500 }] }
];
function syncCatalog() {
  if (!localStorage.getItem(STORE.products)) {
    write(STORE.products, DEFAULT_PRODUCTS); write(STORE.catalogVersion, 3); return;
  }
  const catalogVersion = Number(read(STORE.catalogVersion, 1));
  if (catalogVersion >= 3) return;
  const savedProducts = read(STORE.products);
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
const views = { dashboard: document.querySelector("#dashboardView"), products: document.querySelector("#productsView"), orders: document.querySelector("#ordersView") };
const titles = { dashboard: "Overview", products: "Products", orders: "Orders" };

document.querySelectorAll("[data-view]").forEach(button => button.addEventListener("click", () => {
  document.querySelectorAll("[data-view]").forEach(item => item.classList.remove("active")); button.classList.add("active");
  Object.values(views).forEach(view => view.hidden = true); views[button.dataset.view].hidden = false;
  document.querySelector("#viewTitle").textContent = titles[button.dataset.view];
  if (button.dataset.view === "dashboard") renderDashboard();
  if (button.dataset.view === "products") renderProducts();
  if (button.dataset.view === "orders") renderOrders();
}));

function renderDashboard() {
  const products = read(STORE.products); const orders = read(STORE.orders);
  const revenue = orders.reduce((sum, order) => sum + order.subtotal, 0);
  views.dashboard.innerHTML = `<div class="stat-grid"><div class="stat-card"><span>Total orders</span><strong>${orders.length}</strong></div><div class="stat-card"><span>Order value</span><strong>${money(revenue)}</strong></div><div class="stat-card"><span>Active products</span><strong>${products.filter(p => p.active !== false).length}</strong></div></div><div class="dashboard-panels"><div class="panel"><h2>Recent orders</h2>${orders.length ? orders.slice(0,5).map(order => `<div class="recent-order"><div><strong>${order.id} · ${order.customer.name}</strong><p>${orderDateTime(order.date)} · ${money(order.subtotal)}</p></div><span class="status-pill">${order.status}</span></div>`).join("") : `<p class="empty-admin">New orders will appear here.</p>`}</div><div class="panel"><h2>Store setup</h2><p>✓ Guest checkout enabled</p><p>✓ Order tracking enabled</p><p>✓ Free flag offer enabled</p><p>✓ WhatsApp support enabled</p></div></div>`;
}

function renderProducts() {
  const products = read(STORE.products);
  document.querySelector("#adminProducts").innerHTML = products.length ? products.map(product => `<div class="admin-product"><img src="${product.image}" alt=""><div><h3>${product.name}</h3><p>${product.variants.map(v => `${v.label}: ${money(v.price)}`).join(" · ")}</p></div><span class="visibility ${product.active === false ? "off" : ""}">${product.active === false ? "Hidden" : "Visible"}</span><div class="admin-product-actions"><button data-edit="${product.id}">Edit</button><button class="delete-product" data-delete="${product.id}">Delete</button></div></div>`).join("") : `<div class="empty-admin">No products yet. Add a product to show it on the storefront.</div>`;
  document.querySelectorAll("[data-edit]").forEach(button => button.addEventListener("click", () => openProduct(button.dataset.edit)));
  document.querySelectorAll("[data-delete]").forEach(button => button.addEventListener("click", () => deleteProduct(button.dataset.delete)));
}

function deleteProduct(id) {
  const products = read(STORE.products);
  const product = products.find(item => item.id === id);
  if (!product || !window.confirm(`Delete ${product.name}? This cannot be undone.`)) return;
  write(STORE.products, products.filter(item => item.id !== id));
  write(STORE.cart, read(STORE.cart).filter(item => item.productId !== id));
  renderProducts();
  toast(`${product.name} deleted`);
}

function renderOrders() {
  const orders = read(STORE.orders);
  document.querySelector("#adminOrders").innerHTML = orders.length ? `<table><thead><tr><th>ORDER & TIME</th><th>CUSTOMER</th><th>DELIVERY ADDRESS</th><th>ITEMS</th><th>TOTAL</th><th>STATUS</th></tr></thead><tbody>${orders.map(order => `<tr><td><strong>${order.id}</strong><br>${orderDateTime(order.date)}</td><td>${order.customer.name}<br>${order.customer.phone}</td><td class="delivery-address"><strong>${order.customer.address || "Address not available"}</strong><br>${order.customer.city || ""}${order.customer.pin ? ` · ${order.customer.pin}` : ""}</td><td>${order.items.map(i => `${i.name} ${i.variant} ×${i.quantity}`).join("<br>")}${order.freeFlag ? "<br>+ Free flag" : ""}</td><td>${money(order.subtotal)}</td><td><select data-order-status="${order.id}">${["Picked","Shipped","Out for delivery","Delivered","Cancelled"].map(status => `<option ${(order.status === status || (["Order received","Confirmed","Packed"].includes(order.status) && status === "Picked")) ? "selected" : ""}>${status}</option>`).join("")}</select></td></tr>`).join("")}</tbody></table>` : `<div class="empty-admin">No orders yet. Test checkout from the storefront to see orders here.</div>`;
  document.querySelectorAll("[data-order-status]").forEach(select => select.addEventListener("change", () => {
    const allOrders = read(STORE.orders); const order = allOrders.find(item => item.id === select.dataset.orderStatus); order.status = select.value; write(STORE.orders, allOrders); toast("Order status updated");
  }));
}

const modal = document.querySelector("#productModal");
const form = document.querySelector("#productForm");
const imageFile = document.querySelector("#imageFile");
const imagePreview = document.querySelector("#imagePreview");
const imagePlaceholder = document.querySelector("#imagePlaceholder");
const saveProduct = document.querySelector("#saveProduct");
let previewUrl = "";

function showImagePreview(source) {
  imagePreview.src = source;
  imagePreview.hidden = !source;
  imagePlaceholder.hidden = Boolean(source);
}

function openProduct(id) {
  form.reset(); form.active.checked = true; form.image.value = ""; showImagePreview("");
  const product = read(STORE.products).find(item => item.id === id);
  document.querySelector("#productModalTitle").textContent = product ? "Edit product" : "Add product";
  if (product) {
    form.id.value = product.id; form.name.value = product.name; form.description.value = product.description;
    form.price500.value = product.variants[0]?.price || ""; form.price1000.value = product.variants[1]?.price || "";
    form.image.value = product.image; form.active.checked = product.active !== false; showImagePreview(product.image);
  }
  modal.classList.add("open"); document.body.classList.add("locked");
}
function closeProduct() { modal.classList.remove("open"); document.body.classList.remove("locked"); }
document.querySelector("#addProduct").addEventListener("click", () => openProduct());
document.querySelector("#closeProduct").addEventListener("click", closeProduct);
modal.addEventListener("click", event => { if (event.target === modal) closeProduct(); });

imageFile.addEventListener("change", () => {
  const file = imageFile.files[0];
  if (!file) return showImagePreview(form.image.value);
  if (!file.type.startsWith("image/")) { imageFile.value = ""; return toast("Please choose an image file"); }
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = URL.createObjectURL(file); showImagePreview(previewUrl);
});

function compressImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the selected image"));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("The selected image is not valid"));
      image.onload = () => {
        const maxSize = 1200;
        const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(image.width * scale); canvas.height = Math.round(image.height * scale);
        canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", .82));
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  saveProduct.disabled = true; saveProduct.textContent = "Saving…";
  const data = Object.fromEntries(new FormData(form)); const products = read(STORE.products);
  try {
    if (imageFile.files[0]) data.image = await compressImage(imageFile.files[0]);
    if (!data.image) { toast("Please upload a product image"); return; }
  const id = data.id || `${data.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString().slice(-4)}`;
  const product = { id, name: data.name, description: data.description, image: data.image, active: form.active.checked, variants: [{ label: "500 g", price: Number(data.price500) }, { label: "1 kg", price: Number(data.price1000) }] };
  const index = products.findIndex(item => item.id === id); if (index >= 0) products[index] = product; else products.push(product);
    write(STORE.products, products); closeProduct(); renderProducts(); toast("Product image and details saved");
  } catch (error) {
    toast(error.name === "QuotaExceededError" ? "Image is too large for browser storage" : error.message || "Could not save product");
  } finally {
    saveProduct.disabled = false; saveProduct.textContent = "Save product";
  }
});

function toast(message) { const el = document.querySelector("#toast"); el.textContent = message; el.classList.add("show"); setTimeout(() => el.classList.remove("show"), 2000); }

const adminLogin = document.querySelector("#adminLogin");
const adminApp = document.querySelector("#adminApp");
const adminLoginForm = document.querySelector("#adminLoginForm");
const loginError = document.querySelector("#loginError");

function showAdmin() {
  adminLogin.hidden = true;
  adminApp.hidden = false;
  loginError.hidden = true;
  renderDashboard();
}

function showLogin() {
  adminApp.hidden = true;
  adminLogin.hidden = false;
  adminLoginForm.reset();
  loginError.hidden = true;
  adminLoginForm.username.focus();
}

adminLoginForm.addEventListener("submit", event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(adminLoginForm));
  if (data.username !== ADMIN_USERNAME || data.password !== ADMIN_PASSWORD) {
    loginError.hidden = false;
    adminLoginForm.password.value = "";
    adminLoginForm.password.focus();
    return;
  }
  sessionStorage.setItem(ADMIN_SESSION, "true");
  showAdmin();
});

document.querySelector("#adminLogout").addEventListener("click", () => {
  sessionStorage.removeItem(ADMIN_SESSION);
  showLogin();
});

if (sessionStorage.getItem(ADMIN_SESSION) === "true") showAdmin();
else showLogin();
