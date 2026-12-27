import {
  createCheckout,
  formatMoney,
  getProducts,
  readCart,
  writeCart,
} from './lib/platform.js'

const $ = (id) => document.getElementById(id)

const grid = $('product-grid')
const menuStatus = $('menu-status')
const cartOpen = $('cart-open')
const cartClose = $('cart-close')
const cartPanel = $('cart')
const cartOverlay = $('cart-overlay')
const cartCount = $('cart-count')
const cartEmpty = $('cart-empty')
const cartItems = $('cart-items')
const cartSummary = $('cart-summary')
const cartTotal = $('cart-total')
const customerName = $('customer-name')
const checkoutButton = $('checkout')
const checkoutError = $('checkout-error')
const success = $('success')
const successClose = $('success-close')
const toast = $('toast')

const state = {
  products: [],
  cart: readCart(),
  busy: false,
}

let toastTimer = null
let successOpen = false

const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[character],
  )

function initials(name) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')
}

function productById(id) {
  return state.products.find((product) => product.id === id) ?? null
}

function toneFor(id) {
  const index = state.products.findIndex((product) => product.id === id)
  return index >= 0 ? index % 4 : 0
}

function cartLines() {
  return state.cart
    .map((item) => {
      const product = productById(item.productId)
      return product ? { product, quantity: item.quantity } : null
    })
    .filter(Boolean)
}

function subtotal(lines) {
  return lines.reduce(
    (sum, line) => sum + line.product.price * line.quantity,
    0,
  )
}

function showToast(message) {
  toast.textContent = message
  toast.classList.add('show')
  if (toastTimer) window.clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => toast.classList.remove('show'), 2200)
}

function renderProducts() {
  if (state.products.length === 0) {
    menuStatus.hidden = false
    menuStatus.classList.remove('is-error')
    menuStatus.textContent =
      'The menu is being updated. Check back in a moment.'
    grid.innerHTML = ''
    return
  }

  menuStatus.hidden = true
  grid.innerHTML = state.products
    .map((product, index) => {
      const description = product.description
        ? `<p class="product-description">${escapeHtml(product.description)}</p>`
        : '<p class="product-description"></p>'
      return `
        <article class="product">
          <div class="product-art tone-${index % 4}" aria-hidden="true">
            <span class="art-initials">${escapeHtml(initials(product.name))}</span>
          </div>
          <div class="product-body">
            <div class="product-title">
              <h3>${escapeHtml(product.name)}</h3>
              <span class="product-price">${formatMoney(product.price)}</span>
            </div>
            ${description}
            <button
              class="add-button"
              type="button"
              data-add="${escapeHtml(product.id)}"
              aria-label="Add ${escapeHtml(product.name)} to basket"
            >
              Add to basket
            </button>
          </div>
        </article>
      `
    })
    .join('')
}

function renderCart() {
  const lines = cartLines()
  const count = lines.reduce((sum, line) => sum + line.quantity, 0)

  cartCount.textContent = String(count)
  cartEmpty.hidden = lines.length > 0
  cartSummary.hidden = lines.length === 0
  cartTotal.textContent = formatMoney(subtotal(lines))

  cartItems.innerHTML = lines
    .map(
      ({ product, quantity }) => `
        <li class="cart-item" data-product-id="${escapeHtml(product.id)}">
          <span class="cart-thumb tone-${toneFor(product.id)}" aria-hidden="true">
            ${escapeHtml(initials(product.name))}
          </span>
          <div>
            <p class="cart-item-name">${escapeHtml(product.name)}</p>
            <p class="cart-item-price">${formatMoney(product.price)} each</p>
            <div class="qty" aria-label="Quantity for ${escapeHtml(product.name)}">
              <button type="button" data-action="decrease" aria-label="One fewer">−</button>
              <span>${quantity}</span>
              <button type="button" data-action="increase" aria-label="One more">+</button>
            </div>
          </div>
          <button class="cart-remove" type="button" data-action="remove">
            Remove
          </button>
        </li>
      `,
    )
    .join('')
}

function persistCart() {
  writeCart(state.cart)
  renderCart()
}

function addToCart(productId) {
  const product = productById(productId)
  if (!product) return

  const existing = state.cart.find((item) => item.productId === productId)
  if (existing) {
    if (existing.quantity >= 20) {
      showToast('That is the most we can take in one order.')
      return
    }
    existing.quantity += 1
  } else {
    state.cart.push({ productId, quantity: 1 })
  }

  persistCart()
  showToast(`${product.name} added to basket`)
}

function openCart() {
  document.body.classList.add('cart-open')
  cartOverlay.hidden = false
  cartPanel.setAttribute('aria-hidden', 'false')
  cartOpen.setAttribute('aria-expanded', 'true')
  cartClose.focus()
}

function closeCart() {
  document.body.classList.remove('cart-open')
  cartOverlay.hidden = true
  cartPanel.setAttribute('aria-hidden', 'true')
  cartOpen.setAttribute('aria-expanded', 'false')
}

function showCheckoutError(message) {
  checkoutError.textContent = message
}

async function placeOrder() {
  if (state.busy) return
  const lines = cartLines()
  if (lines.length === 0) return

  state.busy = true
  checkoutButton.disabled = true
  checkoutButton.textContent = 'Taking you to payment…'
  showCheckoutError('')

  try {
    const url = await createCheckout({
      items: lines.map(({ product, quantity }) => ({
        productId: product.id,
        quantity,
      })),
      customerName: customerName.value.trim() || undefined,
    })
    window.location.assign(url)
  } catch (error) {
    console.error('[shop] checkout failed:', error)
    showCheckoutError(
      error instanceof Error
        ? error.message
        : 'Checkout is not available right now.',
    )
    state.busy = false
    checkoutButton.disabled = false
    checkoutButton.textContent = 'Pay and place order'
  }
}

function handleReturnFromPayment() {
  const params = new URLSearchParams(window.location.search)
  if (params.get('order') !== 'paid') return

  state.cart = []
  writeCart([])
  renderCart()
  closeCart()
  success.hidden = false
  successOpen = true
}

function closeSuccess() {
  success.hidden = true
  successOpen = false
  const url = new URL(window.location.href)
  url.searchParams.delete('order')
  window.history.replaceState({}, '', url)
  cartOpen.focus()
}

grid.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-add]')
  if (!button) return
  addToCart(button.dataset.add)
})

cartItems.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]')
  if (!button) return
  const row = button.closest('[data-product-id]')
  if (!row) return

  const productId = row.dataset.productId
  const item = state.cart.find((entry) => entry.productId === productId)
  if (!item) return

  const action = button.dataset.action
  if (action === 'increase') {
    if (item.quantity >= 20) {
      showToast('That is the most we can take in one order.')
      return
    }
    item.quantity += 1
  } else if (action === 'decrease') {
    if (item.quantity <= 1) {
      state.cart = state.cart.filter((entry) => entry.productId !== productId)
    } else {
      item.quantity -= 1
    }
  } else if (action === 'remove') {
    state.cart = state.cart.filter((entry) => entry.productId !== productId)
  }

  showCheckoutError('')
  persistCart()
})

cartOpen.addEventListener('click', openCart)
cartClose.addEventListener('click', closeCart)
cartOverlay.addEventListener('click', closeCart)
checkoutButton.addEventListener('click', () => void placeOrder())
successClose.addEventListener('click', closeSuccess)

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return
  if (successOpen) {
    closeSuccess()
  } else if (document.body.classList.contains('cart-open')) {
    closeCart()
  }
})

async function init() {
  renderCart()

  try {
    state.products = await getProducts()
    state.cart = state.cart.filter((item) =>
      state.products.some((product) => product.id === item.productId),
    )
    writeCart(state.cart)
    renderProducts()
    renderCart()
  } catch (error) {
    console.error('[shop] menu failed:', error)
    menuStatus.hidden = false
    menuStatus.classList.add('is-error')
    menuStatus.textContent =
      'The menu could not load. Refresh the page to try again.'
  } finally {
    handleReturnFromPayment()
  }
}

void init()
