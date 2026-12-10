<script setup lang="ts">
import type { FormSubmitEvent } from "@nuxt/ui";
import type { z } from "zod";
import { formatGoldBalance } from "~~/shared/campaigns/coins";
import type { CampaignHoldings } from "~~/shared/campaigns/holdings";
import type { LedgerEntry } from "~~/shared/campaigns/ledger";
import { createCharacterSchema } from "~~/shared/campaigns/schemas/campaign";
import type { CampaignRole } from "~~/shared/campaigns/types";

const props = defineProps<{
  campaignId: string;
  role: CampaignRole;
}>();

const campaignApi = `/api/campaigns/${props.campaignId}`;
const [
  { data: holdings, error, refresh },
  { data: entries, error: historyError, refresh: refreshHistory },
] = await Promise.all([
  useFetch<CampaignHoldings>(`${campaignApi}/holdings`),
  useFetch<LedgerEntry[]>(`${campaignApi}/ledger`),
]);

async function refreshAfterMovement() {
  await Promise.all([refresh(), refreshHistory()]);
}

const form = reactive({ name: "" });
const creating = ref(false);
const creationError = ref("");
const hasOwnCharacter = computed(() =>
  holdings.value?.characters.some((character) => character.isOwn),
);

async function createCharacter(
  event: FormSubmitEvent<z.output<typeof createCharacterSchema>>,
) {
  if (creating.value) return;
  creating.value = true;
  creationError.value = "";

  try {
    await $fetch(`${campaignApi}/characters`, {
      method: "POST",
      body: event.data,
    });
    await refresh();
  } catch {
    // Another tab may have created the character already.
    await refresh();
    if (!hasOwnCharacter.value) {
      creationError.value =
        "Could not create your character. Please try again.";
    }
  } finally {
    creating.value = false;
  }
}
</script>

<template>
  <section class="space-y-4" aria-labelledby="holdings-heading">
    <h2 id="holdings-heading" class="text-xl font-semibold">
      Campaign holdings
    </h2>
    <div v-if="error" class="space-y-2">
      <p role="alert" class="text-sm text-error">
        Could not load campaign holdings.
      </p>
      <UButton type="button" variant="outline" @click="refresh()"
        >Retry</UButton
      >
    </div>
    <template v-else-if="holdings">
      <div class="grid gap-4 sm:grid-cols-2">
        <UCard>
          <h3 class="font-semibold">Party purse</h3>
          <p class="mt-2 text-sm text-muted">
            {{ formatGoldBalance(holdings.purseCopper) }}
          </p>
        </UCard>
        <UCard>
          <h3 class="mb-2 font-semibold">Shared inventory</h3>
          <CampaignInventory :items="holdings.sharedInventory" />
        </UCard>
      </div>

      <section class="space-y-3" aria-labelledby="characters-heading">
        <h3 id="characters-heading" class="text-lg font-semibold">
          Characters
        </h3>
        <UCard v-if="role !== 'dm' && !hasOwnCharacter">
          <UForm
            :schema="createCharacterSchema"
            :state="form"
            class="space-y-3"
            @submit="createCharacter"
          >
            <UFormField label="Character name" name="name" required>
              <UInput v-model="form.name" maxlength="120" class="w-full" />
            </UFormField>
            <p v-if="creationError" role="alert" class="text-sm text-error">
              {{ creationError }}
            </p>
            <UButton type="submit" :loading="creating"
              >Create character</UButton
            >
          </UForm>
        </UCard>
        <p v-if="!holdings.characters.length" class="text-sm text-muted">
          No characters yet.
        </p>
        <ul v-else class="grid gap-4 sm:grid-cols-2">
          <li
            v-for="character in holdings.characters"
            :key="character.id"
            class="min-w-0"
          >
            <UCard class="h-full">
              <h4 class="break-words font-semibold">{{ character.name }}</h4>
              <p v-if="character.isOwn" class="text-sm text-muted">
                Your character
              </p>
              <p
                v-else-if="character.playerName"
                class="break-words text-sm text-muted"
              >
                Played by {{ character.playerName }}
              </p>
              <p v-else class="text-sm text-muted">No player assigned</p>
              <p class="mt-3 text-sm">
                Balance: {{ formatGoldBalance(character.balanceCopper) }}
              </p>
              <h5 class="mt-3 text-sm font-medium">Inventory</h5>
              <CampaignInventory :items="character.inventory" />
            </UCard>
          </li>
        </ul>
      </section>
      <CampaignCoinForm
        :campaign-id="campaignId"
        :role="role"
        :characters="holdings.characters"
        @completed="refreshAfterMovement"
      />
    </template>
  </section>
  <CampaignHistory
    :entries="entries"
    :failed="!!historyError"
    @retry="refreshHistory()"
  />
</template>
