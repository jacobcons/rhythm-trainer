export type Beat = {
  id: string
  selected: boolean
}

export type BeatCategory = {
  title: string
  beats: Beat[]
}
