<script setup lang="ts">
import { formatCopper } from "~~/shared/campaigns/coins";
import type { CampaignShop, ShopListing } from "~~/shared/shops/types";

defineProps<{
  shop: CampaignShop;
  canManage: boolean;
  listingsApi: string;
}>();
const emit = defineEmits<{ saved: [] }>();
const editor = ref<{ listing?: ShopListing } | null>(null);

function listingSaved() {
  editor.value = null;
  emit("saved");
}
</script>

<template>
  <UCard>
    <section class="space-y-4" :aria-labelledby="`shop-heading-${shop.id}`">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2
          :id="`shop-heading-${shop.id}`"
          class="min-w-0 break-words text-lg font-semibold"
        >
          {{ shop.name }}
        </h2>
        <UButton
          v-if="canManage && !editor"
          type="button"
          color="neutral"
          variant="outline"
          @click="editor = {}"
        >
          Add listing
        </UButton>
      </div>

      <ShopListingEditor
        v-if="canManage && editor && !editor.listing"
        :listings-api="listingsApi"
        @saved="listingSaved"
        @cancel="editor = null"
      />

      <p v-if="!shop.listings.length" class="text-sm text-muted">
        No listings yet.
      </p>
      <ul v-else class="divide-y divide-default">
        <li
          v-for="listing in shop.listings"
          :key="listing.id"
          class="space-y-2 py-4"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="min-w-0 break-words font-semibold">
              {{ listing.name }}
            </h3>
            <UButton
              v-if="canManage && !editor"
              type="button"
              color="neutral"
              variant="outline"
              :aria-label="`Edit listing: ${listing.name}`"
              @click="editor = { listing }"
            >
              Edit listing
            </UButton>
          </div>
          <p
            v-if="listing.description"
            class="whitespace-pre-wrap break-words text-sm text-muted"
          >
            {{ listing.description }}
          </p>
          <p class="text-sm">
            List price: {{ formatCopper(listing.priceCopper) }}
          </p>
          <div class="flex flex-wrap items-center gap-2 text-sm">
            <span>Current stock: {{ listing.stock }}</span>
            <UBadge v-if="listing.stock === 0" color="warning" variant="subtle">
              Sold out
            </UBadge>
          </div>
          <ShopListingEditor
            v-if="canManage && editor?.listing?.id === listing.id"
            :listings-api="listingsApi"
            :listing="listing"
            @saved="listingSaved"
            @cancel="editor = null"
          />
        </li>
      </ul>
    </section>
  </UCard>
</template>
