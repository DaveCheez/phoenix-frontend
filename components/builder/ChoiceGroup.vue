<template>
  <fieldset :id="id" class="rounded-lg border border-white/10 bg-[#22252b] p-4">
    <legend class="float-left w-full text-lg font-semibold">{{ number ? `${number}. ${legend}` : legend }}</legend>
    <div class="mt-3 space-y-3">
      <div
        v-for="option in products"
        :key="option.id"
        class="flex items-start justify-between gap-3 rounded border border-white/10 p-3"
      >
        <div class="min-w-0">
          <p class="font-semibold">{{ option.name }}</p>
          <p class="text-sm text-[#f4efe6]/70">
            <template v-if="option.detail">{{ option.detail }}. </template>{{ option.priceLabel }}
          </p>
          <p v-if="option.note" class="mt-1 text-sm leading-relaxed text-[#f4efe6]/75">{{ option.note }}</p>
          <p v-if="blocked(option)" class="mt-1 text-sm text-amber-200">{{ option.restriction }}</p>
        </div>
        <button
          type="button"
          class="min-h-11 shrink-0 rounded border px-3 py-2 font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-400 disabled:cursor-not-allowed disabled:opacity-50"
          :class="isSelected(option) ? 'border-orange-500' : 'border-white/20'"
          :aria-pressed="isSelected(option)"
          :disabled="blocked(option) && !isSelected(option)"
          @click="press(option)"
        >
          {{ isSelected(option) ? "Remove" : "Add" }}
        </button>
      </div>
    </div>
  </fieldset>
</template>

<script setup>
import { computed } from "vue";

const props = defineProps({
  id: { type: String, default: undefined },
  number: { type: String, default: "" },
  legend: { type: String, required: true },
  options: { type: Array, required: true },
  selected: { type: String, required: true },
  slotName: { type: String, required: true },
});

const emit = defineEmits(["choose"]);

const products = computed(() => props.options.filter((option) => !option.none));

const emptyId = computed(() => props.options.find((option) => option.none)?.id || "");

function isSelected(option) {
  return props.selected === option.id;
}

function blocked(option) {
  return Boolean(option.blocked);
}

function press(option) {
  if (isSelected(option)) {
    emit("choose", props.slotName, emptyId.value);
    return;
  }
  if (blocked(option)) return;
  emit("choose", props.slotName, option.id);
}
</script>
