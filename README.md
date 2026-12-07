# JoinAI

Create a personal app hub called "Hub Produção" using React 18 + TypeScript + Tailwind + shadcn/ui + Supabase.

## Core concept
A private launcher — only I can access it. It lists all my Lovable apps (and any external URLs) as cards I can manage dynamically. No hardcoded app list; everything comes from the database.

---

## Auth
- Supabase Auth with two login options:
  1. Email/password
  2. Google OAuth via signInWithOAuth({ provider: 'google' }) with redirectTo pointing to the app's URL
- Login screen shows a "Entrar com Google" button (with inline Google SVG icon) and below a divider ("ou") the email/password form
- No sign-up screen — login only
- After any successful login, check if the authenticated user's email matches a single allowed email stored in VITE_ALLOWED_EMAIL
- If the email doesn't match, sign them out immediately and show "Acesso não autorizado"

---

## Database (Supabase)

Table: `apps`
- id: uuid (primary key, default gen_random_uuid())
- name: text (app display name)
- description: text (short description shown on card)
- url: text (the app's URL)
- icon_emoji: text (emoji used as icon, e.g. "🧠")
- category: text (e.g. "Trabalho", "Pessoal", "Ferramentas")
- is_active: boolean (default true — inactive apps are hidden)
- sort_order: integer (for manual ordering)
- created_at: timestamptz (default now())

Enable RLS. Policy: only the authenticated user with the allowed email can SELECT, INSERT, UPDATE, DELETE.

---

## UI — Main Hub Screen

After login:
- Header: hub title + logout button
- Category filter tabs (dynamic, built from distinct categories in the DB)
- App cards grid (responsive: 1 col mobile, 2 col tablet, 3-4 col desktop)

Each card shows:
- Large emoji icon (icon_emoji)
- App name (bold)
- Short description (muted text, 2 lines max)
- Category badge
- "Abrir" button → opens URL in new tab
- Edit / Delete icons (visible only to the authenticated owner)

---

## App Management (CRUD)

Floating "+" button (bottom right) opens a slide-over or dialog to add a new app with fields:
- Name
- Description
- URL
- Icon emoji (text input)
- Category (text input with suggestions from existing categories)
- Sort order (number)

Inline edit: clicking the edit icon on a card opens the same form pre-filled.
Delete: confirmation dialog before removing.

---

## Stack & constraints
- React 18 + TypeScript + Tailwind + shadcn/ui
- Supabase for auth and database
- Google OAuth is already enabled in Supabase — do not add any setup instructions or comments about enabling it
- No external icon libraries — use emoji as icons
- Clean, dark-friendly design
- All UI text in Portuguese (pt-BR)
- Seed the `apps` table with 2 example rows: ProduzAI (🧠, category "Trabalho") and Produtrelo (📋, category "Trabalho")

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://joinai.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/d383a2f6-6d70-48f6-857a-427d00a71c2e).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
