# Data Dashboard — Project Context

## Project Overview
A Data Dashboard application that lets users upload CSV files, view the data in a table, and ask questions about their data in plain English using AI.

## Tech Stack
- **Frontend:** HTML, CSS, JavaScript (vanilla — no frameworks)
- **Backend:** Python + Flask
- **Database:** SQLite (single-file, local)
- **AI:** Claude API (Anthropic) — for natural language data queries

## Design System

### Theme
Dark theme by default with a light mode toggle.

### Colors
- **Background (dark):** `#0F172A`
- **Background (surface):** `#1E293B`
- **Text (primary):** `#F1F5F9`
- **Text (secondary):** `#94A3B8`
- **Accent (blue):** `#3B82F6`
- **Accent hover:** `#2563EB`
- **Border:** `#334155`
- **Success:** `#10B981`
- **Error:** `#EF4444`

### Typography
- **Font family:** `'Inter', -apple-system, BlinkMacSystemFont, sans-serif`
- **Headings:** semibold, larger sizes
- **Body:** regular weight, 16px base

### Spacing
- Consistent 8px grid (use multiples: 8px, 16px, 24px, 32px, 48px)
- Generous padding in cards/sections (24-32px)

### Interactivity
- Smooth transitions on all interactive elements (200ms ease)
- Visible hover states on buttons and clickable areas
- Subtle animations for state changes
- Focus rings on keyboard navigation

## File Structure
```
day-03-dashboard/
├── CLAUDE.md
├── frontend/
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── backend/          (coming Day 4)
│   └── app.py
└── data/             (coming Day 5)
```

## Responsive Design
- Mobile-first approach
- Breakpoints: 640px (mobile), 768px (tablet), 1024px (desktop)
- Touch-friendly tap targets (minimum 44px)

## Coding Conventions
- Vanilla JavaScript only — no React, Vue, or jQuery
- Use `const` and `let`, never `var`
- Semantic HTML5 elements (`<nav>`, `<main>`, `<section>`, etc.)
- CSS custom properties for all colors and spacing
- Keep functions small and focused

## Project Goals
- Build a clean, professional-looking dashboard UI
- Foundation for Week 1's capstone Data Dashboard App
- All interactions feel smooth and polished
- Code stays maintainable as we add features in Days 4-7
