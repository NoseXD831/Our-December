interface BackgroundSceneProps {
  bgColor?: string
  bgImageUrl?: string | null
  showDecorations?: boolean
}

// Beige backdrop (configurable from the panel) with an optional quiet
// Christmas touch: a scattering of small static snowflakes and two subtle
// pine sprigs tucked in the corners. Nothing animated-heavy or glittery —
// just enough to read as "December" without fighting the calendar for
// attention, and easy to turn off from Settings if it's not wanted.
export default function BackgroundScene({ bgColor, bgImageUrl, showDecorations = true }: BackgroundSceneProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      style={{ backgroundColor: bgColor || undefined }}
    >
      {bgImageUrl && (
        <img src={bgImageUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-90" />
      )}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(201,164,92,0.14),_transparent_55%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom,_rgba(168,124,56,0.10),_transparent_60%)]" />
      <div className="motes absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_at_center,black,transparent_85%)]" />

      {showDecorations && (
        <>
          <Snowflakes />
          <svg
            className="absolute -left-4 -top-4 h-28 w-28 text-bloom-600/25 sm:h-36 sm:w-36"
            viewBox="0 0 100 100"
            fill="none"
          >
            <PineSprig />
          </svg>
          <svg
            className="absolute -right-4 -top-4 h-28 w-28 rotate-90 text-bloom-600/25 sm:h-36 sm:w-36"
            viewBox="0 0 100 100"
            fill="none"
          >
            <PineSprig />
          </svg>
        </>
      )}
    </div>
  )
}

const SNOWFLAKE_POSITIONS = [
  { top: '8%', left: '12%', size: 10, rotate: 10 },
  { top: '18%', left: '82%', size: 8, rotate: -15 },
  { top: '32%', left: '6%', size: 7, rotate: 25 },
  { top: '46%', left: '90%', size: 9, rotate: 5 },
  { top: '62%', left: '18%', size: 8, rotate: -10 },
  { top: '74%', left: '85%', size: 10, rotate: 20 },
  { top: '88%', left: '10%', size: 7, rotate: -20 },
  { top: '14%', left: '48%', size: 6, rotate: 12 },
]

function Snowflakes() {
  return (
    <>
      {SNOWFLAKE_POSITIONS.map((s, i) => (
        <svg
          key={i}
          className="absolute text-gold-600/30"
          style={{
            top: s.top,
            left: s.left,
            width: s.size * 4,
            height: s.size * 4,
            transform: `rotate(${s.rotate}deg)`,
          }}
          viewBox="0 0 24 24"
          fill="none"
        >
          <path
            d="M12 2v20M4.2 6.5l15.6 11M4.2 17.5l15.6-11"
            stroke="currentColor"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
        </svg>
      ))}
    </>
  )
}

function PineSprig() {
  return (
    <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" fill="none">
      <path d="M50 90 L50 25" />
      <path d="M50 70 L25 55" />
      <path d="M50 70 L75 55" />
      <path d="M50 50 L28 38" />
      <path d="M50 50 L72 38" />
      <path d="M50 32 L35 22" />
      <path d="M50 32 L65 22" />
      <circle cx="50" cy="20" r="4" fill="currentColor" stroke="none" />
    </g>
  )
}
