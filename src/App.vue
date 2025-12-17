<script setup lang="ts">
import { computed, ref } from 'vue'
import { type Beat, type BeatCategory } from './types'

const beatCategories = ref<BeatCategory[]>([
  {
    title: 'Basic',
    beats: [
      { id: '1.4', selected: false },
      { id: '1.8_1.8', selected: false },
      { id: '1.16_3.16', selected: false },
      { id: '3.16_1.16', selected: false },
      { id: '1.8_1.16_1.16', selected: false },
      { id: '1.16_1.16_1.8', selected: false },
      { id: '1.16_1.8_1.16', selected: false },
      { id: '1.16_1.16_1.16_1.16', selected: false },
      { id: 'triplet', selected: false },
    ],
  },
  {
    title: 'Syncopated',
    beats: [
      { id: '1.4R', selected: false },
      { id: '1.8R_1.8', selected: false },
      { id: '1.16R_3.16', selected: false },
      { id: '3.16R_1.16', selected: false },
      { id: '1.8R_1.16_1.16', selected: false },
      { id: '1.16R_1.16_1.8', selected: false },
      { id: '1.16R_1.8_1.16', selected: false },
      { id: '1.16R_1.16_1.16_1.16', selected: false },
      { id: 'tripletR', selected: false },
    ],
  },
])

const shouldIncludeTies = ref(false)
const barCount = ref(4)
const BEATS_PER_BAR = 4
const countdownBeats = ref(2)

const selectRandom = <T,>(array: T[]) => array[Math.floor(Math.random() * array.length)]

const randomlyGeneratedBeats = computed<Beat[]>(() => {
  const selectedBeats = beatCategories.value
    .flatMap((category) => category.beats)
    .filter((beat) => beat.selected)

  return selectedBeats.length
    ? Array.from({ length: barCount.value * BEATS_PER_BAR }, () => selectRandom(selectedBeats)!)
    : []
})
</script>

<template>
  <div class="max-w-3xl px-16 mt-16 mx-auto">
    <div class="grid grid-cols-4 gap-4">
      <div
        v-for="(beat, i) in randomlyGeneratedBeats"
        :key="`${beat.id}:${i}`"
        class="bg-gray-100 p-4 border-gray-200 border-2 flex justify-center"
      >
        <img
          :src="`/svgs/${beat.id}.svg`"
          alt=""
          class="h-[42px] select-none pointer-events-none"
        />
      </div>
    </div>
  </div>
  <div class="max-w-6xl px-16 mx-auto flex flex-col gap-y-4">
    <div v-for="category in beatCategories" :key="category.title">
      <h3 class="mb-4">{{ category.title }}:</h3>
      <div class="flex flex-wrap gap-4">
        <div
          v-for="beat in category.beats"
          :key="beat.id"
          class="bg-gray-100 p-4 border-gray-900 border-2 w-[120px] cursor-pointer flex justify-center"
          :class="{ 'opacity-25': !beat.selected }"
          @click="beat.selected = !beat.selected"
        >
          <img
            :src="`/svgs/${beat.id}.svg`"
            alt=""
            class="h-[42px] select-none pointer-events-none"
          />
        </div>
      </div>
    </div>

    <div class="flex gap-2 items-center">
      <h3>Include ties:</h3>
      <input type="checkbox" class="checkbox" v-model="shouldIncludeTies" />
    </div>

    <div class="flex gap-2 items-center">
      <h3>Bars:</h3>
      <input type="text" placeholder="..." class="input" v-model="barCount" />
    </div>

    <div class="flex gap-2 items-center">
      <h3>Countdown beats:</h3>
      <input type="text" placeholder="..." class="input" v-model="countdownBeats" />
    </div>
  </div>
</template>
