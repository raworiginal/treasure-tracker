<script setup lang="ts">
import { useAccountSettings } from "#layers/auth/app/composables/auth/useAccountSettings";

const {
  accounts,
  sessions,
  providers,
  accountsLoading,
  sessionsLoading,
  providersLoading,
  accountsError,
  sessionsError,
  providersError,
  canDeleteAccount,
  action,
  deleting,
  actionError,
  successMessage,
  hasPassword,
  refreshAccounts,
  refreshSessions,
  refreshProviders,
  clearActionError,
  linkAccount,
  unlinkAccount,
  revokeSession,
  revokeOtherSessions,
  deleteAccount,
} = await useAccountSettings();
const { user } = useUserSession();
</script>

<template>
  <AccountSettings
    :accounts="accounts"
    :sessions="sessions"
    :providers="providers"
    :accounts-loading="accountsLoading"
    :sessions-loading="sessionsLoading"
    :providers-loading="providersLoading"
    :accounts-error="accountsError"
    :sessions-error="sessionsError"
    :providers-error="providersError"
    :can-delete-account="canDeleteAccount"
    :user-email="user?.email ?? ''"
    :action-loading="action"
    :deleting="deleting"
    :action-error="actionError"
    :success-message="successMessage"
    :has-password="hasPassword"
    @refresh-accounts="refreshAccounts"
    @refresh-sessions="refreshSessions"
    @refresh-providers="refreshProviders"
    @clear-action-error="clearActionError"
    @link-account="linkAccount"
    @unlink-account="unlinkAccount"
    @revoke-session="revokeSession"
    @revoke-other-sessions="revokeOtherSessions"
    @delete-account="deleteAccount"
  />
</template>
