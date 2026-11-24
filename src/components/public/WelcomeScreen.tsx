import { motion } from 'framer-motion'

interface WelcomeScreenProps {
  headline: string
  subtitle?: string
  onAccept: () => void
}

export default function WelcomeScreen({ headline, subtitle, onAccept }: WelcomeScreenProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="relative z-10 flex min-h-[100dvh] flex-col items-center justify-center px-6 text-center"
    >
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
        className="max-w-md"
      >
        <p className="mb-3 text-xs uppercase tracking-[0.3em] text-bloom-600/80">Un calendario, un regalo al día</p>
        <h1 className="font-display text-3xl leading-tight text-ink-900 sm:text-4xl">{headline}</h1>
        {subtitle && <p className="mt-4 text-sm text-ink-600 sm:text-base">{subtitle}</p>}

        <motion.button
          type="button"
          onClick={onAccept}
          whileTap={{ scale: 0.97 }}
          className="mt-10 rounded-full bg-gold-500 px-10 py-3.5 text-sm font-semibold tracking-wide text-ink-950 shadow-soft transition-colors hover:bg-gold-400"
        >
          Aceptar
        </motion.button>
      </motion.div>
    </motion.div>
  )
}
