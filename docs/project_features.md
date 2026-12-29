# Project Features — `mysuru-jan11`

## P0 (Must-Have for Jan 9 Launch)
- **Live Map + Top-10 Toast Cards:** Full-bleed dark Leaflet map occupying top ~58–62% `vh`, bottom scrollable stack of up to 10 rectangular `JourneyToastCard` items. Friends are pinned first, then `updated_at DESC`.
- **Dotted Journey Track & Tooltips:** Horizontal dashed line with 4 milestone nodes (`Origin → Transit → Mysuru → Infosys`), moving user emoji pin, and tooltip revealing transport mode/ref/time on hover or tap.
- **Card Expansion & Auto-Zoom Map State Machine:** Clicking a card expands inline details and zooms the map to India route (`IN_TRANSIT`), Mysuru/BLR corridor (`REACHED_CITY` / `EN_ROUTE_CAMPUS`), or Infosys Campus (`ON_CAMPUS`).
- **Snapchat Chat-Style Directory (`See More`):** Full-screen slide-up drawer listing all registered peers with live search, filter pills (`All`, `Friends`, `MAIT`, `Delhi/NCR`, `On Campus`), and one-tap `+ Add` friend toggles.
- **Auth-by-Status Cookie Onboarding:** Clicking **`+ Add Friend`** or **`+ Add My Status`** without a valid `mysuru_sid` cookie opens `OnboardingModal`. Submitting creates the normalized DB rows, sets the `HttpOnly` cookie, and automatically adds `initial_friend_id` in one round-trip.
- **Discretionary Contacts (`Show Contacts`):** All contact fields (`phone`, `email`, `linkedin_url`, `instagram_handle`, `telegram_handle`) are strictly optional and live in `user_contacts`. Expanded `JourneyToastCard` items hide contacts behind a **`Show Contacts`** button; tapping it reveals shared contact chips or displays an appropriate message if the peer shared no contacts.
- **Status Switcher:** Authenticated users can quickly flip status (`PLANNING` → `BOARDING` → `IN_TRANSIT` → `REACHED_CITY` → `EN_ROUTE_CAMPUS` → `ON_CAMPUS`) and update `location_note` or `free_to_meet`.

## P1 (Nice-to-Have / Post-Arrival)
- **Mini Status Feed (`/api/updates`):** Short 160-character cohort pings tagged `TRANSIT`, `CAB_SPLIT`, `FOOD_COURT`, `MEETUP`, or `GENERAL`.
- **Transport Overlap Highlight:** Quick filter to group peers sharing the exact same train/flight number (e.g., `12782 Swarna Jayanti`).
