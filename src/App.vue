<script setup lang="ts">
import * as Tone from 'tone'
import type { Subdivision, TimeObject } from 'tone/build/esm/core/type/Units'
import { computed, ref } from 'vue'
import { type Beat, type BeatCategory } from './types'

const beatCategories = ref<BeatCategory[]>([
  {
    title: 'Basic',
    beats: [
      { id: '4n', selected: false },
      { id: '8n_8n', selected: false },
      { id: '16n_8n.', selected: false },
      { id: '8n._16n', selected: false },
      { id: '8n_16n_16n', selected: false },
      { id: '16n_16n_8n', selected: false },
      { id: '16n_8n_16n', selected: false },
      { id: '8t_8t_8t', selected: false },
      { id: '16n_16n_16n_16n', selected: false },
    ],
  },
  {
    title: 'Syncopated',
    beats: [
      { id: 'r4n', selected: false },
      { id: 'r8n_8n', selected: false },
      { id: 'r16n_8n.', selected: false },
      { id: 'r8n._16n', selected: false },
      { id: 'r8n_16n_16n', selected: false },
      { id: 'r16n_16n_8n', selected: false },
      { id: 'r16n_8n_16n', selected: false },
      { id: 'r8t_8t_8t', selected: false },
      { id: 'r16n_16n_16n_16n', selected: false },
    ],
  },
])

const shouldIncludeTies = ref(false)
const bpm = ref(80)
const barCount = ref(4)
const BEATS_PER_BAR = 4
const countdownBeats = ref(2)

const selectRandom = <T,>(array: T[]) => array[Math.floor(Math.random() * array.length)]

const selectedBeats = computed<Beat[]>(() =>
  beatCategories.value.flatMap((category) => category.beats).filter((beat) => beat.selected),
)

const totalBeats = computed<number>(() => barCount.value * BEATS_PER_BAR)

const regenSeed = ref(true)
const randomlyGeneratedBeats = computed<Beat[]>(() => {
  regenSeed.value
  return Array.from(
    { length: selectedBeats.value.length ? totalBeats.value : 0 },
    () => selectRandom(selectedBeats.value)!,
  )
})

const kick = new Tone.Player('/kick.wav').toDestination()
const snare = new Tone.Player('/snare.wav').toDestination()
const transport = Tone.getTransport()
const isPractiseActive = ref(false)
const togglePractise = async () => {
  isPractiseActive.value = !isPractiseActive.value

  await Promise.all([Tone.start(), Tone.loaded()])

  transport.stop()
  transport.cancel(0)

  if (!isPractiseActive.value) return

  const countdownDuration = { '4n': countdownBeats.value }
  const barDuration = { '1m': barCount.value }
  const totalDuration = { ...countdownDuration, ...barDuration }
  // schedule countdown kick
  transport.scheduleRepeat(
    (time) => {
      kick.start(time, 0, '4n')
    },
    '4n',
    0,
    countdownDuration,
  )
  // schedule main kick
  transport.scheduleRepeat(
    (time) => {
      kick.start(time, 0, '4n')
    },
    '4n',
    countdownDuration,
    barDuration,
  )
  // make practise not active when fully played through
  transport.scheduleOnce(() => {
    isPractiseActive.value = !isPractiseActive.value
  }, totalDuration)

  const offset: TimeObject = countdownDuration
  for (const beat of randomlyGeneratedBeats.value) {
    const notes = beat.id.split('_') as Subdivision[]
    for (const note of notes) {
      if (!note.startsWith('r')) {
        transport.scheduleOnce((time) => {
          snare.start(time, 0, note)
        }, offset)
      }
      const noteWithRestRemoved = (note.startsWith('r') ? note.slice(1) : note) as Subdivision
      offset[noteWithRestRemoved] = offset[noteWithRestRemoved]
        ? offset[noteWithRestRemoved] + 1
        : 1
    }
  }
  transport.bpm.value = bpm.value
  transport.start()
}
</script>

<template>
  <div class="my-12">
    <div class="max-w-3xl px-16 mx-auto mb-8">
      <div class="grid grid-cols-4 gap-4 mb-4">
        <template v-if="selectedBeats.length">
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
        </template>
        <template v-else>
          <div
            v-for="(_, i) in totalBeats"
            :key="i"
            class="bg-gray-100 p-4 border-gray-200 border-2 flex justify-center h-[42px] box-content"
          ></div>
        </template>
      </div>
      <div class="flex gap-x-2">
        <button class="btn" @click="regenSeed = !regenSeed">
          Refresh
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke-width="1.5"
            stroke="currentColor"
            class="size-6"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"
            />
          </svg>
        </button>
        <button class="btn" @click="togglePractise">
          Practise
          <svg
            v-if="!isPractiseActive"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke-width="1.5"
            stroke="currentColor"
            class="size-6"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z"
            />
          </svg>
          <svg
            v-else
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke-width="1.5"
            stroke="currentColor"
            class="size-6"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M5.25 7.5A2.25 2.25 0 0 1 7.5 5.25h9a2.25 2.25 0 0 1 2.25 2.25v9a2.25 2.25 0 0 1-2.25 2.25h-9a2.25 2.25 0 0 1-2.25-2.25v-9Z"
            />
          </svg>
        </button>
        <button class="btn">
          Listen
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke-width="1.5"
            stroke="currentColor"
            class="size-6"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z"
            />
          </svg>
        </button>
      </div>
    </div>
    <div class="max-w-6xl px-16 mx-auto flex flex-col gap-y-4">
      <div v-for="category in beatCategories" :key="category.title">
        <h3 class="mb-4">{{ category.title }}:</h3>
        <div class="flex flex-wrap gap-4">
          <template v-if="category.beats.length"> </template>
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
        <h3>BPM:</h3>
        <input type="text" placeholder="..." class="input" v-model="bpm" />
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
  </div>
</template>
