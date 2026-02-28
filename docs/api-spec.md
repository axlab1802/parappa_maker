# API仕様

本プロジェクトはバックエンド API を持たない。その代わり、ファイル I/O と内部 JSON フォーマットを API として定義する。

## 1. Project JSON

### 概要

アプリ全体の保存形式。拡張子は任意だが `project.json` を推奨。

### ルート構造

```json
{
  "name": "Parappa Paper Puppet",
  "stage": {
    "width": 820,
    "height": 620,
    "background": "#f4ead8"
  },
  "sourceImages": [],
  "parts": [],
  "motions": []
}
```

### stage

- `width: number`
- `height: number`
- `background: string` (`#rrggbb`)

### sourceImages[]

- `id: string`
- `name: string`
- `dataUrl: string`
- `width: number`
- `height: number`

### parts[]

- `id: string`
- `name: string`
- `imageUrl: string`
- `sourceImageId?: string`
- `crop?: { x, y, width, height }`
- `parentId: string | null`
- `x: number`
- `y: number`
- `pivotX: number`
- `pivotY: number`
- `rotation: number` (degree)
- `scaleX: number`
- `scaleY: number`
- `skewX: number` (degree)
- `skewY: number` (degree)
- `alpha: number`
- `zIndex: number`

## 2. Motion JSON

### 概要

単一モーションの保存形式。拡張子は `*.motion.json` を推奨。

### 構造

```json
{
  "id": "motion-abcd12",
  "name": "talk_burst",
  "fps": 12,
  "loop": true,
  "tracks": [
    {
      "id": "track-efgh34",
      "targetId": "head-1234",
      "property": "rotation",
      "keys": [
        { "frame": 0, "value": -6 },
        { "frame": 4, "value": 6 },
        { "frame": 8, "value": -2 }
      ]
    }
  ]
}
```

### property の許可値

- `x`
- `y`
- `rotation`
- `scaleX`
- `scaleY`
- `skewX`
- `skewY`
- `alpha`

## 3. UIイベント API

アプリ内部で扱う主なイベント:

- 画像追加
- 選択矩形更新
- パーツ生成
- パーツ更新 / 削除
- モーション更新 / 削除
- プロジェクト export / import

## 4. バリデーション方針

- `fps >= 1`
- `selection.width >= 1`
- `selection.height >= 1`
- `parentId` は自分自身を参照しない
- `background` は color input 由来の16進表記を想定

厳密な JSON schema 検証は現時点では未実装。
