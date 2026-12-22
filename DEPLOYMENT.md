# LE VOID Print Studio — Deployment Guide

This guide deploys the **backend** (Express + MongoDB + SSE live notifications) and **frontend** (Vite + React) to production.

> **Important:** Deploy the backend to a **persistent Node.js host** (Render, Railway, Fly.io, or a VPS) — do *not* use serverless functions, because real-time Server-Sent Events (SSE) notifications require long-lived connections.

---

## 1. Backend Deployment (Render / Railway / Fly.io)

- **Root Directory:** `backend`
- **Install Command:** `npm install`
- **Start Command:** `npm start` (`node server.js`)
- **Health Check Path:** `/api/health`

### Required Backend Environment Variables
Copy values directly from your local `backend/.env` into your host's Environment Variables panel (**never commit `.env` to Git**):

| Variable | Production Value |
|---|---|
| `PORT` | *(auto-set by Render/Railway, or `5000`)* |
| `NODE_ENV` | `production` |
| `CLIENT_URL` | `https://your-frontend-domain.com` *(comma-separate multiple origins if needed)* |
| `MONGO_URI` | Your MongoDB Atlas URI *(include DB name, e.g. `.../levoid`)* |
| `JWT_SECRET` | Strong 64-char random secret |
| `JWT_EXPIRES_IN` | `7d` |
| `CLOUDINARY_CLOUD_NAME` | From Cloudinary Console |
| `CLOUDINARY_API_KEY` | From Cloudinary Console |
| `CLOUDINARY_API_SECRET` | From Cloudinary Console |
| `SMTP_HOST` | `smtp.gmail.com` *(or Brevo/Resend SMTP)* |
| `SMTP_PORT` | `587` |
| `SMTP_SECURE` | `false` |
| `SMTP_USER` | Your SMTP email |
| `SMTP_PASS` | Your 16-char App Password |
| `STUDIO_EMAIL` | Your studio sender/alert email |
| `ADMIN_URL` | Your secret admin slug *(never hardcode in code)* |
| `ADMIN_USERNAME` | Your admin username |
| `ADMIN_PASSWORD` | Your strong admin password |
| `RAZORPAY_KEY_ID` | *(Friend to add: `rzp_test_...` then `rzp_live_...`)* |
| `RAZORPAY_KEY_SECRET` | *(Friend to add)* |

> **MongoDB Atlas:** Under **Network Access**, allow your backend host's outbound IPs (or `0.0.0.0/0` with a strong DB user password).

---

## 2. Frontend Deployment (Vercel / Netlify)

- **Root Directory:** `frontend`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **SPA Routing:** Already configured via:
  - `frontend/vercel.json` *(Vercel — includes security headers)*
  - `frontend/public/_redirects` *(Netlify / Cloudflare Pages)*

### Required Frontend Environment Variables

| Variable | Production Value |
|---|---|
| `VITE_API_URL` | `https://your-backend-domain.com/api` |
| `VITE_RAZORPAY_KEY_ID` | *(Friend to add: matches backend `RAZORPAY_KEY_ID`)* |

> **Note:** Do **not** add `ADMIN_URL`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, or any secrets to frontend env vars. The admin route is verified exclusively by the backend.

---

## 3. Handoff for Razorpay Activation (For Your Friend)

Once both services are deployed, your friend only needs to:
1. Add `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` to the **backend** host env vars and redeploy.
2. Add `VITE_RAZORPAY_KEY_ID` (same Key ID) to the **frontend** host env vars and redeploy.
3. Submit the live policy URLs for Razorpay KYC:
   - `/privacy-policy`
   - `/terms`
   - `/shipping-policy`
   - `/refund-policy`
4. Place one test order (and refund it) after switching to `rzp_live_*` keys.

---

## 4. Post-Deploy Verification Checklist
- `https://your-backend-domain.com/api/health` returns `"database": "connected"`
- Refreshing `/shop`, `/product/...`, `/privacy-policy`, and `/<ADMIN_URL>` works without 404
- Storefront → Admin & Admin → Storefront live SSE notifications arrive cleanly
- No `Demo Login` button appears on `/account` (automatically hidden in production builds)
