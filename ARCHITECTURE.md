# Architecture Description: Tactical Analytics Engine
**Project Name:** FragLab / Tactical Analytics
**Compliance Standard:** ISO/IEC/IEEE 42010:2011
**Status:** Baseline Documentation

---

## 1. Introduction & Scope
This document provides a formal architectural description for the Tactical Analytics Engine, a high-performance web application designed for competitive Battle Royale telemetry analysis, tournament stage tracking, and real-time statistics generation.

## 2. Stakeholders & Concerns
| Stakeholder | Primary Concerns |
| :--- | :--- |
| **Tournament Organizers** | Data integrity, operational speed, match/stage management. |
| **Data Analysts** | Statistical accuracy, trend identification, exportability. |
| **Developers** | Modularity, type safety, state atomicity, performance. |
| **End Users** | Visual clarity, responsive interaction, real-time feedback. |

## 3. Architecture Viewpoints

### 3.1 Functional Viewpoint (Logical Architecture)
The system is built on a **Modular Micro-SPA** architecture, where internal "Modes" operate as isolated logical units within a shared global state container.

- **Ingestion Layer**: Sanitizes raw input (CSV/JSON) into standardized `PlayerAtomic` frames.
- **Analytics Core**: Pure functional engine responsible for point calculations, Z-score normalization, and performance metrics.
- **Visualization Tier**: High-contrast, accessibility-compliant UI components rendering processed telemetry.

### 3.2 Information Viewpoint (Data Architecture)
Data flows through three distinct states of maturity:
1. **Raw Ingest**: Unstructured string/CSV data.
2. **Atomic Schema (`MatchData`)**: Standardized telemetry with day and match metadata tags.
3. **Aggregated Schema (`TeamData`)**: Competitive leaderboards derived via the `services/analytics/` transformation pipeline.

### 3.3 Development Viewpoint (Structural Implementation)
```text
.
├── components/    # Functional UI modules (DataInput, PointsTable, BroadcastStudio, TeamProfile, etc.)
├── services/      # Pure logic (analytics/, analyticsEngine.ts, exportEngine.ts, sampleData.ts)
├── lib/           # Workspace hooks, snapshot I/O, parsers, image utilities, and theme engine
├── types.ts       # Domain-driven design (DDD) core interfaces
├── assets.ts      # Built-in tournament preset assets and branding defaults
└── App.tsx        # Root view orchestration wired to useTournamentWorkspace
```

## 4. Architectural Rationale

### 4.1 Structural Hierarchy
The system follows a strict 3-tier indexing model:
1. **Day**
2. **Match**
3. **Player Sequence**

## 5. Decision Records (ADR)
- **ADR-001**: Use of Lucide-React for consistent visual iconography.
- **ADR-002**: Use of `useMemo` for real-time leaderboard aggregation to maintain 60FPS UI performance during large data processing.
- **ADR-003**: Selection of Tailwind CSS to minimize runtime overhead and ensure design consistency.
- **ADR-004**: Pure client-side SPA architecture with deterministic analytics and JSON snapshot persistence.

## 6. System Constraints
- **Runtime**: Browser-native React 19 + TypeScript + Vite (no backend or external API keys required).
- **Styling**: Tailwind CSS (Utility-first styling for performance).
- **Ingress**: Port 3000 (Vite development server).

