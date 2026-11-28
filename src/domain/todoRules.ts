import type { TodoTask } from './todo'

function timestamp(value: string | null): number {
  return value === null ? Number.POSITIVE_INFINITY : new Date(value).getTime()
}

export function sortTodos(tasks: readonly TodoTask[]): TodoTask[] {
  return [...tasks].sort((first, second) => {
    const doneOrder = Number(first.done) - Number(second.done)
    if (doneOrder !== 0) return doneOrder
    const priorityOrder = second.priority - first.priority
    if (priorityOrder !== 0) return priorityOrder
    const dueOrder = timestamp(first.dueDate) - timestamp(second.dueDate)
    if (dueOrder !== 0) return dueOrder
    const startOrder = timestamp(first.startDate) - timestamp(second.startDate)
    if (startOrder !== 0) return startOrder
    return first.title.localeCompare(second.title, 'ru')
  })
}

export function filterSearchTodos(
  tasks: readonly TodoTask[],
  query: string,
  tag: string
): TodoTask[] {
  const normalizedQuery = query.trim().toLocaleLowerCase('ru')
  const normalizedTag = tag.toLocaleLowerCase('ru')
  return sortTodos(
    tasks.filter(
      (task) =>
        !task.done &&
        task.title.toLocaleLowerCase('ru').includes(normalizedQuery) &&
        (!normalizedTag ||
          task.tags.some(
            (taskTag) => taskTag.toLocaleLowerCase('ru') === normalizedTag
          ))
    )
  )
}

export function filterTodayTodos(
  tasks: readonly TodoTask[],
  now: Date,
  includeCompleted: boolean
): TodoTask[] {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  return sortTodos(
    tasks.filter((task) => {
      if (!task.dueDate || (!includeCompleted && task.done)) return false
      const due = new Date(task.dueDate).getTime()
      return due >= start.getTime() && due < end.getTime()
    })
  )
}

export function filterWeekTodos(
  tasks: readonly TodoTask[],
  now: Date,
  includeCompleted: boolean
): TodoTask[] {
  const day = now.getDay() === 0 ? 7 : now.getDay()
  const weekStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - day + 1
  )
  const weekEnd = new Date(
    weekStart.getFullYear(),
    weekStart.getMonth(),
    weekStart.getDate() + 7
  )
  return sortTodos(
    tasks.filter((task) => {
      if (!task.dueDate || (!includeCompleted && task.done)) return false
      const due = new Date(task.dueDate).getTime()
      return due >= weekStart.getTime() && due < weekEnd.getTime()
    })
  )
}
