'use client';

const nunito = "'Nunito', system-ui, -apple-system, sans-serif";
const mono = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace";
const palette = {
  ink: '#14110c',
  page: '#fbfaf6',
  cream: '#f8f5ee',
  cyan: '#00a99f',
  amber: '#c9872f',
  softPink: '#e9829d',
  chipGreen: '#abc967',
};

type Slot = {
  label: string;
  sub: string;
  bg: string;
  fg: string;
};

// Four placeholder slots — the two cooking books are still pending from Aileen.
const STRIP: Slot[] = [
  { label: 'BOOK 01', sub: 'awaiting recipes', bg: palette.ink, fg: palette.cream },
  { label: 'BOOK 02', sub: 'awaiting recipes', bg: palette.cyan, fg: palette.ink },
  { label: 'SHRIMP', sub: '🦐 high-protein seafood', bg: palette.amber, fg: palette.ink },
  { label: 'ADD DISH', sub: '+ drop in your meal', bg: palette.softPink, fg: palette.ink },
];

export default function ProteinMaxSection() {
  return (
    <section
      id="proteinmax"
      style={{
        background: palette.page,
        color: palette.ink,
        padding: '72px 48px',
        fontFamily: nunito,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          borderBottom: `2px solid ${palette.ink}`,
          paddingBottom: 14,
          marginBottom: 28,
        }}
      >
        <div>
          <div
            style={{
              fontFamily: mono,
              fontSize: '0.62rem',
              letterSpacing: '0.42em',
              textTransform: 'uppercase',
              opacity: 0.55,
              marginBottom: 6,
            }}
          >
            BOOK 01 · BOOK 02 — EMPTY ROOM
          </div>
          <h2 style={{ margin: 0, fontSize: '2.1rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
            ProteinMax
          </h2>
        </div>
        <p
          style={{
            maxWidth: 260,
            margin: 0,
            fontSize: '0.82rem',
            lineHeight: 1.5,
            opacity: 0.75,
          }}
        >
          A protein-first kitchen: recipes that pump muscle, not paperwork. Shrimp,
          chicken, beef, eggs — tagged, searchable, shareable.
        </p>
      </div>

      {/* Horizontal four-slot strip — 4 contrasts, no vertical stack */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 10,
        }}
      >
        {STRIP.map((slot) => (
          <div
            key={slot.label}
            data-slot={slot.label}
            style={{
              background: slot.bg,
              color: slot.fg,
              border: `1.5px solid ${palette.ink}`,
              borderRadius: 14,
              padding: '26px 18px',
              minHeight: 170,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <span
              style={{
                fontFamily: mono,
                fontSize: '0.55rem',
                letterSpacing: '0.38em',
                textTransform: 'uppercase',
                opacity: 0.72,
              }}
            >
              {slot.label}
            </span>
            <span style={{ fontSize: '0.95rem', lineHeight: 1.45 }}>{slot.sub}</span>
          </div>
        ))}
      </div>

      <div
        style={{
          marginTop: 22,
          fontFamily: mono,
          fontSize: '0.58rem',
          letterSpacing: '0.28em',
          textTransform: 'uppercase',
          opacity: 0.45,
        }}
      >
        MORE COOKING BOOKS INCOMING — ASK ME TO REMIND YOU
      </div>
    </section>
  );
}
