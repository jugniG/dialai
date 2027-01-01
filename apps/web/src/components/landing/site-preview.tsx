/*
 * Photo credits, a voluntary courtesy (both CC0, no attribution required):
 * cake-naked.jpg: "White Cake" by Daria Shevtsova (StockSnap, CC0) https://stocksnap.io/photo/white-cake-UDBNOU3RSU
 * cake-berries.jpg: "Free berry layer cake image" (rawpixel, CC0) https://www.rawpixel.com/image/5921987
 */

/** The sample bakery site a caller gets at the end of the example call. */
export function SitePreview() {
  return (
    <figure className="relative">
      <div className="overflow-hidden rounded-lg border border-rule bg-sheet shadow-[0_40px_80px_-48px_rgb(27_26_23/0.45)]">
        <p className="bg-ink px-4 py-1.5 text-center font-mono text-[10px] tracking-wide text-paper">
          Prototype. Goes away once the site is paid for.
        </p>

        <div className="flex items-center justify-between px-5 py-3.5 font-specimen">
          <span className="text-lg">Oven &amp; Crumb</span>
          <span className="hidden gap-4 text-xs text-graphite sm:flex">
            <span>Cakes</span>
            <span>Hours</span>
            <span>Visit</span>
          </span>
        </div>

        <div className="grid grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] gap-0 border-t border-rule">
          <div className="flex flex-col justify-between gap-6 p-5 font-specimen">
            <p className="text-[clamp(1.35rem,2.4vw,1.9rem)] leading-[1.1]">
              Cakes baked the morning you pick them up.
            </p>
            <span className="inline-flex w-fit items-center rounded-full bg-berry px-3.5 py-1.5 font-sans text-xs font-medium text-sheet">
              Order a cake
            </span>
          </div>
          <img
            src="/landing/cake-naked.jpg"
            alt="A two-tier naked cake topped with red ranunculus"
            width={600}
            height={399}
            className="aspect-[4/5] size-full object-cover"
          />
        </div>

        <dl className="grid grid-cols-3 border-t border-rule text-[11px]">
          {[
            ['Open', 'Tue–Sun, 8–6'],
            ['Shortcake', '$38'],
            ['Call', '(512) 555-0199'],
          ].map(([term, detail]) => (
            <div
              key={term}
              className="border-r border-rule px-4 py-3 last:border-r-0"
            >
              <dt className="text-graphite">{term}</dt>
              <dd className="mt-0.5 font-medium">{detail}</dd>
            </div>
          ))}
        </dl>
      </div>

      <figcaption className="absolute -bottom-6 -left-4 w-[min(17rem,80%)] rounded-md border border-rule bg-paper px-3.5 py-2.5 font-mono text-[11px] leading-relaxed shadow-[0_18px_40px_-24px_rgb(27_26_23/0.5)] sm:-left-8">
        <span className="text-graphite">1:40 caller</span>
        <br />
        “Make it warmer and add a strawberry shortcake.”
        <br />
        <span className="text-go">1:52 done</span>
      </figcaption>
    </figure>
  )
}
