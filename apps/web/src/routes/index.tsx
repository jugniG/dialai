import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({
  component: LandingPage,
})

const steps = [
  {
    title: 'Call',
    body: 'Tell us what your business needs. One question at a time, no forms.',
  },
  {
    title: 'Watch it get built',
    body: 'We text you a preview link. The site is built live while you are on the phone.',
  },
  {
    title: 'Go live',
    body: 'Say what to change. Pay by text. Your site gets its own address.',
  },
]

function LandingPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-12 px-6 py-16">
      <header className="space-y-4">
        <p className="text-sm font-medium tracking-widest text-neutral-500 uppercase">
          DialSite
        </p>
        <h1 className="text-4xl font-semibold tracking-tight text-neutral-900 sm:text-5xl">
          A software agency you can call.
        </h1>
        <p className="max-w-xl text-lg text-neutral-600">
          Phone us, describe your business, and watch a working website appear
          while you talk. No meetings, no briefs, no tech skills.
        </p>
      </header>

      <ol className="grid gap-6 sm:grid-cols-3">
        {steps.map((step) => (
          <li key={step.title} className="space-y-2">
            <h2 className="font-medium text-neutral-900">{step.title}</h2>
            <p className="text-sm leading-relaxed text-neutral-600">
              {step.body}
            </p>
          </li>
        ))}
      </ol>

      <footer className="text-sm text-neutral-500">
        The demo phone number goes live before judging.
      </footer>
    </main>
  )
}
