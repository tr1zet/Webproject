import { defineStore } from 'pinia'
import type { TodoDraft, TodoTask } from '../domain/todo'
import { todoService } from '../setup/todo'

interface TodoState {
  tasks: TodoTask[]
  loadedUserId: string | null
}

export const useTodoStore = defineStore('todo', {
  state: (): TodoState => ({ tasks: [], loadedUserId: null }),

  actions: {
    load(userId: string): void {
      this.tasks = todoService.load(userId)
      this.loadedUserId = userId
    },

    clear(): void {
      this.tasks = []
      this.loadedUserId = null
    },

    addTask(userId: string, draft: TodoDraft): TodoTask | null {
      this.tasks = todoService.create(userId, draft)
      return this.tasks.at(-1) ?? null
    },

    updateTask(userId: string, id: string, draft: TodoDraft): TodoTask | null {
      this.tasks = todoService.update(userId, id, draft)
      return this.tasks.find((task) => task.id === id) ?? null
    },

    toggleTask(userId: string, id: string, done: boolean): TodoTask | null {
      this.tasks = todoService.toggle(userId, id, done)
      return this.tasks.find((task) => task.id === id) ?? null
    },

    removeTask(userId: string, id: string): TodoTask | null {
      const removed = this.tasks.find((task) => task.id === id) ?? null
      this.tasks = todoService.remove(userId, id)
      return removed
    }
  }
})
