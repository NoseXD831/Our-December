import { supabase } from '@/lib/supabase'
import type { LuanaQuestion, QuizAnswer, QuizQuestion } from '@/types/quiz'

// ---------------------------------------------------------------------------
// Public surface (Day 7 game): all through SECURITY DEFINER RPCs, same
// pattern as get_gift() — no direct table grants to anon.
// ---------------------------------------------------------------------------

export async function fetchQuizQuestions(): Promise<QuizQuestion[]> {
  const { data, error } = await supabase.rpc('get_quiz_questions')
  if (error) throw error
  return (data ?? []) as QuizQuestion[]
}

export async function fetchQuizAnswers(clientId: string): Promise<QuizAnswer[]> {
  const { data, error } = await supabase.rpc('get_quiz_answers', { p_client_id: clientId })
  if (error) throw error
  return (data ?? []) as QuizAnswer[]
}

export async function saveQuizAnswer(clientId: string, questionId: string, optionIndex: number): Promise<void> {
  const { error } = await supabase.rpc('save_quiz_answer', {
    p_client_id: clientId,
    p_question_id: questionId,
    p_option_index: optionIndex,
  })
  if (error) throw error
}

export async function submitLuanaQuestion(question: string, options: string[] | null): Promise<string> {
  const { data, error } = await supabase.rpc('submit_luana_question', {
    p_question: question,
    p_options: options,
  })
  if (error) throw error
  return data as string
}

export async function fetchLuanaQuestions(): Promise<LuanaQuestion[]> {
  const { data, error } = await supabase.rpc('get_luana_questions')
  if (error) throw error
  return (data ?? []) as LuanaQuestion[]
}

// ---------------------------------------------------------------------------
// Admin surface: direct table access, governed by RLS (authenticated-only).
// ---------------------------------------------------------------------------

export async function adminFetchQuizQuestions(): Promise<(QuizQuestion & { sort_order: number })[]> {
  const { data, error } = await supabase.from('quiz_questions').select('*').order('sort_order')
  if (error) throw error
  return data ?? []
}

export async function adminUpsertQuizQuestion(input: {
  id?: string
  question: string
  options: string[]
  sort_order: number
}): Promise<void> {
  const { error } = await supabase.from('quiz_questions').upsert({
    id: input.id,
    question: input.question,
    options: input.options,
    sort_order: input.sort_order,
  })
  if (error) throw error
}

export async function adminDeleteQuizQuestion(id: string): Promise<void> {
  const { error } = await supabase.from('quiz_questions').delete().eq('id', id)
  if (error) throw error
}

export async function adminAnswerLuanaQuestion(id: string, answer: string): Promise<void> {
  const { error } = await supabase
    .from('luana_questions')
    .update({ answer, answered_at: new Date().toISOString() })
    .eq('id', id)
  if (error) throw error
}
