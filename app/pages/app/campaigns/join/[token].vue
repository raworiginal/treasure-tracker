<script setup lang="ts">
import { joinCampaignSchema } from "~~/shared/campaigns/schemas/campaign";

definePageMeta({ key: (route) => route.path });

const invitation = joinCampaignSchema.safeParse({
  token: useRoute().params.token,
});
const joining = ref(false);
const joinError = ref(invitation.success ? "" : "This join link is invalid.");

async function joinCampaign() {
  if (joining.value || !invitation.success) return;
  joining.value = true;
  joinError.value = "";

  try {
    const campaign = await $fetch("/api/campaigns/join", {
      method: "POST",
      body: invitation.data,
    });
    await navigateTo(`/app/campaigns/${campaign.id}`, { replace: true });
  } catch {
    joinError.value =
      "Could not join this campaign. Check the link with your DM.";
  } finally {
    joining.value = false;
  }
}
</script>

<template>
  <UContainer class="py-10 sm:py-14">
    <UCard class="mx-auto max-w-lg">
      <div class="space-y-4">
        <h1 class="text-2xl font-semibold text-highlighted">
          Campaign invitation
        </h1>
        <p class="text-muted">
          Join the campaign with your signed-in account. If you’re already a
          member, this will open the campaign with your existing role.
        </p>
        <p v-if="joinError" role="alert" class="text-sm text-error">
          {{ joinError }}
        </p>
        <div class="flex flex-wrap gap-2">
          <UButton
            v-if="invitation.success"
            type="button"
            :loading="joining"
            @click="joinCampaign"
          >
            Join campaign
          </UButton>
          <UButton to="/app/campaigns" color="neutral" variant="outline">
            Back to campaigns
          </UButton>
        </div>
      </div>
    </UCard>
  </UContainer>
</template>
