<script setup lang="ts">
import { useUserStore } from '../stores/user'
import watchingMemeUrl from '../assets/i-am-watching-you.gif'

const userStore = useUserStore()
</script>

<template>
  <section class="about-page" aria-labelledby="about-title">
    <div class="about-hero">
      <div>
        <p class="about-hero__eyebrow">Лабораторная работа №10</p>
        <h1 id="about-title" class="about-hero__title">
          Задачи, сроки и приоритеты в одном месте
        </h1>
        <p class="about-hero__lead">
          Планируйте дела по датам, отмечайте важное и быстро находите нужные
          задачи, не смешивая данные разных пользователей.
        </p>
        <RouterLink
          class="button button--primary"
          :to="
            userStore.isAuthenticated ? { name: 'tasks' } : { name: 'register' }
          "
        >
          {{
            userStore.isAuthenticated ? 'Перейти к задачам' : 'Создать аккаунт'
          }}
        </RouterLink>
      </div>
      <div class="about-hero__visual" aria-hidden="true">
        <span class="about-hero__check">✓</span>
        <span class="about-hero__orbit about-hero__orbit--one"></span>
        <span class="about-hero__orbit about-hero__orbit--two"></span>
      </div>
    </div>

    <div class="about-grid">
      <article class="about-card">
        <span class="about-card__number">01</span>
        <h2>Личные задачи</h2>
        <p>
          Каждая задача связана с устойчивым идентификатором пользователя. Чужие
          планы не попадают в ваш список.
        </p>
      </article>
      <article class="about-card">
        <span class="about-card__number">02</span>
        <h2>Данные сохраняются</h2>
        <p>
          Репозиторий восстанавливает задачи, даты, приоритеты и метки после
          обновления страницы, а Pinia хранит состояние интерфейса.
        </p>
      </article>
      <article class="about-card">
        <span class="about-card__number">03</span>
        <h2>Удобные представления</h2>
        <p>
          Поиск, все задачи, дела на сегодня, грядущие и выполненные доступны в
          отдельных вкладках.
        </p>
      </article>
    </div>

    <figure class="about-meme">
      <img
        :src="watchingMemeUrl"
        alt="Мужчина внимательно следит за происходящим"
      />
      <figcaption>
        Когда список задач внимательно следит, всё ли ты выполнил.
      </figcaption>
    </figure>

    <aside class="about-warning" aria-labelledby="about-warning-title">
      <div class="about-warning__icon" aria-hidden="true">!</div>
      <div>
        <h2 id="about-warning-title">Важно знать</h2>
        <p>
          Здесь нет сервера, шифрования и настоящей защиты аккаунтов. Данные
          находятся в `localStorage`, поэтому для проверки подходят только
          вымышленные email и пароли.
        </p>
      </div>
    </aside>
  </section>
</template>
