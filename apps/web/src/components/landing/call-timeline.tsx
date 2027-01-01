import type { ReactNode } from 'react'
import { cn } from '#/lib/utils'
import { revealClass, useInView } from '#/lib/use-in-view'

type Line = { speaker: 'caller' | 'maya'; text: string }

type Moment = {
  at: string
  lines: Line[]
  artifact: ReactNode
}

function Text({ from, children }: { from: string; children: ReactNode }) {
  return (
    <div className="max-w-[17rem] rounded-2xl rounded-bl-sm bg-sheet px-3.5 py-2.5 text-[13px] leading-snug ring-1 ring-rule">
      <p className="font-mono text-[10px] text-graphite">Text from {from}</p>
      <p className="mt-1">{children}</p>
    </div>
  )
}

const moments: Moment[] = [
  {
    at: '0:00',
    lines: [
      {
        speaker: 'caller',
        text: 'I run a bakery called Oven & Crumb. I need a simple site with cake photos, our hours and our number.',
      },
      {
        speaker: 'maya',
        text: 'Lovely. I’m starting it now, and I’ve texted you a link for photos.',
      },
    ],
    artifact: (
      <Text from="Dialai">
        Send a few cake photos for your site:{' '}
        <span className="underline decoration-rule underline-offset-2">
          dialai.app/u/8fk2
        </span>
      </Text>
    ),
  },
  {
    at: '0:55',
    lines: [
      {
        speaker: 'maya',
        text: 'Got your two photos. Adding them to the gallery now.',
      },
    ],
    artifact: (
      <div className="flex gap-2">
        {[
          {
            src: '/landing/cake-naked.jpg',
            alt: 'Two-tier naked cake',
            width: 600,
            height: 399,
          },
          {
            src: '/landing/cake-berries.jpg',
            alt: 'Three-tier cake with berries',
            width: 600,
            height: 899,
          },
        ].map((photo) => (
          <img
            key={photo.src}
            src={photo.src}
            alt={photo.alt}
            width={photo.width}
            height={photo.height}
            loading="lazy"
            className="size-20 rounded-md object-cover ring-1 ring-rule"
          />
        ))}
      </div>
    ),
  },
  {
    at: '1:40',
    lines: [
      {
        speaker: 'caller',
        text: 'Can you make it warmer? And add a strawberry shortcake, thirty-eight dollars.',
      },
      { speaker: 'maya', text: 'Done. Have a look at the menu.' },
    ],
    artifact: (
      <div className="w-full max-w-[17rem] divide-y divide-rule rounded-md bg-sheet font-specimen text-[13px] ring-1 ring-rule">
        <p className="flex justify-between px-3.5 py-2 text-graphite">
          <span>Chocolate drip</span>
          <span>$42</span>
        </p>
        <p className="flex justify-between bg-berry/8 px-3.5 py-2">
          <span>Strawberry shortcake</span>
          <span>$38</span>
        </p>
      </div>
    ),
  },
  {
    at: '2:10',
    lines: [
      {
        speaker: 'maya',
        text: 'To finish it I’ll add your real details, drop the prototype banner and give it its own address. A landing page is $100. Shall I text you the payment link?',
      },
      { speaker: 'caller', text: 'Yes, go on.' },
    ],
    artifact: (
      <Text from="Dialai">
        Pay $100 to put Oven &amp; Crumb live. Secure checkout link inside.
      </Text>
    ),
  },
  {
    at: '2:45',
    lines: [
      {
        speaker: 'maya',
        text: 'Payment’s in, thank you. It’s live, and I’ve texted you the link.',
      },
    ],
    artifact: (
      <p className="inline-flex items-center gap-2 rounded-md bg-sheet px-3.5 py-2.5 font-mono text-[12px] ring-1 ring-rule">
        <span className="size-2 rounded-full bg-go" aria-hidden="true" />
        ovenandcrumb.dialai.app
      </p>
    ),
  },
]

function MomentRow({ moment, last }: { moment: Moment; last: boolean }) {
  const { ref, seen } = useInView<HTMLLIElement>()

  return (
    <li
      ref={ref}
      className="relative grid gap-4 pb-14 pl-10 md:grid-cols-[minmax(0,1fr)_minmax(0,17rem)] md:gap-10 md:pl-28"
    >
      {!last && (
        <span
          aria-hidden="true"
          className="absolute top-3 bottom-0 left-[5px] w-px bg-rule md:left-[4.25rem]"
        />
      )}
      <span
        aria-hidden="true"
        className={cn(
          'absolute top-1.5 left-0 size-[11px] rounded-full border-2 transition-colors duration-300 md:left-[3.9rem]',
          seen ? 'border-signal bg-signal' : 'border-rule bg-paper',
        )}
      />
      <time className="font-mono text-xs text-graphite md:absolute md:top-0.5 md:left-0">
        {moment.at}
      </time>

      <div
        className={cn(
          'space-y-3 transition-[opacity,transform] duration-500 ease-out-quart',
          revealClass(seen),
        )}
      >
        {moment.lines.map((line) => (
          <p
            key={line.text}
            className={cn(
              'max-w-xl text-[17px] leading-relaxed',
              line.speaker === 'caller' ? 'text-graphite' : 'text-ink',
            )}
          >
            <span className="mr-2 font-mono text-[11px] text-graphite">
              {line.speaker === 'caller' ? 'Caller' : 'Maya'}
            </span>
            {line.text}
          </p>
        ))}
      </div>

      <div
        className={cn(
          'transition-[opacity,transform] delay-150 duration-500 ease-out-quart',
          revealClass(seen),
        )}
      >
        {moment.artifact}
      </div>
    </li>
  )
}

export function CallTimeline() {
  return (
    <ol className="mt-16">
      {moments.map((moment, index) => (
        <MomentRow
          key={moment.at}
          moment={moment}
          last={index === moments.length - 1}
        />
      ))}
    </ol>
  )
}
