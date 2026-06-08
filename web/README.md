# Student Allowance Vault Web App

This is the Next.js frontend for Student Allowance Vault.

## Run Locally

```powershell
npm install
npm run dev
```

Open `http://localhost:3000`.

## Validate

```powershell
npm run lint
npm run build
npm audit --audit-level=moderate
```

The app is local-first for v0.1 and persists allowance, expense, vault, and
transaction data in browser `localStorage`.
