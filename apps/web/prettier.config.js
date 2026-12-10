//  @ts-check

/** @type {import('prettier').Config} */
const config = {
  semi: false,
  singleQuote: true,
  trailingComma: 'all',
  // Windows checkouts are CRLF; don't fight git's line-ending normalization.
  endOfLine: 'auto',
}

export default config
