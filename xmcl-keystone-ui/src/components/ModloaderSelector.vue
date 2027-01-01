<template>
  <div>
    <!-- Mod Loader Selection -->
    <div class="text-sm font-bold opacity-70 my-4">{{ t('modrinth.categories.modloader') }}</div>
    <v-select
      :model-value="currentTab === 'local' ? undefined : currentTab"
      :items="loaders"
      item-title="name"
      item-value="id"
      variant="outlined"
      density="comfortable"
      hide-details
      class="mb-4"
      :prepend-inner-icon="loaders.find((l) => l.id === currentTab)?.icon"
      @update:model-value="pickLoader"
    >
      <template #item="{ item, props: itemProps }">
        <v-list-item v-bind="itemProps" :data-testid="`modloader-tab-${item.value}`" :prepend-icon="(item as any).raw?.icon" />
      </template>
    </v-select>

    <!-- Versions -->
    <VersionInputMinecraft
      v-if="showMinecraft"
      data-testid="version-input-minecraft"
      class="mb-4"
      :value="data.runtime.minecraft"
      :versions="versions"
      :menu-content-class="menuContentClass"
      @input="onSelectMinecraft"
    />
    <v-expand-transition>
      <div v-if="currentTab !== 'vanilla'">
        <VersionInputNeoForged
          v-if="currentTab === 'neoforge'"
          data-testid="version-input-neoforge"
          :value="data.runtime.neoForged"
          :minecraft="data.runtime.minecraft"
          :versions="versions"
          :menu-content-class="menuContentClass"
          :auto-select-latest="autoSelectLatestOnClick"
          @input="onSelectNeoForged"
        />
        <VersionInputForge
          v-else-if="currentTab === 'forge'"
          data-testid="version-input-forge"
          :value="data.runtime.forge"
          :minecraft="data.runtime.minecraft"
          :versions="versions"
          :menu-content-class="menuContentClass"
          :auto-select-latest="autoSelectLatestOnClick"
          @input="onSelectForge"
        />
        <VersionInputFabric
          v-else-if="currentTab === 'fabric'"
          data-testid="version-input-fabric"
          :value="data.runtime.fabricLoader"
          :minecraft="data.runtime.minecraft"
          :versions="versions"
          :menu-content-class="menuContentClass"
          :auto-select-latest="autoSelectLatestOnClick"
          @input="onSelectFabric"
        />
        <VersionInputQuilt
          v-else-if="currentTab === 'quilt'"
          data-testid="version-input-quilt"
          :value="data.runtime.quiltLoader"
          :minecraft="data.runtime.minecraft"
          :versions="versions"
          :menu-content-class="menuContentClass"
          :auto-select-latest="autoSelectLatestOnClick"
          @input="onSelectQuilt"
        />
        <VersionInputOptifine
          v-else-if="currentTab === 'optifine'"
          :value="data.runtime.optifine"
          :forge="data.runtime.forge || ''"
          :minecraft="data.runtime.minecraft"
          :versions="versions"
          :menu-content-class="menuContentClass"
          :auto-select-latest="autoSelectLatestOnClick"
          @input="onSelectOptifine"
        />
        <VersionInputLabymod
          v-else-if="currentTab === 'labymod'"
          :value="data.runtime.labyMod"
          :minecraft="data.runtime.minecraft"
          :versions="versions"
          :menu-content-class="menuContentClass"
          :auto-select-latest="autoSelectLatestOnClick"
          @input="onSelectLabyMod"
        />
      </div>
    </v-expand-transition>

    <VersionInputLocal
      v-if="showLocal"
      class="mt-4"
      :value="data.version"
      :versions="versions"
      :menu-content-class="menuContentClass"
      :placeholder="localPlaceholder"
      @input="onSelectLocalVersion"
    />
  </div>
</template>

<script lang="ts" setup>
import VersionInputFabric from '@/components/VersionInputFabric.vue'
import VersionInputForge from '@/components/VersionInputForge.vue'
import VersionInputLabymod from '@/components/VersionInputLabymod.vue'
import VersionInputLocal from '@/components/VersionInputLocal.vue'
import VersionInputMinecraft from '@/components/VersionInputMinecraft.vue'
import VersionInputNeoForged from '@/components/VersionInputNeoForged.vue'
import VersionInputOptifine from '@/components/VersionInputOptifine.vue'
import VersionInputQuilt from '@/components/VersionInputQuilt.vue'
import { useInstanceEditVersions } from '@/composables/instanceEdit'
import { VersionHeader } from '@xmcl/runtime-api'
import type { InstanceData } from '@xmcl/instance'
import { ref, toRef, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    data: Pick<InstanceData, 'runtime' | 'version'>
    versions: VersionHeader[]
    showMinecraft?: boolean
    showLocal?: boolean
    localPlaceholder?: string
    menuContentClass?: string
    autoSelectLatestOnClick?: boolean
  }>(),
  {
    showMinecraft: true,
    showLocal: true,
    localPlaceholder: undefined,
    autoSelectLatestOnClick: false,
  },
)

const { t } = useI18n()

const versions = toRef(props, 'versions')

const {
  onSelectMinecraft,
  onSelectNeoForged,
  onSelectForge,
  onSelectFabric,
  onSelectQuilt,
  onSelectOptifine,
  onSelectLabyMod,
  onSelectLocalVersion,
} = useInstanceEditVersions(props.data, versions)

const loaders = [
  { id: 'vanilla', name: 'Vanilla', icon: 'deployed_code' },
  { id: 'forge', name: 'Forge', icon: 'construction' },
  { id: 'fabric', name: 'Fabric', icon: 'texture' },
  { id: 'quilt', name: 'Quilt', icon: 'grid_view' },
  { id: 'neoforge', name: 'NeoForge', icon: 'local_fire_department' },
  { id: 'optifine', name: 'OptiFine', icon: 'speed' },
  { id: 'labymod', name: 'LabyMod', icon: 'science' },
]

const currentTab = ref('vanilla')
const pendingLoader = ref<string | undefined>()

watch(
  [() => props.data.runtime, () => props.data.version],
  ([rt, version]) => {
    if (pendingLoader.value === currentTab.value) {
      const hasRuntimeVersion =
        rt.labyMod ||
        rt.quiltLoader ||
        rt.fabricLoader ||
        rt.neoForged ||
        rt.forge ||
        rt.optifine ||
        version
      if (!hasRuntimeVersion) return
      pendingLoader.value = undefined
    }
    if (rt.labyMod) currentTab.value = 'labymod'
    else if (rt.quiltLoader) currentTab.value = 'quilt'
    else if (rt.fabricLoader) currentTab.value = 'fabric'
    else if (rt.neoForged) currentTab.value = 'neoforge'
    else if (rt.forge) currentTab.value = 'forge'
    else if (rt.optifine) currentTab.value = 'optifine'
    else if (version) currentTab.value = 'local'
    else currentTab.value = 'vanilla'
  },
  { deep: true, immediate: true },
)

function clearVersionSelection() {
  props.data.runtime.forge = ''
  props.data.runtime.fabricLoader = ''
  props.data.runtime.quiltLoader = ''
  props.data.runtime.neoForged = ''
  props.data.runtime.labyMod = ''
  props.data.runtime.optifine = ''
  props.data.version = ''
}

function resetToVanilla() {
  currentTab.value = 'vanilla'
  pendingLoader.value = undefined
  clearVersionSelection()
}

function pickLoader(loader: string) {
  if (loader !== currentTab.value) selectLoader(loader)
}

function selectLoader(loader: string) {
  if (loader === 'vanilla') {
    resetToVanilla()
    return
  }
  // Toggle off when clicking the already-selected loader, reverting to vanilla.
  if (currentTab.value === loader) {
    resetToVanilla()
    return
  }
  currentTab.value = loader
  pendingLoader.value = loader
  clearVersionSelection()
  if (loader === 'forge') {
    onSelectForge('')
  } else if (loader === 'fabric') {
    onSelectFabric('')
  } else if (loader === 'quilt') {
    onSelectQuilt('')
  } else if (loader === 'neoforge') {
    onSelectNeoForged('')
  } else if (loader === 'optifine') {
    onSelectOptifine('')
  } else if (loader === 'labymod') {
    onSelectLabyMod('')
  }
}
</script>
