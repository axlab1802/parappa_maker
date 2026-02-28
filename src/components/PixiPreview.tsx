import { Application, Container, Sprite, Texture } from 'pixi.js'
import gsap from 'gsap'
import { useEffect, useRef, useState } from 'react'
import type { Motion, NumericProperty, Project, PuppetPart } from '../types'

type Props = {
  project: Project
  motion: Motion | null
  isPlaying: boolean
  restartToken: number
}

type NodeEntry = {
  ambient: Container
  animated: Container
}

const degToRad = (value: number) => (value * Math.PI) / 180

const applyPartToContainer = (part: PuppetPart, node: NodeEntry) => {
  node.animated.position.set(part.x, part.y)
  node.animated.pivot.set(part.pivotX, part.pivotY)
  node.animated.rotation = degToRad(part.rotation)
  node.animated.scale.set(part.scaleX, part.scaleY)
  node.animated.skew.set(degToRad(part.skewX), degToRad(part.skewY))
  node.animated.alpha = part.alpha
}

const getPropValue = (property: NumericProperty, value: number) => {
  if (property === 'rotation' || property === 'skewX' || property === 'skewY') {
    return degToRad(value)
  }
  return value
}

const buildMotionTimeline = (
  motion: Motion,
  parts: PuppetPart[],
  nodes: Map<string, NodeEntry>,
) => {
  const timeline = gsap.timeline({
    paused: true,
    repeat: motion.loop ? -1 : 0,
    defaults: { ease: 'none', duration: 0 },
  })

  parts.forEach((part) => {
    const node = nodes.get(part.id)
    if (node) {
      applyPartToContainer(part, node)
    }
  })

  motion.tracks.forEach((track) => {
    const node = nodes.get(track.targetId)?.animated
    if (!node) return
    const sortedKeys = [...track.keys].sort((a, b) => a.frame - b.frame)
    sortedKeys.forEach((key) => {
      const time = key.frame / motion.fps
      if (track.property === 'x' || track.property === 'y') {
        timeline.set(node.position, { [track.property]: key.value }, time)
        return
      }
      if (track.property === 'scaleX' || track.property === 'scaleY') {
        const axis = track.property === 'scaleX' ? 'x' : 'y'
        timeline.set(node.scale, { [axis]: key.value }, time)
        return
      }
      if (track.property === 'skewX' || track.property === 'skewY') {
        const axis = track.property === 'skewX' ? 'x' : 'y'
        timeline.set(node.skew, { [axis]: getPropValue(track.property, key.value) }, time)
        return
      }
      timeline.set(node, { [track.property]: getPropValue(track.property, key.value) }, time)
    })
  })

  return timeline
}

export function PixiPreview({ project, motion, isPlaying, restartToken }: Props) {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const appRef = useRef<Application | null>(null)
  const timelineRef = useRef<gsap.core.Timeline | null>(null)
  const [appVersion, setAppVersion] = useState(0)

  useEffect(() => {
    let active = true

    const boot = async () => {
      const app = new Application()
      await app.init({
        width: project.stage.width,
        height: project.stage.height,
        background: project.stage.background,
        antialias: true,
      })

      if (!active || !hostRef.current) {
        app.destroy(true, { children: true })
        return
      }

      hostRef.current.innerHTML = ''
      hostRef.current.appendChild(app.canvas)
      appRef.current = app
      setAppVersion((value) => value + 1)
    }

    void boot()

    return () => {
      active = false
      timelineRef.current?.kill()
      timelineRef.current = null
      appRef.current?.destroy(true, { children: true })
      appRef.current = null
    }
  }, [project.stage.background, project.stage.height, project.stage.width])

  useEffect(() => {
    const app = appRef.current
    if (!app) return

    timelineRef.current?.kill()
    timelineRef.current = null
    app.stage.removeChildren()
    app.renderer.background.color = project.stage.background

    const root = new Container()
    root.sortableChildren = true
    app.stage.addChild(root)

    const nodes = new Map<string, NodeEntry>()
    const parts = [...project.parts].sort((a, b) => a.zIndex - b.zIndex)

    parts.forEach((part, index) => {
      const ambient = new Container()
      const animated = new Container()
      ambient.zIndex = part.zIndex + index * 0.001
      ambient.addChild(animated)
      nodes.set(part.id, { ambient, animated })

      const sprite = new Sprite(Texture.from(part.imageUrl))
      sprite.anchor.set(0, 0)
      animated.addChild(sprite)
      applyPartToContainer(part, { ambient, animated })
    })

    parts.forEach((part) => {
      const node = nodes.get(part.id)
      if (!node) return
      const parent = part.parentId ? nodes.get(part.parentId)?.animated : root
      parent?.addChild(node.ambient)
    })

    root.position.set(project.stage.width / 2 - 190, 50)

    const ambientTicker = (ticker: { lastTime: number }) => {
      parts.forEach((part, index) => {
        const node = nodes.get(part.id)
        if (!node) return
        const t = ticker.lastTime / 1000
        const phase = index * 0.65
        node.ambient.rotation = Math.sin(t * 1.6 + phase) * 0.01
        node.ambient.skew.set(
          Math.sin(t * 2.2 + phase) * 0.018,
          Math.cos(t * 1.8 + phase) * 0.012,
        )
      })
    }

    app.ticker.add(ambientTicker)

    if (motion) {
      timelineRef.current = buildMotionTimeline(motion, parts, nodes)
      if (isPlaying) {
        timelineRef.current.play(0)
      }
    }

    return () => {
      app.ticker.remove(ambientTicker)
    }
  }, [appVersion, isPlaying, motion, project])

  useEffect(() => {
    const timeline = timelineRef.current
    if (!timeline) return
    if (isPlaying) {
      timeline.play()
    } else {
      timeline.pause()
    }
  }, [isPlaying])

  useEffect(() => {
    const timeline = timelineRef.current
    if (!timeline) return
    timeline.play(0)
  }, [restartToken])

  return <div ref={hostRef} className="preview-host" />
}
