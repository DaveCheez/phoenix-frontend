<template>
  <svg
    viewBox="0 0 196 164"
    preserveAspectRatio="xMidYMid meet"
    class="h-full w-full"
    role="img"
    :aria-label="label"
  >
    <title>{{ label }}</title>
    <desc>Temporary raster rear elevation from the supplied Sprinter sheet. Left and right follow the sheet, viewed from behind.</desc>
    <defs>
      <filter id="acc-glow-rear" x="-8%" y="-12%" width="116%" height="124%">
        <feGaussianBlur in="SourceGraphic" stdDeviation="0.4" result="blur" />
        <feComponentTransfer in="blur" result="glow">
          <feFuncA type="linear" slope="0.35" />
        </feComponentTransfer>
        <feMerge>
          <feMergeNode in="glow" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
    <image :href="rearReference" x="26" y="32" width="148" height="126" :opacity="layers.length ? 0.78 : 1" />

    <g fill="none" stroke="#f97316" stroke-width="1.15" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" filter="url(#acc-glow-rear)">
      <g v-if="hasLayer('roof-retro')">
        <rect :x="p.rack0" :y="p.retroTop" :width="p.rack1 - p.rack0" :height="p.retroBot - p.retroTop" rx="1.6" fill="#14161a" />
        <path :d="`M${p.rack0 + 8} ${p.retroBot} L${p.roofEdge0 + 2} ${p.roof} M${p.rack1 - 8} ${p.retroBot} L${p.roofEdge1 - 2} ${p.roof}`" />
      </g>
      <g v-if="hasLayer('roof-trail')">
        <path :d="`M${p.rack0} ${p.trailTop} H${p.rack1} M${p.rack0} ${p.trailUnder} H${p.rack1}`" />
        <path :d="`M${p.rack0} ${p.trailTop} V${p.trailUnder} M${p.mid} ${p.trailTop} V${p.trailUnder} M${p.rack1} ${p.trailTop} V${p.trailUnder}`" />
        <path :d="`M${p.rack0 + 8} ${p.trailUnder} V${p.roof} M${p.rack1 - 8} ${p.trailUnder} V${p.roof}`" />
      </g>

      <g v-if="has('rear-ladder', 'left')">
        <path :d="leftLadderPath" />
      </g>
      <g v-if="has('spare-wheel', 'left')">
        <path :d="carrierFrame" />
        <circle :cx="p.spareX" :cy="p.spareY" :r="p.spareR" fill="#14161a" />
        <circle :cx="p.spareX" :cy="p.spareY" :r="p.spareR - 6" />
        <circle :cx="p.spareX" :cy="p.spareY" r="2.5" />
      </g>

      <g v-if="has('rear-ladder', 'right')">
        <path :d="rails(p.rightIn, p.rightOut, p.ladderTop, p.ladderBot, 6)" />
      </g>
      <g v-if="hasLayer('storage-box')">
        <rect :x="p.boxX" :y="p.boxY" :width="p.boxW" :height="p.boxH" rx="1.5" fill="#14161a" />
        <path :d="`M${p.boxX + 10} ${p.boxY} V${p.boxY + p.boxH} M${p.boxX} ${p.boxY + 12} H${p.boxX + p.boxW}`" />
      </g>
      <g v-if="hasLayer('cargo-panel')">
        <rect :x="p.panelX" :y="p.panelY" :width="p.panelW" :height="p.panelH" rx="1" fill="#14161a" />
        <path v-for="slot in 4" :key="`slot-${slot}`" :d="`M${p.panelX + 5} ${p.panelY + slot * 12} h${p.panelW - 10}`" />
      </g>

      <g v-if="hasLayer('steps')">
        <path :d="`M${p.stepOutL} ${p.stepY} H${p.bodyL} V${p.stepY + 5} H${p.stepOutL} Z`" fill="#14161a" />
        <path :d="`M${p.bodyL} ${p.sill} V${p.stepY}`" />
        <path :d="`M${p.bodyR} ${p.stepY} H${p.stepOutR} V${p.stepY + 5} H${p.bodyR} Z`" fill="#14161a" />
        <path :d="`M${p.bodyR} ${p.sill} V${p.stepY}`" />
      </g>
      <g v-if="hasLayer('side-ladder')">
        <path :d="sideLadderEdge" />
      </g>
    </g>
  </svg>
</template>

<script setup>
import { computed } from "vue";
import rearReference from "~/assets/builder/sprinter-rear-reference.png";

// Temporary raster body, not native vector artwork.
// Cropped from the lower-right of the Sprinter sheet supplied on 30 November 2026.
// rearAnchor is measured on that crop. Left and right are the fixture mounts viewed from behind.
// Coordinates are origin plus rearAnchor. The viewBox does not change with a selection.
// The drawing is not a mirrored copy of the side view.

const props = defineProps({
  layers: { type: Array, required: true },
  label: { type: String, required: true },
});

const origin = { x: 26, y: 32 };

const rearAnchor = {
  roofL: 35,
  roofR: 108,
  roofY: 1,
  shoulderL: 26,
  shoulderR: 118,
  rackInset: 4,
  split: 72,
  bodyL: 20,
  bodyR: 124,
  sill: 98,
  doorTop: 12,
  spareX: 44,
  spareY: 73,
  spareR: 18,
};

const p = {
  roof: origin.y + rearAnchor.roofY,
  roofEdge0: origin.x + rearAnchor.shoulderL,
  roofEdge1: origin.x + rearAnchor.shoulderR,
  rack0: origin.x + rearAnchor.shoulderL + rearAnchor.rackInset,
  rack1: origin.x + rearAnchor.shoulderR - rearAnchor.rackInset,
  mid: origin.x + rearAnchor.split,
  bodyL: origin.x + rearAnchor.bodyL,
  bodyR: origin.x + rearAnchor.bodyR,
  sill: origin.y + rearAnchor.sill,
  ladderTop: origin.y + 28,
  ladderBot: origin.y + 96,
  leftOut: origin.x + rearAnchor.bodyL + 2,
  leftIn: origin.x + rearAnchor.bodyL + 12,
  trailTop: origin.y + rearAnchor.roofY - 12,
  trailUnder: origin.y + rearAnchor.roofY - 4,
  retroTop: origin.y + rearAnchor.roofY - 6,
  retroBot: origin.y + rearAnchor.roofY - 2.5,
  doorTop: origin.y + rearAnchor.doorTop,
  spareX: origin.x + rearAnchor.spareX,
  spareY: origin.y + rearAnchor.spareY,
  spareR: rearAnchor.spareR,
  rightIn: origin.x + rearAnchor.bodyR - 12,
  rightOut: origin.x + rearAnchor.bodyR - 2,
  boxX: origin.x + 80,
  boxY: origin.y + 42,
  boxW: 40,
  boxH: 44,
  panelX: origin.x + 80,
  panelY: origin.y + 26,
  panelW: 40,
  panelH: 58,
  stepY: origin.y + 104,
  stepOutL: origin.x + 6,
  stepOutR: origin.x + 138,
};

const sideLadderTop = computed(() => {
  if (props.layers.some((entry) => entry.layer === "roof-trail")) return p.trailUnder;
  if (props.layers.some((entry) => entry.layer === "roof-retro")) return p.retroBot;
  return p.roof;
});

// Edge of the side ladder in the rear view. It follows the left body taper
// with a small standoff and may cross the wing mirror. Not the door ladder.
const sideLadderEdge = computed(() => {
  const top = sideLadderTop.value;
  const rackX = p.rack0;
  const inner = `M${rackX} ${top} L52 36 L48 52 L45 74 L42 104 L43 ${p.stepY}`;
  const outer = `M${rackX - 3} ${top} L49 36 L45 52 L42 74 L39 104 L40 ${p.stepY}`;
  return `${inner} ${outer} M43 ${p.stepY} H${p.bodyL}`;
});

// Left-door carrier and ladder, from the rear photograph of 16 November 2024.
// Illustrative profile, not a measured carrier. The tyre hides the frame behind it.
const leftLadderPath = computed(() => {
  const top = p.doorTop + 6;
  const wheelTop = p.spareY - p.spareR;
  const rungs = [0.28, 0.52, 0.76].map((t) => {
    const y = Math.round(top + (wheelTop - top) * t);
    const left = 58 + (55 - 58) * ((y - top) / (wheelTop - top));
    const right = 74 + (80 - 74) * ((y - top) / (wheelTop - top));
    return `M${left.toFixed(1)} ${y} H${right.toFixed(1)}`;
  });
  return [
    `M58 ${top} Q66 ${p.doorTop - 2} 74 ${top}`,
    `M58 ${top} L55 ${wheelTop} L52 ${p.spareY + p.spareR + 8}`,
    `M74 ${top} L80 ${wheelTop} L86 ${p.spareY + p.spareR + 8}`,
    ...rungs,
  ].join(" ");
});

const carrierFrame = computed(() => {
  const bottom = p.spareY + p.spareR + 8;
  const left = p.spareX - p.spareR - 3;
  const right = p.spareX + p.spareR + 3;
  return `M${left} ${p.spareY + 6} V${bottom} H${right} V${p.spareY + 6} M${left + 3} ${bottom - 2} H${right - 3}`;
});

function rails(left, right, top, bottom, count) {
  const span = bottom - top;
  const rungs = Array.from({ length: count }, (_, index) => {
    const y = Math.round(top + (span * (index + 1)) / (count + 1));
    return `M${left} ${y} H${right}`;
  });
  return [`M${left} ${top} V${bottom}`, `M${right} ${top} V${bottom}`, ...rungs].join(" ");
}

function has(layer, mount) {
  return props.layers.some((entry) => entry.layer === layer && entry.mount === mount);
}

function hasLayer(layer) {
  return props.layers.some((entry) => entry.layer === layer);
}
</script>
