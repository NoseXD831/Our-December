import { useEffect, useState, type ReactNode } from 'react'
import {
  adminAnswerLuanaQuestion,
  adminDeleteQuizQuestion,
  adminFetchQuizQuestions,
  adminUpsertQuizQuestion,
  fetchLuanaQuestions,
} from '@/services/quiz'
import { useToast } from '@/hooks/useToast'
import { formatGuayaquilDateTime } from '@/lib/timezone'
import type { LuanaQuestion, QuizQuestion } from '@/types/quiz'

type QuizQuestionRow = QuizQuestion & { sort_order: number }

export default function Day7AdminPage() {
  const [tab, setTab] = useState<'quiz' | 'preguntas'>('quiz')

  return (
    <div className="max-w-2xl">
      <h1 className="mb-1 text-xl font-semibold text-ink-50">Día 7 · Juego</h1>
      <p className="mb-6 text-sm text-ink-400">
        Administra las preguntas del cuestionario sobre la relación y responde lo que Luana te pregunte dentro del
        juego.
      </p>

      <div className="mb-6 flex gap-2">
        <TabButton active={tab === 'quiz'} onClick={() => setTab('quiz')}>
          Cuestionario
        </TabButton>
        <TabButton active={tab === 'preguntas'} onClick={() => setTab('preguntas')}>
          Preguntas de Luana
        </TabButton>
      </div>

      {tab === 'quiz' ? <QuizEditor /> : <QuestionsInbox />}
    </div>
  )
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        'rounded-full px-4 py-2 text-sm font-medium transition-colors',
        active ? 'bg-gold-500/15 text-gold-300' : 'text-ink-400 hover:bg-ink-700/60',
      ].join(' ')}
    >
      {children}
    </button>
  )
}

function QuizEditor() {
  const [questions, setQuestions] = useState<QuizQuestionRow[] | null>(null)
  const { showError, showSuccess } = useToast()

  function load() {
    adminFetchQuizQuestions()
      .then(setQuestions)
      .catch((err) => showError(err instanceof Error ? err.message : 'No se pudo cargar el cuestionario.'))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function addQuestion() {
    try {
      await adminUpsertQuizQuestion({
        question: 'Nueva pregunta',
        options: ['Opción 1', 'Opción 2'],
        sort_order: (questions?.length ?? 0) + 1,
      })
      load()
    } catch (err) {
      showError(err instanceof Error ? err.message : 'No se pudo crear la pregunta.')
    }
  }

  async function saveQuestion(q: QuizQuestionRow) {
    try {
      await adminUpsertQuizQuestion(q)
      showSuccess('Pregunta guardada.')
      load()
    } catch (err) {
      showError(err instanceof Error ? err.message : 'No se pudo guardar.')
    }
  }

  async function removeQuestion(id: string) {
    try {
      await adminDeleteQuizQuestion(id)
      load()
    } catch (err) {
      showError(err instanceof Error ? err.message : 'No se pudo eliminar.')
    }
  }

  if (!questions) return <p className="text-sm text-ink-400">Cargando…</p>

  return (
    <div className="space-y-4">
      {questions.length === 0 && (
        <p className="rounded-lg border border-dashed border-ink-700 p-4 text-center text-sm text-ink-500">
          Todavía no hay preguntas en el cuestionario.
        </p>
      )}

      {questions.map((q) => (
        <QuestionEditorCard key={q.id} question={q} onSave={saveQuestion} onDelete={() => removeQuestion(q.id)} />
      ))}

      <button
        type="button"
        onClick={() => void addQuestion()}
        className="w-full rounded-xl border border-dashed border-gold-500/30 px-4 py-3 text-sm font-medium text-gold-300 hover:bg-gold-500/5"
      >
        + Agregar pregunta
      </button>
    </div>
  )
}

function QuestionEditorCard({
  question,
  onSave,
  onDelete,
}: {
  question: QuizQuestionRow
  onSave: (q: QuizQuestionRow) => void
  onDelete: () => void
}) {
  const [text, setText] = useState(question.question)
  const [options, setOptions] = useState(question.options)

  return (
    <div className="space-y-2 rounded-xl border border-ink-700 bg-ink-800/40 p-4">
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="w-full rounded-lg border border-ink-700 bg-ink-900 px-3 py-2 text-sm text-ink-50 focus:border-gold-500/50 focus:outline-none"
      />
      <div className="space-y-1.5">
        {options.map((opt, i) => (
          <div key={i} className="flex gap-2">
            <input
              value={opt}
              onChange={(e) => setOptions((prev) => prev.map((o, idx) => (idx === i ? e.target.value : o)))}
              className="flex-1 rounded-lg border border-ink-700 bg-ink-900 px-3 py-1.5 text-sm text-ink-200 focus:border-gold-500/50 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setOptions((prev) => prev.filter((_, idx) => idx !== i))}
              className="text-xs text-ink-500 hover:text-red-400"
            >
              Quitar
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => setOptions((prev) => [...prev, ''])}
          className="text-xs text-gold-300 hover:text-gold-200"
        >
          + Opción
        </button>
      </div>
      <div className="flex justify-between pt-1">
        <button
          type="button"
          onClick={onDelete}
          className="rounded-lg px-3 py-1.5 text-xs font-medium text-red-400 hover:bg-red-500/10"
        >
          Eliminar pregunta
        </button>
        <button
          type="button"
          onClick={() => onSave({ ...question, question: text, options: options.filter((o) => o.trim()) })}
          className="rounded-lg bg-gold-500 px-3 py-1.5 text-xs font-medium text-ink-950 hover:opacity-90"
        >
          Guardar
        </button>
      </div>
    </div>
  )
}

function QuestionsInbox() {
  const [items, setItems] = useState<LuanaQuestion[] | null>(null)
  const { showError, showSuccess } = useToast()

  function load() {
    fetchLuanaQuestions()
      .then(setItems)
      .catch((err) => showError(err instanceof Error ? err.message : 'No se pudo cargar las preguntas.'))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function answer(id: string, text: string) {
    try {
      await adminAnswerLuanaQuestion(id, text)
      showSuccess('Respuesta guardada.')
      load()
    } catch (err) {
      showError(err instanceof Error ? err.message : 'No se pudo guardar la respuesta.')
    }
  }

  if (!items) return <p className="text-sm text-ink-400">Cargando…</p>

  if (items.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-ink-700 p-4 text-center text-sm text-ink-500">
        Luana todavía no te ha hecho ninguna pregunta.
      </p>
    )
  }

  return (
    <div className="space-y-3">
      {items.map((q) => (
        <QuestionInboxCard key={q.id} question={q} onAnswer={(text) => answer(q.id, text)} />
      ))}
    </div>
  )
}

function QuestionInboxCard({ question, onAnswer }: { question: LuanaQuestion; onAnswer: (text: string) => void }) {
  const [answer, setAnswer] = useState(question.answer ?? '')

  return (
    <div className="rounded-xl border border-ink-700 bg-ink-800/40 p-4">
      <p className="text-xs text-ink-500">{formatGuayaquilDateTime(question.created_at)}</p>
      <p className="mt-1 text-sm font-medium text-ink-50">{question.question}</p>
      {question.options && question.options.length > 0 && (
        <ul className="mt-1 list-disc pl-5 text-xs text-ink-400">
          {question.options.map((o, i) => (
            <li key={i}>{o}</li>
          ))}
        </ul>
      )}
      <textarea
        value={answer}
        onChange={(e) => setAnswer(e.target.value)}
        rows={2}
        placeholder="Escribe tu respuesta..."
        className="mt-2 w-full rounded-lg border border-ink-700 bg-ink-900 px-3 py-2 text-sm text-ink-100 placeholder:text-ink-500 focus:border-gold-500/50 focus:outline-none"
      />
      <div className="mt-2 flex items-center justify-between">
        {question.answered_at && (
          <p className="text-xs text-emerald-300">Respondida el {formatGuayaquilDateTime(question.answered_at)}</p>
        )}
        <button
          type="button"
          onClick={() => onAnswer(answer)}
          disabled={!answer.trim()}
          className="ml-auto rounded-lg bg-gold-500 px-3 py-1.5 text-xs font-medium text-ink-950 hover:opacity-90 disabled:opacity-40"
        >
          Guardar respuesta
        </button>
      </div>
    </div>
  )
}
