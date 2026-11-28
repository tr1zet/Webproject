import type { TodoRepository } from '../application/TodoRepository'
import type { TodoTask } from '../domain/todo'

export class MemoryTodoRepository implements TodoRepository {
  private readonly tasksByUser = new Map<string, TodoTask[]>()

  load(userId: string): TodoTask[] {
    return (this.tasksByUser.get(userId) ?? []).map((task) => ({
      ...task,
      tags: [...task.tags]
    }))
  }

  save(userId: string, tasks: readonly TodoTask[]): void {
    this.tasksByUser.set(
      userId,
      tasks
        .filter((task) => task.userId === userId)
        .map((task) => ({ ...task, tags: [...task.tags] }))
    )
  }
}
