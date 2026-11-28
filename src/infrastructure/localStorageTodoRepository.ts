import type { TodoRepository } from '../application/TodoRepository'
import { normalizeStoredTodo, type TodoTask } from '../domain/todo'

const STORAGE_KEY = 'accessible-todo-tasks-v2'
const LEGACY_KEY = 'accessible-todo-user-tasks-v1'

interface StoredTasks {
  tasksByUser: Record<string, TodoTask[]>
}

function emptyState(): StoredTasks {
  return { tasksByUser: {} }
}

function parseTasks(value: unknown): TodoTask[] {
  if (!Array.isArray(value)) return []
  const unique = new Map<string, TodoTask>()
  for (const item of value) {
    const task = normalizeStoredTodo(item)
    if (task) unique.set(`${task.userId}:${task.id}`, task)
  }
  return [...unique.values()]
}

export class LocalStorageTodoRepository implements TodoRepository {
  load(userId: string): TodoTask[] {
    return (
      this.read().tasksByUser[userId]?.map((task) => ({
        ...task,
        tags: [...task.tags]
      })) ?? []
    )
  }

  save(userId: string, tasks: readonly TodoTask[]): void {
    const state = this.read()
    state.tasksByUser[userId] = tasks
      .filter((task) => task.userId === userId)
      .map((task) => ({ ...task, tags: [...task.tags] }))
    this.write(state)
  }

  private read(): StoredTasks {
    let current: string | null
    try {
      current = localStorage.getItem(STORAGE_KEY)
    } catch {
      return emptyState()
    }

    if (current !== null) {
      try {
        const parsed: unknown = JSON.parse(current)
        if (
          typeof parsed !== 'object' ||
          parsed === null ||
          !('tasksByUser' in parsed)
        ) {
          return emptyState()
        }
        const raw = (parsed as { tasksByUser: unknown }).tasksByUser
        if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
          return emptyState()
        }
        const tasksByUser: Record<string, TodoTask[]> = {}
        for (const [userId, tasks] of Object.entries(raw)) {
          tasksByUser[userId] = parseTasks(tasks).filter(
            (task) => task.userId === userId
          )
        }
        return { tasksByUser }
      } catch {
        return emptyState()
      }
    }

    return this.migrateLegacy()
  }

  private migrateLegacy(): StoredTasks {
    const state = emptyState()
    try {
      const legacy = localStorage.getItem(LEGACY_KEY)
      if (legacy) {
        const parsed: unknown = JSON.parse(legacy)
        const tasks =
          typeof parsed === 'object' && parsed !== null && 'tasks' in parsed
            ? parseTasks((parsed as { tasks: unknown }).tasks)
            : parseTasks(parsed)
        for (const task of tasks) {
          ;(state.tasksByUser[task.userId] ??= []).push(task)
        }
      }
      this.write(state)
    } catch {
      this.write(state)
    }
    return state
  }

  private write(state: StoredTasks): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      return
    }
  }
}
