# Parappa Maker

PNG画像をトリミングして紙人形パーツ化し、親子階層・ピボット・変形値を設定し、`PixiJS v8 + GSAP` でPS1風のペラペラアニメを作成・再生するWebツールです。

## 主な機能

- PNG読み込みと矩形トリミング
- トリミング結果からのパーツ生成
- パーツごとの親子階層、位置、ピボット、回転、スケール、skew、透過度、描画順設定
- `motion.json` 相当のトラック編集
- 12fps前提のステップ再生
- プロジェクトJSONとモーションJSONのエクスポート / インポート
- デモ用の紙人形プリセット同梱

## セットアップ

```bash
npm install
npm run dev
```

本番ビルド:

```bash
npm run build
```

Lint:

```bash
npm run lint
```

## 技術スタック

- React 19
- TypeScript
- Vite
- PixiJS v8
- GSAP

## ドキュメント

- [要件定義](./docs/requirements.md)
- [アーキテクチャ設計](./docs/architecture.md)
- [UI仕様](./docs/ui-spec.md)
- [API仕様](./docs/api-spec.md)
- [実装タスク](./docs/tasks.md)
- [実装ナレッジ](./docs/knowhow.md)
