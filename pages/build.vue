<template>
  <div class="builder-page min-h-[calc(100vh-5rem)] bg-[#17191c] text-[#f4efe6]" :style="mobileSticky ? { '--builder-sticky-offset': `${previewHeight + 80}px` } : null">
    <div class="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6">
      <header class="mb-6">
        <h1 class="text-3xl font-semibold tracking-tight sm:text-4xl">Plan your build</h1>
        <p class="mt-2 max-w-xl text-sm leading-relaxed text-[#f4efe6]/75">Choose your van, then add parts. The drawings update with every choice. Review the build to confirm the price.</p>
      </header>

      <p v-if="pendingCatalogue" class="text-sm" role="status">Loading the builder catalogue.</p>
      <div v-else-if="catalogueError" class="mt-6 rounded border border-amber-200/40 bg-amber-200/10 px-4 py-3 text-sm" role="alert">
        <p>The builder catalogue is unavailable.</p>
        <button type="button" class="mt-3 min-h-11 rounded border border-white/20 px-4 py-2 font-semibold" @click="refreshCatalogue()">Try again</button>
      </div>
      <div v-else-if="!vehicle" class="mt-6 rounded border border-white/10 px-4 py-3 text-sm">No vehicles are available to build yet.</div>

      <div v-else class="builder-grid mt-6" :style="mobileSticky ? { paddingBottom: `${previewHeight}px` } : null">
        <div class="builder-left">
          <div
            ref="previewCard"
            class="builder-preview sticky top-20 z-30 rounded-lg border border-white/10 bg-[#14161a] p-2"
            :class="{ 'is-flow': !desktopSticky && !mobileSticky, 'is-mobile-sticky': mobileSticky }"
          >
            <div class="mb-2 flex gap-2 md:hidden" role="group" aria-label="Drawing viewpoint">
              <button type="button" class="min-h-11 flex-1 rounded border px-3 py-2 font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-400" :class="viewpoint === 'side' ? 'border-orange-500 bg-orange-500 text-[#1a120c]' : 'border-white/20'" :aria-pressed="viewpoint === 'side'" @click="viewpoint = 'side'">Side</button>
              <button type="button" class="min-h-11 flex-1 rounded border px-3 py-2 font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-400" :class="viewpoint === 'rear' ? 'border-orange-500 bg-orange-500 text-[#1a120c]' : 'border-white/20'" :aria-pressed="viewpoint === 'rear'" @click="viewpoint = 'rear'">Rear</button>
            </div>
            <div class="grid gap-2 md:grid-cols-[minmax(0,1.7fr)_minmax(7.5rem,0.82fr)] md:items-start">
              <figure :class="viewpoint === 'rear' ? 'max-md:hidden' : ''" class="flex h-36 flex-col sm:h-44 md:h-64">
                <div class="min-h-0 flex-1">
                  <VanSide :wheelbase="build.wheelbase || 'lwb'" :layers="layers" :label="sideLabel" />
                </div>
                <figcaption class="mt-1 text-[11px] text-[#f4efe6]/70">Side view</figcaption>
              </figure>
              <figure :class="viewpoint === 'side' ? 'max-md:hidden' : ''" class="flex h-36 flex-col sm:h-44 md:h-48">
                <div class="min-h-0 flex-1">
                  <VanRear :layers="layers" :label="rearLabel" />
                </div>
                <figcaption class="mt-1 text-[11px] leading-snug text-[#f4efe6]/70">
                  <span class="block">Left door - viewed from behind</span>
                  <span class="block">Right door - viewed from behind</span>
                </figcaption>
              </figure>
            </div>
            <p class="px-1 pt-2 text-[11px] leading-relaxed text-[#f4efe6]/70">Illustrative configuration - not to scale. This body is one supplied elevation and does not show the wheelbase difference. Far-side rear parts use a quieter outline.</p>
            <div class="mt-2 flex items-center justify-between gap-3 border-t border-white/10 px-1 pt-3 min-[1100px]:hidden">
              <p class="text-sm">{{ countLabel }}</p>
              <p class="text-right leading-tight" :class="quoteCurrent ? 'text-xl font-semibold' : 'text-base font-medium text-[#f4efe6]/80'" aria-live="polite">{{ totalLabel }}</p>
            </div>
          </div>

          <section
            ref="summaryCard"
            class="mt-4 hidden rounded-lg border border-white/10 bg-[#1c1f24] p-4 min-[1100px]:block"
            :class="summarySticky ? 'sticky z-20' : ''"
            :style="summarySticky ? { top: `${summaryTop}px` } : null"
            aria-labelledby="your-build-heading"
          >
            <div class="flex items-baseline justify-between gap-3">
              <h2 id="your-build-heading" class="text-lg font-semibold">Your build</h2>
              <p class="shrink-0 text-sm text-[#f4efe6]/70">{{ countLabel }}</p>
            </div>
            <ul class="mt-2">
              <li v-for="row in rows" :key="row.slug" class="flex items-start gap-3 border-b border-white/10 py-2 last:border-b-0">
                <span class="min-w-0 flex-1 break-words">{{ row.name }}</span>
                <span v-if="lineAmount(row.slug)" class="shrink-0 pt-0.5 text-sm tabular-nums">{{ lineAmount(row.slug) }}</span>
                <button type="button" class="min-h-11 shrink-0 rounded border border-white/20 px-2 py-1 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-400" :aria-label="`Remove ${row.name}`" @click="choose(row.area, '')">Remove</button>
              </li>
            </ul>
            <p v-if="!rows.length" class="mt-3 text-sm text-[#f4efe6]/70">No products selected.</p>
            <div class="mt-3 border-t border-white/15 pt-3">
              <div class="flex items-end justify-between gap-3">
                <p class="text-sm">Fitted total</p>
                <p class="text-right leading-tight" :class="quoteCurrent ? 'text-2xl font-semibold' : 'text-lg font-medium text-[#f4efe6]/80'" aria-live="polite">{{ totalLabel }}</p>
              </div>
              <p class="mt-2 text-xs leading-relaxed text-[#f4efe6]/70">{{ terms.included }}</p>
            </div>
          </section>

          <div class="mt-3 min-[1100px]:hidden">
            <button type="button" class="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#1c1f24] px-4 py-3 text-left font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-400" :aria-expanded="selectedOpen" aria-controls="builder-selected-products" @click="selectedOpen = !selectedOpen">
              <span>View selected products</span>
              <span class="shrink-0 text-sm font-medium text-[#f4efe6]/70">{{ countLabel }}</span>
            </button>
            <ul v-show="selectedOpen" id="builder-selected-products" class="mt-2 rounded-lg border border-white/10 bg-[#1c1f24] px-4">
              <li v-if="!rows.length" class="py-3 text-sm text-[#f4efe6]/70">No products selected.</li>
              <li v-for="row in rows" :key="`mobile-${row.slug}`" class="flex items-start gap-3 border-b border-white/10 py-2 last:border-b-0">
                <span class="min-w-0 flex-1 break-words">{{ row.name }}</span>
                <span v-if="lineAmount(row.slug)" class="shrink-0 pt-0.5 text-sm tabular-nums">{{ lineAmount(row.slug) }}</span>
                <button type="button" class="min-h-11 shrink-0 rounded border border-white/20 px-2 py-1 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-400" :aria-label="`Remove ${row.name}`" @click="choose(row.area, '')">Remove</button>
              </li>
            </ul>
          </div>
        </div>

        <div class="builder-config min-w-0 space-y-4">
        <form class="space-y-4" @submit.prevent>
          <div v-if="notices.length" class="rounded border border-amber-200/40 bg-amber-200/10 px-4 py-3 text-sm" aria-live="polite">
            <p v-for="(notice, index) in notices" :key="`${notice}-${index}`">{{ notice }}</p>
          </div>

          <section id="van" class="scroll-mt-[var(--builder-sticky-offset,6rem)] rounded-lg border border-white/10 bg-[#22252b] p-4" aria-labelledby="van-heading">
            <h2 id="van-heading" class="text-lg font-semibold">1. Van</h2>
            <label class="mt-3 block text-sm" for="builder-van">Vehicle</label>
            <select id="builder-van" class="mt-1 w-full rounded border border-white/20 bg-[#17191c] px-3 py-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-400" :value="build.vehicleSlug" @change="changeVehicle($event.target.value)">
              <option v-for="entry in catalogue.vehicles" :key="entry.slug" :value="entry.slug">
                {{ entry.name }} {{ entry.yearFrom }}–{{ entry.yearTo }}
              </option>
            </select>
            <div class="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Wheelbase">
              <label v-for="base in vehicle.wheelbases" :key="base.code" class="min-h-11 cursor-pointer rounded border px-4 py-2 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-orange-400" :class="build.wheelbase === base.code ? 'border-orange-500 bg-orange-500 text-[#1a120c]' : 'border-white/20'">
                <input class="sr-only" type="radio" name="wheelbase" :value="base.code" :checked="build.wheelbase === base.code" @change="changeWheelbase(base.code)" />
                {{ base.label }}
                <span v-if="build.wheelbase === base.code" class="sr-only">Selected</span>
              </label>
            </div>
            <div v-if="vehicle.roofVariants.length" class="mt-3">
              <label class="block text-sm" for="builder-roof">Roof height</label>
              <select id="builder-roof" class="mt-1 w-full rounded border border-white/20 bg-[#17191c] px-3 py-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-400" :value="build.roofVariant || ''" @change="changeRoof($event.target.value)">
                <option value="" disabled>Choose a roof height</option>
                <option v-for="roof in vehicle.roofVariants" :key="roof.slug" :value="roof.slug">{{ roof.label }}</option>
              </select>
            </div>
          </section>

          <section v-for="group in choiceSections" :key="group.id" class="rounded-lg border border-white/10 bg-[#22252b] p-4">
            <h2 class="text-lg font-semibold">{{ group.number }}. {{ group.title }}</h2>
            <p v-if="group.id === 'doors'" class="mt-2 text-sm leading-relaxed text-[#f4efe6]/75">Left and right use the catalogue mount, viewed from behind. They are not driver or passenger names.</p>
            <div class="mt-3 space-y-4">
              <div v-for="area in group.areas" :key="area">
                <ChoiceGroup
                  :legend="areaLabel(area)"
                  :options="choiceOptions(area)"
                  :selected="build.choices[area] || ''"
                  :slot-name="area"
                  @choose="choose"
                />
                <p v-if="configurationLine(vehicle, build, choiceFor(area))" class="mt-2 text-sm text-[#f4efe6]/75">{{ configurationLine(vehicle, build, choiceFor(area)) }}</p>
                <p v-for="problem in problemsFor(choiceFor(area))" :key="problem.key" class="mt-2 text-sm text-amber-200" role="alert">{{ problem.message }}</p>
                <div v-if="choosableGroups(choiceFor(area)).length" class="mt-3 space-y-3">
                  <fieldset v-for="optionGroup in choosableGroups(choiceFor(area))" :key="`${area}-${optionGroup.name}`" class="rounded border border-white/10 p-3">
                    <legend class="text-sm font-semibold">{{ optionGroup.name }}<span v-if="optionGroup.required">, required</span></legend>
                    <label v-for="option in optionGroup.options" :key="option.id" class="mt-2 flex min-h-11 items-center gap-2 text-sm">
                      <input type="radio" :name="`${area}-${optionGroup.name}`" :checked="optionSelected(choiceFor(area), option.id)" @change="chooseOption(choiceFor(area).slug, option.id)" />
                      <span>{{ option.name }}</span>
                      <span v-if="option.priceAdjustment !== '0.00'" class="text-[#f4efe6]/70">{{ formatMoney(option.priceAdjustment) }}</span>
                    </label>
                  </fieldset>
                </div>
              </div>
            </div>
          </section>

          <button type="button" class="min-h-11 rounded border border-white/20 px-5 py-3 font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-400" @click="askReset">
            Reset build
          </button>
        </form>

        <section id="review" class="scroll-mt-[var(--builder-sticky-offset,6rem)] space-y-4 rounded-lg border border-white/10 bg-[#22252b] p-4">
          <h2 class="text-lg font-semibold">5. Review</h2>
          <p v-if="vehicle">{{ vehicle.name }} · {{ wheelbaseLabel }}</p>
          <ul class="divide-y divide-white/10">
            <li v-for="row in displayRows" :key="row.key" class="py-3">
              <span class="block break-words font-semibold">{{ row.name }}</span>
              <span v-for="option in row.options" :key="`${row.key}-${option.group}-${option.name}`" class="block text-sm text-[#f4efe6]/70">{{ option.group }}: {{ option.name }}<template v-if="option.priceAdjustment && option.priceAdjustment !== '0.00'"> {{ formatMoney(option.priceAdjustment) }}</template></span>
              <span v-if="row.price" class="block text-sm">{{ row.price }}</span>
            </li>
          </ul>
          <p v-if="!rows.length" class="text-sm text-[#f4efe6]/75">Add at least one product, then review the build.</p>
          <p v-else-if="quoting" class="text-sm">Updating the price.</p>
          <p v-else-if="!quoteCurrent" class="text-sm">The price is not confirmed.</p>
          <p class="text-sm leading-relaxed text-[#f4efe6]/75">{{ terms.included }} {{ terms.leadTime }}</p>
          <p v-if="quoteError" class="text-sm text-amber-200" role="alert">{{ quoteError }}</p>
          <p v-if="basketMessage" class="text-sm text-amber-200" role="alert">{{ basketMessage }}</p>
          <p v-if="action.type === 'added'" class="text-sm font-semibold" role="status">Build added</p>
          <p v-if="action.type === 'retry'" class="text-sm leading-relaxed">The previous transfer was not confirmed. Retry sends that same reviewed build.</p>
          <CartSessionNotice :access="access" :pending="cartPending" :feedback="recoveryFeedback" @action="recoverFromNotice" />
          <div class="flex flex-wrap gap-3">
            <button type="button" class="min-h-11 rounded bg-orange-500 px-5 py-3 font-semibold text-[#1a120c] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-200 disabled:cursor-not-allowed disabled:opacity-50" :disabled="!canReview(catalogue, build) || quoting" @click="reviewBuild">
              {{ quoting ? "Reviewing…" : "Review build" }}
            </button>
            <button v-if="action.type === 'add' || action.type === 'retry'" type="button" class="min-h-11 rounded border border-white/20 px-5 py-3 font-semibold disabled:cursor-not-allowed disabled:opacity-50" :disabled="sending || cartPending" @click="addBuild">
              {{ action.type === "retry" ? "Retry the same basket transfer" : "Add build to basket" }}
            </button>
            <NuxtLink v-if="action.type === 'added'" to="/cart" class="inline-flex min-h-11 items-center rounded bg-orange-500 px-5 py-3 font-semibold text-[#1a120c]">View basket</NuxtLink>
          </div>
        </section>
        </div>
      </div>
    </div>

    <div v-if="confirming" class="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 p-4 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="reset-title">
      <div class="w-full max-w-md rounded-lg bg-[#22252b] p-5">
        <h2 id="reset-title" class="text-xl font-semibold">Reset this build?</h2>
        <p class="mt-2 text-sm leading-relaxed">This clears the build kept in this browser tab. The basket is not changed.</p>
        <div class="mt-4 flex flex-wrap gap-3">
          <button type="button" class="min-h-11 rounded border border-white/20 px-4 py-2" @click="confirming = false">Keep build</button>
          <button type="button" class="min-h-11 rounded bg-orange-500 px-4 py-2 font-semibold text-[#1a120c]" @click="confirmReset">Reset build</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import VanRear from "~/components/builder/VanRear.vue";
import VanSide from "~/components/builder/VanSide.vue";
import ChoiceGroup from "~/components/builder/ChoiceGroup.vue";
import CartSessionNotice from "~/components/CartSessionNotice.vue";
import { useBuildPlanner } from "~/composables/useBuildPlanner";
import { builderEnabled } from "~/utils/builderFlag";
import {
  areaLabel,
  areasFor,
  canReview,
  choiceBlocked,
  choiceBySlug,
  configurationLine,
  editableGroups,
  formatMoney,
  normaliseCatalogue,
  normaliseQuote,
  previewLabel,
  quoteRequest,
  requirementText,
  selectionFingerprint,
  summaryRows,
  viewLayers,
  visibleQuoteOptions,
} from "~/utils/buildCatalogue";
import { createIdempotencyKey, transferAction } from "~/utils/buildTransfer";
import { PURCHASE_TERMS } from "~/utils/purchaseTerms";
import { runProductRecovery } from "~/utils/productRecovery";

definePageMeta({ layout: "default" });

const config = useRuntimeConfig();
if (!builderEnabled(config.public.builderEnabled)) {
  throw createError({ statusCode: 404, statusMessage: "Page not found", fatal: true });
}

useHead({
  title: "Build planner",
  meta: [
    { name: "robots", content: "noindex, nofollow" },
    { name: "description", content: "Plan a Phoenix Vanz van build and review the server price before adding it to your basket." },
  ],
});

const terms = PURCHASE_TERMS;
const viewpoint = ref("side");
const selectedOpen = ref(false);
const confirming = ref(false);
const previewCard = ref(null);
const summaryCard = ref(null);
const desktopSticky = ref(true);
const summarySticky = ref(false);
const mobileSticky = ref(false);
const summaryTop = ref(96);
const previewHeight = ref(0);
const quoting = ref(false);
const sending = ref(false);
const quoteError = ref("");
const quoteProblems = ref([]);
const basketMessage = ref("");
const recoveryFeedback = ref("");
const confirmed = ref(null);
let quoteSerial = 0;

const {
  build,
  notices,
  transfer,
  useCatalogue,
  changeVehicle,
  changeWheelbase,
  changeRoof,
  choose,
  chooseOption,
  clearDraft,
  rememberPending,
  forgetPending,
  markAdded,
} = useBuildPlanner();

const { access, pending: cartPending, recoverBasket, addBuildToBasket } = useCart();

const { data, error, pending: pendingCatalogue, refresh: refreshCatalogue } = await useFetch("/api/builder/catalogue", {
  retry: 0,
  timeout: 15000,
});

const catalogue = computed(() => {
  const parsed = normaliseCatalogue(data.value);
  return parsed.ok ? parsed.catalogue : null;
});
const catalogueError = computed(() => Boolean(error.value) || (data.value && !catalogue.value));
const vehicle = computed(() => catalogue.value?.vehicles.find((entry) => entry.slug === build.vehicleSlug) || null);
const rows = computed(() => (catalogue.value ? summaryRows(catalogue.value, build) : []));
const layers = computed(() => (catalogue.value ? viewLayers(catalogue.value, build) : []));
const fingerprint = computed(() => (catalogue.value ? selectionFingerprint(catalogue.value, build) : ""));
const quoteCurrent = computed(() => Boolean(confirmed.value && confirmed.value.fingerprint === fingerprint.value));
const countLabel = computed(() => `${rows.value.length} ${rows.value.length === 1 ? "item" : "items"}`);
const totalLabel = computed(() => {
  if (quoting.value) return "Updating";
  if (quoteCurrent.value) return formatMoney(confirmed.value.fullTotal);
  return "Not confirmed";
});
const wheelbaseLabel = computed(() => vehicle.value?.wheelbases.find((entry) => entry.code === build.wheelbase)?.label || build.wheelbase);
const sideLabel = computed(() => previewLabel(catalogue.value, build, "Side"));
const rearLabel = computed(() => previewLabel(catalogue.value, build, "Rear"));
const action = computed(() => transferAction({
  pending: transfer.pending,
  addedTokens: transfer.addedTokens,
  token: quoteCurrent.value ? confirmed.value.token : "",
}));
const displayRows = computed(() => {
  if (quoteCurrent.value) {
    return confirmed.value.lines.map((line) => ({
      key: line.choiceSlug,
      name: line.name,
      options: visibleQuoteOptions(choiceBySlug(vehicle.value, line.choiceSlug), line.options),
      price: formatMoney(line.lineTotal),
    }));
  }
  return rows.value.map((row) => ({
    key: row.slug,
    name: row.name,
    options: visibleQuoteOptions(choiceBySlug(vehicle.value, row.slug), row.options),
    price: "",
  }));
});

const choiceSections = computed(() => {
  const available = new Set(areasFor(vehicle.value));
  const sections = [
    { id: "roof", number: "2", title: "Roof", areas: ["roof"] },
    { id: "doors", number: "3", title: "Rear doors", areas: ["left_rear_door", "right_rear_door"] },
    { id: "sides", number: "4", title: "Sides", areas: ["steps", "side_ladder"] },
  ];
  const known = new Set(sections.flatMap((section) => section.areas));
  const extra = [...available].filter((area) => !known.has(area));
  if (extra.length) sections.push({ id: "more", number: "4", title: "More", areas: extra });
  return sections
    .map((section) => ({ ...section, areas: section.areas.filter((area) => available.has(area)) }))
    .filter((section) => section.areas.length);
});

watch(catalogue, (value) => {
  if (value) useCatalogue(value);
}, { immediate: true });

let stickFrame = 0;
function scheduleStick() {
  if (typeof window === "undefined") return;
  cancelAnimationFrame(stickFrame);
  stickFrame = requestAnimationFrame(updateStick);
}

onMounted(() => {
  scheduleStick();
  window.addEventListener("resize", scheduleStick);
});

onBeforeUnmount(() => {
  cancelAnimationFrame(stickFrame);
  window.removeEventListener("resize", scheduleStick);
});

watch([rows, quoting, quoteCurrent, selectedOpen], () => scheduleStick());

watch(fingerprint, (next, previous) => {
  if (previous == null || next === previous) return;
  quoteSerial += 1;
  confirmed.value = null;
  quoteError.value = "";
  quoteProblems.value = [];
  basketMessage.value = "";
});

function lineAmount(slug) {
  if (!quoteCurrent.value) return "";
  const line = confirmed.value.lines.find((entry) => entry.choiceSlug === slug);
  return line ? formatMoney(line.lineTotal) : "";
}

function updateStick() {
  const preview = previewCard.value;
  if (!preview || typeof window === "undefined") return;
  const header = 80;
  const gap = 16;
  const viewport = window.innerHeight;
  const previewBox = preview.offsetHeight;
  previewHeight.value = previewBox;
  const summaryBox = summaryCard.value?.offsetHeight || 0;
  const wide = window.innerWidth >= 1100;
  if (wide) {
    const previewFits = previewBox + header + 32 < viewport;
    const bothFit = previewBox + summaryBox + header + gap + 32 < viewport;
    desktopSticky.value = previewFits;
    summarySticky.value = previewFits && bothFit;
    summaryTop.value = header + gap + previewBox;
    mobileSticky.value = false;
    return;
  }
  desktopSticky.value = false;
  summarySticky.value = false;
  const room = viewport - header - previewBox;
  mobileSticky.value = previewBox > 0 && previewBox < viewport * 0.46 && room >= 300;
}

function choiceFor(area) {
  return choiceBySlug(vehicle.value, build.choices[area]);
}

function choosableGroups(choice) {
  return editableGroups(choice);
}

function problemsFor(choice) {
  if (!choice) return [];
  return quoteProblems.value.filter((problem) => problem.choiceSlug === choice.slug);
}

function problemMessage(row) {
  const choice = choiceBySlug(vehicle.value, row?.choice_slug);
  const name = choice?.name || "This product";
  const group = typeof row?.group_name === "string" ? row.group_name : "";
  if (!group) return "";
  const reason = {
    missing: "is not configured for this van",
    inactive: "is unavailable",
    ambiguous: "has more than one configured option",
    invalid: "is not in its option group",
  }[row?.reason] || "could not be used";
  return `${name}: ${group} ${reason}.`;
}

function choiceOptions(area) {
  return (vehicle.value?.choices || [])
    .filter((choice) => choice.area === area)
    .map((choice) => {
      const blocked = choiceBlocked(catalogue.value, build, choice);
      return {
        id: choice.slug,
        name: choice.name,
        priceLabel: formatMoney(choice.basePrice),
        blocked: Boolean(blocked) && build.choices[area] !== choice.slug,
        restriction: blocked,
        note: requirementText(catalogue.value, choice),
      };
    });
}

function optionSelected(choice, optionId) {
  return (build.options[choice.slug] || []).includes(optionId);
}

async function reviewBuild() {
  const body = quoteRequest(catalogue.value, build);
  if (!body || quoting.value) return;
  const serial = ++quoteSerial;
  const sent = JSON.stringify(body);
  quoting.value = true;
  quoteError.value = "";
  quoteProblems.value = [];
  confirmed.value = null;
  try {
    const response = await $fetch("/api/builder/quote", { method: "POST", body, retry: 0 });
    if (serial !== quoteSerial || selectionFingerprint(catalogue.value, build) !== sent) return;
    const next = normaliseQuote(response, sent);
    confirmed.value = next;
    if (!next) quoteError.value = "The build could not be reviewed.";
  } catch (error) {
    if (serial !== quoteSerial) return;
    confirmed.value = null;
    const invalid = Array.isArray(error?.data?.invalid) ? error.data.invalid : [];
    quoteProblems.value = invalid.map((row, index) => ({
      key: `${row?.choice_slug || "build"}-${index}`,
      choiceSlug: typeof row?.choice_slug === "string" ? row.choice_slug : "",
      message: problemMessage(row),
    })).filter((row) => row.message);
    quoteError.value = error?.data?.error || "The build could not be reviewed.";
  } finally {
    if (serial === quoteSerial) quoting.value = false;
  }
}

async function addBuild() {
  if (sending.value || cartPending.value) return;
  const current = action.value;
  if (current.type !== "add" && current.type !== "retry") return;
  if (access.value !== "ready") {
    basketMessage.value = "Start a basket before adding this build. The basket is not changed from this page until you confirm.";
    return;
  }
  const body = current.type === "retry" ? current.body : { ...quoteRequest(catalogue.value, build), build_review_token: confirmed.value.token };
  const key = current.type === "retry" ? current.key : createIdempotencyKey();
  const token = current.type === "retry" ? current.token : confirmed.value.token;
  rememberPending({ key, body, token });
  sending.value = true;
  basketMessage.value = "";
  try {
    await addBuildToBasket(body, key);
    markAdded(token);
  } catch (error) {
    if (error?.cartOutcome === "preflight" || error?.cartOutcome === "session_required" || error?.cartOutcome === "missing_cart" || error?.cartOutcome === "access_unavailable") forgetPending();
    if (error?.cartCode === "BUILD_CHANGED") {
      forgetPending();
      confirmed.value = null;
    }
    if (error?.cartOutcome === "validation" && error?.cartCode !== "BUILD_CHANGED") forgetPending();
    basketMessage.value = error?.customerMessage || "The build was not added.";
  } finally {
    sending.value = false;
  }
}

async function recoverFromNotice() {
  await runProductRecovery({
    recover: () => recoverBasket(),
    feedback: recoveryFeedback,
  });
}

function askReset() {
  if (!rows.value.length) return;
  confirming.value = true;
}

function confirmReset() {
  clearDraft();
  confirmed.value = null;
  quoteError.value = "";
  quoteProblems.value = [];
  basketMessage.value = "";
  confirming.value = false;
}
</script>

<style>
.builder-grid {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.builder-left {
  display: contents;
}
.builder-page {
  --builder-sticky-offset: 6rem;
}
@media (max-width: 1099px) {
  .builder-page .builder-preview:not(.is-mobile-sticky) {
    position: static;
    top: auto;
  }
}
.builder-page .builder-preview.is-flow {
  position: static;
  top: auto;
}
@media (min-width: 1100px) {
  .builder-grid {
    display: grid;
    grid-template-columns: minmax(0, 11fr) minmax(0, 9fr);
    column-gap: 1.5rem;
    row-gap: 1rem;
    align-items: stretch;
  }
  .builder-left {
    display: block;
    grid-column: 1;
    grid-row: 1;
    min-width: 0;
  }
  .builder-config {
    grid-column: 2;
    grid-row: 1;
  }
}
@media (prefers-reduced-motion: reduce) {
  .builder-page *,
  .builder-page *::before,
  .builder-page *::after {
    animation: none !important;
    transition: none !important;
  }
}
</style>
