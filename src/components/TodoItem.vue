<script setup lang="ts">
import { computed } from 'vue'
import type { TodoTask } from '../domain/todo'

const props = defineProps<{ task: TodoTask }>()

const emit = defineEmits<{
  toggle: [id: string, done: boolean]
  edit: [task: TodoTask, trigger: HTMLElement]
  delete: [id: string]
}>()

const priorityLabels = ['Низкий', 'Обычный', 'Высокий', 'Срочный'] as const
const safeId = computed(() => props.task.id.replace(/[^a-zA-Z0-9_-]/g, '-'))
const titleId = computed(() => `task-${safeId.value}-title`)
const checkboxId = computed(() => `task-${safeId.value}-done`)

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(value))
}

function toggleTask(event: Event): void {
  if (event.target instanceof HTMLInputElement) {
    emit('toggle', props.task.id, event.target.checked)
  }
}

function editTask(event: MouseEvent): void {
  if (event.currentTarget instanceof HTMLElement) {
    emit('edit', props.task, event.currentTarget)
  }
}
</script>

<template>
  <li
    class="task"
    :data-done="String(task.done)"
    :data-priority="task.priority"
  >
    <div class="task__content">
      <input
        :id="checkboxId"
        class="task__checkbox"
        type="checkbox"
        :checked="task.done"
        :data-task-id="task.id"
        @change="toggleTask"
      />
      <div class="task__details">
        <label :id="titleId" class="task__title" :for="checkboxId">{{
          task.title
        }}</label>
        <div class="task__badges">
          <span class="task__priority"
            >Приоритет: {{ priorityLabels[task.priority] }}</span
          >
          <span v-for="tag in task.tags" :key="tag" class="task__tag"
            >#{{ tag }}</span
          >
        </div>
        <dl v-if="task.startDate || task.dueDate" class="task__dates">
          <div v-if="task.startDate">
            <dt>Начало</dt>
            <dd>{{ formatDate(task.startDate) }}</dd>
          </div>
          <div v-if="task.dueDate">
            <dt>Дедлайн</dt>
            <dd>{{ formatDate(task.dueDate) }}</dd>
          </div>
        </dl>
      </div>
      <span class="task__state">{{
        task.done ? 'Выполнено' : 'В работе'
      }}</span>
    </div>
    <div class="task__actions">
      <button
        :id="`task-${safeId}-edit`"
        class="task__action task__action--edit"
        type="button"
        :aria-labelledby="`task-${safeId}-edit ${titleId}`"
        @click="editTask"
      >
        <span class="visually-hidden">Редактировать задачу</span>
        <svg
          viewBox="0 0 24 24"
          width="20"
          height="20"
          aria-hidden="true"
          focusable="false"
        >
          <path
            d="M4 20h4l11-11a2.83 2.83 0 0 0-4-4L4 16v4Z"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linejoin="round"
          />
          <path
            d="m13.5 6.5 4 4"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          />
        </svg>
      </button>
      <button
        :id="`task-${safeId}-delete`"
        class="task__action task__action--delete"
        type="button"
        :aria-labelledby="`task-${safeId}-delete ${titleId}`"
        @click="emit('delete', task.id)"
      >
        <span class="visually-hidden">Удалить задачу</span>
        <svg
          viewBox="0 0 24 24"
          width="20"
          height="20"
          aria-hidden="true"
          focusable="false"
        >
          <path
            d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </button>
    </div>
  </li>
</template>
