<script setup lang="ts">
import type { FormSubmitEvent } from "@nuxt/ui";
import { createShopSchema } from "~~/shared/shops/schemas/shop";
import type { CreateShopInput, ShopCatalog } from "~~/shared/shops/types";

definePageMeta({ key: (route) => route.path });

const campaignId = useRoute().params.id;
if (typeof campaignId !== "string") {
  throw createError({ statusCode: 404, fatal: true });
}
const shopsApi = `/api/campaigns/${campaignId}/shops`;
const {
  data: catalog,
  error,
  refresh,
  status,
} = await useFetch<ShopCatalog>(shopsApi);
if (error.value) {
  throw createError({ statusCode: error.value.statusCode, fatal: true });
}

const form = reactive({ name: "" });
const creating = ref(false);
const creationError = ref("");

async function createShop(event: FormSubmitEvent<CreateShopInput>) {
  if (creating.value) return;
  creating.value = true;
  creationError.value = "";

  try {
    await $fetch(shopsApi, { method: "POST", body: event.data });
    form.name = "";
    await refresh();
  } catch {
    creationError.value = "Could not create the shop. Please try again.";
  } finally {
    creating.value = false;
  }
}
</script>

<template>
  <UContainer class="py-10 sm:py-14">
    <div class="mx-auto max-w-3xl space-y-6">
      <header class="space-y-2">
        <NuxtLink
          :to="`/app/campaigns/${campaignId}`"
          class="text-sm font-medium text-primary"
        >
          Back to campaign
        </NuxtLink>
        <h1 class="text-3xl font-semibold text-highlighted">Shops</h1>
        <p v-if="catalog" class="break-words text-muted">
          {{ catalog.campaignName }}
        </p>
      </header>

      <p v-if="error" role="alert" class="text-sm text-error">
        Could not load the latest catalog. Refresh stock to try again.
      </p>
      <UButton
        type="button"
        color="neutral"
        variant="outline"
        :loading="status === 'pending'"
        @click="refresh()"
      >
        Refresh stock
      </UButton>

      <UCard v-if="catalog?.canManage">
        <UForm
          :schema="createShopSchema"
          :state="form"
          class="space-y-3"
          @submit="createShop"
        >
          <UFormField label="Shop name" name="name" required>
            <UInput v-model="form.name" maxlength="120" class="w-full" />
          </UFormField>
          <p v-if="creationError" role="alert" class="text-sm text-error">
            {{ creationError }}
          </p>
          <UButton type="submit" :loading="creating">Create shop</UButton>
        </UForm>
      </UCard>

      <p v-if="catalog && !catalog.shops.length" class="text-sm text-muted">
        No shops yet.
      </p>
      <CampaignShopCard
        v-for="shop in catalog?.shops"
        :key="shop.id"
        :shop="shop"
        :can-manage="catalog?.canManage ?? false"
        :listings-api="`${shopsApi}/${shop.id}/listings`"
        @saved="refresh()"
      />
    </div>
  </UContainer>
</template>
