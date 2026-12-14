import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { getClientId } from '@/lib/clientId'
import { logActivity } from '@/services/activity'
import {
  fetchQuizQuestions,
  fetchQuizAnswers,
  saveQuizAnswer,
  submitLuanaQuestion,
  fetchLuanaQuestions,
} from '@/services/quiz'
import type { LuanaQuestion, QuizQuestion } from '@/types/quiz'

type Stage = 'loading' | 'quiz' | 'result' | 'ask' | 'answers'

export default function Day7Game() {
  const clientId = useMemo(() => getClientId(), [])
  const [stage, setStage] = useState<Stage>('loading')
  const [questions, setQuestions] = useState<QuizQuestion[]>([])
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [error, setError] = useState(false)

  useEffect(() => {
    let active = true
    Promise.all([fetchQuizQuestions(), fetchQuizAnswers(clientId)])
      .then(([qs, as]) => {
        if (!active) return
        setQuestions(qs)
        const map: Record<string, number> = {}
        as.forEach((a) => (map[a.question_id] = a.option_index))
        setAnswers(map)
        const allAnswered = qs.length > 0 && qs.every((q) => map[q.id] !== undefined)
        setStage(allAnswered ? 'result' : 'quiz')
        void logActivity('quiz_started', { dayNumber: 7 })
      })
      .catch(() => {
        if (active) setError(true)
      })
    return () => {
      active = false
    }
  }, [clientId])

  const currentQuestion = questions.find((q) => answers[q.id] === undefined)

  async function selectOption(question: QuizQuestion, optionIndex: number) {
    setAnswers((prev) => ({ ...prev, [question.id]: optionIndex }))
    void saveQuizAnswer(clientId, question.id, optionIndex)
    void logActivity('quiz_answer', { dayNumber: 7, description: `Respondió "${question.question}"` })
    const next = questions.find((q) => q.id !== question.id && answers[q.id] === undefined)
    if (!next) {
      setStage('result')
      void logActivity('quiz_finished', { dayNumber: 7 })
    }
  }

  if (error) {
    return <p className="text-sm text-ink-300">No se pudo cargar el juego. Intenta de nuevo en un momento.</p>
  }

  if (stage === 'loading') {
    return (
      <div className="space-y-3" aria-busy="true">
        <div className="h-4 w-2/3 animate-pulse rounded bg-ink-800" />
        <div className="h-24 w-full animate-pulse rounded-xl bg-ink-800" />
      </div>
    )
  }

  if (questions.length === 0) {
    return <p className="text-sm text-ink-400">Este juego todavía está preparando sus preguntas.</p>
  }

  return (
    <AnimatePresence mode="wait">
      {stage === 'quiz' && currentQuestion && (
        <QuizStage
          key="quiz"
          question={currentQuestion}
          index={questions.findIndex((q) => q.id === currentQuestion.id)}
          total={questions.length}
          onSelect={(i) => void selectOption(currentQuestion, i)}
        />
      )}
      {stage === 'result' && (
        <ResultStage key="result" onAsk={() => setStage('ask')} onViewAnswers={() => setStage('answers')} />
      )}
      {stage === 'ask' && <AskStage key="ask" onBack={() => setStage('result')} />}
      {stage === 'answers' && <AnswersStage key="answers" onBack={() => setStage('result')} />}
    </AnimatePresence>
  )
}

function FadeIn({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.35, ease: 'easeInOut' }}
      className="space-y-5"
    >
      {children}
    </motion.div>
  )
}

function QuizStage({
  question,
  index,
  total,
  onSelect,
}: {
  question: QuizQuestion
  index: number
  total: number
  onSelect: (optionIndex: number) => void
}) {
  return (
    <FadeIn>
      <div>
        <p className="mb-2 text-xs uppercase tracking-wide text-ink-500">
          Pregunta {index + 1} de {total}
        </p>
        <div className="h-1 w-full overflow-hidden rounded-full bg-ink-800">
          <motion.div
            className="h-full rounded-full bg-gold-500"
            initial={{ width: 0 }}
            animate={{ width: `${((index + 1) / total) * 100}%` }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
          />
        </div>
      </div>

      <h3 className="font-display text-xl text-ink-50">{question.question}</h3>

      <div className="space-y-2.5">
        {question.options.map((option, i) => (
          <motion.button
            key={i}
            type="button"
            onClick={() => onSelect(i)}
            whileTap={{ scale: 0.97 }}
            whileHover={{ y: -1 }}
            className="w-full rounded-xl border border-gold-500/25 bg-ink-800/40 px-4 py-3 text-left text-[15px] text-ink-100 transition-colors hover:border-gold-400/60 hover:bg-gold-500/10"
          >
            {option}
          </motion.button>
        ))}
      </div>
    </FadeIn>
  )
}

function ResultStage({ onAsk, onViewAnswers }: { onAsk: () => void; onViewAnswers: () => void }) {
  return (
    <FadeIn>
      <h3 className="font-display text-xl text-gold-200">Nos conocemos bastante bien amorrr</h3>
      <p className="text-[15px] leading-relaxed text-ink-200">
        Gracias por jugar. Esto fue solo una excusa más para pensar en nosotros. Ahora puedes preguntarme lo que
        quieras, o ver si ya te respondí algo.
      </p>
      <div className="space-y-2.5 pt-1">
        <button
          type="button"
          onClick={onAsk}
          className="w-full rounded-full bg-gold-500 px-5 py-3 text-sm font-medium text-ink-950 transition-opacity hover:opacity-90"
        >
          Hacer preguntas a sti_0x
        </button>
        <button
          type="button"
          onClick={onViewAnswers}
          className="w-full rounded-full border border-gold-500/40 px-5 py-3 text-sm font-medium text-gold-200 hover:bg-gold-500/10"
        >
          Ver respuestas de sti_0x
        </button>
      </div>
    </FadeIn>
  )
}

function BackLink({ onBack }: { onBack: () => void }) {
  return (
    <button
      type="button"
      onClick={onBack}
      className="mb-1 flex items-center gap-1.5 text-sm text-ink-400 transition-colors hover:text-gold-300"
    >
      ← Volver
    </button>
  )
}

function AskStage({ onBack }: { onBack: () => void }) {
  const [question, setQuestion] = useState('')
  const [withOptions, setWithOptions] = useState(false)
  const [options, setOptions] = useState<string[]>(['', ''])
  const [sent, setSent] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [mine, setMine] = useState<LuanaQuestion[]>([])

  useEffect(() => {
    void logActivity('entered_ask_questions', { dayNumber: 7 })
    fetchLuanaQuestions()
      .then(setMine)
      .catch(() => null)
  }, [])

  async function handleSubmit() {
    if (!question.trim()) return
    setSending(true)
    setError(null)
    try {
      const cleanOptions = withOptions ? options.map((o) => o.trim()).filter(Boolean) : null
      await submitLuanaQuestion(question.trim(), cleanOptions && cleanOptions.length >= 2 ? cleanOptions : null)
      void logActivity('question_asked', { dayNumber: 7, description: question.trim() })
      setQuestion('')
      setOptions(['', ''])
      setWithOptions(false)
      setSent(true)
      fetchLuanaQuestions()
        .then(setMine)
        .catch(() => null)
    } catch {
      setError('No se pudo enviar la pregunta. Intenta de nuevo.')
    } finally {
      setSending(false)
    }
  }

  return (
    <FadeIn>
      <BackLink onBack={onBack} />
      <h3 className="font-display text-xl text-gold-200">Hacer preguntas a sti_0x</h3>

      <textarea
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        placeholder="Escribe tu pregunta..."
        rows={3}
        className="w-full rounded-xl border border-ink-700 bg-ink-800/60 px-3 py-2.5 text-[15px] text-ink-100 placeholder:text-ink-500 focus:border-gold-500/50 focus:outline-none"
      />

      <label className="flex items-center gap-2 text-sm text-ink-300">
        <input
          type="checkbox"
          checked={withOptions}
          onChange={(e) => setWithOptions(e.target.checked)}
          className="h-4 w-4 rounded border-ink-600 bg-ink-800 accent-gold-500"
        />
        Darle opciones de respuesta
      </label>

      {withOptions && (
        <div className="space-y-2">
          {options.map((opt, i) => (
            <input
              key={i}
              value={opt}
              onChange={(e) =>
                setOptions((prev) => prev.map((o, idx) => (idx === i ? e.target.value : o)))
              }
              placeholder={`Opción ${i + 1}`}
              className="w-full rounded-lg border border-ink-700 bg-ink-800/60 px-3 py-2 text-sm text-ink-100 placeholder:text-ink-500 focus:border-gold-500/50 focus:outline-none"
            />
          ))}
          <button
            type="button"
            onClick={() => setOptions((prev) => [...prev, ''])}
            className="text-xs text-gold-300 hover:text-gold-200"
          >
            + Agregar opción
          </button>
        </div>
      )}

      {error && <p className="text-sm text-red-400">{error}</p>}
      {sent && <p className="text-sm text-emerald-300">Pregunta enviada. Te avisaré apenas la responda.</p>}

      <button
        type="button"
        disabled={sending || !question.trim()}
        onClick={() => void handleSubmit()}
        className="w-full rounded-full bg-gold-500 px-5 py-3 text-sm font-medium text-ink-950 transition-opacity hover:opacity-90 disabled:opacity-40"
      >
        {sending ? 'Enviando…' : 'Enviar pregunta'}
      </button>

      {mine.length > 0 && (
        <div className="space-y-2 pt-2">
          <p className="text-xs uppercase tracking-wide text-ink-500">Tus preguntas</p>
          {mine.map((q) => (
            <div key={q.id} className="rounded-lg border border-ink-700 bg-ink-800/30 px-3 py-2">
              <p className="text-sm text-ink-200">{q.question}</p>
              <p className="mt-0.5 text-xs text-ink-500">{q.answer ? 'Respondida' : 'Esperando respuesta'}</p>
            </div>
          ))}
        </div>
      )}
    </FadeIn>
  )
}

function AnswersStage({ onBack }: { onBack: () => void }) {
  const [items, setItems] = useState<LuanaQuestion[] | null>(null)

  useEffect(() => {
    void logActivity('entered_view_answers', { dayNumber: 7 })
    fetchLuanaQuestions()
      .then((all) => {
        setItems(all.filter((q) => q.answer))
        void logActivity('question_answered_view', { dayNumber: 7 })
      })
      .catch(() => setItems([]))
  }, [])

  return (
    <FadeIn>
      <BackLink onBack={onBack} />
      <h3 className="font-display text-xl text-gold-200">Respuestas de sti_0x</h3>

      {!items ? (
        <p className="text-sm text-ink-400">Cargando…</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-ink-400">Todavía no hay respuestas disponibles.</p>
      ) : (
        <div className="space-y-3">
          {items.map((q) => (
            <div key={q.id} className="rounded-xl border border-gold-500/20 bg-ink-800/40 px-4 py-3">
              <p className="text-sm font-medium text-ink-100">{q.question}</p>
              <p className="mt-1.5 whitespace-pre-wrap text-[15px] leading-relaxed text-ink-200">{q.answer}</p>
            </div>
          ))}
        </div>
      )}
    </FadeIn>
  )
}
