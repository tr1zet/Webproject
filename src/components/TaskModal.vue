<script setup lang="ts">
import { nextTick, ref } from 'vue'
import {
  TodoValidationError,
  validateTodoDraft,
  type TodoDraft,
  type TodoFieldErrors,
  type TodoTask
} from '../domain/todo'

const emit = defineEmits<{
  save: [payload: { id: string | null; draft: TodoDraft }]
}>()

const dialog = ref<HTMLDialogElement | null>(null)
const titleInput = ref<HTMLInputElement | null>(null)
const title = ref('')
const startDate = ref('')
const dueDate = ref('')
const priority = ref(0)
const tagsText = ref('')
const errors = ref<TodoFieldErrors>({})
const editingId = ref<string | null>(null)
let dialogTrigger: HTMLElement | null = null

function toLocalInput(value: string | null): string {
  if (!value) return ''
  const date = new Date(value)
  const offset = date.getTimezoneOffset() * 60000
  return new Date(date.getTime() - offset).toISOString().slice(0, 16)
}

function open(
  task: TodoTask | null = null,
  trigger: Element | null = document.activeElement
): void {
  editingId.value = task?.id ?? null
  title.value = task?.title ?? ''
  startDate.value = toLocalInput(task?.startDate ?? null)
  dueDate.value = toLocalInput(task?.dueDate ?? null)
  priority.value = task?.priority ?? 0
  tagsText.value = task?.tags.join(', ') ?? ''
  errors.value = {}
  dialogTrigger = trigger instanceof HTMLElement ? trigger : null
  dialog.value?.showModal()
  void nextTick(() => titleInput.value?.focus())
}

function close(): void {
  if (dialog.value?.open) dialog.value.close()
}

function submit(): void {
  const draft: TodoDraft = {
    title: title.value,
    startDate: startDate.value || null,
    dueDate: dueDate.value || null,
    priority: priority.value,
    tags: tagsText.value.split(',')
  }

  try {
    const validated = validateTodoDraft(draft)
    errors.value = {}
    emit('save', { id: editingId.value, draft: validated })
    close()
  } catch (error) {
    if (!(error instanceof TodoValidationError)) throw error
    errors.value = error.fields
    void nextTick(() => {
      const firstInvalid = dialog.value?.querySelector<HTMLElement>(
        '[aria-invalid="true"]'
      )
      firstInvalid?.focus()
    })
  }
}

function clearError(field: keyof TodoFieldErrors): void {
  if (errors.value[field])
    errors.value = { ...errors.value, [field]: undefined }
}

function handleClose(): void {
  title.value = ''
  startDate.value = ''
  dueDate.value = ''
  priority.value = 0
  tagsText.value = ''
  errors.value = {}
  editingId.value = null
  void nextTick(() => {
    if (dialogTrigger?.isConnected) dialogTrigger.focus()
    dialogTrigger = null
  })
}

function handleBackdropClick(event: MouseEvent): void {
  if (event.target === dialog.value) close()
}

defineExpose({ open })
</script>

<template>
  <dialog
    ref="dialog"
    class="modal"
    aria-labelledby="dialog-title"
    aria-describedby="dialog-hint"
    @close="handleClose"
    @click="handleBackdropClick"
  >
    <form
      class="modal__panel"
      method="dialog"
      novalidate
      @submit.prevent="submit"
    >
      <div class="modal__heading">
        <div>
          <p class="modal__eyebrow">Планирование</p>
          <h2 id="dialog-title" class="modal__title">
            {{ editingId === null ? 'Новая задача' : 'Редактировать задачу' }}
          </h2>
        </div>
        <button
          class="icon-button"
          type="button"
          aria-label="Закрыть окно"
          @click="close"
        >
          <svg
            viewBox="0 0 24 24"
            width="22"
            height="22"
            aria-hidden="true"
            focusable="false"
          >
            <path
              d="m6 6 12 12M18 6 6 18"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
            />
          </svg>
        </button>
      </div>
      <p id="dialog-hint" class="modal__hint">
        Обязательно только название. Остальные параметры можно добавить сейчас
        или позже.
      </p>

      <div class="modal__fields">
        <div class="field field--wide">
          <label class="field__label" for="task-title-input"
            >Название задачи</label
          >
          <input
            id="task-title-input"
            ref="titleInput"
            v-model="title"
            class="field__input"
            name="title"
            type="text"
            maxlength="120"
            required
            autocomplete="off"
            :aria-describedby="errors.title ? 'task-title-error' : undefined"
            :aria-invalid="errors.title ? 'true' : undefined"
            @input="clearError('title')"
          />
          <p
            v-if="errors.title"
            id="task-title-error"
            class="field__error"
            role="alert"
          >
            {{ errors.title }}
          </p>
        </div>

        <div class="field">
          <label class="field__label" for="task-start-input">Начало</label>
          <input
            id="task-start-input"
            v-model="startDate"
            class="field__input"
            type="datetime-local"
            :aria-describedby="
              errors.startDate ? 'task-start-error' : undefined
            "
            :aria-invalid="errors.startDate ? 'true' : undefined"
            @input="clearError('startDate')"
          />
          <p
            v-if="errors.startDate"
            id="task-start-error"
            class="field__error"
            role="alert"
          >
            {{ errors.startDate }}
          </p>
        </div>

        <div class="field">
          <label class="field__label" for="task-due-input">Дедлайн</label>
          <input
            id="task-due-input"
            v-model="dueDate"
            class="field__input"
            type="datetime-local"
            :aria-describedby="errors.dueDate ? 'task-due-error' : undefined"
            :aria-invalid="errors.dueDate ? 'true' : undefined"
            @input="clearError('dueDate')"
          />
          <p
            v-if="errors.dueDate"
            id="task-due-error"
            class="field__error"
            role="alert"
          >
            {{ errors.dueDate }}
          </p>
        </div>

        <div class="field">
          <label class="field__label" for="task-priority-input"
            >Приоритет</label
          >
          <select
            id="task-priority-input"
            v-model.number="priority"
            class="field__input field__select"
            @change="clearError('priority')"
          >
            <option :value="0">0 — низкий</option>
            <option :value="1">1 — обычный</option>
            <option :value="2">2 — высокий</option>
            <option :value="3">3 — срочный</option>
          </select>
        </div>

        <div class="field">
          <label class="field__label" for="task-tags-input">Метки</label>
          <input
            id="task-tags-input"
            v-model="tagsText"
            class="field__input"
            type="text"
            maxlength="320"
            placeholder="учёба, дом, важно"
            :aria-describedby="
              errors.tags ? 'task-tags-error' : 'task-tags-hint'
            "
            :aria-invalid="errors.tags ? 'true' : undefined"
            @input="clearError('tags')"
          />
          <p
            v-if="errors.tags"
            id="task-tags-error"
            class="field__error"
            role="alert"
          >
            {{ errors.tags }}
          </p>
          <p v-else id="task-tags-hint" class="field__hint">
            Разделяйте метки запятыми.
          </p>
        </div>
      </div>

      <div class="modal__actions">
        <button class="button button--secondary" type="button" @click="close">
          Отмена
        </button>
        <button class="button button--primary" type="submit">
          {{ editingId === null ? 'Добавить' : 'Сохранить' }}
        </button>
      </div>
    </form>
  </dialog>
</template>
