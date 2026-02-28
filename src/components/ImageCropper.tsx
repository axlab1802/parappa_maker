import { useEffect, useMemo, useRef, useState } from 'react'
import type { CropRect, SourceImage } from '../types'

type Props = {
  sourceImage: SourceImage | null
  selection: CropRect | null
  onSelectionChange: (selection: CropRect | null) => void
}

type Box = { width: number; height: number }

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value))

export function ImageCropper({
  sourceImage,
  selection,
  onSelectionChange,
}: Props) {
  const imageRef = useRef<HTMLImageElement | null>(null)
  const dragRef = useRef<{ x: number; y: number } | null>(null)
  const [box, setBox] = useState<Box>({ width: 1, height: 1 })

  useEffect(() => {
    const update = () => {
      if (!imageRef.current) return
      const rect = imageRef.current.getBoundingClientRect()
      setBox({ width: rect.width, height: rect.height })
    }

    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [sourceImage])

  const scale = useMemo(() => {
    if (!sourceImage) return { x: 1, y: 1 }
    return {
      x: box.width / sourceImage.width,
      y: box.height / sourceImage.height,
    }
  }, [box.height, box.width, sourceImage])

  const toNatural = (clientX: number, clientY: number) => {
    if (!imageRef.current || !sourceImage) return null
    const rect = imageRef.current.getBoundingClientRect()
    const x = clamp(Math.round((clientX - rect.left) / scale.x), 0, sourceImage.width)
    const y = clamp(
      Math.round((clientY - rect.top) / scale.y),
      0,
      sourceImage.height,
    )
    return { x, y }
  }

  const beginSelection = (clientX: number, clientY: number) => {
    const point = toNatural(clientX, clientY)
    if (!point) return
    dragRef.current = point
    onSelectionChange({ x: point.x, y: point.y, width: 0, height: 0 })
  }

  const updateSelection = (clientX: number, clientY: number) => {
    const start = dragRef.current
    const point = toNatural(clientX, clientY)
    if (!start || !point) return
    const x = Math.min(start.x, point.x)
    const y = Math.min(start.y, point.y)
    const width = Math.max(1, Math.abs(point.x - start.x))
    const height = Math.max(1, Math.abs(point.y - start.y))
    onSelectionChange({ x, y, width, height })
  }

  const selectionStyle = useMemo(() => {
    if (!selection) return undefined
    return {
      left: selection.x * scale.x,
      top: selection.y * scale.y,
      width: Math.max(1, selection.width * scale.x),
      height: Math.max(1, selection.height * scale.y),
    }
  }, [scale.x, scale.y, selection])

  if (!sourceImage) {
    return <div className="empty-state">PNG画像を読み込むとここで切り出しできます。</div>
  }

  return (
    <div className="cropper">
      <div
        className="cropper-stage"
        onPointerDown={(event) => beginSelection(event.clientX, event.clientY)}
        onPointerMove={(event) => {
          if (!dragRef.current) return
          updateSelection(event.clientX, event.clientY)
        }}
        onPointerUp={() => {
          dragRef.current = null
        }}
        onPointerLeave={() => {
          dragRef.current = null
        }}
      >
        <img
          ref={imageRef}
          className="cropper-image"
          src={sourceImage.dataUrl}
          alt={sourceImage.name}
          onLoad={() => {
            if (!imageRef.current) return
            const rect = imageRef.current.getBoundingClientRect()
            setBox({ width: rect.width, height: rect.height })
          }}
        />
        {selectionStyle ? <div className="cropper-selection" style={selectionStyle} /> : null}
      </div>
      <p className="muted">
        ドラッグで矩形を選択。数値欄で微調整できます。元画像: {sourceImage.width} x{' '}
        {sourceImage.height}px
      </p>
    </div>
  )
}
