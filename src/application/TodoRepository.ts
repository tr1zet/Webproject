import type { TodoTask } from '../domain/todo'

export interface TodoRepository {
  load(userId: string): TodoTask[]
  save(userId: string, tasks: readonly TodoTask[]): void
}
