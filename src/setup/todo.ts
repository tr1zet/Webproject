import { createTodoService } from '../application/todoService'
import { LocalStorageTodoRepository } from '../infrastructure/localStorageTodoRepository'

function createTaskId(): string {
  return typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.floor(Math.random() * 1000000)}`
}

export const todoService = createTodoService(
  new LocalStorageTodoRepository(),
  createTaskId
)
