# AquaSentinel Shared Design Tokens

Agreed visual language between the landing page (Srujan) and operational dashboard (Suchin).

## Color Palette

| Token | Hex | Usage |
|---|---|---|
| `--bg-abyss` | `#030A14` | Primary page canvas, deep hero base |
| `--bg-navy` | `#071324` | Section backgrounds, elevated panels |
| `--bg-marine` | `#0C1E38` | Card surfaces, glass base |
| `--bg-slate-blue` | `#122B4D` | Interactive hover surfaces |
| `--accent-cyan` | `#06B6D4` | Primary brand accent, flowing water highlights |
| `--accent-aqua` | `#22D3EE` | Active telemetry nodes, headline highlights |
| `--accent-sky` | `#38BDF8` | Subtle borders, links, focus rings |
| `--accent-ice` | `#A5F3FC` | Specular water reflections, subtle glows |
| `--status-healthy` | `#10B981` | Normal pressure/flow, confirmed resolution |
| `--status-warning` | `#F59E0B` | Suspected leak, valve shift notice |
| `--status-critical` | `#F43F5E` | Confirmed critical incident, hospital/school impact |
| `--text-primary` | `#F8FAFC` | Headings and primary copy |
| `--text-secondary` | `#CBD5E1` | Body paragraphs, descriptions |
| `--text-muted` | `#94A3B8` | Metadata, axis labels, timestamps |

## Typography

- **Display / UI Sans**: `Plus Jakarta Sans` (weights 500, 600, 700, 800) with fallback `Inter, system-ui, sans-serif`
- **Monospace / Telemetry**: `JetBrains Mono` (weights 400, 500, 600)

## Radii & Surfaces

- **Card Radius**: `16px` (`rounded-2xl`)
- **Hero / Feature Container Radius**: `24px` (`rounded-3xl`)
- **Pill / Badge Radius**: `9999px` (`rounded-full`)
- **Glass Surface**: `background: rgba(12, 30, 56, 0.65); backdrop-filter: blur(16px); border: 1px solid rgba(56, 189, 248, 0.16);`

## Routing Agreement

- **Landing Page**: `/`
- **Suchin's Operations Dashboard**: `/dashboard` (configurable via `NEXT_PUBLIC_DASHBOARD_ROUTE`)
