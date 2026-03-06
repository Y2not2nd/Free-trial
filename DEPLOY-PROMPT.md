# FreeTR Phase 3.5: Production Sign-Up Flow + Deployment

## Instructions for Claude

You are deploying the FreeTR project for production. The app is a free trial tracker with a monorepo structure. Phases 0-3 are complete and working locally. Your job is to make the code changes needed so the user can deploy to Railway (API) and Vercel (web), and set up Resend SMTP for email confirmation.

**IMPORTANT:** Some steps require the user to do manual work in browser dashboards (Resend, Supabase, Railway, Vercel). Clearly tell them when to do those steps and what values to enter. After manual steps, they'll give you the URLs/keys to continue with code changes.

---

## Project Structure

```
free-tr/                          # npm workspaces monorepo
├── packages/shared/              # Shared TypeScript types
├── apps/
│   ├── api/                      # Node.js + Express backend (port 3001)
│   │   ├── src/index.ts          # Entry point (has import 'dotenv/config')
│   │   ├── src/routes/           # trials.ts, services.ts, user.ts
│   │   ├── src/middleware/       # auth.ts (JWT validation), validate.ts
│   │   ├── src/config/supabase.ts
│   │   ├── src/workers/          # reminder-engine.ts, cron.ts
│   │   └── .env                  # SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, CORS_ORIGINS, PORT
│   ├── mobile/                   # Expo/React Native app (port 8081)
│   │   ├── src/lib/api.ts        # API client (uses EXPO_PUBLIC_API_URL)
│   │   ├── src/lib/supabase.ts
│   │   ├── src/lib/auth-context.tsx
│   │   └── .env                  # EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_ANON_KEY, EXPO_PUBLIC_API_URL
│   └── web/                      # Next.js 16 + Tailwind (port 3000)
│       ├── src/lib/api.ts        # API client (uses NEXT_PUBLIC_API_URL)
│       ├── src/lib/supabase.ts   # @supabase/ssr browser client
│       ├── src/app/login/page.tsx # Sign In + Sign Up toggle
│       ├── src/app/auth/callback/route.ts  # Supabase auth callback
│       ├── src/components/AuthGuard.tsx
│       └── .env.local            # NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, NEXT_PUBLIC_API_URL
```

## Supabase Details
- Project URL: `https://xcrvcheqhyisagznvwwe.supabase.co`
- Anon Key: stored in `apps/api/.env`, `apps/mobile/.env`, `apps/web/.env.local`
- Service Role Key: stored in `apps/api/.env`
- Credentials also in `supabase.txt` at project root (gitignored)

---

## What Needs to Be Done (in order)

### 1. Code Changes for Production Deployment

#### 1a. API: Use dynamic PORT
**File:** `apps/api/src/index.ts`
- The server currently listens on a hardcoded port. Change to use `process.env.PORT || 3001` so Railway can assign its own port.
- Read the file first to find the exact listen call.

#### 1b. API: Ensure start script exists
**File:** `apps/api/package.json`
- Must have: `"start": "npx tsx src/index.ts"` in scripts
- Railway needs this to know how to start the app.

#### 1c. API: Make CORS dynamic
**File:** `apps/api/src/index.ts`
- Currently reads `CORS_ORIGINS` from env. Verify it splits by comma and applies as an array to the cors middleware. The Vercel domain will be added via Railway env vars.

#### 1d. Web: Fix auth callback for server-side
**File:** `apps/web/src/app/auth/callback/route.ts`
- Current implementation uses `createClient()` (browser client) which may not work properly in a Route Handler.
- Should use `createServerClient` from `@supabase/ssr` with `cookies()` from `next/headers` to properly exchange the auth code for a session.

#### 1e. Web: Pass emailRedirectTo in sign-up
**File:** `apps/web/src/app/login/page.tsx`
- In the `signUp` call, add `options.emailRedirectTo` so the confirmation email links back to the correct domain:
```typescript
await supabase.auth.signUp({
  email,
  password,
  options: {
    emailRedirectTo: `${window.location.origin}/auth/callback`,
  },
});
```

#### 1f. Create Railway config
**File:** `railway.json` (or `apps/api/railway.json`)
- Optional but helpful. Can specify build/start commands.
- Alternatively, Railway can detect Node.js automatically if package.json has a start script.

### 2. Manual Steps (tell user to do these)

#### 2a. Set up Resend SMTP
1. Create account at https://resend.com/signup (free = 3,000 emails/month)
2. Get API key from Resend Dashboard > API Keys
3. In **Supabase Dashboard > Authentication > SMTP Settings**, enter:
   - Host: `smtp.resend.com`
   - Port: `465`
   - Username: `resend`
   - Password: (the Resend API key)
   - Sender email: `onboarding@resend.dev` (or custom domain if configured)

#### 2b. Deploy API to Railway
1. Push code to GitHub
2. Go to https://railway.app, create new project from GitHub repo
3. Set root directory to the monorepo root (Railway needs access to packages/shared)
4. Set start command: `cd apps/api && npx tsx src/index.ts`
5. Add environment variables:
   - `SUPABASE_URL` = `https://xcrvcheqhyisagznvwwe.supabase.co`
   - `SUPABASE_ANON_KEY` = (from apps/api/.env)
   - `SUPABASE_SERVICE_ROLE_KEY` = (from apps/api/.env)
   - `CORS_ORIGINS` = `https://<vercel-domain>,http://localhost:3000,http://localhost:8081`
   - `NODE_ENV` = `production`
6. Deploy and get the public URL (e.g., `https://free-tr-api.up.railway.app`)

#### 2c. Deploy Web to Vercel
1. Go to https://vercel.com, import same GitHub repo
2. Set root directory to `apps/web`
3. Framework preset: Next.js (auto-detected)
4. Add environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL` = `https://xcrvcheqhyisagznvwwe.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = (from apps/web/.env.local)
   - `NEXT_PUBLIC_API_URL` = (Railway URL from step 2b)
5. Deploy and get URL (e.g., `https://freetr.vercel.app`)

#### 2d. Update Supabase redirect URLs
In **Supabase Dashboard > Authentication > URL Configuration**:
- Site URL: `https://<vercel-domain>`
- Redirect URLs: add `https://<vercel-domain>/auth/callback`

#### 2e. Update Railway CORS with Vercel domain
After getting the Vercel URL, go back to Railway and update `CORS_ORIGINS` env var to include the actual Vercel domain.

### 3. Optional: Update mobile to use production API
**File:** `apps/mobile/.env`
- Change `EXPO_PUBLIC_API_URL=http://localhost:3001` to the Railway URL
- This lets the mobile app work against the production backend

---

## Expected Sign-Up Flow After Deployment

1. Customer visits `https://freetr.vercel.app/login`
2. Clicks "Sign Up", enters email + password
3. Supabase creates auth user, sends confirmation email via Resend SMTP
4. Customer clicks link in email → redirected to `/auth/callback` → session exchanged → redirected to `/dashboard`
5. `api.register()` auto-creates user profile row in `users` table
6. Customer can now add trials, manage them, receive push reminders

## Verification Checklist

- [ ] Sign up with new email → confirmation email arrives (via Resend)
- [ ] Click confirmation link → lands on dashboard, no errors
- [ ] Add a trial → appears in trial list
- [ ] Sign in from mobile (pointing to Railway API) → same trials visible
- [ ] Sign out and sign back in → session persists correctly
