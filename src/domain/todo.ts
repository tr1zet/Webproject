export type TodoPriority = 0 | 1 | 2 | 3

export interface TodoTask {
  id: string
  userId: string
  title: string
  done: boolean
  startDate: string | null
  dueDate: string | null
  priority: TodoPriority
  tags: string[]
}

export interface TodoDraft {
  title: string
  startDate?: string | null
  dueDate?: string | null
  priority?: number
  tags?: string[]
}

export interface NormalizedTodoDraft {
  title: string
  startDate: string | null
  dueDate: string | null
  priority: TodoPriority
  tags: string[]
}

export interface TodoFieldErrors {
  title?: string
  startDate?: string
  dueDate?: string
  priority?: string
  tags?: string
}

export class TodoValidationError extends Error {
  readonly fields: TodoFieldErrors

  constructor(fields: TodoFieldErrors) {
    super('Проверьте данные задачи.')
    this.name = 'TodoValidationError'
    this.fields = fields
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function normalizeDate(value: string | null | undefined): string | null {
  if (value === null || value === undefined || value.trim() === '') return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

function normalizeTags(tags: string[] | undefined): string[] {
  if (!tags) return []
  const unique = new Map<string, string>()
  for (const tag of tags) {
    const normalized = tag.trim().replace(/\s+/g, ' ').slice(0, 30)
    const key = normalized.toLocaleLowerCase('ru')
    if (normalized && !unique.has(key)) unique.set(key, normalized)
  }
  return [...unique.values()].slice(0, 10)
}

export function validateTodoDraft(draft: TodoDraft): NormalizedTodoDraft {
  const title = draft.title.trim().slice(0, 120)
  const startDate = normalizeDate(draft.startDate)
  const dueDate = normalizeDate(draft.dueDate)
  const priority = draft.priority ?? 0
  const tags = normalizeTags(draft.tags)
  const fields: TodoFieldErrors = {}

  if (!title) fields.title = 'Введите название задачи.'
  if (draft.startDate && !startDate) {
    fields.startDate = 'Укажите корректные дату и время начала.'
  }
  if (draft.dueDate && !dueDate) {
    fields.dueDate = 'Укажите корректные дату и время дедлайна.'
  }
  if (!Number.isInteger(priority) || priority < 0 || priority > 3) {
    fields.priority = 'Выберите приоритет от 0 до 3.'
  }
  if (
    startDate &&
    dueDate &&
    new Date(dueDate).getTime() < new Date(startDate).getTime()
  ) {
    fields.dueDate = 'Дедлайн не может быть раньше даты начала.'
  }
  if (draft.tags && draft.tags.some((tag) => tag.trim().length > 30)) {
    fields.tags = 'Каждая метка должна быть не длиннее 30 символов.'
  }

  if (Object.keys(fields).length > 0) throw new TodoValidationError(fields)
  return {
    title,
    startDate,
    dueDate,
    priority: priority as TodoPriority,
    tags
  }
}

export function normalizeStoredTodo(value: unknown): TodoTask | null {
  if (!isRecord(value)) return null
  if (
    typeof value.id !== 'string' ||
    typeof value.userId !== 'string' ||
    typeof value.title !== 'string' ||
    typeof value.done !== 'boolean'
  ) {
    return null
  }

  const title = value.title.trim().slice(0, 120)
  if (!title) return null

  const priority =
    typeof value.priority === 'number' &&
    Number.isInteger(value.priority) &&
    value.priority >= 0 &&
    value.priority <= 3
      ? (value.priority as TodoPriority)
      : 0
  const tags = Array.isArray(value.tags)
    ? normalizeTags(
        value.tags.filter((tag): tag is string => typeof tag === 'string')
      )
    : []

  return {
    id: value.id,
    userId: value.userId,
    title,
    done: value.done,
    startDate:
      typeof value.startDate === 'string'
        ? normalizeDate(value.startDate)
        : null,
    dueDate:
      typeof value.dueDate === 'string' ? normalizeDate(value.dueDate) : null,
    priority,
    tags
  }
}
