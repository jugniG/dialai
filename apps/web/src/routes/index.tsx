import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowRight, PhoneCall } from 'lucide-react'
import { Wordmark, telHref } from '#/components/brand'
import { CallTimeline } from '#/components/landing/call-timeline'
import { SitePreview } from '#/components/landing/site-preview'
import { env } from '#/env'
import { cn } from '#/lib/utils'
import { revealClass, useInView } from '#/lib/use-in-view'

export const Route = createFileRoute('/')({
  component: LandingPage,
})

const phone = env.VITE_DEMO_PHONE_NUMBER
const callHref = telHref(phone)

const skipped = [
  'Fill in a project brief',
  'Book a discovery call',
  'Pick a template',
  'Learn a site builder',
  'Wait two weeks for a draft',
]

const priceList = [
  {
    name: 'Landing page',
    detail:
      'One page with your pitch, photos, hours and contact number. Right for bakers, tutors, salons and local trades.',
    price: '$100',
  },
  {
    name: 'Web app',
    detail:
      'Everything on the landing page, plus a catalog, cart and checkout, and a private orders page. Each new order is texted to you.',
    price: '$350',
  },
]

function LandingPage() {
  return (
    <div className="min-h-dvh bg-paper text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-md focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:text-paper"
      >
        Skip to main content
      </a>

      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Link to="/" aria-label="Dialai home">
          <Wordmark name="Dialai" />
        </Link>
        <nav aria-label="Primary" className="flex items-center gap-6">
          <Link
            to="/live"
            className="hidden text-sm text-graphite transition-colors hover:text-ink sm:block"
          >
            Control room
          </Link>
          <a
            href={callHref}
            className="inline-flex h-10 items-center gap-2 rounded-md border border-ink/15 px-3.5 font-mono text-[13px] whitespace-nowrap transition-colors hover:border-ink"
          >
            <PhoneCall className="size-3.5" aria-hidden="true" />
            {phone}
          </a>
        </nav>
      </header>

      <main id="main-content" tabIndex={-1} className="outline-none">
        <Hero />
        <Skipped />

        <section
          aria-labelledby="call-heading"
          className="border-t border-rule"
        >
          <div className="mx-auto max-w-6xl px-5 py-28 sm:px-8 sm:py-36">
            <div className="max-w-2xl">
              <h2
                id="call-heading"
                className="text-[clamp(2rem,3.6vw,3rem)] leading-[1.05] font-semibold tracking-[-0.03em]"
              >
                What a call sounds like.
              </h2>
              <p className="mt-4 text-[17px] leading-relaxed text-graphite">
                An example for a bakery. On the left, the conversation. On the
                right, what shows up on the caller’s phone.
              </p>
            </div>
            <CallTimeline />
          </div>
        </section>

        <section
          aria-labelledby="price-heading"
          className="border-t border-rule"
        >
          <div className="mx-auto grid max-w-6xl gap-12 px-5 py-28 sm:px-8 sm:py-32 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-20">
            <div>
              <h2
                id="price-heading"
                className="text-[clamp(2rem,3.6vw,3rem)] leading-[1.05] font-semibold tracking-[-0.03em]"
              >
                Pay after you’ve seen it.
              </h2>
              <p className="mt-4 max-w-sm text-[17px] leading-relaxed text-graphite">
                The prototype is free. When you like it, say so on the call and
                we text you a payment link. One-time, no subscription.
              </p>
            </div>

            <ul className="divide-y divide-rule border-y border-rule">
              {priceList.map((item) => (
                <li
                  key={item.name}
                  className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-8 gap-y-2 py-8"
                >
                  <h3 className="text-xl font-semibold tracking-tight">
                    {item.name}
                  </h3>
                  <p className="row-span-2 self-start text-[clamp(2.25rem,4vw,3.25rem)] leading-none font-semibold tabular-nums stretch-condensed">
                    {item.price}
                  </p>
                  <p className="max-w-md text-[15px] leading-relaxed text-graphite">
                    {item.detail}
                  </p>
                </li>
              ))}
              <li className="py-4 font-mono text-[11px] leading-relaxed text-graphite">
                Checkout runs on Dodo Payments in test mode. No real money moves
                during the hackathon.
              </li>
            </ul>
          </div>
        </section>
      </main>

      <Closing />
    </div>
  )
}

function Hero() {
  return (
    <section className="mx-auto grid max-w-6xl items-center gap-16 px-5 pt-14 pb-28 sm:px-8 sm:pt-20 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-20 lg:pb-36">
      <div>
        <p className="flex animate-rise items-center gap-2 font-mono text-xs text-graphite">
          <span
            className="size-2 animate-blink rounded-full bg-signal"
            aria-hidden="true"
          />
          Line open. Answered by Maya, an AI assistant.
        </p>
        <h1 className="mt-6 animate-rise text-[clamp(2.75rem,6.2vw,5.25rem)] leading-[1] font-bold tracking-[-0.045em] text-balance [animation-delay:80ms]">
          Call us. Hang up with a website.
        </h1>
        <p className="mt-6 max-w-lg animate-rise text-lg leading-relaxed text-graphite [animation-delay:160ms]">
          Describe what you sell. Maya builds the site while you talk, texts you
          the preview and changes it whenever you ask.
        </p>

        <div className="mt-10 animate-rise [animation-delay:240ms]">
          <a
            href={callHref}
            className="group inline-flex h-14 items-center gap-3 rounded-md bg-ink pr-5 pl-4 text-paper transition-colors hover:bg-ink-hover"
          >
            <PhoneCall className="size-4" aria-hidden="true" />
            <span className="text-[22px] font-semibold tracking-tight whitespace-nowrap tabular-nums stretch-condensed">
              {phone}
            </span>
          </a>
          <Link
            to="/live"
            className="group mt-5 flex w-fit items-center gap-1.5 text-sm text-graphite transition-colors hover:text-ink"
          >
            Or watch calls as they happen
            <ArrowRight
              className="size-3.5 transition-transform duration-200 ease-out-quart [@media(hover:hover)]:group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>

      <div className="animate-rise pl-4 [animation-delay:320ms] sm:pl-8 lg:pl-0">
        <SitePreview />
      </div>
    </section>
  )
}

function Skipped() {
  const { ref, seen } = useInView<HTMLDivElement>()

  return (
    <section aria-labelledby="skipped-heading" className="border-t border-rule">
      <div
        ref={ref}
        className="mx-auto grid max-w-6xl gap-10 px-5 py-24 sm:px-8 sm:py-28 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-20"
      >
        <h2
          id="skipped-heading"
          className="text-[clamp(2rem,3.6vw,3rem)] leading-[1.05] font-semibold tracking-[-0.03em]"
        >
          None of the usual homework.
        </h2>
        <ul className="space-y-2 text-[clamp(1.35rem,2.4vw,1.9rem)] leading-snug tracking-tight">
          {skipped.map((item, index) => (
            <li key={item} className="w-fit text-graphite">
              <span className="relative">
                {item}
                <span
                  aria-hidden="true"
                  style={{ transitionDelay: `${index * 90}ms` }}
                  className={cn(
                    'absolute top-1/2 -right-1 -left-1 h-[3px] origin-left bg-signal transition-transform duration-500 ease-out-quart',
                    seen ? 'scale-x-100' : 'motion-safe:scale-x-0',
                  )}
                />
              </span>
              <span className="sr-only"> (not needed)</span>
            </li>
          ))}
          <li
            style={{ transitionDelay: `${skipped.length * 90 + 150}ms` }}
            className={cn(
              'pt-3 font-semibold text-ink transition-[opacity,transform] duration-500 ease-out-quart',
              revealClass(seen),
            )}
          >
            Talk for about three minutes.
          </li>
        </ul>
      </div>
    </section>
  )
}

function Closing() {
  return (
    <footer className="bg-ink text-paper">
      <div className="mx-auto max-w-6xl px-5 pt-28 pb-10 sm:px-8 sm:pt-36">
        <p className="flex items-center gap-2 font-mono text-xs text-paper/70">
          <span
            className="size-2 animate-blink rounded-full bg-flare"
            aria-hidden="true"
          />
          The line is open
        </p>
        <a
          href={callHref}
          className="mt-4 block w-fit text-[clamp(2.25rem,9vw,8rem)] leading-[0.95] font-bold tracking-[-0.03em] whitespace-nowrap tabular-nums decoration-flare decoration-4 underline-offset-[0.12em] stretch-condensed hover:underline"
        >
          {phone}
        </a>
        <p className="mt-6 max-w-md text-[17px] leading-relaxed text-paper/70">
          Tell Maya about your business. You’ll have a preview before you hang
          up.
        </p>

        <div className="mt-28 flex flex-col gap-6 border-t border-paper/15 pt-8 text-xs text-paper/60 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1.5">
            <p className="text-paper">Dialai, a software agency you can call</p>
            <p>Udyam Reg: UDYAM-MH-33-0875302</p>
            <p>
              <a
                href="mailto:guptas3067@gmail.com"
                className="hover:text-paper"
              >
                guptas3067@gmail.com
              </a>
              {' · '}
              <a href="tel:+919076356910" className="hover:text-paper">
                +91 90763 56910
              </a>
            </p>
          </div>
          <Link to="/live" className="w-fit hover:text-paper">
            Live control room
          </Link>
        </div>
      </div>
    </footer>
  )
}
