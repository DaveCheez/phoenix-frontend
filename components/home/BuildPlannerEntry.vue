<script setup>
import { computed } from "vue";
import sideReference from "~/assets/builder/sprinter-side-reference.png";
import rearReference from "~/assets/builder/sprinter-rear-reference.png";
import { builderEnabled } from "~/utils/builderFlag";

const available = computed(() => builderEnabled(useRuntimeConfig().public.builderEnabled));
</script>

<template>
  <section v-if="available" class="bg-black px-6 py-16 text-[#f4efe6]" aria-labelledby="plan-build-heading">
    <div class="container mx-auto grid max-w-6xl items-center gap-8 rounded-lg border border-white/10 bg-[#17191c] p-6 md:grid-cols-2 md:p-10">
      <div class="min-w-0">
        <h2 id="plan-build-heading" class="text-3xl font-bold">Plan your van build</h2>
        <p class="mt-4 text-lg leading-relaxed">
          Explore roof racks, ladders and exterior accessories. See your setup take shape from the side and rear.
        </p>
        <NuxtLink
          to="/build"
          class="mt-8 inline-flex min-h-11 items-center gap-2 rounded-md bg-orange-500 px-6 py-3 font-semibold text-[#1a120c] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-200"
        >
          Plan your build
          <Icon name="heroicons:arrow-right" class="h-5 w-5" aria-hidden="true" />
        </NuxtLink>
      </div>
      <div class="min-w-0 rounded-md bg-[#14161a] px-4 py-6" aria-hidden="true">
        <div class="mx-auto grid w-full max-w-md grid-cols-[2.55fr_1.175fr] items-end gap-3">
          <img :src="sideReference" alt="" class="h-auto w-full" loading="lazy" decoding="async" />
          <img :src="rearReference" alt="" class="h-auto w-full" loading="lazy" decoding="async" />
        </div>
      </div>
    </div>
  </section>
</template>
