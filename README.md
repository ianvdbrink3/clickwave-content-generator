# Clickwave Content Generator

Next.js webapp voor het genereren en publiceren van WordPress content via Claude AI.

## Stack

- **Next.js 16** App Router + TypeScript
- **Vercel KV** — brand profiles opslaan
- **Anthropic Claude API** — content genereren + huisstijl detecteren
- **WordPress REST API** — content als draft publiceren

## Lokaal draaien

```bash
npm install
cp .env.local.example .env.local  # vul je keys in
npm run dev
```

Ga naar `http://localhost:3000` — je wordt doorgestuurd naar `/login`.

## Environment variables

| Variabele | Beschrijving |
|-----------|-------------|
| `ANTHROPIC_API_KEY` | Claude API key (`sk-ant-...`) |
| `KV_REST_API_URL` | Vercel KV URL (automatisch bij Vercel) |
| `KV_REST_API_TOKEN` | Vercel KV token (automatisch bij Vercel) |
| `APP_PASSWORD` | Wachtwoord voor de tool (zelf kiezen) |

## Deployment op Vercel

1. Push naar GitHub
2. Importeer repo op [vercel.com](https://vercel.com)
3. Ga naar **Storage → Create Database → KV** en koppel aan project
4. Voeg toe onder **Settings → Environment Variables**:
   - `ANTHROPIC_API_KEY`
   - `APP_PASSWORD`
5. Redeploy

### Optioneel: custom domein

Vercel Dashboard → Project → Settings → Domains → voeg `content.clickwave.nl` toe.
DNS: CNAME `content` → `cname.vercel-dns.com`

## Eerste klant onboarden

### WordPress voorbereiding (op de klantsite)

1. WP Admin → Gebruikers → Nieuw toevoegen
   - Naam: `Clickwave Bot`, rol: **Editor**
2. Ga naar het profiel van die gebruiker
3. Scroll naar **Application Passwords**
4. Naam: `Content Generator` → klik **Nieuw toevoegen**
5. **Kopieer het wachtwoord** (wordt maar één keer getoond)

### In de tool

1. **Nieuwe klant** → naam + URL invullen
2. Klik **Detecteer huisstijl** — wacht 15-30 sec
3. Controleer/corrigeer de gedetecteerde stijl
4. Vul WordPress credentials in → **Test connectie**
5. Voeg 2-3 referentie-URLs toe
6. Sla op → **Genereer content** → test een artikel
7. Publiceer als draft → controleer in WP Admin

## Routes

| Route | Functie |
|-------|---------|
| `/` | Dashboard — alle klanten |
| `/brands` | Tabeloverzicht |
| `/brands/new` | Nieuw brand aanmaken |
| `/brands/[id]` | Brand bewerken |
| `/brands/[id]/generate` | Content genereren |
| `/login` | Inloggen |

## API endpoints

| Endpoint | Methode | Functie |
|----------|---------|---------|
| `/api/brands` | GET, POST | Alle brands / nieuw brand |
| `/api/brands/[id]` | GET, PUT, DELETE | Brand CRUD |
| `/api/scrape-brand` | POST | Huisstijl detecteren via AI |
| `/api/generate` | POST | Content genereren via Claude |
| `/api/publish` | POST | Publiceren naar WordPress |
| `/api/test-wp` | POST | WP connectie testen |
| `/api/wp-categories` | POST | WP categorieën ophalen |
| `/api/auth` | POST | Inloggen |
