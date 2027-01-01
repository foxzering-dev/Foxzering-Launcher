<template>
  <div class="fox-dash">
    <header>
      <div>
        <h1>{{ t('dash.greeting', { name: gameProfile?.name || 'Steve' }) }}</h1>
        <p>{{ t('dash.subtitle') }}</p>
      </div>
      <button type="button" class="fox-dash__library" @click="go('/store')">
        <i class="ti ti-archive" /><span><b>{{ t('dash.browse') }}</b><small>{{ t('dash.browseHint') }}</small></span>
      </button>
    </header>

    <section class="fox-dash__quick">
      <span><i class="ti ti-bolt" /> {{ t('dash.quickPlay') }}</span>
      <button v-for="i in recent" :key="i.path" type="button" :title="i.name || i.runtime.minecraft" @click="open(i.path)">
        <img :src="i.icon || BuiltinImages.minecraft" :alt="i.name">
      </button>
    </section>

    <h2>{{ t('dash.popular') }}</h2>
    <button v-if="banner" type="button" class="fox-banner" @click="go(`/store/modrinth/${banner.project_id}`)">
      <img :src="banner.featured_gallery || banner.gallery?.[0] || banner.icon_url" alt="">
      <span><b>{{ banner.title }}</b><small>{{ banner.description }}</small></span>
    </button>
    <div v-if="popular.length > 1" class="fox-thumbs">
      <button v-for="(p, n) in popular" :key="p.project_id" type="button" :class="{ on: n === index }" :title="p.title" :aria-label="p.title" @click="index = n">
        <img :src="p.icon_url || BuiltinImages.minecraft" alt="">
      </button>
    </div>
    <button v-if="!banner" type="button" class="fox-dash__panel" @click="go('/store')">
      <i class="ti ti-package" /><b>{{ t('dash.hubHint') }}</b>
    </button>

    <div class="fox-dash__cols">
      <div>
        <h2>{{ t('dash.servers') }}</h2>
        <button type="button" class="fox-dash__panel" @click="go('/multiplayer')">
          <i class="ti ti-world" /><b>{{ t('dash.serversHint') }}</b>
        </button>
      </div>
      <div>
        <h2>{{ t('dash.playtime') }}</h2>
        <div class="fox-dash__panel">
          <strong>{{ total }}</strong><small>{{ t('dash.allTime') }}</small>
          <div v-if="bars.length" class="fox-bars">
            <button v-for="b in bars" :key="b.path" type="button" :title="`${b.name} · ${b.label}`" @click="open(b.path)">
              <small>{{ b.label }}</small>
              <span><i :style="{ height: `${b.height}%` }" /></span>
              <small class="fox-bars__name">{{ b.name }}</small>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { BuiltinImages } from '@/constant'
import { clientModrinthV2 } from '@/util/clients'
import type { SearchResultHit } from '@xmcl/modrinth'
import { kInstances } from '@/composables/instances'
import { kUserContext } from '@/composables/user'
import { injection } from '@/util/inject'

const { t } = useI18n()
const router = useRouter()
const { instances, selectedInstance } = injection(kInstances)
const { gameProfile } = injection(kUserContext)

const recent = computed(() => [...instances.value].sort((a, b) => (b.lastPlayedDate || 0) - (a.lastPlayedDate || 0)).slice(0, 8))
const format = (ms: number) => {
  const minutes = Math.floor(ms / 60000)
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`
}
const bars = computed(() => {
  const top = instances.value.filter((i) => i.playtime > 0).sort((a, b) => b.playtime - a.playtime).slice(0, 7)
  return top.map((i) => ({ path: i.path, name: i.name || i.runtime.minecraft, label: format(i.playtime), height: Math.max(4, (i.playtime / top[0].playtime) * 100) }))
})
const popular = ref<SearchResultHit[]>([])
const index = ref(0)
const banner = computed(() => popular.value[index.value])
// Offline or API failure leaves the plain Content Hub card in place.
onMounted(async () => {
  try {
    const result = await clientModrinthV2.searchProjects({ index: 'downloads', limit: 6, facets: '[["project_type:modpack"]]' })
    popular.value = result.hits
  } catch {
    popular.value = []
  }
})
const total = computed(() => {
  const minutes = Math.floor(instances.value.reduce((sum, i) => sum + (i.playtime || 0), 0) / 60000)
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`
})
const go = (path: string) => { void router.push(path) }
function open(path: string) {
  selectedInstance.value = path
  go('/')
}
</script>
