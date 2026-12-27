import { useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import {
  ArrowUpRight,
  Camera,
  Check,
  CreditCard,
  Globe,
  Mic,
  PhoneCall,
  ShoppingBag,
  Sparkles,
  Zap,
} from 'lucide-react'
import { env } from '#/env'

export const Route = createFileRoute('/')({
  component: LandingPage,
})

const phone = env.VITE_DEMO_PHONE_NUMBER
const telHref = `tel:${phone.replace(/[^\d+]/g, '')}`

const stages = [
  {
    id: 'call',
    label: '01 · Call',
    duration: '0:00 – 0:45',
    transcript: [
      {
        speaker: 'You',
        line: 'I run a neighbourhood bakery called Oven & Crumb. Need a site with cake photos, hours, and online orders.',
      },
      {
        speaker: 'Dialai',
        line: 'Got it. Starting your Oven & Crumb storefront now—I just texted you a link to upload cake photos.',
      },
    ],
    previewTitle: 'Oven & Crumb',
    previewTag: 'Scoping via Twilio Voice',
    previewStatus: 'Drafting layout & menu...',
    previewItems: [
      'Hero + bakery story',
      'Hours & location block',
      'SMS photo upload link sent',
    ],
  },
  {
    id: 'build',
    label: '02 · Live Build',
    duration: '0:45 – 2:10',
    transcript: [
      {
        speaker: 'You',
        line: 'Uploaded 3 cake photos. Can you make the accent warmer and add a strawberry shortcake for ₹650?',
      },
      {
        speaker: 'Dialai',
        line: 'Done—updated the palette and added Strawberry Shortcake to your catalog. Refresh your preview.',
      },
    ],
    previewTitle: 'Oven & Crumb · Live Preview',
    previewTag: 'OpenCode Builder Active',
    previewStatus: 'Photos synced · Catalog live',
    previewItems: [
      'Warm cream &berry palette',
      'Strawberry Shortcake · ₹650',
      'Cart & checkout wired',
    ],
  },
  {
    id: 'launch',
    label: '03 · Pay & Go Live',
    duration: '2:10 – 2:45',
    transcript: [
      {
        speaker: 'You',
        line: 'Looks great. Let’s publish it.',
      },
      {
        speaker: 'Dialai',
        line: 'Payment confirmed! Oven & Crumb is now live on its own URL—just texted you the link and orders dashboard.',
      },
    ],
    previewTitle: 'ovenandcrumb.dialai.app',
    previewTag: 'Deployed & Accepting Orders',
    previewStatus: 'Live · SSL active',
    previewItems: [
      'Public storefront live',
      'SMS order alerts enabled',
      'Owner orders dashboard ready',
    ],
  },
] as const

const steps = [
  {
    number: '01',
    icon: Mic,
    title: 'Call and describe it',
    body: 'Tell Dialai what your business does, who it serves, and what you sell. No intake forms or briefing docs.',
  },
  {
    number: '02',
    icon: Camera,
    title: 'Watch it build live',
    body: 'Get a live preview link and photo-upload link by SMS while on the call. Ask for edits out loud in real time.',
  },
  {
    number: '03',
    icon: CreditCard,
    title: 'Pay by text & launch',
    body: 'Approve the preview, pay via the texted checkout link, and your site deploys immediately to its own address.',
  },
]

const included = [
  { icon: Globe, text: 'Production site, not a static mockup' },
  { icon: Zap, text: 'Mobile-first and fast by default' },
  { icon: Camera, text: 'Add real business photos via SMS' },
  { icon: ShoppingBag, text: 'Menu, cart & checkout for shops' },
  { icon: Sparkles, text: 'Live voice edits while you watch' },
  { icon: PhoneCall, text: 'Built in one 3-minute phone call' },
]

function LandingPage() {
  const [activeStageId, setActiveStageId] = useState<string>('call')
  const activeStage =
    stages.find((s) => s.id === activeStageId) ?? stages[0]

  return (
    <div className="min-h-screen bg-[#f6f2ea] text-[#191814] selection:bg-[#e9c46a] selection:text-[#191814]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-full focus:bg-[#191814] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-[#f6f2ea]"
      >
        Skip to main content
      </a>

      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-[0.35] [background-image:radial-gradient(#c9c2b2_1px,transparent_1px)] [background-size:24px_24px]"
      />

      <div className="relative">
        <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-full bg-[#191814] text-xs font-bold text-[#f6f2ea]">
              D
            </span>
            <span className="text-base font-semibold tracking-tight">
              Dialai
            </span>
          </Link>

          <nav aria-label="Primary" className="flex items-center gap-4">
            <Link
              to="/live"
              className="hidden text-sm font-medium text-[#5f5a4c] transition-colors hover:text-[#191814] sm:inline-block"
            >
              Live Control Room
            </Link>
            <a
              href={telHref}
              className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#191814] px-4 py-2 text-sm font-medium text-[#f6f2ea] transition-colors hover:bg-[#33312a]"
            >
              <span className="relative flex size-2" aria-hidden="true">
                <span className="absolute inline-flex size-full rounded-full bg-[#e9c46a] opacity-75 motion-safe:animate-ping" />
                <span className="relative inline-flex size-2 rounded-full bg-[#e9c46a]" />
              </span>
              {phone}
            </a>
          </nav>
        </header>

        <main id="main-content" tabIndex={-1}>
          {/* Hero */}
          <section className="mx-auto max-w-6xl px-5 pt-10 pb-16 sm:px-8 sm:pt-16 sm:pb-24">
            <div className="grid items-center gap-12 lg:grid-cols-[1.15fr_0.85fr]">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.2em] text-[#78705e] uppercase">
                  Dialai · AI Voice Software Agency
                </p>
                <h1 className="mt-4 text-[clamp(2.8rem,6.5vw,5.25rem)] leading-[0.94] font-semibold tracking-[-0.035em] text-balance">
                  A software agency{' '}
                  <span className="font-serif font-normal italic tracking-[-0.015em]">
                    you can call.
                  </span>
                </h1>
                <p className="mt-6 max-w-xl text-base leading-relaxed text-[#524d40] sm:text-lg">
                  Call the number, describe your business out loud, and watch a
                  working website or web app appear while you talk. Menus,
                  photos, and checkout—live before you hang up.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <a
                    href={telHref}
                    className="inline-flex h-12 items-center gap-2 rounded-full bg-[#191814] px-6 text-[15px] font-medium text-[#f6f2ea] transition-transform hover:-translate-y-0.5 hover:bg-[#33312a]"
                  >
                    <PhoneCall className="size-4" aria-hidden="true" />
                    Call {phone}
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                  </a>
                  <Link
                    to="/live"
                    className="inline-flex h-12 items-center rounded-full border border-[#191814]/20 bg-[#fffdf8]/70 px-5 text-[15px] font-medium text-[#191814] transition-colors hover:border-[#191814]/50 hover:bg-[#fffdf8]"
                  >
                    Watch a live call
                  </Link>
                </div>
              </div>

              {/* Interactive Call-to-Site Simulator */}
              <div className="rounded-3xl border border-[#191814]/12 bg-[#fffdf8] p-5 shadow-[0_24px_60px_-24px_rgba(25,24,20,0.16)] sm:p-6">
                <div className="flex items-center justify-between gap-2 border-b border-[#191814]/10 pb-4">
                  <div className="flex items-center gap-2">
                    <span className="grid size-7 place-items-center rounded-full bg-[#e9c46a]/30 text-[#191814]">
                      <PhoneCall className="size-3.5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold">Live Call Demo</p>
                      <p className="text-[11px] text-[#78705e]">
                        {activeStage.duration}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-[#191814] px-2.5 py-1 text-[11px] font-medium text-[#e9c46a]">
                    {activeStage.previewTag}
                  </span>
                </div>

                <div
                  role="tablist"
                  aria-label="Call stages"
                  className="mt-4 grid grid-cols-3 gap-1.5 rounded-xl bg-[#f6f2ea] p-1"
                >
                  {stages.map((stage) => {
                    const selected = stage.id === activeStage.id
                    return (
                      <button
                        key={stage.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        aria-controls={`panel-${stage.id}`}
                        id={`tab-${stage.id}`}
                        onClick={() => setActiveStageId(stage.id)}
                        className={`min-h-9 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors ${
                          selected
                            ? 'bg-[#191814] text-[#f6f2ea]'
                            : 'text-[#5f5a4c] hover:text-[#191814]'
                        }`}
                      >
                        {stage.label}
                      </button>
                    )
                  })}
                </div>

                <div
                  role="tabpanel"
                  id={`panel-${activeStage.id}`}
                  aria-labelledby={`tab-${activeStage.id}`}
                  className="mt-4 space-y-3"
                >
                  <div className="space-y-2.5">
                    {activeStage.transcript.map((item, idx) => (
                      <div
                        key={idx}
                        className={`rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                          item.speaker === 'You'
                            ? 'bg-[#f6f2ea] text-[#3f3b31]'
                            : 'bg-[#191814] text-[#f6f2ea]'
                        }`}
                      >
                        <span className="mb-0.5 block text-[10px] font-semibold tracking-wider uppercase opacity-70">
                          {item.speaker}
                        </span>
                        {item.line}
                      </div>
                    ))}
                  </div>

                  <div className="rounded-2xl border border-[#191814]/10 bg-[#f6f2ea]/70 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[#191814]">
                        {activeStage.previewTitle}
                      </p>
                      <span className="text-[11px] font-medium text-[#6f6754]">
                        {activeStage.previewStatus}
                      </span>
                    </div>
                    <ul className="mt-2.5 space-y-1.5">
                      {activeStage.previewItems.map((item) => (
                        <li
                          key={item}
                          className="flex items-center gap-2 text-xs text-[#3f3b31]"
                        >
                          <Check
                            className="size-3.5 shrink-0 text-[#191814]"
                            aria-hidden="true"
                          />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            <dl className="mt-14 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-[#191814]/10 bg-[#191814]/10 sm:grid-cols-4">
              {[
                ['First preview', '~60 sec'],
                ['Forms to fill in', 'None'],
                ['Landing page', '$100'],
                ['Web app', '$350'],
              ].map(([label, value]) => (
                <div key={label} className="bg-[#fffdf8] px-5 py-5">
                  <dt className="text-[11px] font-medium tracking-wide text-[#78705e] uppercase">
                    {label}
                  </dt>
                  <dd className="mt-1 text-xl font-semibold tracking-tight">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          {/* How it works */}
          <section className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="overflow-hidden rounded-[2rem] bg-[#191814] px-6 py-10 text-[#f6f2ea] sm:px-10 sm:py-14">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <h2 className="max-w-md text-3xl font-semibold tracking-tight sm:text-4xl">
                  Three minutes on the phone.
                </h2>
                <p className="max-w-xs text-sm leading-relaxed text-[#c6bfb0]">
                  From “I need a website” to sending the live link to your
                  customers.
                </p>
              </div>
              <ol className="mt-12 grid gap-10 sm:grid-cols-3 sm:gap-8">
                {steps.map((step) => {
                  const Icon = step.icon
                  return (
                    <li key={step.number}>
                      <div className="flex items-center justify-between">
                        <span className="font-serif text-4xl italic text-[#e9c46a]">
                          {step.number}
                        </span>
                        <span className="grid size-9 place-items-center rounded-full border border-[#f6f2ea]/15 text-[#e9c46a]">
                          <Icon className="size-4" aria-hidden="true" />
                        </span>
                      </div>
                      <h3 className="mt-4 text-lg font-semibold">
                        {step.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#c6bfb0]">
                        {step.body}
                      </p>
                    </li>
                  )
                })}
              </ol>
            </div>
          </section>

          {/* Pricing & Capabilities */}
          <section className="mx-auto grid max-w-6xl gap-12 px-5 py-20 sm:px-8 sm:py-24 lg:grid-cols-2">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.2em] text-[#78705e] uppercase">
                What Dialai builds
              </p>
              <h2 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">
                A small site that does{' '}
                <span className="font-serif font-normal italic">
                  real work.
                </span>
              </h2>
              <p className="mt-5 max-w-md text-[15px] leading-relaxed text-[#524d40]">
                Not a generic template with your name pasted in. A real site
                built around your business, edited live by the person who knows
                it best: you.
              </p>
              <ul className="mt-8 grid gap-3.5 sm:grid-cols-2">
                {included.map((item) => {
                  const Icon = item.icon
                  return (
                    <li
                      key={item.text}
                      className="flex items-start gap-2.5 text-sm text-[#3f3b31]"
                    >
                      <Icon
                        className="mt-0.5 size-4 shrink-0 text-[#8a6d1f]"
                        aria-hidden="true"
                      />
                      {item.text}
                    </li>
                  )
                })}
              </ul>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col justify-between rounded-3xl border border-[#191814]/12 bg-[#fffdf8] p-6">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-[#78705e] uppercase">
                    Landing page
                  </p>
                  <p className="mt-3 text-4xl font-semibold tracking-tight">
                    $100
                  </p>
                  <p className="mt-1 text-xs text-[#78705e]">one-time</p>
                </div>
                <p className="mt-8 text-sm leading-relaxed text-[#524d40]">
                  One polished page: your pitch, photos, hours, and contact
                  details. Built for cafes, salons, clinics, and local trades.
                </p>
              </div>
              <div className="flex flex-col justify-between rounded-3xl border border-[#191814] bg-[#191814] p-6 text-[#f6f2ea]">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-[#e9c46a] uppercase">
                    Web app
                  </p>
                  <p className="mt-3 text-4xl font-semibold tracking-tight">
                    $350
                  </p>
                  <p className="mt-1 text-xs text-[#c6bfb0]">one-time</p>
                </div>
                <p className="mt-8 text-sm leading-relaxed text-[#c6bfb0]">
                  Everything in the landing page, plus a live catalog, cart,
                  checkout, and an orders dashboard with SMS notifications.
                </p>
              </div>
            </div>
          </section>

          {/* Final CTA */}
          <section className="mx-auto max-w-6xl px-5 pb-20 sm:px-8">
            <div className="flex flex-col items-start gap-8 rounded-[2rem] border border-[#191814]/12 bg-[#fffdf8] p-8 sm:p-12 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.2em] text-[#78705e] uppercase">
                  Ready when you are
                </p>
                <h2 className="mt-3 max-w-lg text-3xl font-semibold tracking-tight sm:text-4xl">
                  Tell Dialai about your business. We will take it from there.
                </h2>
              </div>
              <a
                href={telHref}
                className="inline-flex h-14 shrink-0 items-center gap-3 rounded-full bg-[#191814] px-7 text-lg font-medium text-[#f6f2ea] transition-transform hover:-translate-y-0.5 hover:bg-[#33312a]"
              >
                <span className="relative flex size-2.5" aria-hidden="true">
                  <span className="absolute inline-flex size-full rounded-full bg-[#e9c46a] opacity-75 motion-safe:animate-ping" />
                  <span className="relative inline-flex size-2.5 rounded-full bg-[#e9c46a]" />
                </span>
                {phone}
              </a>
            </div>
          </section>
        </main>

        <footer className="mx-auto flex max-w-6xl flex-col gap-4 border-t border-[#191814]/10 px-5 py-8 text-xs text-[#6f6754] sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div className="space-y-1">
            <p className="font-medium text-[#191814]">
              Dialai · DialSite Voice AI Software Agency
            </p>
            <p>
              Udyam Reg: UDYAM-MH-33-0875302 · Contact: guptas3067@gmail.com ·
              +91 9076356910
            </p>
          </div>
          <div className="flex items-center gap-5">
            <span>Dodo payments run in test mode.</span>
            <Link
              to="/live"
              className="font-medium text-[#191814] underline-offset-4 hover:underline"
            >
              Live control room
            </Link>
          </div>
        </footer>
      </div>
    </div>
  )
}
