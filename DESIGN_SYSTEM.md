# Explotate — Design System Rules (Figma MCP Integration)

> **Figma File:** [Explotate — Mobile 3D App](https://www.figma.com/design/nxueNnDFdRyzcrtepKjYlv) (`fileKey: nxueNnDFdRyzcrtepKjYlv`)
> **Aesthetic:** Dark Liquid Glass (Obsidian Canvas + Luminous Purple Accents) + Gooey Metaball Navigation + Three.js Interactive Sculpture

---

## 1. Token Definitions

Design tokens are defined as CSS custom properties, `@theme inline` font bindings, and `@layer components` utility classes inside `src/app/globals.css`, paired with Google Font CSS variables in `src/app/layout.tsx` and Capacitor background tokens in `capacitor.config.ts`.

### Color Tokens (`src/app/globals.css`)
- **Canvas & Glass Surfaces:**
  - `--bg-obsidian`: `#050608` (Root viewport & Capacitor `backgroundColor`)
  - `--glass-surface`: `rgba(20, 23, 30, 0.72)`
  - `--glass-recessed`: `rgba(0, 0, 0, 0.36)` (`.glass-recessed` sunken inputs/bars use `rgba(0, 0, 0, 0.38)` with `1px solid rgba(255, 255, 255, 0.07)`)
  - `.bg-liquid-canvas`: Layered purple/cyan radial glows over `#0A0910` → `#050608`
  - `.glass-card`: `linear-gradient(160deg, rgba(255,255,255,0.075) 0%, rgba(255,255,255,0.025) 100%)` with `backdrop-filter: blur(22px)` and `1px solid rgba(255, 255, 255, 0.11)`
  - `.glass-card-accent`: Purple-tinted card for completed habits today (`rgba(168, 85, 247, 0.16)` → `rgba(126, 34, 206, 0.05)`)
  - `.glass-card-violet`: Friction / negative mood entry card (`rgba(139, 92, 246, 0.14)` → `rgba(91, 33, 182, 0.04)`)
  - `.glass-card-warm`: Warning / confirmation card (`rgba(251, 191, 36, 0.10)` → `rgba(255, 255, 255, 0.03)`)
- **Ink / Text:**
  - `--ink-light`: `#F8FAFC` (Primary headings & copy)
  - `--ink-muted`: `#94A3B8` (Secondary metadata & labels)
  - `#64748B` (Placeholders, completed strikethrough text, subtle chevrons)
- **Purple Brand & Interactive Accents:**
  - `--purple-core`: `#A855F7`
  - `--purple-edge`: `#7E22CE`
  - `.btn-liquid-accent` / `.liquid-progress-fill`: `#B469FF` → `#8B3DFF` → `#651FFF` and `#7E22CE` → `#A855F7` → `#D8B4FE`
  - `.btn-liquid-danger`: `rgba(239, 68, 68, 0.26)` → `rgba(239, 68, 68, 0.12)` with `#FCA5A5` text

```css
/* src/app/globals.css */
:root {
  --bg-obsidian: #050608;
  --glass-surface: rgba(20, 23, 30, 0.72);
  --glass-recessed: rgba(0, 0, 0, 0.36);
  --ink-light: #F8FAFC;
  --ink-muted: #94A3B8;
  --purple-core: #A855F7;
  --purple-edge: #7E22CE;
}
```

### Typography (`src/app/layout.tsx` & `src/app/globals.css`)
- **Display / Headings (`.font-display`):** `Space Grotesk` (`--font-display`, weights `600`, `700`), `-0.02em` tracking.
- **Body UI:** `Plus Jakarta Sans` (`--font-sans`, weights `400`–`800`) with Apple/Windows system font fallbacks.
- **Tabular Numbers (`.font-mono-num`):** `JetBrains Mono` (`--font-mono`, weights `500`, `700`) with `font-variant-numeric: tabular-nums` for timers (`00:00`), percentages, and streaks.

### Elevation, Motion & Radius Tokens (`src/app/globals.css`)
- **Liquid Press Physics (`.btn-liquid`):** `180ms cubic-bezier(0.34, 1.56, 0.64, 1)` scaling to `0.95` on `:active`.
- **Dock Gooey Filter (`LiquidNavDock.tsx`):** SVG `#explotate-liquid-goo` (`feGaussianBlur` + `feColorMatrix` + `feComposite`) bridging leading (`#A855F7`) and trailing (`#8B3DFF`) droplets.
- **Animations:** `sheet-up` (bottom sheets), `liquid-pop` (tab/detail transitions and toasts), `float-3d` (3D fallback orb).
- **Corner Radii:** Desktop outer frame `44px`, compact hero & checklist cards `22px`, feature cards `24px`–`28px`, icon squircles `16px` (`rounded-2xl`) to `18px`, controls & dock `9999px` (`rounded-full`).

---

## 2. Component Library

Components live in `src/components/` as React 19 Client Components (`"use client"`). There is no Storybook; components are organized around the 4-tab mobile shell and shared liquid primitives:

- `src/components/ExplotateApp.tsx`: Root `430px` mobile shell (`h-dvh`), frosted Dark Liquid Glass header with quick `+` habit trigger, toast portal above the dock, onboarding/auth routing, tab router (`Hoy`, `Repaso`, `Hábitos`, `Cuenta`), and `HabitDetailView` router.
- `src/components/WelcomeSlides.tsx`: 3-slide swipeable Dark Liquid Glass onboarding carousel with immediate local start (`Empezar ahora`) or account sign-in entry.
- `src/components/AuthScreen.tsx`: Google OAuth + Email/Password sign-in & sign-up screen with back navigation and local guest fallback.
- `src/components/LiquidNavDock.tsx`: Reusable 4-tab bottom dock with SVG Gooey metaball sliding indicator and `safe-area-inset-bottom` clearance.
- `src/components/LiquidSegmentedControl.tsx`: Reusable sliding elastic pill segmented selector used across `Repaso`, `Hábitos`, `HabitDetailView`, `AuthScreen`, and `HabitFormModal`.
- `src/components/TodayTab.tsx`: Compact daily progress strip with `DottedWaveBg` Canvas 2D dot-wave background, interactive **Metas diarias** checklist (`Hoy` / `Diaria` goals), and time-slot habit list (`Mañana`, `Tarde`, `Noche`).
- `src/components/DottedWaveBg.tsx`: Lightweight 2D Canvas dot-matrix wave animation inspired by Figma's `Liquid Metal` + `dotted pattern` (compatible with iOS Safari, Android WebView, and desktop).
- `src/components/ReviewTab.tsx`: Habit-grouped daily review view (`Para repasar` default, `Todas`, `Desánimo`) with search, `#tag` filters, daily `Marcar repasado` check, and `No repasar más` toggle.
- `src/components/HabitsTab.tsx`: Full habit CRUD manager with slot filter, 14-day progress bars, and inline delete confirmation.
- `src/components/HabitDetailView.tsx`: Per-habit workspace with live timer, manual/anti-laziness rescue logger, self-imposed goals (`Hoy`, `Diaria`, `Mañana`, `Semana`), `.ics` calendar export, and free-text / negative journal with review toggle.
- `src/components/HabitFormModal.tsx`: Bottom-sheet modal for creating and editing habits.
- `src/components/AccountTab.tsx`: Local user profile (`userId`), `.MD` (Obsidian-ready) / `.JSON` backup exports, day simulator (`Ir al Día N+1`), and PWA install instructions.

### Figma Reference Nodes (`nxueNnDFdRyzcrtepKjYlv`)
- **Page `0:1` (`🎨 Design System`):**
  - `1:45` (`Button/3D Pill`), `1:46` (`Header/Mobile 3D`), `1:56` (`Nav/Bottom Dock 3D (Segmented)`), `1:77` (`Card/Habit 3D`), `1:88` (`Card/Stat Tile 3D`), `1:92` (`Orb/3D Hero Widget`), `4:53` (`Segmented Control`).
  - `11:20` (`profile-card`): Added reference template card (`Profile-card` `11:21`, `animated-shader` `11:24`, `ditted effect ` `11:22`, `Kenny Deniel` `11:42` / `Visual Designer` `11:43`, social links `11:27`).
- **Page `1:2` (`📱 Pantallas Mobile`):** Mobile screen mockups aligned to the 4-tab layout.

---

## 3. Frameworks & Libraries

- **UI Framework:** Next.js `16.4.6` (App Router, Turbopack, `cacheComponents` & `partialPrefetching` for web, conditional `output: "export"` via `STATIC_EXPORT=true` in `next.config.ts`) + React `19.3.0`.
- **Language:** TypeScript `^5` (`src/types/explotate.ts`).
- **Styling:** Tailwind CSS `4.3.3` via `@tailwindcss/turbopack` (`@import "tailwindcss";` in `src/app/globals.css`).
- **Backend & Auth:** `@supabase/supabase-js` + `@supabase/ssr` (Google OAuth + Email/Password + RLS cloud sync).
- **Procedural FX:** Lightweight 2D Canvas dot-wave renderer in `DottedWaveBg.tsx` (cross-browser safe for iOS Safari).
- **Icons:** `lucide-react` `^1.82.0`.
- **Mobile Packaging:** Capacitor `^9.0.0` (`@capacitor/core`, `@capacitor/cli`, `@capacitor/android`, `webDir: "out"` in `capacitor.config.ts`).
- **State Persistence:** `useSyncExternalStore` + `localStorage` + Supabase sync (`src/hooks/useExplotateStore.ts`).

---

## 4. Asset Management

- Static PWA assets live in `public/`:
  - `public/icon.svg`: Vector app icon referenced in `src/app/layout.tsx` and `public/manifest.webmanifest`.
  - `public/manifest.webmanifest`: Standalone portrait PWA manifest.
- Next.js `next.config.ts` sets `images: { unoptimized: true }` when `STATIC_EXPORT=true` for Capacitor Android builds.
- No external CDN is used in Phase 1; habit icons use Unicode emojis inside `.glass-icon` containers and UI icons use `lucide-react`.

---

## 5. Icon System

- All UI icons are imported directly from `lucide-react` (e.g., `CalendarCheck`, `BookOpenCheck`, `Layers`, `User`, `Plus`, `Check`, `ChevronRight`, `Clock`, `Flame`, `Target`, `EyeOff`, `Repeat`, `Search`, `Trash2`, `Zap`).
- Standard sizes: `h-3 w-3` / `h-3.5 w-3.5` (inline badges/actions), `h-4 w-4` (buttons/header), `h-4.5 w-4.5` (logo/dock).
- Habit avatars use single Unicode emojis inside `40×40` (`h-10 w-10`) or `48×48` (`h-12 w-12`) `.glass-icon` rounded-2xl containers.

---

## 6. Styling Approach & Responsiveness

- **Methodology:** Tailwind CSS v4 utility classes paired with Dark Liquid Glass component classes inside `@layer components` in `src/app/globals.css`.
- **Mobile-First Shell:** Centered `max-w-[430px]` phone frame (`h-dvh` on mobile, `sm:h-[852px] sm:rounded-[44px] sm:border sm:border-white/15` on desktop) with `.no-scrollbar` vertical scrolling inside `<main>`.
- **Safe Areas:** `viewportFit: "cover"` in `src/app/layout.tsx` and `pb-[max(0.75rem,env(safe-area-inset-bottom))]` in `LiquidNavDock.tsx`.

---

## 7. Project Structure

```text
explotate/
├── android/                     # Capacitor Android project (ignored by ESLint)
├── public/
│   ├── icon.svg
│   └── manifest.webmanifest
├── src/
│   ├── proxy.ts                 # Next.js 16 Supabase session refresh proxy
│   ├── app/
│   │   ├── auth/                # callback (PKCE) & confirm (OTP) route handlers
│   │   ├── globals.css          # Dark Liquid Glass tokens, glass cards, animations
│   │   ├── layout.tsx           # Google Fonts (Space Grotesk, Plus Jakarta, JetBrains Mono) + PWA meta
│   │   └── page.tsx             # Entry page rendering <ExplotateApp />
│   ├── components/
│   │   ├── ExplotateApp.tsx     # App shell, onboarding/auth routing, header, toast portal
│   │   ├── WelcomeSlides.tsx    # 3-slide onboarding carousel
│   │   ├── AuthScreen.tsx       # Google + Email/Password auth UI
│   │   ├── LiquidNavDock.tsx    # Bottom Gooey Liquid Glass 4-tab dock
│   │   ├── LiquidSegmentedControl.tsx
│   │   ├── TodayTab.tsx         # Compact progress hero (DottedWaveBg), daily goal checks, slot habits
│   │   ├── DottedWaveBg.tsx     # Lightweight 2D Canvas dot-matrix wave background
│   │   ├── ReviewTab.tsx        # Habit-grouped daily reviews, search & tag filters
│   │   ├── HabitsTab.tsx        # Habit CRUD management & 14-day bars
│   │   ├── HabitDetailView.tsx  # Per-habit timer, goals, .ics reminder & notes log
│   │   ├── HabitFormModal.tsx   # Create/edit habit bottom sheet
│   │   └── AccountTab.tsx       # Cloud status, sign out, .MD/.JSON backup & PWA guide
│   ├── hooks/
│   │   └── useExplotateStore.ts # External store synced to localStorage + Supabase
│   ├── lib/
│   │   ├── supabase/            # Browser, server, proxy & sync helpers
│   │   ├── habits.ts            # Pure helpers (#hashtags, .ics export, Markdown backup)
│   │   └── seed.ts              # Clean initial state (empty habits/entries)
│   └── types/
│       └── explotate.ts         # TypeScript domain contracts
├── capacitor.config.ts
├── eslint.config.mjs
├── next.config.ts
└── DESIGN_SYSTEM.md
```
