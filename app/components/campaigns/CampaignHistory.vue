<script setup lang="ts">
import { formatCopper } from "~~/shared/campaigns/coins";
import type { LedgerEntry, LedgerParty } from "~~/shared/campaigns/ledger";

defineProps<{ entries: LedgerEntry[] | undefined; failed: boolean }>();
const emit = defineEmits<{ retry: [] }>();

const timeFormat = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

function partyName(party: LedgerParty) {
  if (party.kind === "purse") return "Party purse";
  if (party.kind === "sharedInventory") return "Shared inventory";
  return party.name;
}
</script>

<template>
  <section class="space-y-3" aria-labelledby="history-heading">
    <h2 id="history-heading" class="text-xl font-semibold">Campaign history</h2>
    <div v-if="failed" class="space-y-2">
      <p role="alert" class="text-sm text-error">
        Could not load campaign history.
      </p>
      <UButton type="button" variant="outline" @click="emit('retry')">
        Retry history
      </UButton>
    </div>
    <p v-else-if="entries && !entries.length" class="text-sm text-muted">
      No completed activity yet.
    </p>
    <ol
      v-else-if="entries"
      class="divide-y divide-default rounded-md border border-default"
    >
      <li v-for="entry in entries" :key="entry.id" class="space-y-2 px-4 py-3">
        <time :datetime="entry.completedAt" class="text-sm text-muted">
          {{ timeFormat.format(new Date(entry.completedAt)) }} UTC
        </time>
        <dl class="grid grid-cols-2 gap-2 break-words text-sm sm:grid-cols-4">
          <div>
            <dt class="font-medium">From</dt>
            <dd>{{ partyName(entry.from) }}</dd>
          </div>
          <div>
            <dt class="font-medium">To</dt>
            <dd>{{ partyName(entry.to) }}</dd>
          </div>
          <div>
            <dt class="font-medium">
              {{ entry.movement.kind === "coins" ? "Amount" : "Items" }}
            </dt>
            <dd v-if="entry.movement.kind === 'coins'">
              {{ formatCopper(entry.movement.amountCopper) }}
            </dd>
            <dd v-else>
              <ul>
                <li v-for="item in entry.movement.items" :key="item.itemId">
                  {{ item.quantity }} × {{ item.name }}
                </li>
              </ul>
            </dd>
          </div>
          <div>
            <dt class="font-medium">For</dt>
            <dd>{{ entry.reason || "—" }}</dd>
          </div>
        </dl>
      </li>
    </ol>
  </section>
</template>
