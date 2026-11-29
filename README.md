# ArivuKadai AI

**Speak. Record. Grow.**

## 🏆 Hackathon

**Scaler × Wispr Flow – India Runs on Voice | Build for Bharat 2026**

- **Track:** Livelihoods and Small Business
- **Project:** ArivuKadai AI
- **Team Name:** SoloSpark
- **Tagline:** Speak. Record. Grow.

ArivuKadai AI is a voice-first Kirana credit (Udhaar) ledger web application designed for small Indian retailers and grocery store owners. It provides natural voice entry in Tamil, Tanglish, and English with an explicit confirmation step before saving data to a local SQLite database.

---

## Overview

Small grocery store owners often record customer credit manually in paper notebooks or keep it in memory. This can lead to missing entries, calculation mistakes, and forgotten debts. ArivuKadai AI addresses this challenge by providing a fast, voice-driven workflow that runs locally or in Docker.

### Core Capabilities

- **Voice Command Processing:** Speak credit additions, payments, or balance queries in Tamil (`ta-IN`), Tanglish, or Indian English (`en-IN`).
- **Confirmation Step:** Extracted fields (Customer, Amount, Type, Description, Date) are presented in a confirmation card before writing to the database.
- **Projected Balance:** Displays the customer's current balance and projected new balance prior to saving.
- **Dual Engine Architecture:** Works completely offline using a local deterministic Tamil/English NLP parser. Optionally connects to Google Gemini API when configured.
- **Full Ledger & Reporting:** Interactive dashboard with total outstanding credit, daily summaries, customer profiles, and a searchable ledger.
- **Modern UI:** Midnight navy and teal interface with light and dark theme toggles, soundwave listening animation, and mobile navigation.

---

## Tech Stack

- **Frontend:** React 19, Vite, Lucide Icons, Web Speech API (SpeechRecognition & SpeechSynthesis).
- **Backend:** Node.js 22 LTS, Express.js, built-in `node:sqlite` in WAL mode.
- **Deployment:** Multi-stage Dockerfile and Docker Compose.

---

## Project Structure

```text
ArivuKadai AI/
├── client/                      # React frontend
│   ├── src/
│   │   ├── components/          # Voice assistant, cards, modals, navigation
│   │   ├── pages/               # Dashboard, customers, ledger, summary
│   │   ├── hooks/               # Speech recognition and synthesis hooks
│   │   └── styles/              # Design system and theme variables
│   ├── package.json
│   └── vite.config.js
├── server/                      # Express backend
│   ├── src/
│   │   ├── controllers/         # REST API handlers
│   │   ├── database/            # Database initialization and schema
│   │   ├── routes/              # Endpoint definitions
│   │   ├── services/            # Business logic and parsers
│   │   └── utils/               # Tamil NLP utilities and date helpers
│   ├── tests/                   # Automated regression test suites
│   └── package.json
├── Dockerfile                   # Production multi-stage Docker container
├── docker-compose.yml           # Service definition with volume persistence
├── .dockerignore
├── .gitignore
├── .env.example
└── README.md
```

---

## Getting Started

### Local Setup

1. **Install dependencies:**
   ```bash
   npm run install:all
   ```

2. **Run in development mode:**
   - Terminal 1 (Backend): `npm run dev:server` (runs on http://localhost:3000)
   - Terminal 2 (Frontend): `npm run dev:client` (runs on http://localhost:5173)

3. **Run production build:**
   ```bash
   npm run build
   npm start
   ```
   Open http://localhost:3000 in your browser.

---

## Docker Deployment

Deploy with Docker Compose:

```bash
docker compose up --build -d
```

- Web UI: http://localhost:3000
- Health Check: http://localhost:3000/api/health
- SQLite data is stored in the persistent volume `arivukadai_sqlite_data`.

To stop the container:
```bash
docker compose down
```

---

## Environment Variables

See `.env.example`:

- `PORT`: Application port (default: `3000`)
- `NODE_ENV`: Runtime environment (`development` or `production`)
- `DB_PATH`: SQLite database file path (optional)
- `GEMINI_API_KEY`: Optional Gemini API key (app runs fully offline without it)
- `GEMINI_MODEL`: Gemini model identifier (default: `gemini-2.5-flash`)
- `SEED_ON_EMPTY`: Set to `true` to populate sample data on an empty database (default: `false`)

---

## Automated Tests

Run the test suite:

```bash
npm test
```

All 37 test cases cover REST endpoints, balance calculations, Tamil Unicode mark handling, customer matching, and parser scenarios.

---

## Sample Voice Commands

- **Tamil Credit:** "ரவி முன்னூறு ரூபாய் மளிகை கடன் வாங்கினார்"
- **Tamil Payment:** "ரவி நூறு ரூபாய் கொடுத்தார்"
- **Tamil Enquiry:** "ரவிக்கு எவ்வளவு பாக்கி?"
- **Tanglish:** "Ravi 300 rooba provisions credit"
- **English:** "Ravi bought groceries worth 300 rupees on credit today"
- **Total Outstanding:** "Show my total outstanding"

---

## Author

**Gokul B**  
GitHub: [https://github.com/gokul-2008](https://github.com/gokul-2008)  
Repository: [https://github.com/gokul-2008/ArivuKadai-AI](https://github.com/gokul-2008/ArivuKadai-AI)
