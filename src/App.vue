<script setup lang="ts">
import * as Tone from 'tone'
import type { Subdivision, TimeObject } from 'tone/build/esm/core/type/Units'
import { computed, ref, watch } from 'vue'
import { AudioState, type Beat, type BeatCategory } from './types'

const beatCategories = ref<BeatCategory[]>([
  {
    title: 'Basic',
    beats: [
      { id: '4n', isSelected: false },
      { id: '8n_8n', isSelected: false },
      { id: '16n_8n.', isSelected: false },
      { id: '8n._16n', isSelected: false },
      { id: '8n_16n_16n', isSelected: false },
      { id: '16n_16n_8n', isSelected: false },
      { id: '16n_8n_16n', isSelected: false },
      { id: '8t_8t_8t', isSelected: false },
      { id: '16n_16n_16n_16n', isSelected: false },
    ],
  },
  {
    title: 'Syncopated',
    beats: [
      { id: 'r4n', isSelected: false },
      { id: 'r8n_8n', isSelected: false },
      { id: 'r16n_8n.', isSelected: false },
      { id: 'r8n._16n', isSelected: false },
      { id: 'r8n_16n_16n', isSelected: false },
      { id: 'r16n_16n_8n', isSelected: false },
      { id: 'r16n_8n_16n', isSelected: false },
      { id: 'r8t_8t_8t', isSelected: false },
      { id: 'r16n_16n_16n_16n', isSelected: false },
    ],
  },
])

// inputs
const shouldIncludeTies = ref(false)
const bpm = ref(80)
const barCount = ref(4)
const BEATS_PER_BAR = 4
const countdownBeats = ref(2)

const selectedBeats = computed<Beat[]>(() =>
  beatCategories.value.flatMap((category) => category.beats).filter((beat) => beat.isSelected),
)

const totalBeats = computed<number>(() => barCount.value * BEATS_PER_BAR)

// random beat generation
const selectRandom = <T,>(array: T[]) => array[Math.floor(Math.random() * array.length)]
const randomlyGeneratedBeats = ref<Beat[]>([])
const generateRandomBeats = () => {
  audioState.value = AudioState.None
  positionOfCurrentBeat.value = null
  transport.stop()
  transport.cancel(0)

  randomlyGeneratedBeats.value = Array.from(
    { length: selectedBeats.value.length ? totalBeats.value : 0 },
    () => selectRandom(selectedBeats.value)!,
  )
}
watch([selectedBeats, barCount], () => {
  generateRandomBeats()
})

// playing audio
const kick = new Tone.Player('/kick.wav').toDestination()
const snare = new Tone.Player('/snare.wav').toDestination()
const transport = Tone.getTransport()
const audioState = ref(AudioState.None)
const positionOfCurrentBeat = ref<number | null>(null)
const volume = ref(0)
watch(volume, () => {
  kick.volume.value = volume.value
  snare.volume.value = volume.value
})
const toggleRhythm = async () => {
  await Promise.all([Tone.start(), Tone.loaded()])
  transport.stop()
  transport.cancel(0)

  if (audioState.value == AudioState.Rhythm) {
    audioState.value = AudioState.None
    positionOfCurrentBeat.value = null
    return
  }

  audioState.value = AudioState.Rhythm
  positionOfCurrentBeat.value = null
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
      positionOfCurrentBeat.value =
        positionOfCurrentBeat.value === null ? 0 : positionOfCurrentBeat.value + 1
      kick.start(time, 0, '4n')
    },
    '4n',
    countdownDuration,
    barDuration,
  )

  // schedule snares for rhythm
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

  // reset audio visuals when fully played through
  transport.scheduleOnce(() => {
    audioState.value = AudioState.None
    positionOfCurrentBeat.value = null
  }, totalDuration)

  // start audio
  transport.bpm.value = bpm.value
  transport.start()
}

const togglePulse = async () => {
  await Promise.all([Tone.start(), Tone.loaded()])
  transport.stop()
  transport.cancel(0)

  if (audioState.value == AudioState.Pulse) {
    audioState.value = AudioState.None
    positionOfCurrentBeat.value = null
    return
  }

  audioState.value = AudioState.Pulse
  positionOfCurrentBeat.value = null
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
      positionOfCurrentBeat.value =
        positionOfCurrentBeat.value === null ? 0 : positionOfCurrentBeat.value + 1
    },
    '4n',
    countdownDuration,
    barDuration,
  )

  // make audio state not active when fully played through
  transport.scheduleOnce(() => {
    audioState.value = AudioState.None
    positionOfCurrentBeat.value = null
  }, totalDuration)

  // start audio
  transport.bpm.value = bpm.value
  transport.start()
}

const isVisible = ref(true)
</script>

<template>
  <div class="my-12">
    <div class="max-w-3xl px-16 mx-auto mb-8">
      <div class="grid grid-cols-4 gap-4 mb-4">
        <template v-if="randomlyGeneratedBeats.length && isVisible">
          <div
            v-for="(beat, i) in randomlyGeneratedBeats"
            :key="`${beat.id}:${i}`"
            class="bg-gray-100 p-4 border-gray-200 border-2 flex justify-center"
            :class="{ 'shadow-[0_0_8px] shadow-amber-500': i === positionOfCurrentBeat }"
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
            :class="{ 'shadow-[0_0_8px] shadow-amber-500': i === positionOfCurrentBeat }"
          ></div>
        </template>
      </div>
      <div class="flex gap-x-2">
        <button class="btn" @click="generateRandomBeats">
          Generate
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
        <button class="btn" @click="toggleRhythm">
          Rhythm
          <svg
            v-if="audioState !== AudioState.Rhythm"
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
        <button class="btn" @click="togglePulse">
          Pulse
          <svg
            v-if="audioState !== AudioState.Pulse"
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
        <button class="btn" @click="isVisible = !isVisible">
          <span v-if="isVisible">Hide</span>
          <span v-else>Show</span>
          <svg
            v-if="isVisible"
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
              d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88"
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
              d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z"
            />
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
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
            :class="{ 'opacity-25': !beat.isSelected }"
            @click="beat.isSelected = !beat.isSelected"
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
        <input type="number" placeholder="..." class="input" v-model="bpm" />
      </div>

      <div class="flex gap-2 items-center">
        <h3>Volume (dB):</h3>
        <input type="number" placeholder="..." class="input" v-model="volume" />
      </div>

      <div class="flex gap-2 items-center">
        <h3>Bars:</h3>
        <input type="number" placeholder="..." class="input" v-model="barCount" />
      </div>

      <div class="flex gap-2 items-center">
        <h3>Countdown beats:</h3>
        <input type="number" placeholder="..." class="input" v-model="countdownBeats" />
      </div>
    </div>
  </div>
</template>
