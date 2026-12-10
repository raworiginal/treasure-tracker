<script setup lang="ts">
import type { HoldingItem } from "~~/shared/campaigns/holdings";

defineProps<{ items: HoldingItem[] }>();
</script>

<template>
  <ul v-if="items.length" class="divide-y divide-default">
    <li v-for="item in items" :key="item.id" class="break-words py-2">
      <p class="font-medium">{{ item.name }}</p>
      <p v-if="item.description" class="whitespace-pre-line text-sm text-muted">
        {{ item.description }}
      </p>
    </li>
  </ul>
  <p v-else class="text-sm text-muted">Inventory is empty.</p>
</template>
