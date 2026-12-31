<script setup>
/**
 * Flat vector illustration for the promo panel: a phone showing a data bundle,
 * with signal arcs, a receipt card and coins. Brand blue + yellow + white.
 */
</script>

<template>
  <svg viewBox="0 0 380 300" class="h-auto w-full max-w-[380px]" role="img" aria-label="Phone with a data bundle and signal waves">
    <!-- soft background shapes -->
    <circle cx="210" cy="150" r="118" fill="#ffffff" opacity="0.08" />
    <circle cx="210" cy="150" r="86" fill="#ffffff" opacity="0.07" />
    <circle cx="62" cy="52" r="8" fill="#ffd400" opacity="0.9" />
    <circle cx="330" cy="236" r="10" fill="#ffd400" opacity="0.75" />
    <circle cx="42" cy="222" r="5" fill="#ffffff" opacity="0.5" />
    <circle cx="340" cy="64" r="4" fill="#ffffff" opacity="0.55" />

    <!-- signal arcs -->
    <g fill="none" stroke-linecap="round">
      <path d="M276 76a62 62 0 0 1 34 34" stroke="#ffd400" stroke-width="7" opacity="0.95" />
      <path d="M284 58a84 84 0 0 1 46 46" stroke="#ffffff" stroke-width="6" opacity="0.55" />
      <path d="M268 96a38 38 0 0 1 22 22" stroke="#ffffff" stroke-width="6" opacity="0.85" />
    </g>

    <!-- phone -->
    <rect x="128" y="24" width="154" height="258" rx="30" fill="#ffffff" />
    <rect x="140" y="38" width="130" height="230" rx="20" fill="#eef2ff" />
    <rect x="183" y="44" width="44" height="7" rx="3.5" fill="#0a1235" opacity="0.85" />
    <rect x="178" y="254" width="54" height="5" rx="2.5" fill="#0a1235" opacity="0.25" />

    <!-- bundle card on screen -->
    <rect x="152" y="76" width="106" height="116" rx="16" fill="#1239d6" />
    <circle cx="178" cy="102" r="13" fill="#ffd400" />
    <path d="M181 94l-9 11h6l-2 8 9-11h-6l2-8z" fill="#0b1c5e" />
    <text x="152" y="152" font-family="Manrope, Inter, sans-serif" font-weight="800" font-size="30" letter-spacing="-0.5" fill="#ffffff">1 GB</text>
    <text x="152" y="172" font-family="Inter, sans-serif" font-weight="500" font-size="11" fill="#c9d5ff">Data bundle</text>

    <!-- small rows on screen -->
    <rect x="152" y="206" width="106" height="10" rx="5" fill="#dbe4ff" />
    <rect x="152" y="224" width="72" height="10" rx="5" fill="#dbe4ff" />
    <rect x="152" y="242" width="52" height="14" rx="7" fill="#ffd400" />

    <!-- floating card left: delivery done -->
    <g>
      <rect x="18" y="88" width="106" height="58" rx="16" fill="#ffffff" />
      <circle cx="43" cy="117" r="14" fill="#eef2ff" />
      <path d="M37 117l4.5 4.5L50 112" fill="none" stroke="#1239d6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
      <rect x="64" y="105" width="46" height="7" rx="3.5" fill="#0a1235" opacity="0.8" />
      <rect x="64" y="120" width="32" height="6" rx="3" fill="#9aa3c2" />
    </g>

    <!-- floating card right: price -->
    <g>
      <rect x="262" y="150" width="104" height="58" rx="16" fill="#ffffff" />
      <circle cx="286" cy="179" r="14" fill="#fff7cd" />
      <text x="286" y="184" text-anchor="middle" font-family="Manrope, Inter, sans-serif" font-weight="800" font-size="15" fill="#b58b00">₵</text>
      <rect x="307" y="167" width="44" height="7" rx="3.5" fill="#0a1235" opacity="0.8" />
      <rect x="307" y="182" width="30" height="6" rx="3" fill="#9aa3c2" />
    </g>

    <!-- coins -->
    <g>
      <circle cx="66" cy="206" r="19" fill="#ffd400" />
      <circle cx="66" cy="206" r="13" fill="none" stroke="#b58b00" stroke-width="2" opacity="0.55" />
      <text x="66" y="212" text-anchor="middle" font-family="Manrope, Inter, sans-serif" font-weight="800" font-size="16" fill="#7a5c00">₵</text>
      <circle cx="92" cy="228" r="13" fill="#ffe45c" />
      <circle cx="92" cy="228" r="8.5" fill="none" stroke="#b58b00" stroke-width="1.6" opacity="0.5" />
      <text x="92" y="232.5" text-anchor="middle" font-family="Manrope, Inter, sans-serif" font-weight="800" font-size="11" fill="#7a5c00">₵</text>
    </g>
  </svg>
</template>
