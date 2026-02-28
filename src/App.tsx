import { useMemo, useState } from 'react'
import type { ChangeEvent } from 'react'
import './App.css'
import { ImageCropper } from './components/ImageCropper'
import { PixiPreview } from './components/PixiPreview'
import { createDemoProject } from './demoProject'
import type {
  CropRect,
  Motion,
  MotionTrack,
  NumericProperty,
  Project,
  PuppetPart,
  SourceImage,
} from './types'

const makeId = (label: string) =>
  `${label}-${Math.random().toString(36).slice(2, 8)}`

const initialProject = createDemoProject()

const createEmptyTrack = (targetId: string): MotionTrack => ({
  id: makeId('track'),
  targetId,
  property: 'rotation',
  keys: [
    { frame: 0, value: 0 },
    { frame: 6, value: 12 },
    { frame: 12, value: 0 },
  ],
})

const createEmptyMotion = (targetId: string): Motion => ({
  id: makeId('motion'),
  name: 'new_motion',
  fps: 12,
  loop: true,
  tracks: targetId ? [createEmptyTrack(targetId)] : [],
})

const defaultSelectionFromImage = (image: SourceImage): CropRect => ({
  x: 0,
  y: 0,
  width: image.width,
  height: image.height,
})

const numericProperties: NumericProperty[] = [
  'x',
  'y',
  'rotation',
  'scaleX',
  'scaleY',
  'skewX',
  'skewY',
  'alpha',
]

const readFileAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error(`${file.name} の読み込みに失敗しました。`))
    reader.readAsDataURL(file)
  })

const loadImageMeta = (dataUrl: string) =>
  new Promise<{ width: number; height: number }>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight })
    image.onerror = () => reject(new Error('画像サイズの取得に失敗しました。'))
    image.src = dataUrl
  })

const cropImage = async (
  dataUrl: string,
  selection: CropRect,
): Promise<string> => {
  const image = new Image()
  image.src = dataUrl
  await image.decode()

  const canvas = document.createElement('canvas')
  canvas.width = selection.width
  canvas.height = selection.height
  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('Canvas 2D context を取得できませんでした。')
  }

  context.drawImage(
    image,
    selection.x,
    selection.y,
    selection.width,
    selection.height,
    0,
    0,
    selection.width,
    selection.height,
  )

  return canvas.toDataURL('image/png')
}

const downloadJson = (fileName: string, value: unknown) => {
  const blob = new Blob([JSON.stringify(value, null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName
  anchor.click()
  URL.revokeObjectURL(url)
}

function App() {
  const [project, setProject] = useState<Project>(initialProject)
  const [selectedSourceImageId, setSelectedSourceImageId] = useState<string | null>(null)
  const [selection, setSelection] = useState<CropRect | null>(null)
  const [newPartName, setNewPartName] = useState('new_part')
  const [selectedPartId, setSelectedPartId] = useState<string | null>(
    initialProject.parts[0]?.id ?? null,
  )
  const [selectedMotionId, setSelectedMotionId] = useState<string | null>(
    initialProject.motions[0]?.id ?? null,
  )
  const [isPlaying, setIsPlaying] = useState(true)
  const [restartToken, setRestartToken] = useState(0)
  const [importError, setImportError] = useState<string | null>(null)

  const selectedSourceImage =
    project.sourceImages.find((image) => image.id === selectedSourceImageId) ?? null
  const selectedPart = project.parts.find((part) => part.id === selectedPartId) ?? null
  const selectedMotion = project.motions.find((motion) => motion.id === selectedMotionId) ?? null

  const motionLengthFrames = useMemo(() => {
    if (!selectedMotion) return 0
    return Math.max(
      0,
      ...selectedMotion.tracks.flatMap((track) => track.keys.map((key) => key.frame)),
    )
  }, [selectedMotion])

  const setPart = (partId: string, updater: (part: PuppetPart) => PuppetPart) => {
    setProject((current) => ({
      ...current,
      parts: current.parts.map((part) => (part.id === partId ? updater(part) : part)),
    }))
  }

  const setMotion = (motionId: string, updater: (motion: Motion) => Motion) => {
    setProject((current) => ({
      ...current,
      motions: current.motions.map((motion) =>
        motion.id === motionId ? updater(motion) : motion,
      ),
    }))
  }

  const handleUploadImages = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []).filter((file) =>
      file.type.startsWith('image/'),
    )
    if (!files.length) return

    const loaded = await Promise.all(
      files.map(async (file) => {
        const dataUrl = await readFileAsDataUrl(file)
        const meta = await loadImageMeta(dataUrl)
        return {
          id: makeId('src'),
          name: file.name,
          dataUrl,
          width: meta.width,
          height: meta.height,
        } satisfies SourceImage
      }),
    )

    setProject((current) => ({
      ...current,
      sourceImages: [...current.sourceImages, ...loaded],
    }))

    setSelectedSourceImageId(loaded[0].id)
    setSelection(defaultSelectionFromImage(loaded[0]))
    setNewPartName(loaded[0].name.replace(/\.[^.]+$/, ''))
    event.target.value = ''
  }

  const handleCreatePart = async () => {
    if (!selectedSourceImage || !selection || selection.width < 1 || selection.height < 1) {
      return
    }

    const imageUrl = await cropImage(selectedSourceImage.dataUrl, selection)
    const part: PuppetPart = {
      id: makeId('part'),
      name: newPartName.trim() || `part_${project.parts.length + 1}`,
      imageUrl,
      sourceImageId: selectedSourceImage.id,
      crop: selection,
      parentId: null,
      x: project.stage.width / 2,
      y: project.stage.height / 2,
      pivotX: Math.round(selection.width / 2),
      pivotY: Math.round(selection.height / 4),
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      skewX: 0,
      skewY: 0,
      alpha: 1,
      zIndex: project.parts.length + 1,
    }

    setProject((current) => ({ ...current, parts: [...current.parts, part] }))
    setSelectedPartId(part.id)
    if (!selectedMotionId) {
      const motion = createEmptyMotion(part.id)
      setProject((current) => ({ ...current, motions: [...current.motions, motion] }))
      setSelectedMotionId(motion.id)
    }
  }

  const handleImportProject = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    try {
      const text = await file.text()
      const parsed = JSON.parse(text) as Project
      setProject(parsed)
      setSelectedSourceImageId(parsed.sourceImages[0]?.id ?? null)
      setSelection(parsed.sourceImages[0] ? defaultSelectionFromImage(parsed.sourceImages[0]) : null)
      setSelectedPartId(parsed.parts[0]?.id ?? null)
      setSelectedMotionId(parsed.motions[0]?.id ?? null)
      setImportError(null)
    } catch (error) {
      setImportError(error instanceof Error ? error.message : 'JSONの読み込みに失敗しました。')
    } finally {
      event.target.value = ''
    }
  }

  return (
    <div className="app-shell">
      <header className="hero">
        <div>
          <p className="eyebrow">PixiJS v8 + GSAP Paper Puppet Tool</p>
          <h1>Parappa Maker</h1>
          <p className="hero-copy">
            PNGを切り出してパーツ化し、階層とピボットを設定し、JSON駆動のカクついた紙芝居アニメを作成・再生するMVPです。
          </p>
        </div>
        <div className="hero-actions">
          <button onClick={() => downloadJson('project.json', project)}>プロジェクトを書き出す</button>
          <label className="ghost-button">
            JSONを読み込む
            <input type="file" accept=".json,application/json" onChange={handleImportProject} />
          </label>
        </div>
      </header>

      <main className="workspace-grid">
        <section className="panel">
          <div className="panel-header">
            <h2>1. PNG切り出し</h2>
            <label className="ghost-button">
              PNG追加
              <input type="file" accept="image/png,image/*" multiple onChange={handleUploadImages} />
            </label>
          </div>

          <div className="field-grid">
            <label>
              元画像
              <select
                value={selectedSourceImageId ?? ''}
                onChange={(event) => {
                  const next = event.target.value || null
                  setSelectedSourceImageId(next)
                  const image = project.sourceImages.find((item) => item.id === next)
                  setSelection(image ? defaultSelectionFromImage(image) : null)
                }}
              >
                <option value="">選択してください</option>
                {project.sourceImages.map((image) => (
                  <option key={image.id} value={image.id}>
                    {image.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <ImageCropper
            sourceImage={selectedSourceImage}
            selection={selection}
            onSelectionChange={setSelection}
          />

          {selectedSourceImage && selection ? (
            <div className="field-grid four">
              <label>
                X
                <input
                  type="number"
                  value={selection.x}
                  onChange={(event) =>
                    setSelection({ ...selection, x: Number(event.target.value) || 0 })
                  }
                />
              </label>
              <label>
                Y
                <input
                  type="number"
                  value={selection.y}
                  onChange={(event) =>
                    setSelection({ ...selection, y: Number(event.target.value) || 0 })
                  }
                />
              </label>
              <label>
                W
                <input
                  type="number"
                  value={selection.width}
                  onChange={(event) =>
                    setSelection({ ...selection, width: Number(event.target.value) || 1 })
                  }
                />
              </label>
              <label>
                H
                <input
                  type="number"
                  value={selection.height}
                  onChange={(event) =>
                    setSelection({ ...selection, height: Number(event.target.value) || 1 })
                  }
                />
              </label>
            </div>
          ) : null}

          <div className="field-grid">
            <label>
              新規パーツ名
              <input
                type="text"
                value={newPartName}
                onChange={(event) => setNewPartName(event.target.value)}
              />
            </label>
          </div>
          <button onClick={() => void handleCreatePart()} disabled={!selectedSourceImage || !selection}>
            選択範囲からパーツを作成
          </button>
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2>2. パーツ設定</h2>
            <span className="pill">{project.parts.length} parts</span>
          </div>

          <div className="part-layout">
            <div className="list-card">
              {project.parts.map((part) => (
                <button
                  key={part.id}
                  className={`list-item ${part.id === selectedPartId ? 'active' : ''}`}
                  onClick={() => setSelectedPartId(part.id)}
                >
                  <strong>{part.name}</strong>
                  <span>parent: {part.parentId ? project.parts.find((item) => item.id === part.parentId)?.name : 'root'}</span>
                </button>
              ))}
            </div>

            {selectedPart ? (
              <div className="inspector">
                <div className="thumb-preview">
                  <img src={selectedPart.imageUrl} alt={selectedPart.name} />
                </div>
                <div className="field-grid two">
                  <label>
                    名前
                    <input
                      type="text"
                      value={selectedPart.name}
                      onChange={(event) =>
                        setPart(selectedPart.id, (part) => ({ ...part, name: event.target.value }))
                      }
                    />
                  </label>
                  <label>
                    親
                    <select
                      value={selectedPart.parentId ?? ''}
                      onChange={(event) =>
                        setPart(selectedPart.id, (part) => ({
                          ...part,
                          parentId: event.target.value || null,
                        }))
                      }
                    >
                      <option value="">root</option>
                      {project.parts
                        .filter((part) => part.id !== selectedPart.id)
                        .map((part) => (
                          <option key={part.id} value={part.id}>
                            {part.name}
                          </option>
                        ))}
                    </select>
                  </label>
                </div>

                <div className="field-grid four">
                  {(
                    [
                      ['x', selectedPart.x],
                      ['y', selectedPart.y],
                      ['pivotX', selectedPart.pivotX],
                      ['pivotY', selectedPart.pivotY],
                      ['rotation', selectedPart.rotation],
                      ['scaleX', selectedPart.scaleX],
                      ['scaleY', selectedPart.scaleY],
                      ['zIndex', selectedPart.zIndex],
                      ['skewX', selectedPart.skewX],
                      ['skewY', selectedPart.skewY],
                      ['alpha', selectedPart.alpha],
                    ] as const
                  ).map(([key, value]) => (
                    <label key={key}>
                      {key}
                      <input
                        type="number"
                        step={key.includes('scale') || key === 'alpha' ? '0.1' : '1'}
                        value={value}
                        onChange={(event) =>
                          setPart(selectedPart.id, (part) => ({
                            ...part,
                            [key]: Number(event.target.value),
                          }))
                        }
                      />
                    </label>
                  ))}
                </div>

                <button
                  className="danger"
                  onClick={() => {
                    setProject((current) => ({
                      ...current,
                      parts: current.parts.filter((part) => part.id !== selectedPart.id),
                      motions: current.motions.map((motion) => ({
                        ...motion,
                        tracks: motion.tracks.filter((track) => track.targetId !== selectedPart.id),
                      })),
                    }))
                    setSelectedPartId(project.parts.find((part) => part.id !== selectedPart.id)?.id ?? null)
                  }}
                >
                  パーツを削除
                </button>
              </div>
            ) : (
              <div className="empty-state">パーツを選択してください。</div>
            )}
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2>3. モーション編集</h2>
            <button
              onClick={() => {
                const motion = createEmptyMotion(project.parts[0]?.id ?? '')
                setProject((current) => ({ ...current, motions: [...current.motions, motion] }))
                setSelectedMotionId(motion.id)
              }}
            >
              モーション追加
            </button>
          </div>

          <div className="field-grid two">
            <label>
              アクティブモーション
              <select
                value={selectedMotionId ?? ''}
                onChange={(event) => setSelectedMotionId(event.target.value || null)}
              >
                <option value="">なし</option>
                {project.motions.map((motion) => (
                  <option key={motion.id} value={motion.id}>
                    {motion.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              JSON出力
              <button
                onClick={() =>
                  selectedMotion ? downloadJson(`${selectedMotion.name}.motion.json`, selectedMotion) : null
                }
                disabled={!selectedMotion}
              >
                motion.jsonを書き出す
              </button>
            </label>
          </div>

          {selectedMotion ? (
            <>
              <div className="field-grid four">
                <label>
                  name
                  <input
                    type="text"
                    value={selectedMotion.name}
                    onChange={(event) =>
                      setMotion(selectedMotion.id, (motion) => ({
                        ...motion,
                        name: event.target.value,
                      }))
                    }
                  />
                </label>
                <label>
                  fps
                  <input
                    type="number"
                    value={selectedMotion.fps}
                    onChange={(event) =>
                      setMotion(selectedMotion.id, (motion) => ({
                        ...motion,
                        fps: Math.max(1, Number(event.target.value) || 12),
                      }))
                    }
                  />
                </label>
                <label>
                  loop
                  <select
                    value={selectedMotion.loop ? 'true' : 'false'}
                    onChange={(event) =>
                      setMotion(selectedMotion.id, (motion) => ({
                        ...motion,
                        loop: event.target.value === 'true',
                      }))
                    }
                  >
                    <option value="true">true</option>
                    <option value="false">false</option>
                  </select>
                </label>
                <label>
                  length
                  <input type="text" value={`${motionLengthFrames} frames`} readOnly />
                </label>
              </div>

              <div className="track-stack">
                {selectedMotion.tracks.map((track) => (
                  <article key={track.id} className="track-card">
                    <div className="track-card-header">
                      <div className="field-grid three">
                        <label>
                          target
                          <select
                            value={track.targetId}
                            onChange={(event) =>
                              setMotion(selectedMotion.id, (motion) => ({
                                ...motion,
                                tracks: motion.tracks.map((item) =>
                                  item.id === track.id
                                    ? { ...item, targetId: event.target.value }
                                    : item,
                                ),
                              }))
                            }
                          >
                            {project.parts.map((part) => (
                              <option key={part.id} value={part.id}>
                                {part.name}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label>
                          property
                          <select
                            value={track.property}
                            onChange={(event) =>
                              setMotion(selectedMotion.id, (motion) => ({
                                ...motion,
                                tracks: motion.tracks.map((item) =>
                                  item.id === track.id
                                    ? {
                                        ...item,
                                        property: event.target.value as NumericProperty,
                                      }
                                    : item,
                                ),
                              }))
                            }
                          >
                            {numericProperties.map((property) => (
                              <option key={property} value={property}>
                                {property}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label>
                          操作
                          <button
                            className="danger"
                            onClick={() =>
                              setMotion(selectedMotion.id, (motion) => ({
                                ...motion,
                                tracks: motion.tracks.filter((item) => item.id !== track.id),
                              }))
                            }
                          >
                            トラック削除
                          </button>
                        </label>
                      </div>
                    </div>

                    <div className="keyframe-grid">
                      {track.keys.map((key, keyIndex) => (
                        <div key={`${track.id}-${keyIndex}`} className="keyframe-row">
                          <label>
                            frame
                            <input
                              type="number"
                              value={key.frame}
                              onChange={(event) =>
                                setMotion(selectedMotion.id, (motion) => ({
                                  ...motion,
                                  tracks: motion.tracks.map((item) =>
                                    item.id === track.id
                                      ? {
                                          ...item,
                                          keys: item.keys.map((entry, index) =>
                                            index === keyIndex
                                              ? {
                                                  ...entry,
                                                  frame: Number(event.target.value),
                                                }
                                              : entry,
                                          ),
                                        }
                                      : item,
                                  ),
                                }))
                              }
                            />
                          </label>
                          <label>
                            value
                            <input
                              type="number"
                              step="0.1"
                              value={key.value}
                              onChange={(event) =>
                                setMotion(selectedMotion.id, (motion) => ({
                                  ...motion,
                                  tracks: motion.tracks.map((item) =>
                                    item.id === track.id
                                      ? {
                                          ...item,
                                          keys: item.keys.map((entry, index) =>
                                            index === keyIndex
                                              ? {
                                                  ...entry,
                                                  value: Number(event.target.value),
                                                }
                                              : entry,
                                          ),
                                        }
                                      : item,
                                  ),
                                }))
                              }
                            />
                          </label>
                          <button
                            className="ghost"
                            onClick={() =>
                              setMotion(selectedMotion.id, (motion) => ({
                                ...motion,
                                tracks: motion.tracks.map((item) =>
                                  item.id === track.id
                                    ? {
                                        ...item,
                                        keys: item.keys.filter((_, index) => index !== keyIndex),
                                      }
                                    : item,
                                ),
                              }))
                            }
                          >
                            行削除
                          </button>
                        </div>
                      ))}
                    </div>

                    <button
                      className="ghost"
                      onClick={() =>
                        setMotion(selectedMotion.id, (motion) => ({
                          ...motion,
                          tracks: motion.tracks.map((item) =>
                            item.id === track.id
                              ? {
                                  ...item,
                                  keys: [
                                    ...item.keys,
                                    {
                                      frame: (item.keys[item.keys.length - 1]?.frame ?? 0) + 4,
                                      value: item.keys[item.keys.length - 1]?.value ?? 0,
                                    },
                                  ],
                                }
                              : item,
                          ),
                        }))
                      }
                    >
                      キーフレーム追加
                    </button>
                  </article>
                ))}
              </div>

              <div className="button-row">
                <button
                  onClick={() =>
                    setMotion(selectedMotion.id, (motion) => ({
                      ...motion,
                      tracks: [
                        ...motion.tracks,
                        createEmptyTrack(project.parts[0]?.id ?? selectedPartId ?? ''),
                      ],
                    }))
                  }
                >
                  トラック追加
                </button>
                <button
                  className="danger"
                  onClick={() => {
                    setProject((current) => ({
                      ...current,
                      motions: current.motions.filter((motion) => motion.id !== selectedMotion.id),
                    }))
                    setSelectedMotionId(project.motions.find((motion) => motion.id !== selectedMotion.id)?.id ?? null)
                  }}
                >
                  モーション削除
                </button>
              </div>
            </>
          ) : (
            <div className="empty-state">モーションを選択または追加してください。</div>
          )}
        </section>

        <section className="panel preview-panel">
          <div className="panel-header">
            <h2>4. 再生プレビュー</h2>
            <div className="button-row">
              <button onClick={() => setIsPlaying((value) => !value)}>
                {isPlaying ? '一時停止' : '再生'}
              </button>
              <button
                onClick={() => {
                  setIsPlaying(true)
                  setRestartToken((value) => value + 1)
                }}
              >
                先頭から再生
              </button>
            </div>
          </div>

          <div className="field-grid three">
            <label>
              stage width
              <input
                type="number"
                value={project.stage.width}
                onChange={(event) =>
                  setProject((current) => ({
                    ...current,
                    stage: { ...current.stage, width: Number(event.target.value) || 820 },
                  }))
                }
              />
            </label>
            <label>
              stage height
              <input
                type="number"
                value={project.stage.height}
                onChange={(event) =>
                  setProject((current) => ({
                    ...current,
                    stage: { ...current.stage, height: Number(event.target.value) || 620 },
                  }))
                }
              />
            </label>
            <label>
              background
              <input
                type="color"
                value={project.stage.background}
                onChange={(event) =>
                  setProject((current) => ({
                    ...current,
                    stage: { ...current.stage, background: event.target.value },
                  }))
                }
              />
            </label>
          </div>

          <PixiPreview
            project={project}
            motion={selectedMotion}
            isPlaying={isPlaying}
            restartToken={restartToken}
          />
          {importError ? <p className="error-text">{importError}</p> : null}
        </section>
      </main>
    </div>
  )
}

export default App
