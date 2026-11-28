<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import SearchBar from '../components/SearchBar.vue'
import TaskModal from '../components/TaskModal.vue'
import TodoList from '../components/TodoList.vue'
import type { TodoDraft, TodoTask } from '../domain/todo'
import {
  filterSearchTodos,
  filterTodayTodos,
  filterWeekTodos,
  sortTodos
} from '../domain/todoRules'
import { useTodoStore } from '../stores/todo'
import { useUserStore } from '../stores/user'

type TodoView = 'search' | 'all' | 'today' | 'upcoming' | 'completed'
interface TaskModalHandle {
  open: (task?: TodoTask | null, trigger?: Element | null) => void
}

const views: { id: TodoView; label: string }[] = [
  { id: 'search', label: 'Поиск' },
  { id: 'all', label: 'Все' },
  { id: 'today', label: 'На сегодня' },
  { id: 'upcoming', label: 'Грядущие' },
  { id: 'completed', label: 'Выполненные' }
]

const todoStore = useTodoStore()
const userStore = useUserStore()
const activeView = ref<TodoView>('search')
const searchQuery = ref('')
const selectedTag = ref('')
const showCompletedToday = ref(false)
const showCompletedUpcoming = ref(false)
const liveMessage = ref('')
const taskModal = ref<TaskModalHandle | null>(null)
const addButton = ref<HTMLButtonElement | null>(null)
let announceTimer: number | undefined

const availableTags = computed(() =>
  [...new Set(todoStore.tasks.flatMap((task) => task.tags))].sort((a, b) =>
    a.localeCompare(b, 'ru')
  )
)

const visibleTasks = computed(() => {
  const now = new Date()
  if (activeView.value === 'search') {
    return filterSearchTodos(
      todoStore.tasks,
      searchQuery.value,
      selectedTag.value
    )
  }
  if (activeView.value === 'today') {
    return filterTodayTodos(todoStore.tasks, now, showCompletedToday.value)
  }
  if (activeView.value === 'upcoming') {
    return filterWeekTodos(todoStore.tasks, now, showCompletedUpcoming.value)
  }
  if (activeView.value === 'completed') {
    return sortTodos(todoStore.tasks.filter((task) => task.done))
  }
  return sortTodos(todoStore.tasks)
})

const counterText = computed(() => {
  const total = visibleTasks.value.length
  return total === 0 ? 'Нет задач' : pluralizeTasks(total)
})

const emptyText = computed(() => {
  if (activeView.value === 'search')
    return 'Измените запрос или выбранную метку.'
  if (activeView.value === 'today') return 'На сегодня задач с дедлайном нет.'
  if (activeView.value === 'upcoming')
    return 'На этой неделе задач с дедлайном нет.'
  if (activeView.value === 'completed') return 'Завершённых задач пока нет.'
  return 'Добавьте первую личную задачу — и начните двигаться к цели.'
})

function currentUserId(): string | null {
  return userStore.currentUserId
}

function loadCurrentTasks(): void {
  const userId = currentUserId()
  if (userId) todoStore.load(userId)
  else todoStore.clear()
}

onMounted(loadCurrentTasks)
watch(() => userStore.currentUserId, loadCurrentTasks)

function pluralizeTasks(count: number): string {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) return `${count} задача`
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14))
    return `${count} задачи`
  return `${count} задач`
}

function announce(message: string): void {
  if (announceTimer !== undefined) window.clearTimeout(announceTimer)
  liveMessage.value = ''
  announceTimer = window.setTimeout(() => (liveMessage.value = message), 30)
}

function selectView(view: TodoView): void {
  activeView.value = view
}

function moveTab(event: KeyboardEvent, index: number): void {
  const direction =
    event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
  if (direction === 0) return
  event.preventDefault()
  const nextIndex = (index + direction + views.length) % views.length
  activeView.value = views[nextIndex]?.id ?? 'search'
  void nextTick(() => {
    document
      .querySelectorAll<HTMLButtonElement>('.view-tabs__button')
      [nextIndex]?.focus()
  })
}

function openCreateModal(): void {
  taskModal.value?.open(null, addButton.value)
}

function openEditModal(task: TodoTask, trigger: HTMLElement): void {
  taskModal.value?.open(task, trigger)
}

function saveTask({
  id,
  draft
}: {
  id: string | null
  draft: TodoDraft
}): void {
  const userId = currentUserId()
  if (!userId) return
  if (id === null) {
    const task = todoStore.addTask(userId, draft)
    if (task) announce(`Задача «${task.title}» добавлена.`)
    return
  }
  const task = todoStore.updateTask(userId, id, draft)
  if (task) announce(`Задача «${task.title}» изменена.`)
}

async function toggleTask(id: string, done: boolean): Promise<void> {
  const userId = currentUserId()
  if (!userId) return
  const task = todoStore.toggleTask(userId, id, done)
  if (!task) return
  await nextTick()
  const checkbox = [
    ...document.querySelectorAll<HTMLInputElement>('.task__checkbox')
  ].find((element) => element.dataset.taskId === id)
  checkbox?.focus()
  announce(
    `Задача «${task.title}» ${done ? 'выполнена' : 'возвращена в работу'}.`
  )
}

async function deleteTask(id: string): Promise<void> {
  const userId = currentUserId()
  if (!userId) return
  const before = visibleTasks.value
  const deletedIndex = before.findIndex((task) => task.id === id)
  const focusCandidate =
    before[deletedIndex + 1] ?? before[deletedIndex - 1] ?? null
  const deletedTask = todoStore.removeTask(userId, id)
  if (!deletedTask) return
  await nextTick()
  const checkbox = focusCandidate
    ? [...document.querySelectorAll<HTMLInputElement>('.task__checkbox')].find(
        (element) => element.dataset.taskId === focusCandidate.id
      )
    : null
  ;(checkbox ?? addButton.value)?.focus()
  announce(`Задача «${deletedTask.title}» удалена.`)
}
</script>

<template>
  <section class="todo" aria-labelledby="page-title">
    <header class="todo__header">
      <div>
        <p class="todo__eyebrow">Личное пространство</p>
        <h1 id="page-title" class="todo__title">Мои задачи</h1>
        <p class="todo__owner">Аккаунт: {{ userStore.currentUser?.email }}</p>
      </div>
      <button
        ref="addButton"
        class="button button--primary"
        type="button"
        @click="openCreateModal"
      >
        <svg
          viewBox="0 0 24 24"
          width="20"
          height="20"
          aria-hidden="true"
          focusable="false"
        >
          <path
            d="M12 5v14M5 12h14"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
          />
        </svg>
        <span>Добавить задачу</span>
      </button>
    </header>

    <div class="view-tabs" role="tablist" aria-label="Представление задач">
      <button
        v-for="(view, index) in views"
        :id="`view-tab-${view.id}`"
        :key="view.id"
        class="view-tabs__button"
        type="button"
        role="tab"
        :aria-selected="activeView === view.id"
        :aria-controls="`view-panel-${view.id}`"
        :tabindex="activeView === view.id ? 0 : -1"
        @click="selectView(view.id)"
        @keydown="moveTab($event, index)"
      >
        {{ view.label }}
      </button>
    </div>

    <div
      :id="`view-panel-${activeView}`"
      class="todo__filters"
      role="tabpanel"
      :aria-labelledby="`view-tab-${activeView}`"
    >
      <template v-if="activeView === 'search'">
        <SearchBar v-model="searchQuery" />
        <div class="filter-field">
          <label for="tag-filter">Метка</label>
          <select
            id="tag-filter"
            v-model="selectedTag"
            class="filter-field__select"
          >
            <option value="">Все метки</option>
            <option v-for="tag in availableTags" :key="tag" :value="tag">
              {{ tag }}
            </option>
          </select>
        </div>
      </template>
      <label v-else-if="activeView === 'today'" class="check-filter">
        <input v-model="showCompletedToday" type="checkbox" />
        <span>Показать выполненные</span>
      </label>
      <label v-else-if="activeView === 'upcoming'" class="check-filter">
        <input v-model="showCompletedUpcoming" type="checkbox" />
        <span>Показать выполненные</span>
      </label>
    </div>

    <div class="todo__summary" aria-live="polite" aria-atomic="true">
      <h2 id="task-list-title" class="todo__list-title">
        {{ views.find((view) => view.id === activeView)?.label }}
      </h2>
      <p class="todo__counter">{{ counterText }}</p>
    </div>

    <TodoList
      v-if="visibleTasks.length > 0"
      :tasks="visibleTasks"
      @toggle="toggleTask"
      @edit="openEditModal"
      @delete="deleteTask"
    />

    <div v-else class="empty-state">
      <svg
        class="empty-state__icon"
        viewBox="0 0 64 64"
        width="64"
        height="64"
        aria-hidden="true"
        focusable="false"
      >
        <path
          d="M18 10h28a6 6 0 0 1 6 6v36H12V16a6 6 0 0 1 6-6Z"
          fill="none"
          stroke="currentColor"
          stroke-width="3"
        />
        <path
          d="M23 25h18M23 35h18"
          stroke="currentColor"
          stroke-width="3"
          stroke-linecap="round"
        />
        <path
          d="m23 44 4 4 9-9"
          fill="none"
          stroke="currentColor"
          stroke-width="3"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      <h2 class="empty-state__title">Здесь пока пусто</h2>
      <p class="empty-state__text">{{ emptyText }}</p>
    </div>
  </section>

  <TaskModal ref="taskModal" @save="saveTask" />
  <div class="visually-hidden" aria-live="polite" aria-atomic="true">
    {{ liveMessage }}
  </div>
</template>
