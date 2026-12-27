# MediCare Frontend

React 19 + Vite + Tailwind CSS v4 + Clerk + React Router frontend for the MediCare healthcare appointment app.

For full architecture, backend setup, API endpoints, Stripe payment flow, and all environment variables, see the [root README](../README.md).

## Environment Variables (`frontend/.env`)

Copy `.env.example` to `.env`:

```env
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
VITE_API_URL=http://localhost:4000
```

## Scripts

```bash
npm install      # Install dependencies
npm run dev      # Start Vite dev server (http://localhost:5173)
npm run build    # Production build into dist/
npm run preview  # Preview production build
npm run lint     # Run ESLint
```
