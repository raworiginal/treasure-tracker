<script setup lang="ts">
import type { SocialProvider } from "#shared/auth/types/auth";
import { getSafeLocalRedirect } from "#shared/auth/redirect";
import { useRegister } from "#layers/auth/app/composables/auth/useRegister";
import { useSocialLogin } from "#layers/auth/app/composables/auth/useSocialLogin";

const { loading, error, submit } = useRegister();
const route = useRoute();
const authMode = useRuntimeConfig().public.authMode;
const callbackURL = computed(() => getSafeLocalRedirect(route.query.redirect));
const {
  data: socialProviders,
  status: providerDiscoveryStatus,
  refresh: retryProviderDiscovery,
} = await useFetch<SocialProvider[]>("/api/auth/social-providers", {
  default: () => [],
});
const { loading: socialLoading, error: socialError, signIn } = useSocialLogin();

function handleSocialSignIn(provider: SocialProvider) {
  return signIn(provider, callbackURL.value);
}
</script>

<template>
  <RegisterForm
    :auth-mode="authMode"
    :loading="loading"
    :error="error"
    :social-providers="socialProviders"
    :provider-discovery-loading="providerDiscoveryStatus === 'pending'"
    :provider-discovery-error="providerDiscoveryStatus === 'error'"
    :social-loading="socialLoading"
    :social-error="socialError"
    @submit="submit"
    @social-sign-in="handleSocialSignIn"
    @retry-provider-discovery="retryProviderDiscovery"
  />
</template>
