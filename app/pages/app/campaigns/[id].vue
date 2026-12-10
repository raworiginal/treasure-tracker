<script setup lang="ts">
import type { CampaignDetail } from "~~/shared/campaigns/types";
import { campaignRoleLabels } from "~/utils/campaign-role";

definePageMeta({ key: (route) => route.path });

const campaignId = useRoute().params.id;
if (typeof campaignId !== "string") {
  throw createError({ statusCode: 404, fatal: true });
}
const {
  data: campaign,
  error,
  refresh,
} = await useFetch<CampaignDetail>(`/api/campaigns/${campaignId}`);
if (error.value) {
  throw createError({ statusCode: error.value.statusCode, fatal: true });
}

const origin = useRequestURL().origin;
const joinLink = computed(() =>
  campaign.value?.invitePath
    ? new URL(campaign.value.invitePath, origin).href
    : "",
);
const clipboardMessage = ref("");
const assigningId = ref<string | null>(null);
const assignmentMessage = ref("");

async function copyJoinLink() {
  try {
    await navigator.clipboard.writeText(joinLink.value);
    clipboardMessage.value = "Join link copied.";
  } catch {
    clipboardMessage.value =
      "Could not copy automatically. Select and copy the link above.";
  }
}

async function assignTreasurer(userId: string) {
  if (assigningId.value) return;
  assigningId.value = userId;
  assignmentMessage.value = "";

  try {
    await $fetch(`/api/campaigns/${campaignId}/treasurer`, {
      method: "PUT",
      body: { userId },
    });
    await refresh();
    assignmentMessage.value = error.value
      ? "Treasurer updated. Refresh the page to see the change."
      : "Treasurer updated.";
  } catch {
    assignmentMessage.value =
      "Could not assign the treasurer. Please try again.";
  } finally {
    assigningId.value = null;
  }
}
</script>

<template>
  <UContainer class="py-10 sm:py-14">
    <div v-if="campaign" class="mx-auto max-w-3xl space-y-8">
      <header class="space-y-2">
        <NuxtLink to="/app/campaigns" class="text-sm font-medium text-primary">
          Back to campaigns
        </NuxtLink>
        <h1 class="break-words text-3xl font-semibold text-highlighted">
          {{ campaign.name }}
        </h1>
        <p class="text-muted">
          Your role: {{ campaignRoleLabels[campaign.role] }}
        </p>
        <NuxtLink
          :to="`/app/campaigns/shops/${campaign.id}`"
          class="text-sm font-medium text-primary"
        >
          Shops
        </NuxtLink>
      </header>

      <CampaignHoldings
        :campaign-id="campaign.id"
        :can-create-character="campaign.role !== 'dm'"
      />

      <UCard v-if="joinLink">
        <div class="space-y-4">
          <h2 class="text-lg font-semibold">Invite players</h2>
          <p class="text-sm text-muted">
            Anyone you share this link with can sign in and join as a player.
          </p>
          <UFormField label="Join link" name="joinLink">
            <UInput :model-value="joinLink" readonly class="w-full" />
          </UFormField>
          <UButton type="button" @click="copyJoinLink">Copy join link</UButton>
          <p role="status" class="text-sm text-muted">{{ clipboardMessage }}</p>
        </div>
      </UCard>

      <UCard>
        <section class="space-y-4" aria-labelledby="members-heading">
          <h2 id="members-heading" class="text-lg font-semibold">Members</h2>
          <p v-if="campaign.role === 'dm'" class="text-sm text-muted">
            Choose a player as treasurer. Assigning a new treasurer returns the
            previous treasurer to the player role.
          </p>
          <ul class="divide-y divide-default">
            <li
              v-for="member in campaign.members"
              :key="member.userId"
              class="flex flex-wrap items-center justify-between gap-2 py-3"
            >
              <span class="min-w-0 break-words">
                {{ member.name }}
                <UBadge color="neutral" variant="subtle">
                  {{ campaignRoleLabels[member.role] }}
                </UBadge>
              </span>
              <UButton
                v-if="campaign.role === 'dm' && member.role === 'player'"
                type="button"
                color="neutral"
                variant="outline"
                :aria-label="`Make ${member.name} treasurer`"
                :disabled="assigningId !== null"
                :loading="assigningId === member.userId"
                @click="assignTreasurer(member.userId)"
              >
                Make treasurer
              </UButton>
            </li>
          </ul>
        </section>
      </UCard>
    </div>
    <p role="status" class="mx-auto mt-4 max-w-3xl text-sm text-muted">
      {{ assignmentMessage }}
    </p>
  </UContainer>
</template>
