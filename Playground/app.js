const { STORE_CONFIG, PRODUCTS } = window;

const state = {
  cart: loadCart(),
  selectedSizes: {},
  filters: {
    search: "",
    category: "all",
    maxPrice: "all"
  }
};

const elements = {
  brandName: document.querySelector("#brandName"),
  heroTitle: document.querySelector("#heroTitle"),
  heroText: document.querySelector("#heroText"),
  searchInput: document.querySelector("#searchInput"),
  categoryFilter: document.querySelector("#categoryFilter"),
  priceFilter: document.querySelector("#priceFilter"),
  clearFilters: document.querySelector("#clearFilters"),
  resultsCount: document.querySelector("#resultsCount"),
  productGrid: document.querySelector("#productGrid"),
  cartButton: document.querySelector("#cartButton"),
  heroCartButton: document.querySelector("#heroCartButton"),
  closeCartButton: document.querySelector("#closeCartButton"),
  cartDrawer: document.querySelector("#cartDrawer"),
  cartCount: document.querySelector("#cartCount"),
  cartItems: document.querySelector("#cartItems"),
  cartTotal: document.querySelector("#cartTotal"),
  checkoutButton: document.querySelector("#checkoutButton"),
  overlay: document.querySelector("#overlay"),
  checkoutModal: document.querySelector("#checkoutModal"),
  closeCheckoutButton: document.querySelector("#closeCheckoutButton"),
  checkoutForm: document.querySelector("#checkoutForm"),
  confirmationModal: document.querySelector("#confirmationModal"),
  orderNumber: document.querySelector("#orderNumber"),
  orderSummary: document.querySelector("#orderSummary"),
  whatsAppLink: document.querySelector("#whatsAppLink"),
  newOrderButton: document.querySelector("#newOrderButton")
};

bootstrap();

function bootstrap() {
  applyStoreConfig();
  populateCategoryFilter();
  bindEvents();
  renderProducts();
  renderCart();
}

function applyStoreConfig() {
  document.title = STORE_CONFIG.heroTitle;
  elements.brandName.textContent = STORE_CONFIG.businessName;
  elements.heroTitle.textContent = STORE_CONFIG.heroTitle;
  elements.heroText.textContent = STORE_CONFIG.heroText;
}

function populateCategoryFilter() {
  const categories = [...new Set(PRODUCTS.map((product) => product.category))].sort();
  categories.forEach((category) => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    elements.categoryFilter.appendChild(option);
  });
}

function bindEvents() {
  elements.searchInput.addEventListener("input", (event) => {
    state.filters.search = event.target.value.toLowerCase().trim();
    renderProducts();
  });

  elements.categoryFilter.addEventListener("change", (event) => {
    state.filters.category = event.target.value;
    renderProducts();
  });

  elements.priceFilter.addEventListener("change", (event) => {
    state.filters.maxPrice = event.target.value;
    renderProducts();
  });

  elements.clearFilters.addEventListener("click", () => {
    state.filters = { search: "", category: "all", maxPrice: "all" };
    elements.searchInput.value = "";
    elements.categoryFilter.value = "all";
    elements.priceFilter.value = "all";
    renderProducts();
  });

  [elements.cartButton, elements.heroCartButton].forEach((button) => {
    button.addEventListener("click", openCart);
  });

  elements.closeCartButton.addEventListener("click", closePanels);
  elements.closeCheckoutButton.addEventListener("click", closePanels);
  elements.newOrderButton.addEventListener("click", closePanels);
  elements.overlay.addEventListener("click", closePanels);

  elements.checkoutButton.addEventListener("click", () => {
    if (state.cart.length) {
      openCheckout();
    }
  });

  elements.checkoutForm.addEventListener("submit", handleCheckout);

  document.addEventListener("click", (event) => {
    const addButton = event.target.closest("[data-add-to-cart]");
    const sizeButton = event.target.closest("[data-size-select]");
    const qtyButton = event.target.closest("[data-qty]");
    const removeButton = event.target.closest("[data-remove-item]");

    if (sizeButton) {
      const productId = Number(sizeButton.dataset.productId);
      state.selectedSizes[productId] = sizeButton.dataset.size;
      renderProducts();
      return;
    }

    if (addButton) {
      addToCart(Number(addButton.dataset.addToCart));
      return;
    }

    if (qtyButton) {
      const index = Number(qtyButton.dataset.index);
      updateCartQuantity(index, qtyButton.dataset.qty === "increase" ? 1 : -1);
      return;
    }

    if (removeButton) {
      removeCartItem(Number(removeButton.dataset.removeItem));
    }
  });
}

function filterProducts() {
  return PRODUCTS.filter((product) => {
    const matchesSearch =
      !state.filters.search ||
      product.name.toLowerCase().includes(state.filters.search) ||
      product.category.toLowerCase().includes(state.filters.search);

    const matchesCategory =
      state.filters.category === "all" || product.category === state.filters.category;

    const matchesPrice =
      state.filters.maxPrice === "all" || product.price <= Number(state.filters.maxPrice);

    return matchesSearch && matchesCategory && matchesPrice;
  });
}

function renderProducts() {
  const filteredProducts = filterProducts();
  elements.resultsCount.textContent = `${filteredProducts.length} productos`;

  if (!filteredProducts.length) {
    elements.productGrid.innerHTML = `
      <article class="empty-state">
        <h3>No encontramos camisas con esos filtros</h3>
        <p>Prueba otra categoria, amplia el rango de precio o usa una busqueda mas general.</p>
      </article>
    `;
    return;
  }

  elements.productGrid.innerHTML = filteredProducts.map((product) => {
    const selectedSize = state.selectedSizes[product.id];
    const canAddToCart = Boolean(selectedSize);
    return `
      <article class="product-card">
        <div class="product-image">
          <img src="${product.image}" alt="${product.name}">
        </div>
        <div class="product-body">
          <div class="product-meta">
            <span class="category-pill">${product.category}</span>
            <strong>${formatCurrency(product.price)}</strong>
          </div>

          <div>
            <h3>${product.name}</h3>
            <p>Selecciona una talla para agregar esta camisa al carrito.</p>
          </div>

          <div class="size-selector">
            ${product.sizes.map((size) => `
              <button
                class="size-chip ${selectedSize === size ? "is-active" : ""}"
                type="button"
                data-size-select
                data-product-id="${product.id}"
                data-size="${size}"
              >
                ${size}
              </button>
            `).join("")}
          </div>

          <div class="product-footer">
            <span class="muted">${selectedSize ? `Talla elegida: ${selectedSize}` : "Elige una talla"}</span>
            <button
              class="button button-primary"
              type="button"
              data-add-to-cart="${product.id}"
              ${canAddToCart ? "" : "disabled"}
            >
              Agregar
            </button>
          </div>
        </div>
      </article>
    `;
  }).join("");
}

function addToCart(productId) {
  const product = PRODUCTS.find((item) => item.id === productId);
  const selectedSize = state.selectedSizes[productId];

  if (!product || !selectedSize) {
    return;
  }

  const existingIndex = state.cart.findIndex(
    (item) => item.productId === productId && item.size === selectedSize
  );

  if (existingIndex >= 0) {
    state.cart[existingIndex].quantity += 1;
  } else {
    state.cart.push({ productId, size: selectedSize, quantity: 1 });
  }

  persistCart();
  renderCart();
  openCart();
}

function renderCart() {
  const items = getDetailedCart();
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const total = items.reduce((sum, item) => sum + item.quantity * item.price, 0);

  elements.cartCount.textContent = String(totalItems);
  elements.cartTotal.textContent = formatCurrency(total);
  elements.checkoutButton.disabled = !items.length;
  elements.checkoutButton.style.opacity = items.length ? "1" : "0.55";

  if (!items.length) {
    elements.cartItems.innerHTML = `
      <article class="empty-cart">
        <h3>Tu carrito esta vacio</h3>
        <p>Agrega camisas desde el catalogo y aqui veras el resumen del pedido.</p>
      </article>
    `;
    return;
  }

  elements.cartItems.innerHTML = items.map((item, index) => `
    <article class="cart-item">
      <div class="cart-item-top">
        <strong>${item.name}</strong>
        <strong>${formatCurrency(item.price * item.quantity)}</strong>
      </div>
      <p>Talla: ${item.size}</p>
      <div class="product-footer">
        <div class="qty-controls">
          <button class="qty-button" type="button" data-qty="decrease" data-index="${index}">-</button>
          <span class="qty-value">${item.quantity}</span>
          <button class="qty-button" type="button" data-qty="increase" data-index="${index}">+</button>
        </div>
        <button class="remove-link" type="button" data-remove-item="${index}">Eliminar</button>
      </div>
    </article>
  `).join("");
}

function getDetailedCart() {
  return state.cart.map((item) => {
    const product = PRODUCTS.find((productEntry) => productEntry.id === item.productId);
    return product ? { ...item, name: product.name, price: product.price } : null;
  }).filter(Boolean);
}

function updateCartQuantity(index, delta) {
  const item = state.cart[index];
  if (!item) {
    return;
  }

  item.quantity += delta;

  if (item.quantity <= 0) {
    state.cart.splice(index, 1);
  }

  persistCart();
  renderCart();
}

function removeCartItem(index) {
  state.cart.splice(index, 1);
  persistCart();
  renderCart();
}

function handleCheckout(event) {
  event.preventDefault();

  const cartItems = getDetailedCart();
  if (!cartItems.length) {
    return;
  }

  const formData = new FormData(event.currentTarget);
  const customer = {
    name: String(formData.get("name")).trim(),
    phone: String(formData.get("phone")).trim(),
    address: String(formData.get("address")).trim()
  };

  const orderId = generateOrderId();
  const total = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const message = buildWhatsAppMessage(orderId, customer, cartItems, total);

  elements.orderNumber.textContent = orderId;
  elements.orderSummary.innerHTML = buildOrderSummary(customer, cartItems, total);
  elements.whatsAppLink.href = `https://wa.me/${STORE_CONFIG.whatsappNumber}?text=${encodeURIComponent(message)}`;

  state.cart = [];
  persistCart();
  renderCart();
  event.currentTarget.reset();

  elements.checkoutModal.classList.add("hidden");
  elements.confirmationModal.classList.remove("hidden");
}

function buildOrderSummary(customer, items, total) {
  const lines = items.map((item) => `
    <div class="order-line">
      <span>${item.quantity} x ${item.name} (${item.size})</span>
      <strong>${formatCurrency(item.quantity * item.price)}</strong>
    </div>
  `).join("");

  return `
    <div class="summary-block">
      <h3>Resumen del pedido</h3>
      ${lines}
      <div class="order-line">
        <span>Total</span>
        <strong>${formatCurrency(total)}</strong>
      </div>
    </div>
    <div class="summary-block">
      <h3>Datos del cliente</h3>
      <div class="order-customer"><span class="muted">Nombre</span><strong>${customer.name}</strong></div>
      <div class="order-customer"><span class="muted">Telefono</span><strong>${customer.phone}</strong></div>
      <div class="order-customer"><span class="muted">Direccion</span><strong>${customer.address}</strong></div>
    </div>
  `;
}

function buildWhatsAppMessage(orderId, customer, items, total) {
  const productLines = items.map((item) =>
    `- ${item.quantity} x ${item.name} | Talla: ${item.size} | ${formatCurrency(item.quantity * item.price)}`
  ).join("\n");

  return [
    `Hola ${STORE_CONFIG.businessName}, quiero confirmar mi pedido.`,
    `Orden: ${orderId}`,
    "",
    "Productos:",
    productLines,
    "",
    `Total: ${formatCurrency(total)}`,
    `Cliente: ${customer.name}`,
    `Telefono: ${customer.phone}`,
    `Direccion: ${customer.address}`
  ].join("\n");
}

function generateOrderId() {
  const now = new Date();
  const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  const counterKey = `order-counter-${datePart}`;
  const nextCount = Number(localStorage.getItem(counterKey) || "0") + 1;
  localStorage.setItem(counterKey, String(nextCount));
  return `ORD-${datePart}-${String(nextCount).padStart(3, "0")}`;
}

function openCart() {
  elements.overlay.classList.remove("hidden");
  elements.cartDrawer.classList.add("is-open");
  elements.cartDrawer.setAttribute("aria-hidden", "false");
  elements.checkoutModal.classList.add("hidden");
  elements.confirmationModal.classList.add("hidden");
}

function openCheckout() {
  elements.overlay.classList.remove("hidden");
  elements.cartDrawer.classList.remove("is-open");
  elements.cartDrawer.setAttribute("aria-hidden", "true");
  elements.checkoutModal.classList.remove("hidden");
  elements.confirmationModal.classList.add("hidden");
}

function closePanels() {
  elements.overlay.classList.add("hidden");
  elements.cartDrawer.classList.remove("is-open");
  elements.cartDrawer.setAttribute("aria-hidden", "true");
  elements.checkoutModal.classList.add("hidden");
  elements.confirmationModal.classList.add("hidden");
}

function formatCurrency(value) {
  return `${STORE_CONFIG.currencySymbol}${Number(value).toFixed(2)}`;
}

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem("shirt-store-cart") || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    return [];
  }
}

function persistCart() {
  localStorage.setItem("shirt-store-cart", JSON.stringify(state.cart));
}
