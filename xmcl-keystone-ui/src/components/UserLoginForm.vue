<template>
  <Hint
    v-if="showDropHint"
    icon="save_alt"
    :text="t('login.dropHint').toString()"
    class="text-lg font-medium tracking-wide drop-shadow-md"
  />
  <div v-else class="login-form-container fox-login">
    <header class="fox-login__head">
      <span class="fox-login__logo"><img :src="logo" alt=""></span>
      <div><h2>{{ t('login.login') }}</h2><p>{{ t('signIn.subtitle') }}</p></div>
    </header>

    <div class="fox-seg" role="group" :aria-label="t('stepService')" data-testid="login-authority">
      <button
        v-for="s in serviceCards"
        :key="s.value"
        type="button"
        :data-testid="`login-authority-item-${s.slug}`"
        :class="{ on: authority === s.value }"
        :aria-pressed="authority === s.value"
        :disabled="isLogining || s.locked"
        @click="authority = s.value"
      >
        <span v-if="s.slug === 'microsoft'" class="fox-ms" aria-hidden="true"><i /><i /><i /><i /></span>
        <i v-else :class="s.icon" aria-hidden="true" />{{ s.label }}
      </button>
    </div>
    <p v-if="serviceCards[1].locked" class="fox-hint">{{ t('offlineLocked') }}</p>
    <button v-if="hasOtherServices" type="button" class="fox-link" @click="showOther = !showOther">
      {{ t('otherServices') }}
    </button>
    <UserLoginAuthoritySelect
      v-if="showOther || isOtherAuthority"
      v-model="authority"
     
      :items="items"
      hide-details
      @add-service="$emit('add-service')"
    />

    <label class="fox-label">{{ getUserServiceAccount(authority) }}</label>
    <v-combobox
      v-if="!streamerMode"
      ref="accountInput"
      v-model="data.username"
      class="flex-grow-0"
      data-testid="login-username"
      :items="history"
      :aria-label="getUserServiceAccount(authority)"
      :prepend-inner-icon="authority === AUTHORITY_MICROSOFT ? 'mail' : 'person'"
      variant="outlined"
      density="comfortable"
      :rules="usernameRules"
      :error="!!errorMessage"
      hide-details="auto"
      @update:model-value="error = undefined"
      @keypress="error = undefined"
      @keypress.enter="onLogin"
    />
    <v-text-field
      v-else
      ref="accountInput"
      v-model="data.username"
      class="flex-grow-0"
      data-testid="login-username"
      prepend-inner-icon="person"
      type="password"
      variant="outlined"
      density="comfortable"
      :aria-label="getUserServiceAccount(authority)"
      :rules="usernameRules"
      :error="!!errorMessage"
      hide-details="auto"
      @update:model-value="error = undefined"
      @keypress.enter="onLogin"
    />

    <template v-if="!isOffline && (!isPasswordReadonly || data.useDeviceCode)">
      <label class="fox-label">{{ passwordLabel }}</label>
      <v-text-field
        v-model="data.password"
        class="flex-grow-0"
        data-testid="login-password"
        prepend-inner-icon="lock"
        variant="outlined"
        density="comfortable"
        :type="data.useDeviceCode || showPassword ? 'text' : 'password'"
        :placeholder="passwordPlaceholder"
        :aria-label="passwordLabel"
        :rules="!isPasswordReadonly ? passwordRules : []"
        :readonly="isPasswordReadonly"
        :append-inner-icon="data.useDeviceCode ? undefined : showPassword ? 'visibility_off' : 'visibility'"
        :error="!!errorMessage"
        hide-details="auto"
        @click:append-inner="showPassword = !showPassword"
        @update:model-value="error = undefined"
        @keypress.enter="onLogin"
      />
    </template>
    <p v-else-if="!isOffline" class="fox-hint">{{ passwordLabel }}</p>

    <v-alert v-if="errorMessage" density="compact" variant="tonal" color="error" rounded="lg" class="min-h-[min-content]">
      {{ errorMessage }}
    </v-alert>

    <div class="fox-login__row">
      <v-checkbox v-model="data.remember" density="compact" hide-details color="primary" :label="t('signIn.remember')" />
      <a v-if="authority === AUTHORITY_MICROSOFT" target="browser" href="https://my.minecraft.net/en-us/password/forgot/">
        {{ t('login.forgetPassword') }}
      </a>
    </div>
    <v-checkbox v-if="allowDeviceCode" v-model="data.useDeviceCode" density="compact" hide-details color="primary" :label="t('userServices.microsoft.useDeviceCode')" />

    <div @mouseenter="onMouseEnterLogin" @mouseleave="onMouseLeaveLogin">
      <v-btn block size="large" color="primary" variant="flat" data-testid="login-submit" :loading="isLogining && !hovered" @click="onLogin">
        <template v-if="!isLogining">
          {{ isOffline ? t('signIn.offline') : t('login.login') }}<v-icon end>arrow_forward</v-icon>
        </template>
        <template v-else>
          <v-icon start>close</v-icon>{{ t('shared.cancel') }}
        </template>
      </v-btn>
      <slot />
    </div>
    <p v-if="isOffline" class="fox-pill"><v-icon size="16" color="success">check</v-icon>{{ t('signIn.local') }}</p>

    <v-alert
      v-if="data.verificationUri"
      density="compact"
      variant="tonal"
      color="info"
      rounded="lg"
      class="mt-3 text-left border border-info/30 min-h-[min-content]"
    >
      <a
        :href="data.verificationUri"
        target="browser"
        class="text-info underline break-all text-sm font-medium hover:text-info-dark transition-colors"
      >
        {{ t('login.manualLoginUrl') }}
      </a>
    </v-alert>

    <div class="mt-4 flex flex-col gap-3 items-center text-sm font-medium">
      <div
        v-if="errorMessage && isMicrosoftAuthError"
        class="flex flex-col gap-2 rounded-xl p-3 text-sm text-left border w-full backdrop-blur-sm"
        style="
          background: rgba(var(--v-theme-error), 0.08);
          border-color: rgba(var(--v-theme-error), 0.2);
        "
        data-testid="microsoft-error-help"
      >
        <div class="text-xs opacity-90 font-medium">
          {{ t('loginError.xboxErrorGuideHint') }}
        </div>
        <div class="flex flex-col gap-1.5 pt-1">
          <a
            target="browser"
            href="https://xmcl.app/en/guide/microsoft-login-issues"
            class="flex items-center gap-1.5 text-xs text-amber-500 hover:underline font-medium"
          >
            <v-icon size="14">help_outline</v-icon>
            {{ t('loginError.openLoginGuide') }}
          </a>
          <a
            target="browser"
            href="https://dcs.gg/Foxzering-Launcher"
            class="flex items-center gap-1.5 text-xs text-primary hover:underline font-medium"
          >
            <v-icon size="14">xmcl:discord</v-icon>
            {{ t('loginError.openDiscordSupport') }}
          </a>
        </div>
      </div>
      <div
        v-if="signUpLink"
        class="flex items-center gap-3 flex-wrap justify-center py-2 px-4 rounded-xl border w-full backdrop-blur-sm"
        style="
          background: rgba(var(--v-theme-on-surface), 0.03);
          border-color: var(--color-border, rgba(var(--v-theme-on-surface), 0.08));
        "
      >
        <a
          target="browser"
          :href="signUpLink"
          class="hover:underline transition-colors opacity-70 hover:opacity-100"
          style="color: rgba(var(--v-theme-on-surface), 0.8)"
        >
          {{ t('login.signupDescription') }}
          {{ t('login.signup') }}
        </a>
        <span class="opacity-30" style="color: rgba(var(--v-theme-on-surface), 0.5)">|</span>
        <a
          class="hover:underline cursor-pointer transition-colors opacity-70 hover:opacity-100"
          style="color: rgba(var(--v-theme-on-surface), 0.8)"
          @click.stop="$emit('add-service')"
        >
          {{ manageAuthorityLabel }}
        </a>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { uiJourney } from '@/uiJourney'
import Hint from '@/components/Hint.vue'
import logo from '@/assets/foxzering.svg'
import { useRefreshable, useService } from '@/composables'
import { useLocalStorage } from '@vueuse/core'
import { kSupportedAuthorityMetadata } from '@/composables/yggrasil'
import { injection } from '@/util/inject'
import {
  AUTHORITY_DEV,
  AUTHORITY_MICROSOFT,
  AUTHORITY_MOJANG,
  UserException,
  UserServiceKey,
  isDemoUserProfile,
  isException,
} from '@xmcl/runtime-api'
import { Ref, watch } from 'vue'
import { useNotifier } from '@/composables/notifier'
import { useAccountSystemHistory, useAuthorityItems } from '../composables/login'
import { kUserContext, useLoginValidation } from '../composables/user'
import UserLoginAuthoritySelect from './UserLoginAuthoritySelect.vue'

const props = defineProps<{
  inside: boolean
  options?: {
    username?: string
    password?: string
    microsoftUrl?: string
    authority?: string
    error?: string
  }
}>()

const emit = defineEmits(['seed', 'login', 'add-service'])
const streamerMode = inject('streamerMode', useLocalStorage('streamerMode', false, { writeDefaults: false }))

const { t } = useI18n()
const { select } = injection(kUserContext)
const { login, abortLogin, on } = useService(UserServiceKey)

// Shared data
const data = reactive({
  username: '',
  password: '',
  uuid: '',
  useDeviceCode: false,
  useFast: false,
  remember: true,
  verificationUri: '',
})
const isOffline = computed(() => authority.value === AUTHORITY_DEV)
const isLogining = ref(false)

// Label
const getUserServiceAccount = (serv: string) => {
  if (serv === AUTHORITY_MICROSOFT) return t('userServices.microsoft.account')
  if (serv === AUTHORITY_MOJANG) return t('userServices.mojang.account')
  if (serv === AUTHORITY_DEV) return t('userServices.offline.account')
  return t('userServices.mojang.account')
}

// Authority items
const { data: services } = injection(kSupportedAuthorityMetadata)
const items = useAuthorityItems(services)

const serviceCards = computed(() => [
  { value: AUTHORITY_MICROSOFT, slug: 'microsoft', label: 'Microsoft', icon: 'ti ti-brand-windows', locked: false },
  {
    value: AUTHORITY_DEV,
    slug: 'offline',
    label: t('userServices.offline.name'),
    icon: 'ti ti-wifi-off',
    locked: !items.value.some((item) => item.value === AUTHORITY_DEV),
  },
])
const isMain = (value: string) => value === AUTHORITY_MICROSOFT || value === AUTHORITY_DEV
const hasOtherServices = computed(() => items.value.some((item) => !isMain(item.value)))
const showOther = ref(false)
const showPassword = ref(false)

// Account history
const { authority, history } = useAccountSystemHistory()
const isOtherAuthority = computed(() => !isMain(authority.value))

const currentAccountSystem = computed(() => {
  return services.value?.find((a) => a.authority === authority.value)
})

// Sign up link
const signUpLink = computed(() => {
  const sys = currentAccountSystem.value
  if (sys?.authority === AUTHORITY_MICROSOFT) return 'https://signup.live.com/signup'
  const url = sys?.authlibInjector?.meta.links.register
  return url || ''
})

const manageAuthorityLabel = computed(() => t('userService.manageServices'))

// Password data
const allowDeviceCode = computed(() => {
  return currentAccountSystem.value?.flow.includes('device-code')
})
const emailOnly = computed(() => {
  if (!currentAccountSystem.value?.authlibInjector) {
    if (authority.value === AUTHORITY_MICROSOFT) {
      return true // Microsoft account always has email-only flow
    }
  }
  return false
})
const isPasswordReadonly = computed(
  () => !currentAccountSystem.value?.flow.includes('password') || data.useDeviceCode,
)
const isPasswordDisabled = computed(() => isPasswordReadonly.value && !data.useDeviceCode)
const passwordType = computed(() => (data.useDeviceCode ? 'text' : 'password'))
const passwordLabel = computed(() => getUserServicePassword(authority.value))
const passwordPlaceholder = computed(() =>
  data.useDeviceCode ? t('userServices.microsoft.deviceCodeHint') : passwordLabel.value,
)
const getUserServicePassword = (serv: string) => {
  if (data.useDeviceCode) return t('userServices.microsoft.deviceCode')
  if (serv === AUTHORITY_MICROSOFT) return t('userServices.microsoft.password')
  if (serv === AUTHORITY_DEV) return t('userServices.offline.password')
  return t('userServices.mojang.password')
}

// UUID label
const uuidLabel = computed(() => t('userServices.offline.uuid'))

// Event handler
on('microsoft-authorize-url', (url) => {
  data.verificationUri = url
})
on('device-code', (code) => {
  data.password = code.userCode
  data.verificationUri = code.verificationUri
})

// Rules
const { usernameRules, passwordRules } = useLoginValidation(emailOnly, isOffline)

// Login Error
const getUserException = (value: unknown): UserException['exception'] | undefined => {
  if (isException(UserException, value)) return value.exception
  if (value && typeof value === 'object' && 'exception' in value) {
    const exception = (value as { exception?: unknown }).exception
    if (exception && typeof exception === 'object' && 'type' in exception && typeof exception.type === 'string') {
      return exception as UserException['exception']
    }
  }
  return undefined
}

const microsoftProfileFetchErrorMessage = 'Failed to get Microsoft account game profile'
const isMinecraftProfileNotFoundError = (value: unknown) => {
  const exception = getUserException(value)
  if (exception) {
    return exception.type === 'fetchMinecraftProfileFailed' && exception.errorType === 'ProfileNotFoundError'
  }
  return value !== null
    && typeof value === 'object'
    && 'message' in value
    && value.message === microsoftProfileFetchErrorMessage
}

const errorMessage = computed(() => {
  if (loginAuthority.value !== authority.value) return ''
  const e = error.value as any
  // Prefer the structured `exception` payload for classification. `isException`
  // matches by class name, which can be lost or renamed when the UserException
  // is serialized across the IPC boundary or through minified bundles. When
  // that happens a classified error (e.g. a child-account Xbox failure) would
  // otherwise fall through and leak its raw, untranslated internal message to
  // the user. Detect the payload structurally so the friendly, localized
  // message is always shown when a known exception type is present.
  if (isMinecraftProfileNotFoundError(e)) {
    return t('loginError.noProfileForNewUser')
  }
  const exception = getUserException(e)
  if (exception) {
    if (exception.type === 'loginInvalidCredentials') {
      return t('loginError.invalidCredentials')
    }
    if (exception.type === 'loginInternetNotConnected') {
      return t('loginError.badNetworkOrServer')
    }
    if (exception.type === 'loginGeneral') {
      if (e.message) {
        return e.message
      }
      return t('loginError.requestFailed')
    }
    if (exception.type === 'fetchMinecraftProfileFailed') {
      return t('loginError.fetchMinecraftProfileFailed', {
        reason: `${exception.errorType}, ${exception.developerMessage}`,
      })
    }
    if (exception.type === 'userCheckGameOwnershipFailed') {
      return t('loginError.checkOwnershipFailed')
    }
    if (exception.type === 'userExchangeXboxTokenFailed') {
      const redirect = exception.xErrRedirect
      // Microsoft's XErr `Redirect` for these codes is an Xbox-console-only
      // deep link (e.g. https://start.ui.xboxlive.com/AddChildToFamily) that
      // does NOT resolve in a browser, so we must NOT hand it to the user.
      // Point each case at the real browser page that fixes it instead.
      switch (exception.reason) {
        case 'CHILD_ACCOUNT':
          // A parent must add this child to the Microsoft Family group.
          return t('loginError.loginXboxChildAccount', { url: 'https://account.microsoft.com/family/' })
        case 'NO_XBOX_PROFILE':
        case 'NO_ACCOUNT':
          // Sign in once to create the missing Xbox profile / gamertag.
          return t('loginError.loginXboxNoXboxProfile', { url: 'https://account.xbox.com/' })
        case 'ADULT_VERIFICATION_REQUIRED':
          return t('loginError.loginXboxAdultVerification', { url: redirect ?? '' })
        case 'REGION_LOCKED':
          return t('loginError.loginXboxRegionLocked')
        case 'BANNED':
          return t('loginError.loginXboxBanned')
        case 'BAD_AGE':
          return t('loginError.loginXboxAgeRestricted')
        case 'BAD_XSTS':
          return t('loginError.loginXboxBadXsts')
      }
      // Surface the raw XErr code if we have one but no classification --
      // helps users searching the web / opening support tickets.
      if (typeof exception.xErr === 'number') {
        return t('loginError.loginXboxFailedWithCode', { code: exception.xErr })
      }
      return t('loginError.loginXboxFailed')
    }
    if (exception.type === 'userLoginMinecraftByXboxFailed') {
      const { status, retryAfter, reason } = exception
      if (reason === 'ACCOUNT_SUSPENDED') {
        return t('loginError.loginXboxBanned')
      }
      if (status === 429) {
        const retrySeconds = typeof retryAfter === 'number' ? Math.ceil(retryAfter / 1000) : undefined
        return retrySeconds
          ? t('loginError.loginMinecraftByXboxRateLimitedWithRetry', { seconds: retrySeconds })
          : t('loginError.loginMinecraftByXboxRateLimited')
      }
      if (typeof status === 'number' && status >= 500) {
        return t('loginError.loginMinecraftByXboxServerError', { status })
      }
      if (typeof status === 'number') {
        return t('loginError.loginMinecraftByXboxStatus', { status })
      }
      return t('loginError.loginMinecraftByXboxFailed')
    }
    if (exception.type === 'loginReset') {
      return t('loginError.connectionReset')
    }
    if (exception.type === 'loginTimeout') {
      return t('loginError.timeout')
    }
    if (exception.type === 'userAcquireMicrosoftTokenFailed') {
      if (exception.reason === 'USER_CANCELED') {
        return t('loginError.loginCanceled')
      }
      if (exception.reason === 'NETWORK_ERROR') {
        return t('loginError.badNetworkOrServer')
      }
      return t('loginError.acquireMicrosoftTokenFailed')
    }

    if (e.message) {
      return e.message
    }
  }

  if (e && typeof (e as Error).message === 'string') {
    return (e as Error).message
  }

  return e ? t('loginError.requestFailed') : ''
})

// Login
const accountInput: Ref<any> = ref(null)
const loginAuthority = ref(authority.value)
const { refresh: onLogin, error } = useRefreshable(async () => {
  loginAuthority.value = authority.value
  error.value = undefined
  accountInput.value.blur()
  await nextTick() // wait a tick to make sure username updated.
  if (isLogining.value) {
    await abortLogin()
    return
  }

  for (const rule of usernameRules.value) {
    const err = rule(data.username)
    if (err !== true) {
      throw new Error(typeof err === 'string' ? err : 'Validation failed')
    }
  }

  if (!isPasswordReadonly.value && !isPasswordDisabled.value) {
    for (const rule of passwordRules) {
      const err = rule(data.password)
      if (err !== true) {
        throw new Error(typeof err === 'string' ? err : 'Validation failed')
      }
    }
  }

  const index = history.value.indexOf(data.username)
  if (index === -1 && data.remember) {
    history.value = [data.username, ...history.value]
  }
  isLogining.value = true
  uiJourney.recordAction('account.login_submit')
  const profile = await login({
    username: data.username,
    password: data.password,
    authority: authority.value,
    properties: {
      mode: data.useDeviceCode ? 'device' : '',
      uuid: data.uuid,
    },
  }).finally(() => {
    isLogining.value = false
  })
  select(profile.id)
  if (isDemoUserProfile(profile)) {
    notify({
      level: 'info',
      title: t('user.demoLoginTitle'),
      body: t('user.demoLoginBody'),
    })
  }
  emit('login', profile)
})

const isMicrosoftAuthError = computed(
  () => authority.value === AUTHORITY_MICROSOFT && !!errorMessage.value,
)

const { notify } = useNotifier()

watch(error, (err) => {
  if (err && isMicrosoftAuthError.value) {
    notify({
      level: 'error',
      title: errorMessage.value || t('loginError.requestFailed'),
      body: t('loginError.xboxErrorGuideHint'),
      key: 'microsoft-login-error-help',
      operations: [
        {
          text: t('loginError.openLoginGuide'),
          icon: 'help_outline',
          handler() {
            window.open('https://xmcl.app/en/guide/microsoft-login-issues', 'browser')
          },
        },
        {
          text: t('loginError.openDiscordSupport'),
          icon: 'xmcl:discord',
          handler() {
            window.open('https://dcs.gg/Foxzering-Launcher', 'browser')
          },
        },
      ],
    })
  }
})

watch(authority, () => {
  error.value = undefined
  data.password = ''
  data.verificationUri = ''
  emit('seed')
})

// Hint state
const showDropHint = computed(() => allowDeviceCode.value && props.inside && isLogining.value)

// Hover state
const hovered = ref(false)
const onMouseEnterLogin = () => {
  hovered.value = true
}
const onMouseLeaveLogin = () => {
  hovered.value = false
}

// Reset
watch(
  () => props.options,
  (options) => {
    if (!options) {
      data.username = history.value[0] ?? ''
      data.password = ''
      data.verificationUri = ''
      error.value = undefined
    } else {
      data.username = options?.username ?? data.username
      data.verificationUri = ''
      authority.value = options?.authority ?? authority.value
      error.value = undefined
    }
  },
  { immediate: true },
)
</script>

<style>
.login-form-container.fox-login { display: flex; flex-direction: column; gap: 12px; width: 100%; max-height: 90vh; overflow-y: auto; padding: 24px; }
.fox-login > * { flex-shrink: 0; }
</style>
