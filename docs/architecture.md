# アーキテクチャ設計

## 全体構成

単一ページのクライアントアプリとして構成する。バックエンドは持たず、状態は React のローカル state で保持する。

```text
React UI
  ├─ PNG切り出し UI
  ├─ パーツ設定 UI
  ├─ モーション編集 UI
  └─ 再生プレビュー UI
        └─ PixiJS scene graph + GSAP timeline
```

## 技術選定

- 描画: PixiJS v8
- タイムライン制御: GSAP
- UI: React + TypeScript
- ビルド: Vite

理由:

- 2D平面パーツの階層変形を軽量に扱える
- JSON トラックから再生状態を組み立てやすい
- MVP 段階でサーバー不要

## データモデル

### Project

- `name`
- `stage`
- `sourceImages[]`
- `parts[]`
- `motions[]`

### SourceImage

- 読み込んだ元画像
- `dataUrl` と自然サイズを保持

### PuppetPart

- 実際に描画対象となる切り出し済み画像
- 親子関係と transform を保持

### Motion / MotionTrack

- `Motion` が再生単位
- `MotionTrack` が 1 パーツ 1 プロパティのキーフレーム列

## 再生方式

1. React state から PixiJS 用の `Container` ツリーを構築する
2. パーツごとに `ambient` と `animated` の 2 層コンテナを用意する
3. `animated` に静的 transform とキーフレーム適用を行う
4. `ambient` に軽い揺れを与え、紙感を追加する
5. GSAP Timeline の `set()` をフレーム時刻に配置し、補間を抑えたステップ再生にする

## コンポーネント分割

- `App.tsx`
  - 全体 state 管理
  - エディタ UI
- `components/ImageCropper.tsx`
  - ドラッグ選択と矩形表示
- `components/PixiPreview.tsx`
  - PixiJS 初期化
  - シーングラフ構築
  - GSAP 再生
- `demoProject.ts`
  - 初期デモデータ
- `types.ts`
  - データ型定義

## 将来拡張

- 音量ベース口パク
- Undo / Redo
- JSON スキーマ検証
- パーツ名ベースの表情差分切り替え
- Three.js 背景合成
