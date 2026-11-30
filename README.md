# FragLab

**Battle Royale Esports Telemetry, Analytics & Broadcast Graphics Studio**

FragLab is a pure client-side React + TypeScript application for competitive Battle Royale tournament organizers, analysts, and broadcast teams. It ingests match telemetry deterministically, computes team and player performance metrics, runs Monte Carlo win-probability simulations, and exports broadcast-ready PNG graphics and structured spreadsheets—all locally in the browser with zero external API keys or backend services required.

---

## Core Capabilities

- **Unified Tournament Workspace**: Configure Battle Royale tournament presets, custom scoring rules, team/player branding, and JSON workspace snapshot export/import.
- **Deterministic Data Ingestion (`DataInput`)**:
  - **Tactical Grid**: Spreadsheet-style live match editor with keyboard navigation and automatic calculations.
  - **CSV & Master CSV Import**: Bulk match and multi-match ingestion with schema mapping.
  - **Google Sheets Sync**: Direct public sheet URL / CSV feed ingestion.
- **Analytics Engine (`services/analyticsEngine.ts` & `services/analytics/`)**:
  - Team standings, kill/placement point breakdowns, and damage efficiency ratings.
  - Player carry classifications (`HARD_CARRY`, `PRIMARY`, `BALANCED`, `SYSTEM_COLLAPSE`), Z-score outlier detection, clutch/support ratings, and per-match telemetry fields.
  - Monte Carlo tournament simulation (`PredictionWidget`).
- **Live Match Lab & Statistics Mode**: Inspect per-match breakdowns, head-to-head team faceoffs, player leaderboards, Hall of Fame awards, team/player profiles, and multi-tab statistical charts.
- **Broadcast & Creative Studio (`BroadcastStudio` / `ExportRenderer`)**:
  - Pixel-accurate PNG generation via `html-to-image` across `16:9`, `9:16`, `1:1`, `4:3`, and `21:9` aspect ratios.
  - Multiple layout skeletons (`classic`, `sidebar`, `main_stage`, `analyst`, `story`, `statistics`) and themes (`protocol`, `paper`, `rose`, `intelligence`, `minimalist`).
  - Export views for standings, winner showcases, MVP highlights, Hall of Fame, top fraggers, team/player profiles, faceoffs, SDRR cards, and tactical intelligence briefings.
- **Data Portability (`services/exportEngine.ts`)**: Export tournament telemetry to Excel workbooks (`.xlsx`), PDFs, CSVs, and versioned `.json` workspace snapshots.

---

## Tech Stack

- **Framework**: React 19 + TypeScript + Vite
- **Styling**: Tailwind CSS
- **Charts & Icons**: Recharts, Lucide React
- **Animations**: Motion (`motion/react`)
- **Exports**: `html-to-image`, `jspdf`, `xlsx`

---

## Local Development

**Prerequisites:** Node.js (v18+ recommended)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server on `http://localhost:3000`:
   ```bash
   npm run dev
   ```
3. Type-check the project:
   ```bash
   npm run lint
   ```
4. Build for production:
   ```bash
   npm run build
   ```

---

## Project Structure

```text
.
├── App.tsx                  # Root layout and view orchestration
├── index.tsx                # React application entry point
├── index.html               # HTML shell, fonts, and Tailwind theme configuration
├── types.ts                 # Domain models (PlayerAtomic, PlayerDerived, MatchData, TeamData, Snapshot)
├── assets.ts                # Preset tournament assets and branding defaults
├── components/              # UI views (DataInput, PointsTable, Analytics, BroadcastStudio, LiveMatchLab, etc.)
│   ├── export/              # Export layout skeleton components
│   ├── ingestion/           # Tactical Grid, CSV, and Google Sheets ingestion panels
│   ├── live/                # Live Match Lab breakdown views
│   ├── mvp/                 # MVP showcase renderers
│   ├── statistics/          # Statistical sandbox, inspector, and visualizer sub-views
│   └── studio/              # Broadcast Studio sidebar, controls, and toolbar
├── services/
│   ├── analytics/           # Modular identity, match processor, aggregator, and Monte Carlo engine
│   ├── analyticsEngine.ts   # Barrel export for analytics services
│   ├── exportEngine.ts      # XLSX, CSV, and clipboard serialization
│   └── sampleData.ts        # Built-in tournament presets and sample telemetry
└── lib/                     # Workspace hooks, snapshot I/O, parsers, broadcast config, and theme engine
```
