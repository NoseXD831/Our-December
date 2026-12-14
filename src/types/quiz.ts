export interface QuizQuestion {
  id: string
  question: string
  options: string[]
}

export interface QuizAnswer {
  question_id: string
  option_index: number
}

export interface LuanaQuestion {
  id: string
  question: string
  options: string[] | null
  answer: string | null
  answered_at: string | null
  created_at: string
}
