# Responsive Layout & Viewport Specification — `mysuru-jan11`

Defines how the Snapchat-style map-first interface adapts between **Mobile** and **PC (Desktop)** viewports while preserving the same components, `JourneyToastCard` items, and map camera state machine.

## 1. Breakpoints
- **Mobile:** `< 768px` (primary launch target: WhatsApp/Telegram mobile web browsers, `375px–430px`)
- **PC / Desktop:** `>= 768px` (`md:` / `lg:` — laptops and desktops)

---

## 2. Mobile Layout (`< 768px`) — Bottom Hovering Tray + Chat-Style Drawer

```text
┌───────────────────────────┐
│ [Live · Infosys Mysuru]   │
│                           │
│    Dark Leaflet Map       │
│    (Main Screen ~60% vh)  │
│                           │
│  [Camera Context Pill]    │
├───────────────────────────┤
│ ┌───────────────────────┐ │
│ │ JourneyToastCard #1   │ │  ← Hovering bottom stack
│ └───────────────────────┘ │    (Friends pinned first,
│ ┌───────────────────────┐ │     up to 10 cards)
│ │ JourneyToastCard #2   │ │
│ └───────────────────────┘ │
│ [  Show More (N+ Peers) ] │  ← Opens chat-style DirectoryDrawer
└───────────────────────────┘
```

- **Map Region:** Occupies the main screen (top ~58–62% `vh`, or full-bleed canvas behind the bottom sheet).
- **Hovering Bottom Cards:** Scrollable stack of up to **10** `JourneyToastCard` items anchored at the bottom (`rounded-t-2xl` / floating cards with `12px` horizontal padding).
- **Show More (`DirectoryDrawer`):** Tapping **Show More** slides up a full-screen Snapchat chat-style UI listing all peers with live search, filter pills (`All`, `Friends`, `MAIT`, `Delhi/NCR`, `On Campus`), one-tap `+ Add` friend toggles, and paginated infinite scrolling.

---

## 3. PC / Desktop Layout (`>= 768px`) — Full-Bleed Map + Left Hovering Panel

```text
┌──────────────────────────────────────────────────────────┐
│ ┌───────────────────────┐   [Infosys Mysuru · Jan 11]    │
│ │ Hovering Cards Stack  │                                │
│ │ ┌───────────────────┐ │                                │
│ │ │ JourneyToastCard  │ │      Full-Bleed Dark           │
│ │ └───────────────────┘ │      Leaflet Map               │
│ │ ┌───────────────────┐ │      (100vw × 100vh)           │
│ │ │ JourneyToastCard  │ │                                │
│ │ └───────────────────┘ │                                │
│ │   [ ↓ Expand All ]    │ ← Arrow toggles full-height    │
│ └───────────────────────┘   scrollable panel             │
└──────────────────────────────────────────────────────────┘
```

- **Map Region:** Occupies the **entire screen** (`100vw × 100vh`) as the primary canvas.
- **Left Hovering Card Stack:**
  - Anchored on the **left side** (`top: 16px`, `left: 16px`, width `380px–420px`) floating over the map with glassmorphic surface (`rgba(22, 27, 36, 0.96)`, `backdrop-filter: blur(8px)`, `1px solid rgba(255, 255, 255, 0.08)`).
  - **Collapsed State (Default):** Shows the compact hovering stack (up to 10 `JourneyToastCard` items, friends pinned first) occupying partial height so the map remains open underneath and to the right.
  - **Expand Arrow Control:** An **arrow button** (`ChevronDown` / `Maximize2` → `ChevronUp` / `Minimize2`) on the left panel expands it to **full screen height** (`calc(100vh - 32px)`), revealing search/filter pills and **all entries via vertical scrolling** (paginated via `limit` + `offset`).
- **Map Camera Padding on PC:** When `fitBounds` or `flyTo` runs on `>= 768px`, apply left padding (`paddingTopLeft: [440, 48]`) so route polylines and campus markers remain centered in the visible right-hand map area rather than hidden behind the left hovering panel.

---

## 4. Pagination Behavior Across Viewports
- **Initial Hovering Tray (Mobile & PC Collapsed):** Requests `GET /api/travelers?limit=10&offset=0` so the first screen loads fast with friends pinned first.
- **Expanded Scrolling (Mobile `DirectoryDrawer` & PC Full-Height Left Panel):** Uses paginated fetches (`limit=20`, incrementing `offset=20, 40, ...`) triggered by scroll-near-bottom (`IntersectionObserver`) or a fallback **Load More** button until `offset + items.length >= total`.
