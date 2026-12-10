<script setup lang="ts">
import { toCopper } from "~~/shared/campaigns/coins";
import type { CampaignHoldings } from "~~/shared/campaigns/holdings";
import type { CoinMovement } from "~~/shared/campaigns/ledger";
import { coinMovementSchema } from "~~/shared/campaigns/schemas/coin-movement";
import type { CampaignRole } from "~~/shared/campaigns/types";

const props = defineProps<{
  campaignId: string;
  role: CampaignRole;
  characters: CampaignHoldings["characters"];
}>();
const emit = defineEmits<{ completed: [] }>();

const denominations = ["pp", "gp", "sp", "cp"] as const;
const ownCharacter = computed(() =>
  props.characters.find(({ isOwn }) => isOwn),
);
type Action = CoinMovement["kind"];
const actions = computed(() => {
  const choices: { value: Action; label: string }[] = [];
  if (ownCharacter.value)
    choices.push({ value: "send", label: "Send your coins" });
  if (props.role !== "player" && props.characters.length) {
    choices.push({ value: "distribute", label: "Distribute party coins" });
  }
  if (props.role === "dm") {
    choices.push(
      { value: "startingFunds", label: "Record starting funds" },
      { value: "npcPayment", label: "Record an NPC payment" },
    );
  }
  return choices;
});

const selectedAction = ref<Action>();
const action = computed(
  () =>
    actions.value.find(({ value }) => value === selectedAction.value)?.value ??
    actions.value[0]?.value,
);
const target = ref("");
const recipients = computed(() =>
  props.characters.filter(({ isOwn }) => action.value !== "send" || !isOwn),
);
const allowsPurse = computed(() => action.value !== "distribute");
const source = computed(() => {
  switch (action.value) {
    case "send":
      return ownCharacter.value?.name;
    case "distribute":
      return "Party purse";
    case "startingFunds":
      return "Starting funds";
  }
});

const sending = ref(false);
const message = ref("");
const error = ref("");

function changeAction(event: Event) {
  selectedAction.value = (event.target as HTMLSelectElement).value as Action;
  target.value = "";
  message.value = "";
  error.value = "";
}

async function submit(event: SubmitEvent) {
  if (sending.value) return;
  const form = event.target as HTMLFormElement;
  const fields = new FormData(form);
  message.value = "";
  error.value = "";
  let amountCopper: number;
  try {
    const [pp, gp, sp, cp] = denominations.map((coin) =>
      Number(fields.get(coin)),
    );
    amountCopper = toCopper({ pp, gp, sp, cp });
  } catch {
    error.value = "Enter whole coin counts within the supported copper range.";
    return;
  }
  if (amountCopper === 0) {
    error.value = "Enter at least one coin.";
    return;
  }

  const input = coinMovementSchema.safeParse({
    kind: action.value,
    to:
      target.value === "purse"
        ? { kind: "purse" }
        : { kind: "character", characterId: target.value },
    amountCopper,
    reason: fields.get("reason"),
    ...(action.value === "npcPayment" && {
      sourceName: fields.get("sourceName"),
    }),
  });
  if (!input.success) {
    error.value =
      "Choose a destination and identify the NPC if recording a payment.";
    return;
  }

  sending.value = true;
  try {
    await $fetch(`/api/campaigns/${props.campaignId}/coin-movements`, {
      method: "POST",
      body: input.data,
    });
    form.reset();
    target.value = "";
    message.value = "Coins recorded.";
    emit("completed");
  } catch (failure) {
    const status = (failure as { statusCode?: number }).statusCode;
    error.value =
      status === 409
        ? ((failure as { statusMessage?: string }).statusMessage ??
          "Could not move coins.")
        : "Could not move coins. Check your choices and try again.";
  } finally {
    sending.value = false;
  }
}
</script>

<template>
  <UCard v-if="action">
    <h3 class="mb-3 text-lg font-semibold">Move coins</h3>
    <form :key="action" @submit.prevent="submit">
      <fieldset :disabled="sending" class="space-y-3">
        <div class="grid gap-3 sm:grid-cols-2">
          <label class="flex flex-col gap-1 text-sm font-medium">
            Action
            <select
              :value="action"
              class="rounded-md border border-default bg-default px-2 py-1.5"
              @change="changeAction"
            >
              <option
                v-for="choice in actions"
                :key="choice.value"
                :value="choice.value"
                :selected="choice.value === action"
              >
                {{ choice.label }}
              </option>
            </select>
          </label>
          <label
            v-if="action === 'npcPayment'"
            class="flex flex-col gap-1 text-sm font-medium"
          >
            From (NPC name)
            <input
              name="sourceName"
              maxlength="120"
              required
              class="rounded-md border border-default bg-default px-2 py-1.5"
            />
          </label>
          <p v-else class="flex flex-col gap-1 text-sm">
            <span class="font-medium">From</span>
            <span class="break-words">{{ source }}</span>
          </p>
        </div>
        <label class="flex flex-col gap-1 text-sm font-medium">
          To
          <select
            v-model="target"
            required
            class="rounded-md border border-default bg-default px-2 py-1.5"
          >
            <option disabled value="">Choose a destination</option>
            <option v-if="allowsPurse" value="purse">Party purse</option>
            <option
              v-for="character in recipients"
              :key="character.id"
              :value="character.id"
            >
              {{ character.name }}
            </option>
          </select>
        </label>
        <fieldset>
          <legend class="mb-1 text-sm font-medium">Amount</legend>
          <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <label
              v-for="coin in denominations"
              :key="coin"
              class="flex flex-col gap-1 text-sm"
            >
              {{ coin }}
              <input
                :name="coin"
                type="number"
                min="0"
                step="1"
                placeholder="0"
                class="min-w-0 rounded-md border border-default bg-default px-2 py-1.5"
              />
            </label>
          </div>
        </fieldset>
        <label class="flex flex-col gap-1 text-sm font-medium">
          For (optional)
          <input
            name="reason"
            maxlength="500"
            class="rounded-md border border-default bg-default px-2 py-1.5"
          />
        </label>
        <UButton type="submit" :loading="sending">Record coins</UButton>
      </fieldset>
    </form>
    <p v-if="error" role="alert" class="mt-2 text-sm text-error">{{ error }}</p>
    <p role="status" class="mt-2 text-sm text-muted">{{ message }}</p>
  </UCard>
</template>
