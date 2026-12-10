<script setup lang="ts">
import type { FormSubmitEvent } from "@nuxt/ui";
import { z } from "zod";
import { shopListingSchema } from "~~/shared/shops/schemas/shop";
import type { ShopListing, ShopListingInput } from "~~/shared/shops/types";

const props = defineProps<{ listingsApi: string; listing?: ShopListing }>();
const emit = defineEmits<{ saved: []; cancel: [] }>();

const wholeNumberText = z
  .string()
  .trim()
  .regex(/^\d+$/, "Enter a nonnegative whole number.")
  .transform(Number);
const editorSchema = shopListingSchema.extend({
  priceCopper: wholeNumberText.pipe(shopListingSchema.shape.priceCopper),
  stock: wholeNumberText.pipe(shopListingSchema.shape.stock),
});

const form = reactive({
  name: props.listing?.name ?? "",
  description: props.listing?.description ?? "",
  priceCopper: props.listing ? String(props.listing.priceCopper) : "",
  stock: props.listing ? String(props.listing.stock) : "",
});
const saving = ref(false);
const saveError = ref("");

async function saveListing(event: FormSubmitEvent<ShopListingInput>) {
  if (saving.value) return;
  saving.value = true;
  saveError.value = "";

  try {
    if (props.listing) {
      await $fetch(`${props.listingsApi}/${props.listing.id}`, {
        method: "PUT",
        body: event.data,
      });
    } else {
      await $fetch(props.listingsApi, { method: "POST", body: event.data });
    }
    emit("saved");
  } catch {
    saveError.value = "Could not save the listing. Please try again.";
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <UForm
    :schema="editorSchema"
    :state="form"
    class="space-y-3 rounded-lg border border-default p-4"
    @submit="saveListing"
  >
    <UFormField label="Item name" name="name" required>
      <UInput v-model="form.name" maxlength="120" class="w-full" />
    </UFormField>
    <UFormField label="Item description" name="description">
      <UTextarea v-model="form.description" maxlength="2000" class="w-full" />
    </UFormField>
    <div class="grid gap-3 sm:grid-cols-2">
      <UFormField label="List price (cp)" name="priceCopper" required>
        <UInput v-model="form.priceCopper" inputmode="numeric" class="w-full" />
      </UFormField>
      <UFormField label="Stock" name="stock" required>
        <UInput v-model="form.stock" inputmode="numeric" class="w-full" />
      </UFormField>
    </div>
    <p v-if="saveError" role="alert" class="text-sm text-error">
      {{ saveError }}
    </p>
    <div class="flex flex-wrap gap-2">
      <UButton type="submit" :loading="saving">
        {{ listing ? "Save changes" : "Create listing" }}
      </UButton>
      <UButton
        type="button"
        color="neutral"
        variant="outline"
        :disabled="saving"
        @click="emit('cancel')"
      >
        Cancel
      </UButton>
    </div>
  </UForm>
</template>
