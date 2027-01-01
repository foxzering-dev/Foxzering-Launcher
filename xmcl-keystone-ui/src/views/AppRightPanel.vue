<template>
  <aside class="fox-news">
    <header><v-icon size="18">newspaper</v-icon>{{ t('news.name', 2) }}</header>
    <div v-if="news.length" class="fox-news__list">
      <button v-for="n in news" :key="n.id" type="button" class="fox-news__item" @click="open(n.readMoreLink)">
        <img :src="n.newsPageImage.url" alt="" loading="lazy">
        <span><b>{{ n.title }}</b><small>{{ n.text }}</small></span>
      </button>
    </div>
    <div v-else class="fox-news__empty">
      <v-progress-circular v-if="isValidating" indeterminate color="primary" />
      <template v-else>
        <v-icon size="28">wifi_off</v-icon>
        <p>{{ t('newsOffline') }}</p>
        <v-btn variant="tonal" prepend-icon="refresh" @click="mutate()">{{ t('newsRetry') }}</v-btn>
      </template>
    </div>
  </aside>
</template>

<script lang="ts" setup>
import { useMojangNews } from '@/composables/mojangNews'

const { t } = useI18n()
const { news, isValidating, mutate } = useMojangNews()
const open = (url: string) => window.open(url, 'browser')
</script>
