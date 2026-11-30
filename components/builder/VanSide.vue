<template>
  <svg
    :viewBox="`0 0 ${frame.wide} ${frame.tall}`"
    preserveAspectRatio="xMidYMid meet"
    class="h-full w-full"
    role="img"
    :aria-label="label"
  >
    <title>{{ label }}</title>
    <desc>
      Temporary raster side elevation from the supplied Sprinter sheet. The same outline is shown for {{ wheelbase }}. It does not represent a measured wheelbase difference.
    </desc>
    <defs>
      <filter id="acc-glow-side" x="-8%" y="-12%" width="116%" height="124%">
        <feGaussianBlur in="SourceGraphic" stdDeviation="0.45" result="blur" />
        <feComponentTransfer in="blur" result="glow">
          <feFuncA type="linear" slope="0.35" />
        </feComponentTransfer>
        <feMerge>
          <feMergeNode in="glow" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
    <image :href="sideReference" :x="frame.x" :y="frame.y" :width="frame.w" :height="frame.h" :opacity="layers.length ? 0.78 : 1" />

    <g fill="none" stroke="#9a948c" stroke-width="1.15" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" opacity="0.62">
      <g v-if="has('rear-ladder', 'right')">
        <path :d="rails(p.farIn, p.farOut, p.doorTop, p.doorBot, 6)" />
        <path :d="`M${p.farIn} ${p.doorTop + 12} H${p.rear} M${p.farIn} ${p.doorBot - 12} H${p.rear}`" />
      </g>
    </g>

    <g fill="none" stroke="#f97316" stroke-width="1.15" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" filter="url(#acc-glow-side)">
      <g v-if="hasLayer('roof-retro')">
        <rect :x="p.retro0" :y="p.retroTop" :width="p.retro1 - p.retro0" :height="p.retroUnder - p.retroTop" rx="2" fill="#14161a" />
        <path :d="`M${p.retro0} ${p.retroUnder} L${p.retro0 + 5} ${p.roof} M${p.retro1} ${p.retroUnder} L${p.retro1 - 4} ${p.roof}`" />
        <path v-for="x in retroLegs" :key="`retro-leg-${x}`" :d="`M${x} ${p.retroUnder} L${x + 8} ${p.roof}`" />
      </g>
      <g v-if="hasLayer('roof-trail')">
        <path :d="trailTopPath" />
        <path :d="trailLowerPath" />
        <path :d="`M${p.trailNose} ${p.noseLand} L${p.trailNose - 5} ${p.noseFoot}`" />
        <path v-for="x in trailBars" :key="`trail-bar-${x}`" :d="`M${x} ${p.trailTop} V${p.trailUnder}`" />
        <path v-for="x in trailFeet" :key="`trail-foot-${x}`" :d="`M${x} ${p.trailUnder} V${p.roof}`" />
      </g>
      <g v-if="hasLayer('steps')">
        <rect :x="p.step0" :y="p.stepTop" :width="p.step1 - p.step0" :height="p.stepBot - p.stepTop" rx="1.2" fill="#14161a" />
        <path :d="`M${p.step0 + 2} ${p.stepTop + 2} H${p.step1 - 2}`" />
        <path v-for="x in stepMounts" :key="`step-${x}`" :d="`M${x} ${p.sill} V${p.stepTop}`" />
      </g>
      <g v-if="hasLayer('side-ladder')">
        <path :d="rails(p.sideIn, p.sideOut, rackUnder, p.stepTop, 8)" />
        <path :d="`M${p.sideIn + 2} ${rackUnder} v-3 M${p.sideOut - 2} ${rackUnder} v-3`" />
        <path :d="`M${p.sideIn} ${p.stepTop} V${p.stepBot - 1} M${p.sideOut} ${p.stepTop} V${p.stepBot - 1} M${p.sideIn - 1} ${p.stepBot - 1} H${p.sideOut + 1}`" />
      </g>
      <g v-if="has('rear-ladder', 'left')">
        <path :d="rails(p.nearIn, p.nearOut, p.doorTop, p.doorBot, 6)" />
        <path :d="`M${p.nearIn} ${p.doorTop + 12} H${p.rear} M${p.nearIn} ${p.doorBot - 12} H${p.rear}`" />
      </g>
      <g v-if="has('spare-wheel', 'left')">
        <rect :x="p.tyreX" :y="p.tyreY" :width="p.tyreW" :height="p.tyreH" :rx="p.tyreW / 2" fill="#14161a" />
        <path :d="`M${p.tyreX + 2.5} ${p.tyreY + 5} V${p.tyreY + p.tyreH - 5}`" />
        <path :d="`M${p.tyreX + p.tyreW} ${p.tyreY + 8} H${p.rear} M${p.tyreX + p.tyreW} ${p.tyreY + p.tyreH - 8} H${p.rear}`" />
      </g>
    </g>

    <g fill="none" stroke="#9a948c" stroke-width="1.15" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke">
      <g v-if="hasLayer('storage-box')">
        <rect :x="p.boxX" :y="p.boxY" :width="p.boxW" :height="p.boxH" rx="1.4" fill="#14161a" />
        <path :d="`M${p.boxX + p.boxW} ${p.boxY + 6} H${p.rear} M${p.boxX + p.boxW} ${p.boxY + p.boxH - 6} H${p.rear}`" />
        <path :d="`M${p.boxX + 5} ${p.boxY} V${p.boxY + p.boxH} M${p.boxX} ${p.boxY + 8} H${p.boxX + p.boxW}`" />
      </g>
      <g v-if="hasLayer('cargo-panel')">
        <rect :x="p.panelX" :y="p.panelY" :width="p.panelW" :height="p.panelH" rx="1" fill="#14161a" />
        <path :d="`M${p.panelX + p.panelW} ${p.panelY + 8} H${p.rear} M${p.panelX + p.panelW} ${p.panelY + p.panelH - 8} H${p.rear}`" />
        <path :d="`M${p.panelX} ${p.panelY + 12} h${p.panelW} M${p.panelX} ${p.panelY + 24} h${p.panelW} M${p.panelX} ${p.panelY + 36} h${p.panelW}`" />
      </g>
    </g>
  </svg>
</template>

<script setup>
import { computed } from "vue";
import sideReference from "~/assets/builder/sprinter-side-reference.png";

// Temporary raster body, not native vector artwork.
// Cropped from the upper-left of the Sprinter sheet supplied on 30 November 2026.
// The van faces right, so the rear is on the left. See assets/builder/REFERENCE.txt.
// frame is the fixed placement of that crop. sideAnchor is measured on the crop.
// Accessory coordinates are frame plus sideAnchor. The viewBox does not change with a selection.
// Rack outlines follow the owner photos: Trailblazer is the white van (faces left there),
// Retro is the black van (faces right). Both are drawn for this right-facing body.
// Profiles are illustrative, not measured product geometry. The awning is not part of the rack.

const props = defineProps({
  wheelbase: { type: String, required: true },
  layers: { type: Array, required: true },
  label: { type: String, required: true },
});

const frame = {
  x: 84,
  y: 36,
  w: 324,
  h: 127,
  wide: 420,
  tall: 171,
};

const sideAnchor = {
  rearX: 7,
  roofY: 0,
  rearArchFront: 90,
  frontArchRear: 236,
  stepClear: 6,
  sillY: 111,
  trailRear: 16,
  trailHoop: 32,
  trailLip: 198,
  trailNose: 222,
  retroRear: 34,
  retroNose: 184,
  sideLadderX: 117,
  sideLadderW: 12,
};

const p = computed(() => {
  const X = (value) => frame.x + value;
  const Y = (value) => frame.y + value;
  const rear = X(sideAnchor.rearX);
  const roof = Y(sideAnchor.roofY);
  return {
    rear,
    roof,
    sill: Y(sideAnchor.sillY),
    step0: X(sideAnchor.rearArchFront + sideAnchor.stepClear),
    step1: X(sideAnchor.frontArchRear - sideAnchor.stepClear),
    stepTop: Y(sideAnchor.sillY + 3),
    stepBot: Y(sideAnchor.sillY + 8),
    trailRear: X(sideAnchor.trailRear),
    trailHoop: X(sideAnchor.trailHoop),
    trailLip: X(sideAnchor.trailLip),
    trailNose: X(sideAnchor.trailNose),
    hoopTop: Y(-14),
    trailTop: Y(-10),
    trailUnder: Y(-4),
    noseTop: Y(-13),
    noseLand: Y(8),
    noseFoot: Y(4),
    retro0: X(sideAnchor.retroRear),
    retro1: X(sideAnchor.retroNose),
    retroTop: Y(-7),
    retroUnder: Y(-3),
    sideIn: X(sideAnchor.sideLadderX),
    sideOut: X(sideAnchor.sideLadderX + sideAnchor.sideLadderW),
    doorTop: Y(8),
    doorBot: Y(100),
    nearOut: rear - 8,
    nearIn: rear - 4,
    farOut: rear - 6,
    farIn: rear - 3,
    tyreX: rear - 14,
    tyreY: Y(53),
    tyreW: 10,
    tyreH: 34,
    boxX: rear - 16,
    boxY: Y(61),
    boxW: 14,
    boxH: 18,
    panelX: rear - 13,
    panelY: Y(30),
    panelW: 11,
    panelH: 50,
  };
});

const rackUnder = computed(() => {
  if (hasLayer("roof-trail")) return p.value.trailUnder;
  if (hasLayer("roof-retro")) return p.value.retroUnder;
  return p.value.roof;
});

const trailTopPath = computed(() => {
  const a = p.value;
  return `M${a.trailRear} ${a.roof} V${a.hoopTop + 2} Q${a.trailRear + 8} ${a.hoopTop} ${a.trailHoop} ${a.trailTop} H${a.trailLip} L${a.trailNose - 8} ${a.noseTop} L${a.trailNose} ${a.noseLand}`;
});

const trailLowerPath = computed(() => {
  const a = p.value;
  return `M${a.trailRear + 2} ${a.trailUnder} H${a.trailLip + 6} L${a.trailNose - 5} ${a.noseFoot}`;
});

const trailBars = computed(() => ticks(p.value.trailHoop + 10, p.value.trailLip - 8, 6));
const trailFeet = computed(() => ticks(p.value.trailRear + 22, p.value.trailLip - 12, 4));
const retroLegs = computed(() => ticks(p.value.retro0 + 18, p.value.retro1 - 26, 4));
const stepMounts = computed(() => ticks(p.value.step0 + 16, p.value.step1 - 16, 5));

function ticks(start, end, count) {
  const step = (end - start) / (count - 1);
  return Array.from({ length: count }, (_, index) => Math.round(start + step * index));
}

function rails(inner, outer, top, bottom, count) {
  const span = bottom - top;
  const rungs = Array.from({ length: count }, (_, index) => {
    const y = Math.round(top + (span * (index + 1)) / (count + 1));
    return `M${outer} ${y} H${inner}`;
  });
  return [`M${inner} ${top} V${bottom}`, `M${outer} ${top} V${bottom}`, ...rungs].join(" ");
}

function has(layer, mount) {
  return props.layers.some((entry) => entry.layer === layer && entry.mount === mount);
}

function hasLayer(layer) {
  return props.layers.some((entry) => entry.layer === layer);
}
</script>
