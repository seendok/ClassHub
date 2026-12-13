# THS 1c – ClassHub

Klassenplattform der THS 1c (Benedict-Schule Zürich): Dashboard, Kalender, Stundenplan, Prüfungen, Absenzen, Notenrechner nach HKB, Ferien – mit eigenem Login für alle.

**Wer sieht was?**

| | Alle | Admin (Besar Djelili) | Nur die Person selbst |
|---|---|---|---|
| Prüfungen, Kalender, Stundenplan, Ferien | lesen | lesen + ändern | |
| Öffentliche Einträge (für die Klasse) | lesen, eigene ändern | alle ändern | |
| Private Einträge | | | ✓ |
| Noten / Notenrechner | | | ✓ |
| Absenzen | | alle | eigene |

Das wird von der Datenbank selbst durchgesetzt (Row Level Security), nicht nur von der Website.

---

## Einrichten (einmalig, ca. 20 Minuten)

### 1. Supabase-Projekt anlegen (gratis)

1. Auf [supabase.com](https://supabase.com) mit dem GitHub-Konto anmelden → **New project**.
   Name z. B. `classhub`, Region **Central EU (Frankfurt)** oder **Zurich**, ein Datenbank-Passwort wählen (gut aufbewahren).
2. **SQL Editor** → **New query** → den ganzen Inhalt von [`supabase/schema.sql`](supabase/schema.sql) einfügen → **Run**. Es muss «Success» erscheinen.
3. **Authentication → Sign In / Providers → Email**: **«Allow new users to sign up» ausschalten** und speichern.
   Wichtig: Sonst könnte sich jede beliebige Person selbst ein Konto erstellen.
4. **Project Settings → API Keys** (bzw. **Data API**) – dort findest du drei Werte:
   - **Project URL** (`https://….supabase.co`)
   - **publishable key** bzw. **anon key** – darf öffentlich sein
   - **secret key** bzw. **service_role key** – **geheim!** Nie ins Repository, nie in den Chat.

### 2. Repository auf GitHub

1. Neues Repository erstellen (z. B. `classhub`), den Inhalt dieses Ordners hochladen.
2. **Settings → Secrets and variables → Actions → New repository secret**, zwei Secrets:
   - `VITE_SUPABASE_URL` = Project URL
   - `VITE_SUPABASE_ANON_KEY` = publishable/anon key
3. **Settings → Pages → Source: «GitHub Actions»**.
4. Unter **Actions** den Workflow «Website veröffentlichen» starten (oder einfach etwas pushen).
   Nach 1–2 Minuten ist die Seite unter `https://DEIN-NAME.github.io/classhub/` online.

### 3. Konten und Startdaten anlegen

Einmal auf deinem Computer (Node.js 20+ nötig) – oder in GitHub unter **Code → Codespaces** direkt im Browser:

```bash
npm install
SUPABASE_URL="https://….supabase.co" SUPABASE_SERVICE_ROLE_KEY="dein-secret-key" npm run setup
```

Windows (PowerShell):

```powershell
npm install
$env:SUPABASE_URL="https://….supabase.co"; $env:SUPABASE_SERVICE_ROLE_KEY="dein-secret-key"; npm run setup
```

Das Skript
- legt die 20 Konten an (Admin: `besar.djelili`),
- spielt Prüfungsplan, Ferien, Sport, Coaching und Stundenplan ein,
- schreibt die Startpasswörter in **`konten.csv`** (nur auf deinem Computer – wird nicht hochgeladen).

Verteile die Startpasswörter einzeln, nicht im Klassenchat. Beim ersten Login muss jede/r ein eigenes Passwort wählen.

> In Codespaces: `konten.csv` danach herunterladen und im Codespace löschen.

## Anmelden

- **Benutzername:** `vorname.nachname` in Kleinbuchstaben, Umlaute ausgeschrieben – z. B. `besar.djelili`, `nicolas.fueglister`, `maximilian.vonrechenberg`.
  «Besar Djelili» mit Leerzeichen funktioniert auch.
- **Passwort:** das Startpasswort aus `konten.csv`, danach das eigene.

## Konten verwalten (Admin)

```bash
# Passwort vergessen → neues Startpasswort
SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… node scripts/setup.mjs --reset vorname.nachname

# Neue Person in der Klasse
SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… node scripts/setup.mjs --add "Vorname Nachname"
```

Konto löschen: Supabase → Authentication → Users → Benutzer löschen (seine Daten werden mitgelöscht).

## Lokal entwickeln

```bash
cp .env.example .env.local   # Werte eintragen
npm install
npm run dev
```

Ohne `.env.local` startet eine Vorschau ohne Datenbank (nichts wird gespeichert).
Tests: `npm test`.

## Technik

React 18, TypeScript, Tailwind CSS, Recharts, Supabase (Postgres, Auth, Realtime), Vite, GitHub Pages.
Schweizer Datumsformat, Zeitzone Europe/Zurich, ISO-Kalenderwochen, Schweizer Notensystem 1.0–6.0.
