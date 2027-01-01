<template>
  <v-menu :close-on-content-click="false" location="top">
    <template #activator="{ props: activatorProps }">
      <div
        v-shared-tooltip="() => text"
        class="color-button min-w-5 max-w-5 dark:border-light-50 rounded-full border-2 p-5 transition-all"
        v-bind="activatorProps"
        :style="shadowColor"
      />
    </template>
    <v-card class="overflow-hidden fox-color">
      <div class="fox-color__bar">
        <button
          v-for="c in swatches"
          :key="c"
          type="button"
          class="fox-color__dot"
          :style="{ background: c }"
          :aria-label="c"
          @click="pick(c)"
        />
      </div>
      <div class="fox-color__bar">
        <v-slider
          class="fox-color__hue"
          :min="0"
          :max="359"
          :step="1"
          :model-value="hue"
          hide-details
          @update:model-value="pickHue"
        />
        <button type="button" class="fox-color__wheel" aria-label="RGB" @click="showPicker = !showPicker" />
      </div>
      <v-color-picker
        v-if="showPicker"
        :model-value="modelValue"
        dot-size="25"
        class="!bg-transparent shadow-none"
        @update:model-value="emit('update:modelValue', $event)"
      />

      <div class="flex justify-end px-3 pt-3 pb-1">
        <v-btn
          size="x-small"
          variant="text"
          prepend-icon="replay"
          :disabled="colorIsDefault"
          @click="emit('update:modelValue', props.defaultColor)"
        >
          {{ t('shared.reset') }}
        </v-btn>
      </div>

      <template v-if="props.hasBlur">
        <div class="flex items-center mx-4 mt-2">
          <v-list-subheader class="blur-label !bg-transparent select-none">
            {{ t('setting.backdropBlur') }}
          </v-list-subheader>

          <v-spacer />

          <input
            :value="blur"
            class="blur-value"
            type="number"
            min="0"
            max="30"
            step="any"
            required
            :aria-label="t('setting.backdropBlur')"
            @change="updateBlur"
            @keydown.enter.prevent="($event.target as HTMLInputElement).blur()"
          />
        </div>

        <div class="flex items-center mx-2 gap-2">
          <v-slider
            class="flex-grow-1"
            :model-value="blur"
            :min="0"
            :max="30"
            step="0.001"
            density="compact"
            hide-details
            @update:model-value="emit('update:blur', $event)"
          />

          <v-btn
            size="x-small"
            variant="text"
            color="secondary"
            icon="replay"
            :disabled="blur === defaultBlur"
            :aria-label="t('shared.reset')"
            @click="emit('update:blur', props.defaultBlur)"
          />
        </div>
      </template>
    </v-card>
  </v-menu>
</template>

<script lang="ts" setup>
import { kTheme } from '@/composables/theme'
import { vSharedTooltip } from '@/directives/sharedTooltip'
import { injection } from '@/util/inject'
import { areColorsEqual, parseColorString, rgbToHex } from '@/util/colors'

const props = defineProps<
  {
    modelValue: string
    text: string
    defaultColor: string
  } & (
    | { hasBlur: true; blur: number; defaultBlur: number }
    | { hasBlur?: false; blur?: never; defaultBlur?: never }
  )
>()

const { t } = useI18n()
const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
  (e: 'update:blur', value: number): void
}>()

const { isDark } = injection(kTheme)

const colorIsDefault = computed(() => areColorsEqual(props.modelValue, props.defaultColor))

function updateBlur(event: Event) {
  const input = event.target
  if (!(input instanceof HTMLInputElement)) throw new TypeError('Expected blur input')
  if (!input.reportValidity()) return
  emit('update:blur', input.valueAsNumber)
}

const swatches = ['#00c4a7', '#22c55e', '#06b6f4', '#a63cf0', '#ffc542', '#f76b0f', '#f03545', '#f5255f', '#6d0fd8', '#ef4a3c', '#e5098f', '#0d6fe8']
const showPicker = ref(false)
const hue = ref(220)
// Keep the current alpha channel when a swatch or hue is picked.
function pick(hex: string) {
  const alpha = /^#[0-9a-f]{8}$/i.test(props.modelValue) ? props.modelValue.slice(7) : ''
  emit('update:modelValue', hex + alpha)
}
function pickHue(value: number) {
  hue.value = value
  const channel = (n: number) => {
    const k = (n + value / 30) % 12
    return Math.round(255 * (0.55 - 0.405 * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0')
  }
  pick(`#${channel(0)}${channel(8)}${channel(4)}`)
}

const shadowColor = computed(() => {
  const parsed = parseColorString(props.modelValue)
  return {
    '--shadow-color': isDark.value ? '255 255 255' : '0 0 0',
    'background-color': parsed ? rgbToHex({ r: parsed.r, g: parsed.g, b: parsed.b, a: 1 }) : props.modelValue,
  }
})
</script>

<style scoped>
.blur-label {
  color: color-mix(
    in srgb,
    rgb(var(--v-theme-on-surface)) calc(var(--v-high-emphasis-opacity) * 100%),
    transparent
  );
}
.blur-value {
  width: 7rem;
  padding: 2px 6px;
  border: 1px solid transparent;
  border-radius: 6px;
  background: rgb(var(--v-theme-on-surface) / 12%);
  color: inherit;
  text-align: center;
}
.blur-value:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
}
.color-button {
  border-radius: 10px;
  border: 2px solid rgba(var(--v-theme-primary), .2);
}
.color-button:hover {
  border-color: rgba(var(--v-theme-primary));
}
.color-button:active {
  box-shadow:
    0 8px 9px -5px rgb(var(--shadow-color) / 20%),
    0 15px 22px 2px rgb(var(--shadow-color) / 14%),
    0 6px 28px 5px rgb(var(--shadow-color) / 12%);
}
</style>
