<script setup lang="ts">
import type { FormSubmitEvent } from "@nuxt/ui";
import type { z } from "zod";
import { createCampaignSchema } from "~~/shared/campaigns/schemas/campaign";
import { campaignRoleLabels } from "~/utils/campaign-role";

const { data: campaigns, error: listError } = await useFetch("/api/campaigns");
const form = reactive({ name: "" });
const creating = ref(false);
const createErrorMessage = ref("");

async function createCampaign(
  event: FormSubmitEvent<z.output<typeof createCampaignSchema>>,
) {
  if (creating.value) return;
  creating.value = true;
  createErrorMessage.value = "";

  try {
    const campaign = await $fetch("/api/campaigns", {
      method: "POST",
      body: event.data,
    });
    await navigateTo(`/app/campaigns/${campaign.id}`);
  } catch {
    createErrorMessage.value =
      "Could not create the campaign. Please try again.";
  } finally {
    creating.value = false;
  }
}
</script>

<template>
  <UContainer class="py-10 sm:py-14">
    <div class="mx-auto max-w-3xl space-y-8">
      <header class="space-y-2">
        <NuxtLink to="/app" class="text-sm font-medium text-primary">
          Back to your account
        </NuxtLink>
        <h1 class="text-3xl font-semibold text-highlighted">Campaigns</h1>
      </header>

      <UCard>
        <UForm
          :schema="createCampaignSchema"
          :state="form"
          class="space-y-4"
          @submit="createCampaign"
        >
          <h2 class="text-lg font-semibold">Create a campaign</h2>
          <UFormField label="Campaign name" name="name" required>
            <UInput v-model="form.name" maxlength="120" class="w-full" />
          </UFormField>
          <p v-if="createErrorMessage" role="alert" class="text-sm text-error">
            {{ createErrorMessage }}
          </p>
          <UButton type="submit" :loading="creating">Create campaign</UButton>
        </UForm>
      </UCard>

      <section class="space-y-4" aria-labelledby="campaigns-heading">
        <h2 id="campaigns-heading" class="text-xl font-semibold">
          Your campaigns
        </h2>
        <p v-if="listError" role="alert" class="text-sm text-error">
          Could not load your campaigns. Please refresh the page.
        </p>
        <p v-else-if="!campaigns?.length" class="text-muted">
          You haven’t joined any campaigns yet. Create one or open a join link
          from your DM.
        </p>
        <ul v-else class="grid gap-4 sm:grid-cols-2">
          <li v-for="campaign in campaigns" :key="campaign.id" class="min-w-0">
            <UPageCard
              :title="campaign.name"
              :description="campaignRoleLabels[campaign.role]"
              :to="`/app/campaigns/${campaign.id}`"
              class="h-full break-words"
            />
          </li>
        </ul>
      </section>
    </div>
  </UContainer>
</template>
