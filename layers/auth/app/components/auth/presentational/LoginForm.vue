<script setup lang="ts">
import type { AuthFormField, FormSubmitEvent } from "@nuxt/ui";
import type { LoginFormData, SocialProvider } from "#shared/auth/types/auth";
import { loginSchema } from "#shared/auth/schemas/auth";

const props = defineProps<{
  authMode: string;
  loading: boolean;
  error: string | null;
  socialProviders: SocialProvider[];
  providerDiscoveryLoading: boolean;
  providerDiscoveryError: boolean;
  socialLoading: boolean;
  socialError: string | null;
}>();

const emit = defineEmits<{
  submit: [input: LoginFormData];
  socialSignIn: [provider: SocialProvider];
  retryProviderDiscovery: [];
}>();

const fields = computed<AuthFormField[]>(() =>
  props.authMode === "social-only"
    ? []
    : [
        {
          name: "email",
          type: "email",
          label: "Email",
          placeholder: "Email",
          autocomplete: "email",
          defaultValue: "",
          required: true,
        },
        {
          name: "password",
          type: "password",
          label: "Password",
          placeholder: "Password",
          autocomplete: "current-password",
          defaultValue: "",
          required: true,
        },
      ],
);

function handleSubmit(event: FormSubmitEvent<LoginFormData>) {
  emit("submit", { ...event.data });
}
</script>

<template>
  <UPageCard v-if="props.authMode === 'social-only'">
    <div class="space-y-2 text-center">
      <h1 class="text-xl font-semibold">Login</h1>
      <p class="text-sm text-muted">
        Sign in or create an account with a social provider.
      </p>
    </div>
    <div class="mt-6 space-y-3">
      <UButton
        v-for="provider in props.socialProviders"
        :key="provider"
        block
        color="neutral"
        variant="outline"
        :loading="props.socialLoading"
        :disabled="props.loading || props.socialLoading"
        @click="emit('socialSignIn', provider)"
      >
        {{
          props.socialLoading
            ? "Connecting…"
            : `Continue with ${provider === "google" ? "Google" : "GitHub"}`
        }}
      </UButton>
      <p
        v-if="props.providerDiscoveryLoading && !props.socialProviders.length"
        class="text-sm text-muted"
        role="status"
        aria-live="polite"
      >
        Loading available sign-in providers…
      </p>
      <div v-if="props.providerDiscoveryError" class="space-y-2">
        <UAlert
          color="error"
          variant="subtle"
          role="alert"
          title="Unable to load sign-in providers"
          description="We couldn't load the available sign-in options. Please try again."
        />
        <UButton
          type="button"
          color="neutral"
          variant="outline"
          :loading="props.providerDiscoveryLoading"
          :disabled="props.providerDiscoveryLoading"
          @click="emit('retryProviderDiscovery')"
        >
          Retry loading providers
        </UButton>
      </div>
      <div
        v-else-if="
          !props.providerDiscoveryLoading && !props.socialProviders.length
        "
        class="space-y-2"
      >
        <p class="text-sm text-muted" role="status">
          No social sign-in providers are currently available.
        </p>
        <UButton
          type="button"
          color="neutral"
          variant="outline"
          @click="emit('retryProviderDiscovery')"
        >
          Check again
        </UButton>
      </div>
    </div>
    <div
      v-if="props.error || props.socialError"
      class="mt-4 space-y-2"
      role="alert"
    >
      <UAlert
        v-if="props.error"
        color="error"
        variant="subtle"
        :description="props.error"
      />
      <UAlert
        v-if="props.socialError"
        color="error"
        variant="subtle"
        :description="props.socialError"
      />
    </div>
  </UPageCard>
  <UPageCard v-else>
    <UAuthForm
      title="Login"
      :fields="fields"
      :schema="loginSchema"
      :disabled="loading || socialLoading"
      :loading="loading"
      :submit="{ label: loading ? 'Signing in…' : 'Login', block: true }"
      @submit="handleSubmit"
    >
      <template #validation>
        <div v-if="props.error" class="space-y-2" role="alert">
          <UAlert
            v-if="props.error"
            color="error"
            variant="subtle"
            :description="props.error"
          />
        </div>
      </template>
    </UAuthForm>
    <div
      v-if="
        props.socialProviders.length ||
        props.providerDiscoveryLoading ||
        props.providerDiscoveryError
      "
      class="mt-5 space-y-4"
    >
      <USeparator label="or continue with" />
      <p
        v-if="props.providerDiscoveryLoading && !props.socialProviders.length"
        class="text-sm text-muted"
        role="status"
        aria-live="polite"
      >
        Loading social sign-in options…
      </p>
      <div v-if="props.providerDiscoveryError" class="space-y-2">
        <UAlert
          color="error"
          variant="subtle"
          role="alert"
          title="Unable to load social sign-in options"
          description="You can still sign in with your email and password."
        />
        <UButton
          type="button"
          color="neutral"
          variant="outline"
          :loading="props.providerDiscoveryLoading"
          :disabled="props.providerDiscoveryLoading"
          @click="emit('retryProviderDiscovery')"
        >
          Retry loading providers
        </UButton>
      </div>
      <UButton
        v-for="provider in props.socialProviders"
        :key="provider"
        type="button"
        block
        color="neutral"
        variant="outline"
        :loading="props.socialLoading"
        :disabled="props.loading || props.socialLoading"
        @click="emit('socialSignIn', provider)"
      >
        {{
          props.socialLoading
            ? "Connecting…"
            : `Continue with ${provider === "google" ? "Google" : "GitHub"}`
        }}
      </UButton>
      <UAlert
        v-if="props.socialError"
        color="error"
        variant="subtle"
        role="alert"
        :description="props.socialError"
      />
    </div>
  </UPageCard>
</template>
