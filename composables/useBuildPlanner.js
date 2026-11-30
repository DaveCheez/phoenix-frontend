import { onMounted, reactive, ref } from "vue";
import {
  BUILD_STORAGE_KEY,
  applyRules,
  blankSelection,
  initialSelection,
  restoreSelection,
  selectChoice,
  serialiseSelection,
  setOption,
  setRoofVariant,
  setVehicle,
  setWheelbase,
} from "~/utils/buildCatalogue";

const build = reactive(blankSelection());
const notices = ref([]);
const transfer = reactive({ pending: null, addedTokens: [] });
let catalogue = null;
let ready = false;

function assign(state) {
  build.schema = state.schema;
  build.vehicleSlug = state.vehicleSlug;
  build.wheelbase = state.wheelbase;
  build.roofVariant = state.roofVariant;
  build.choices = { ...state.choices };
  build.options = Object.fromEntries(
    Object.entries(state.options || {}).map(([slug, ids]) => [slug, ids.slice()]),
  );
}

function persist() {
  if (!import.meta.client) return;
  try {
    window.sessionStorage.setItem(BUILD_STORAGE_KEY, serialiseSelection(build, transfer));
  } catch {
    // The open tab still keeps the draft in memory.
  }
}

function restore() {
  let saved = "";
  try {
    saved = window.sessionStorage.getItem(BUILD_STORAGE_KEY) || "";
  } catch {
    saved = "";
  }
  if (!saved) {
    assign(initialSelection(catalogue));
    notices.value = [];
    persist();
    return;
  }
  const restored = restoreSelection(saved, catalogue);
  assign(restored.state);
  notices.value = restored.notices;
  transfer.pending = restored.transfer.pending;
  transfer.addedTokens = restored.transfer.addedTokens.slice();
  persist();
}

function mutate(result) {
  assign(result.state);
  notices.value = result.notices;
  persist();
}

export function useBuildPlanner() {
  onMounted(() => {
    ready = true;
    if (catalogue) restore();
  });

  return {
    build,
    notices,
    transfer,
    useCatalogue(next) {
      if (!next) return;
      catalogue = next;
      if (!ready) {
        assign(initialSelection(next));
        return;
      }
      if (!build.vehicleSlug || !next.vehicles.some((vehicle) => vehicle.slug === build.vehicleSlug)) {
        restore();
        return;
      }
      mutate(applyRules(next, build));
    },
    changeVehicle: (vehicleSlug) => mutate(setVehicle(catalogue, build, vehicleSlug)),
    changeWheelbase: (wheelbase) => mutate(setWheelbase(catalogue, build, wheelbase)),
    changeRoof: (roofVariant) => mutate(setRoofVariant(catalogue, build, roofVariant)),
    choose: (area, slug) => mutate(selectChoice(catalogue, build, area, slug)),
    chooseOption: (choiceSlug, optionId) => mutate(setOption(catalogue, build, choiceSlug, optionId)),
    clearDraft() {
      const pending = transfer.pending;
      assign(initialSelection(catalogue));
      notices.value = [];
      transfer.addedTokens = [];
      transfer.pending = pending;
      persist();
    },
    rememberPending(pending) {
      transfer.pending = pending;
      persist();
    },
    forgetPending() {
      transfer.pending = null;
      persist();
    },
    markAdded(token) {
      transfer.pending = null;
      if (token && !transfer.addedTokens.includes(token)) transfer.addedTokens.push(token);
      persist();
    },
  };
}
