export type Beat = {
  id: string
  selected: boolean
}

export enum AudioState {
  Rhythm = 'RHYTHM',
  Pulse = 'PULSE',
  None = 'NONE',
}

export type BeatCategory = {
  title: string
  beats: Beat[]
}
