# Design System & UX Specification — `mysuru-jan11`

## 1. Visual Direction & UI Taste
- **Archetype:** Dark, map-first social companion inspired by Snapchat Snap Map.
- **Mood:** Crisp, lightweight, mobile-native, high-contrast over a dark vector map. No SaaS clutter or heavy sidebars.
- **60-30-10 Color Rule:**
  - **60% Base:** `#0E1117` canvas, `#131820` dark CartoDB basemap.
  - **30% Surfaces:** `rgba(22, 27, 36, 0.96)` with `1px solid rgba(255, 255, 255, 0.08)` borders and `backdrop-filter: blur(8px)`.
  - **10% Accents:**
    - Primary Highlight / Friend Pin: `#FFFC00` (Snap Yellow — active card border, Friend star/pill, `IN_TRANSIT` polyline).
    - Transit / Route Blue: `#3B82F6` (`REACHED_CITY` / `EN_ROUTE_CAMPUS`).
    - Arrived / Live Green: `#22C55E` (`ON_CAMPUS` pulsing indicator & live dot).
- **Typography:** System UI stack (`Inter`, `-apple-system`, `BlinkMacSystemFont`, `"Segoe UI"`, `Roboto`, sans-serif) with `tabular-nums` for ETAs, train numbers, and counts.

## 2. Approved Frontend Libraries (`apps/web`)
| Purpose | Library | Notes |
| :--- | :--- | :--- |
| Framework & Build | `react`, `typescript`, `vite` | Installed via `pnpm` |
| Styling & Primitives | `tailwindcss`, `shadcn/ui` (`@radix-ui/*`) | Dialog, Drawer (`vaul`), Tooltip, Badge, Button, Input, Select |
| Interactive Map | `leaflet`, `react-leaflet`, `@types/leaflet` | Dark CartoDB tile layer (`dark_all`), no API key required |
| Icons | `lucide-react` | Minimal 16–20px stroke icons |
| Motion | `framer-motion` | Smooth card expand, drawer slide-up, emote position transitions |
| Data Fetching | `@tanstack/react-query` | Manages `/api/me`, `/api/travelers`, optimistic friend toggles |
| Forms & Validation | `react-hook-form`, `zod`, `@hookform/resolvers` | Shared Zod schemas from `packages/shared` |

## 3. Core Layout Split (Mobile & PC)
See [docs/responsiveness.md](responsiveness.md) for full Mobile (`< 768px`) and PC (`>= 768px`) layout diagrams, left-panel expand arrow behavior, and pagination rules.
1. **Mobile (`< 768px`):** Map occupies top ~58–62% `vh` with floating top pill bar (`Infosys Mysuru · Jan 11` live dot + `All Peers` button); bottom hovering tray shows up to 10 `JourneyToastCard` items (`is_friend = 1` first, then `updated_at DESC`), ending with **`Show More (N+ Peers) →`** to open the chat-style `DirectoryDrawer`.
2. **PC (`>= 768px`):** Map occupies `100vw × 100vh`; hovering `JourneyToastCard` stack sits on the **left side** with an **expand/collapse arrow** that opens the panel to full screen height for scrolling through paginated entries.

## 4. Component Specifications
- **`JourneyToastCard`:** Full width minus `12px` horizontal padding, `rounded-2xl`, `3px solid #FFFC00` left accent if friend. Header has `38px` emoji `AvatarBadge`, name/star, `college · origin` subtitle, status chip, and `FriendButton` (`+ Add` / `Friend`). Clicking expands inline transport, boarding, ETA, and `location_note`, and zooms the map. Contacts are **not** shown immediately on expand; instead, the expanded card includes a **`Show Contacts`** button that toggles the optional contact chips if any were provided, or displays an appropriate empty-state message (e.g., *"No contact details shared by this peer."*) when none exist.
- **`DottedJourneyTrack`:** `2px dashed rgba(255,255,255,0.22)` line with 4 milestone nodes (`Origin`, `Transit`, `Mysuru`, `Infosys`) and a floating emoji pin mapped by status progress (`PLANNING`: 5%, `BOARDING`: 15%, `IN_TRANSIT`: 42%, `REACHED_CITY`: 68%, `EN_ROUTE_CAMPUS`: 84%, `ON_CAMPUS`: 100%). Hover/tap reveals transport tooltip.
- **`DirectoryDrawer`:** Full-screen slide-up sheet with search input, filter pills (`All`, `Friends`, `MAIT`, `Delhi/NCR`, `On Campus`), and compact chat-list rows with one-tap `FriendButton`. Tapping a row closes the drawer, selects the card, and zooms the map.
- **`OnboardingModal`:** Triggered when an unauthenticated user clicks `+ Add Friend` or `+ Add My Status`. Required: Name, Origin City, Travel Mode, Current Status, Emoji Avatar. Collapsible optional: College, Transport Ref, ETAs, Location Note, and Discretionary Contacts. Includes public-board privacy note.

## 5. UX Guardrails
- **Zero `localStorage` state:** All user and friendship data comes from `/api/me` and `/api/travelers` via the `HttpOnly` cookie.
- **Optimistic UI:** Authenticated friend toggles reorder immediately and roll back with a toast on error.
- **Touch targets:** Minimum `36px–40px` height on all interactive controls.
