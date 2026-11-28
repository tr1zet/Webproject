import type { TodoDraft, TodoTask } from '../domain/todo'
import { validateTodoDraft } from '../domain/todo'
import type { TodoRepository } from './TodoRepository'

export interface TodoService {
  load(userId: string): TodoTask[]
  create(userId: string, draft: TodoDraft): TodoTask[]
  update(userId: string, id: string, draft: TodoDraft): TodoTask[]
  toggle(userId: string, id: string, done: boolean): TodoTask[]
  remove(userId: string, id: string): TodoTask[]
}

function createUniqueId(
  tasks: readonly TodoTask[],
  createTaskId: () => string
): string {
  const existing = new Set(tasks.map((task) => task.id))
  let id: string
  do {
    id = createTaskId()
  } while (existing.has(id))
  return id
}

export function createTodoService(
  repository: TodoRepository,
  createTaskId: () => string
): TodoService {
  function load(userId: string): TodoTask[] {
    return repository.load(userId)
  }

  function create(userId: string, draft: TodoDraft): TodoTask[] {
    const normalized = validateTodoDraft(draft)
    const tasks = repository.load(userId)
    const next: TodoTask[] = [
      ...tasks,
      {
        id: createUniqueId(tasks, createTaskId),
        userId,
        title: normalized.title,
        done: false,
        startDate: normalized.startDate ?? null,
        dueDate: normalized.dueDate ?? null,
        priority: normalized.priority,
        tags: normalized.tags
      }
    ]
    repository.save(userId, next)
    return next
  }

  function update(userId: string, id: string, draft: TodoDraft): TodoTask[] {
    const normalized = validateTodoDraft(draft)
    const tasks = repository.load(userId)
    const next: TodoTask[] = tasks.map((task) =>
      task.id === id
        ? {
            ...task,
            title: normalized.title,
            startDate: normalized.startDate ?? null,
            dueDate: normalized.dueDate ?? null,
            priority: normalized.priority,
            tags: normalized.tags
          }
        : task
    )
    repository.save(userId, next)
    return next
  }

  function toggle(userId: string, id: string, done: boolean): TodoTask[] {
    const tasks = repository.load(userId)
    const next = tasks.map((task) =>
      task.id === id ? { ...task, done } : task
    )
    repository.save(userId, next)
    return next
  }

  function remove(userId: string, id: string): TodoTask[] {
    const next = repository.load(userId).filter((task) => task.id !== id)
    repository.save(userId, next)
    return next
  }

  return { load, create, update, toggle, remove }
}
