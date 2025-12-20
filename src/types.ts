export type Beat = {
  id: string
  isSelected: boolean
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
