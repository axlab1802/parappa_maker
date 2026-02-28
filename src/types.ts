export type NumericProperty =
  | 'x'
  | 'y'
  | 'rotation'
  | 'scaleX'
  | 'scaleY'
  | 'skewX'
  | 'skewY'
  | 'alpha'

export type SourceImage = {
  id: string
  name: string
  dataUrl: string
  width: number
  height: number
}

export type CropRect = {
  x: number
  y: number
  width: number
  height: number
}

export type PuppetPart = {
  id: string
  name: string
  imageUrl: string
  sourceImageId?: string
  crop?: CropRect
  parentId: string | null
  x: number
  y: number
  pivotX: number
  pivotY: number
  rotation: number
  scaleX: number
  scaleY: number
  skewX: number
  skewY: number
  alpha: number
  zIndex: number
}

export type MotionKey = {
  frame: number
  value: number
}

export type MotionTrack = {
  id: string
  targetId: string
  property: NumericProperty
  keys: MotionKey[]
}

export type Motion = {
  id: string
  name: string
  fps: number
  loop: boolean
  tracks: MotionTrack[]
}

export type ProjectStage = {
  width: number
  height: number
  background: string
}

export type Project = {
  name: string
  stage: ProjectStage
  sourceImages: SourceImage[]
  parts: PuppetPart[]
  motions: Motion[]
}
