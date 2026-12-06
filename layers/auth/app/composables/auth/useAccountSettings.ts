import type { SocialProvider } from "#shared/auth/types/auth";
import { getErrorMessage } from "#layers/auth/app/utils/error";

type LinkedAccount = {
  id: string;
  providerId: string;
  accountId: string;
};

type UserSession = {
  id: string;
  createdAt: string;
  expiresAt: string;
  userAgent: string | null;
  current: boolean;
};

type DeleteUserClient = {
  deleteUser: (input?: { password?: string }) => Promise<{
    error?: { message?: string } | null;
  }>;
};

export async function useAccountSettings() {
  const requestFetch = useAuthRequestFetch();
  const authClient = useAuthClient();
  const userSession = useUserSession();
  const [linkedAccounts, activeSessions, socialProviders] = await Promise.all([
    useAuthAsyncData(
      "account-settings-linked-accounts",
      async (requestFetch) => {
        const result = await requestFetch<{ accounts: LinkedAccount[] }>(
          "/api/account/accounts",
        );
        return result.accounts;
      },
    ),
    useAuthAsyncData("account-settings-sessions", async (requestFetch) => {
      const result = await requestFetch<{ sessions: UserSession[] }>(
        "/api/account/sessions",
      );
      return result.sessions;
    }),
    useAuthAsyncData("account-settings-social-providers", (requestFetch) =>
      requestFetch<SocialProvider[]>("/api/auth/social-providers"),
    ),
  ]);

  const accounts = computed<LinkedAccount[]>(
    () => linkedAccounts.data.value ?? [],
  );
  const sessions = computed<UserSession[]>(
    () => activeSessions.data.value ?? [],
  );
  const providers = computed<SocialProvider[]>(
    () => socialProviders.data.value ?? [],
  );
  const accountsLoading = linkedAccounts.pending;
  const sessionsLoading = activeSessions.pending;
  const providersLoading = socialProviders.pending;
  const accountsError = computed(
    () => linkedAccounts.error.value?.message ?? null,
  );
  const sessionsError = computed(
    () => activeSessions.error.value?.message ?? null,
  );
  const providersError = computed(
    () => socialProviders.error.value?.message ?? null,
  );
  const canDeleteAccount = computed(
    () =>
      linkedAccounts.data.value !== null &&
      linkedAccounts.data.value !== undefined &&
      !accountsLoading.value &&
      !accountsError.value,
  );
  const hasPassword = computed(() =>
    accounts.value.some((account) => account.providerId === "credential"),
  );

  const action = ref(false);
  const actionError = ref<string | null>(null);
  const successMessage = ref<string | null>(null);
  const deleting = ref(false);

  function clearActionError() {
    actionError.value = null;
  }

  async function linkAccount(provider: SocialProvider) {
    action.value = true;
    actionError.value = null;
    successMessage.value = null;
    try {
      if (!authClient) throw new Error("Authentication is not available.");
      const result = await authClient.linkSocial({
        provider,
        callbackURL: "/app/profile",
      });
      if (result.error) throw new Error(result.error.message);
      await linkedAccounts.refresh();
    } catch (error) {
      actionError.value = getErrorMessage(error);
    } finally {
      action.value = false;
    }
  }

  async function unlinkAccount(accountId: string) {
    action.value = true;
    actionError.value = null;
    successMessage.value = null;
    try {
      await requestFetch("/api/account/unlink", {
        method: "POST",
        body: { accountId },
      });
      successMessage.value = "Sign-in account unlinked.";
      await linkedAccounts.refresh();
    } catch (error) {
      actionError.value = getErrorMessage(error);
    } finally {
      action.value = false;
    }
  }

  async function revokeSession(sessionId: string) {
    action.value = true;
    actionError.value = null;
    successMessage.value = null;
    try {
      const result = await requestFetch<{ current: boolean }>(
        "/api/account/sessions/revoke",
        { method: "POST", body: { sessionId } },
      );
      if (result.current) {
        await userSession.signOut();
        await navigateTo("/login");
        return;
      }
      successMessage.value = "Session revoked.";
      await activeSessions.refresh();
    } catch (error) {
      actionError.value = getErrorMessage(error);
    } finally {
      action.value = false;
    }
  }

  async function revokeOtherSessions() {
    action.value = true;
    actionError.value = null;
    successMessage.value = null;
    try {
      await requestFetch("/api/account/sessions/revoke-others", {
        method: "POST",
        body: {},
      });
      successMessage.value = "Other sessions revoked.";
      await activeSessions.refresh();
    } catch (error) {
      actionError.value = getErrorMessage(error);
    } finally {
      action.value = false;
    }
  }

  async function deleteAccount(password?: string) {
    if (!canDeleteAccount.value) return;

    deleting.value = true;
    actionError.value = null;
    try {
      if (!authClient) throw new Error("Authentication is not available.");
      // deleteUser is supplied by Better Auth when user.deleteUser.enabled is
      // enabled in server configuration. Keep the dependency visible here so
      // the UI can be shipped independently of that deployment setting.
      const deleteUser = (authClient as typeof authClient & DeleteUserClient)
        .deleteUser;
      if (typeof deleteUser !== "function") {
        throw new Error("Account deletion is not enabled on this server.");
      }
      const result = password
        ? await deleteUser({ password })
        : await deleteUser();
      if (result.error) throw new Error(result.error.message);
      await userSession.fetchSession({ force: true });
      await navigateTo("/login");
    } catch (error) {
      actionError.value = getErrorMessage(error);
    } finally {
      deleting.value = false;
    }
  }

  return {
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
    refreshAccounts: linkedAccounts.refresh,
    refreshSessions: activeSessions.refresh,
    refreshProviders: socialProviders.refresh,
    clearActionError,
    linkAccount,
    unlinkAccount,
    revokeSession,
    revokeOtherSessions,
    deleteAccount,
  };
}
