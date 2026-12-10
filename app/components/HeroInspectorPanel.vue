<script setup lang="ts">
import type { LaneRole } from '~/types/tactical'
import { HOK_ROSTER, HOK_ROSTER_MAP, LANE_META, LANE_ORDER } from '~/data/hokRoster'

const {
  tokens,
  selectedToken,
  selectedHero,
  selectToken,
  assignHeroToToken,
  updateTokenNote,
} = useTacticalBoard()

const laneFilter = ref<LaneRole | 'All'>('Clash')
const searchQuery = ref('')
const noteInputId = useId()
const searchInputId = useId()
const selectedAvatarFailed = ref(false)
const failedGridAvatars = ref<Record<string, boolean>>({})

watch(
  () => selectedToken.value?.lane,
  (nextLane) => {
    if (nextLane) {
      laneFilter.value = nextLane
    }
  },
  { immediate: true },
)

watch(
  () => selectedHero.value?.avatar,
  () => {
    selectedAvatarFailed.value = false
  },
)

const blueTokens = computed(() =>
  LANE_ORDER.map((lane) => tokens.value.find((t) => t.team === 'blue' && t.lane === lane)).filter(
    Boolean,
  ),
)

const redTokens = computed(() =>
  LANE_ORDER.map((lane) => tokens.value.find((t) => t.team === 'red' && t.lane === lane)).filter(
    Boolean,
  ),
)

const filteredRoster = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  return HOK_ROSTER.filter((hero) => {
    const matchesLane = laneFilter.value === 'All' || hero.lane === laneFilter.value
    const matchesSearch =
      !query ||
      hero.name.toLowerCase().includes(query) ||
      hero.classRole.toLowerCase().includes(query) ||
      hero.specialty.toLowerCase().includes(query)
    return matchesLane && matchesSearch
  })
})

function handleNoteInput(event: Event) {
  if (!selectedToken.value) return
  const target = event.target as HTMLTextAreaElement
  updateTokenNote(selectedToken.value.id, target.value)
}

function markGridAvatarFailed(heroId: string) {
  failedGridAvatars.value[heroId] = true
}
</script>

<template>
  <aside
    aria-label="Hero switcher and details"
    class="flex flex-col gap-3 rounded-xl border border-slate-800/90 bg-slate-900/90 p-3.5 shadow-xl"
  >
    <!-- 5v5 Quick Slot Selector -->
    <div>
      <div class="mb-2 flex items-center justify-between">
        <h2 class="text-xs font-semibold uppercase tracking-wider text-slate-400">
          5v5 Lineup Slots
        </h2>
        <span class="text-[11px] text-slate-400">Tap slot or map token</span>
      </div>

      <div class="grid grid-cols-2 gap-2">
        <!-- Blue Side -->
        <div class="space-y-1">
          <div class="text-[11px] font-semibold text-sky-300">Blue Side</div>
          <div class="flex flex-wrap gap-1">
            <button
              v-for="slot in blueTokens"
              :key="slot!.id"
              type="button"
              :aria-pressed="selectedToken?.id === slot!.id"
              class="min-h-8 flex-1 rounded-md border px-1.5 py-1 text-center text-[11px] font-semibold transition"
              :class="
                selectedToken?.id === slot!.id
                  ? 'border-amber-400 bg-sky-500/20 text-white'
                  : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-sky-500/50'
              "
              @click="selectToken(slot!.id)"
            >
              {{ LANE_META[slot!.lane].short }} · {{ HOK_ROSTER_MAP[slot!.heroId]?.initials }}
            </button>
          </div>
        </div>

        <!-- Red Side -->
        <div class="space-y-1">
          <div class="text-[11px] font-semibold text-rose-300">Red Side</div>
          <div class="flex flex-wrap gap-1">
            <button
              v-for="slot in redTokens"
              :key="slot!.id"
              type="button"
              :aria-pressed="selectedToken?.id === slot!.id"
              class="min-h-8 flex-1 rounded-md border px-1.5 py-1 text-center text-[11px] font-semibold transition"
              :class="
                selectedToken?.id === slot!.id
                  ? 'border-amber-400 bg-rose-500/20 text-white'
                  : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-rose-500/50'
              "
              @click="selectToken(slot!.id)"
            >
              {{ LANE_META[slot!.lane].short }} · {{ HOK_ROSTER_MAP[slot!.heroId]?.initials }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Selected Hero Details -->
    <section
      v-if="selectedToken && selectedHero"
      aria-labelledby="selected-hero-heading"
      class="rounded-lg border border-slate-800 bg-slate-950/75 p-3"
    >
      <div class="flex items-start gap-3">
        <div
          class="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 text-sm font-extrabold text-white shadow"
          :class="selectedToken.team === 'blue' ? 'border-sky-400' : 'border-rose-400'"
          :style="{ backgroundColor: selectedHero.color }"
        >
          <img
            v-if="selectedHero.avatar && !selectedAvatarFailed"
            :src="selectedHero.avatar"
            :alt="selectedHero.name"
            class="h-full w-full rounded-full object-cover"
            @error="selectedAvatarFailed = true"
          />
          <span v-else>{{ selectedHero.initials }}</span>
        </div>

        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-1.5">
            <span
              class="rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide"
              :class="
                selectedToken.team === 'blue'
                  ? 'bg-sky-500/20 text-sky-300'
                  : 'bg-rose-500/20 text-rose-300'
              "
            >
              {{ selectedToken.team }} {{ LANE_META[selectedToken.lane].label }}
            </span>
            <span class="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">
              {{ selectedHero.powerSpike }} Spike
            </span>
          </div>

          <h2 id="selected-hero-heading" class="mt-1 text-base font-bold text-white">
            {{ selectedHero.name }}
          </h2>
          <p class="text-xs text-slate-400">
            {{ selectedHero.classRole }} · {{ selectedHero.specialty }}
          </p>
        </div>
      </div>

      <dl class="mt-3 space-y-2 border-t border-slate-800/80 pt-2.5 text-xs">
        <div>
          <dt class="font-semibold text-slate-300">Kit Snapshot</dt>
          <dd class="mt-0.5 text-slate-400">{{ selectedHero.abilitiesSummary }}</dd>
        </div>
        <div>
          <dt class="font-semibold text-amber-300">Gorge Rotation Tip</dt>
          <dd class="mt-0.5 text-slate-300">{{ selectedHero.coachingTip }}</dd>
        </div>
      </dl>

      <!-- Per-slot Coach Note -->
      <div class="mt-3 border-t border-slate-800/80 pt-2.5">
        <label :for="noteInputId" class="block text-xs font-semibold text-slate-300">
          Coach Callout Note ({{ selectedToken.team === 'blue' ? 'Blue' : 'Red' }} {{ selectedToken.lane }})
        </label>
        <textarea
          :id="noteInputId"
          rows="2"
          :value="selectedToken.customNote"
          placeholder="e.g. Hold ult for Tyrant pit choke, invade blue at 1:15..."
          class="mt-1 w-full rounded-md border border-slate-700/80 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500"
          @input="handleNoteInput"
        />
      </div>
    </section>

    <!-- Hero Switcher -->
    <section v-if="selectedToken" aria-labelledby="hero-switcher-heading" class="flex flex-col gap-2">
      <div class="flex items-center justify-between gap-2">
        <h3 id="hero-switcher-heading" class="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Switch Hero
        </h3>
        <span class="text-[11px] text-slate-400">
          {{ filteredRoster.length }} available
        </span>
      </div>

      <!-- Search -->
      <div>
        <label :for="searchInputId" class="visually-hidden">Search Honor of Kings heroes</label>
        <input
          :id="searchInputId"
          v-model="searchQuery"
          type="search"
          placeholder="Filter by hero, class, or specialty..."
          class="w-full rounded-lg border border-slate-700/80 bg-slate-950/80 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500"
        />
      </div>

      <!-- Lane Filter Pills -->
      <div class="flex flex-wrap gap-1" role="group" aria-label="Filter heroes by lane">
        <button
          type="button"
          :aria-pressed="laneFilter === 'All'"
          class="min-h-7 rounded-md border px-2 py-0.5 text-[11px] font-medium transition"
          :class="
            laneFilter === 'All'
              ? 'border-amber-400/70 bg-amber-400/15 text-amber-200'
              : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:text-slate-200'
          "
          @click="laneFilter = 'All'"
        >
          All
        </button>
        <button
          v-for="lane in LANE_ORDER"
          :key="lane"
          type="button"
          :aria-pressed="laneFilter === lane"
          class="min-h-7 rounded-md border px-2 py-0.5 text-[11px] font-medium transition"
          :class="
            laneFilter === lane
              ? 'border-amber-400/70 bg-amber-400/15 text-amber-200'
              : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:text-slate-200'
          "
          @click="laneFilter = lane"
        >
          {{ lane }}
        </button>
      </div>

      <!-- Hero Grid -->
      <div class="grid max-h-64 grid-cols-2 gap-1.5 overflow-y-auto pr-0.5">
        <button
          v-for="hero in filteredRoster"
          :key="hero.id"
          type="button"
          :aria-pressed="selectedToken.heroId === hero.id"
          class="flex min-h-11 items-center gap-2 rounded-lg border p-2 text-left transition"
          :class="
            selectedToken.heroId === hero.id
              ? 'border-amber-400 bg-amber-400/10 text-white'
              : 'border-slate-800 bg-slate-950/65 text-slate-200 hover:border-slate-600 hover:bg-slate-800/80'
          "
          @click="assignHeroToToken(selectedToken.id, hero.id)"
        >
          <span
            class="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-700/80 text-[10px] font-extrabold text-white"
            :style="{ backgroundColor: hero.color }"
          >
            <img
              v-if="hero.avatar && !failedGridAvatars[hero.id]"
              :src="hero.avatar"
              :alt="hero.name"
              loading="lazy"
              class="h-full w-full rounded-full object-cover"
              @error="markGridAvatarFailed(hero.id)"
            />
            <span v-else>{{ hero.initials }}</span>
          </span>
          <span class="min-w-0 flex-1">
            <span class="block truncate text-xs font-semibold">{{ hero.name }}</span>
            <span class="block truncate text-[10px] text-slate-400">{{ hero.lane }} · {{ hero.classRole }}</span>
          </span>
        </button>
      </div>
    </section>
  </aside>
</template>
