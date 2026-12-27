const meta = (name) => {
  const element = document.querySelector(`meta[name="${name}"]`)
  return element?.getAttribute('content')?.trim() ?? ''
}

const siteId = meta('dialsite-site-id')
const apiBase = (meta('dialsite-api-base') || window.location.origin).replace(
  /\/+$/,
  '',
)
const CART_KEY = `dialsite-cart-${siteId || 'local'}`

export function formatMoney(cents) {
  const amount = Number.isFinite(cents) ? cents : 0
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount / 100)
}

export function readCart() {
  try {
    const raw = window.localStorage.getItem(CART_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []

    const byProduct = new Map()
    for (const item of parsed) {
      if (!item || typeof item.productId !== 'string') continue
      const quantity = Math.floor(Number(item.quantity))
      if (!Number.isFinite(quantity)) continue
      const capped = Math.max(0, Math.min(20, quantity))
      if (capped > 0) {
        byProduct.set(item.productId, {
          productId: item.productId,
          quantity: capped,
        })
      }
    }
    return [...byProduct.values()]
  } catch {
    return []
  }
}

export function writeCart(items) {
  try {
    window.localStorage.setItem(CART_KEY, JSON.stringify(items))
  } catch {
    // Private browsing or a full quota should not break the menu.
  }
}

export async function getProducts() {
  const url = new URL('./products.json', window.location.href)
  const response = await fetch(url, { cache: 'no-store' })
  if (!response.ok) {
    throw new Error(`The menu could not load (${response.status}).`)
  }
  const parsed = await response.json()
  if (!Array.isArray(parsed)) return []
  return parsed
    .filter(
      (product) =>
        product &&
        typeof product.id === 'string' &&
        typeof product.name === 'string' &&
        Number.isFinite(product.price) &&
        product.price >= 0,
    )
    .map((product) => ({
      id: product.id,
      name: product.name,
      price: Math.round(product.price),
      description:
        typeof product.description === 'string' ? product.description : '',
    }))
}

export async function createCheckout({ items, customerName }) {
  if (!siteId) {
    throw new Error('This shop is not connected to a payment page yet.')
  }

  const response = await fetch(
    `${apiBase}/api/sites/${encodeURIComponent(siteId)}/checkout`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
        ...(customerName ? { customerName } : {}),
      }),
    },
  )

  let payload = {}
  try {
    payload = await response.json()
  } catch {
    // The status code still tells the story below.
  }

  if (!response.ok) {
    throw new Error(
      typeof payload.error === 'string'
        ? payload.error
        : 'Checkout is not available right now.',
    )
  }
  if (typeof payload.url !== 'string') {
    throw new Error('The payment page did not return a link.')
  }
  return payload.url
}

/** Owner-only: list this shop's orders. Never shown on the public page. */
export async function getOrders(ownerToken) {
  const response = await fetch(
    `${apiBase}/api/sites/${encodeURIComponent(siteId)}/orders?token=${encodeURIComponent(ownerToken)}`,
    { cache: 'no-store' },
  )
  if (!response.ok) throw new Error('Orders are not available.')
  const payload = await response.json()
  return Array.isArray(payload.orders) ? payload.orders : []
}
