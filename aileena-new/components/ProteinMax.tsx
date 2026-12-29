'use client';

import type { CSSProperties } from 'react';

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

const HP = [
  { time: 'Breakfast', dish: 'Egg-white & cheese spinach omelette + Greek-yoghurt parfait + black matcha', right: '38–44 g' },
  { time: 'Lunch', dish: 'Salmon rice bowl — salmon 180 g + jasmine rice + cucumber + lemon', right: '40–45 g' },
  { time: 'Snack', dish: 'Edamame + cottage cheese / 12% whey', right: '20–25 g' },
  { time: 'Dinner', dish: 'Shrimp stir-fry + Chinese cabbage + garlic soy (no rice) + sesame salad', right: '35–42 g' },
  { time: 'Extras', dish: 'Greek yoghurt + handful of almonds', right: 'back-fill' },
];
const ATH = [
  { time: 'Breakfast', dish: 'Oat bowl + banana + whey + whole milk + honey', right: 'AM fuel' },
  { time: 'Pre-lift', dish: 'Mini carb: banana or half toast w/ peanut butter', right: '30 min before' },
  { time: 'Post-lift', dish: 'Recovery shake (banana + whey + milk + oats)', right: 'within 30–45 min' },
  { time: 'Lunch', dish: 'Salmon rice bowl + extra rice + veg', right: 'protein + carbs' },
  { time: 'Dinner', dish: 'Bibimbap athlete edition — lean beef 150 g + 2 bowls rice + egg + sesame oil', right: 'overnight build' },
  { time: 'Heavy days', dish: 'Kimchi fried rice + shrimp toast', right: 'carb up' },
];

const STRIP = [
  { label: 'BOOK 01', sub: 'HIGH PROTEIN', bg: palette.ink, fg: palette.cream },
  { label: 'BOOK 02', sub: 'ATHLETE MENU', bg: palette.cyan, fg: palette.ink },
  { label: 'SHRIMP', sub: '🦐 high-protein seafood', bg: palette.amber, fg: palette.ink },
  { label: 'ADD DISH', sub: '+ drop in your meal', bg: palette.softPink, fg: palette.ink },
];

const th: CSSProperties = {
  fontFamily: mono,
  fontSize: '0.55rem',
  letterSpacing: '0.18em',
  textTransform: 'uppercase',
  opacity: 0.6,
  padding: '4px 6px 6px',
  borderBottom: `1px solid ${palette.ink}`,
};
const td: CSSProperties = { padding: '8px 6px', verticalAlign: 'top', lineHeight: 1.35 };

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
          flexWrap: 'wrap',
          gap: 16,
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
            BOOK 01 · BOOK 02
          </div>
          <h2 style={{ margin: 0, fontSize: '2.1rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
            ProteinMax
          </h2>
        </div>
        <p style={{ maxWidth: 260, margin: 0, fontSize: '0.82rem', lineHeight: 1.5, opacity: 0.75 }}>
          A protein-first kitchen: recipes that pump muscle, not paperwork. Shrimp,
          chicken, beef, eggs — tagged, searchable, shareable.
        </p>
      </div>

      {/* Horizontal four-slot strip — 4 contrasts */}
      <div
        style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginBottom: 26 }}
        className="pm-strip"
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
              padding: '22px 18px',
              minHeight: 130,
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
            <span style={{ fontSize: '0.9rem', lineHeight: 1.4 }}>{slot.sub}</span>
          </div>
        ))}
      </div>

      {/* Two menus side by side (stack on small screens) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: 16,
        }}
      >
        {[
          { title: 'High Protein menu', accent: palette.cyan, rows: HP, head: 'Protein' },
          { title: 'Athlete menu', accent: palette.amber, rows: ATH, head: 'Notes' },
        ].map(({ title, accent, rows, head }) => (
          <div
            key={title}
            style={{
              background: palette.cream,
              border: `1.5px solid ${palette.ink}`,
              borderRadius: 14,
              padding: '20px 18px',
              minWidth: 0,
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                borderBottom: `1.5px solid ${palette.ink}`,
                paddingBottom: 8,
                marginBottom: 12,
              }}
            >
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>{title}</h3>
              <span
                style={{
                  fontFamily: mono,
                  fontSize: '0.55rem',
                  letterSpacing: '0.3em',
                  textTransform: 'uppercase',
                  color: accent,
                }}
              >
                Macros
              </span>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr>
                  <th align="left" style={th}>Time</th>
                  <th align="left" style={th}>Dish</th>
                  <th align="right" style={th}>{head}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr key={i} style={{ borderTop: i ? `1px solid ${palette.ink}22` : 'none' }}>
                    <td style={td}><strong>{row.time}</strong></td>
                    <td style={td}>{row.dish}</td>
                    <td align="right" style={{ ...td, whiteSpace: 'nowrap', fontFamily: mono, fontSize: 11 }}>
                      {row.right}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>

      <p style={{ fontFamily: mono, fontSize: '0.6rem', opacity: 0.55, marginTop: 18, lineHeight: 1.6 }}>
        Protein counts are rough estimates for average portions — not medical advice.
        Heavy training days: carbs up. Cutting days: rice by a third.
      </p>
    </section>
  );
}
