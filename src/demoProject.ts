import type { Motion, MotionTrack, Project, PuppetPart } from './types'

const makeId = (label: string) =>
  `${label}-${Math.random().toString(36).slice(2, 8)}`

const svgDataUrl = (width: number, height: number, body: string) =>
  `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`,
  )}`

const makePart = (
  name: string,
  width: number,
  height: number,
  body: string,
  config: Partial<PuppetPart>,
): PuppetPart => ({
  id: makeId(name),
  name,
  imageUrl: svgDataUrl(width, height, body),
  parentId: null,
  x: 0,
  y: 0,
  pivotX: width / 2,
  pivotY: Math.round(height * 0.18),
  rotation: 0,
  scaleX: 1,
  scaleY: 1,
  skewX: 0,
  skewY: 0,
  alpha: 1,
  zIndex: 0,
  ...config,
})

const makeTrack = (
  targetId: string,
  property: MotionTrack['property'],
  keys: MotionTrack['keys'],
): MotionTrack => ({
  id: makeId('track'),
  targetId,
  property,
  keys,
})

export const createDemoProject = (): Project => {
  const torso = makePart(
    'torso',
    180,
    180,
    `
      <path d="M25 30 L160 18 L155 160 L22 168 Z" fill="#ff8d52" stroke="#171717" stroke-width="5"/>
      <path d="M75 34 L145 28 L120 80 L62 88 Z" fill="#ffd86b" opacity="0.82"/>
    `,
    { x: 400, y: 360, zIndex: 10, pivotX: 90, pivotY: 40 },
  )

  const head = makePart(
    'head',
    150,
    130,
    `
      <path d="M18 72 C12 18, 128 8, 136 58 C144 114, 42 124, 18 72 Z" fill="#f5dd8a" stroke="#171717" stroke-width="5"/>
      <ellipse cx="56" cy="58" rx="7" ry="9" fill="#171717"/>
      <ellipse cx="89" cy="50" rx="6" ry="8" fill="#171717"/>
      <path d="M45 90 Q70 108 102 84" fill="none" stroke="#171717" stroke-width="5" stroke-linecap="round"/>
      <path d="M18 55 L4 28 L28 18 Z" fill="#7cc0f0" stroke="#171717" stroke-width="5"/>
      <path d="M122 24 L146 12 L139 48 Z" fill="#7cc0f0" stroke="#171717" stroke-width="5"/>
    `,
    { parentId: torso.id, x: 88, y: 12, zIndex: 20, pivotX: 74, pivotY: 78 },
  )

  const upperArmR = makePart(
    'upper_arm_r',
    92,
    48,
    `
      <path d="M10 10 L84 4 L82 38 L12 44 Z" fill="#7cc0f0" stroke="#171717" stroke-width="5"/>
    `,
    { parentId: torso.id, x: 130, y: 70, zIndex: 18, pivotX: 16, pivotY: 20, rotation: 10 },
  )

  const lowerArmR = makePart(
    'lower_arm_r',
    90,
    42,
    `
      <path d="M10 9 L82 3 L78 35 L6 39 Z" fill="#f5dd8a" stroke="#171717" stroke-width="5"/>
      <circle cx="80" cy="20" r="10" fill="#f5dd8a" stroke="#171717" stroke-width="5"/>
    `,
    { parentId: upperArmR.id, x: 64, y: 8, zIndex: 19, pivotX: 12, pivotY: 18, rotation: 12 },
  )

  const upperArmL = makePart(
    'upper_arm_l',
    92,
    48,
    `
      <path d="M10 10 L84 4 L82 38 L12 44 Z" fill="#7cc0f0" stroke="#171717" stroke-width="5"/>
    `,
    { parentId: torso.id, x: 38, y: 72, zIndex: 8, pivotX: 76, pivotY: 20, rotation: -18, scaleX: -1 },
  )

  const lowerArmL = makePart(
    'lower_arm_l',
    90,
    42,
    `
      <path d="M10 9 L82 3 L78 35 L6 39 Z" fill="#f5dd8a" stroke="#171717" stroke-width="5"/>
      <circle cx="80" cy="20" r="10" fill="#f5dd8a" stroke="#171717" stroke-width="5"/>
    `,
    { parentId: upperArmL.id, x: -58, y: 12, zIndex: 7, pivotX: 12, pivotY: 18, rotation: -20, scaleX: -1 },
  )

  const parts = [torso, head, upperArmR, lowerArmR, upperArmL, lowerArmL]

  const idle: Motion = {
    id: makeId('motion'),
    name: 'idle_bop',
    fps: 12,
    loop: true,
    tracks: [
      makeTrack(torso.id, 'y', [
        { frame: 0, value: 0 },
        { frame: 6, value: -5 },
        { frame: 12, value: 0 },
      ]),
      makeTrack(head.id, 'rotation', [
        { frame: 0, value: -3 },
        { frame: 6, value: 3 },
        { frame: 12, value: -3 },
      ]),
      makeTrack(upperArmR.id, 'rotation', [
        { frame: 0, value: 8 },
        { frame: 6, value: 16 },
        { frame: 12, value: 8 },
      ]),
      makeTrack(upperArmL.id, 'rotation', [
        { frame: 0, value: -16 },
        { frame: 6, value: -24 },
        { frame: 12, value: -16 },
      ]),
    ],
  }

  const talk: Motion = {
    id: makeId('motion'),
    name: 'talk_burst',
    fps: 12,
    loop: true,
    tracks: [
      makeTrack(head.id, 'rotation', [
        { frame: 0, value: -6 },
        { frame: 4, value: 6 },
        { frame: 8, value: -2 },
        { frame: 12, value: 5 },
        { frame: 16, value: -6 },
      ]),
      makeTrack(torso.id, 'skewX', [
        { frame: 0, value: -2 },
        { frame: 8, value: 2 },
        { frame: 16, value: -2 },
      ]),
      makeTrack(lowerArmR.id, 'rotation', [
        { frame: 0, value: 18 },
        { frame: 4, value: 34 },
        { frame: 8, value: 8 },
        { frame: 12, value: 28 },
        { frame: 16, value: 18 },
      ]),
      makeTrack(lowerArmL.id, 'rotation', [
        { frame: 0, value: -28 },
        { frame: 4, value: -16 },
        { frame: 8, value: -30 },
        { frame: 12, value: -8 },
        { frame: 16, value: -28 },
      ]),
    ],
  }

  return {
    name: 'Parappa Paper Puppet',
    stage: {
      width: 820,
      height: 620,
      background: '#f4ead8',
    },
    sourceImages: [],
    parts,
    motions: [idle, talk],
  }
}
