# Deploy PulsePredict to Vercel

## 1. Push code to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
# Create a repo on github.com, then:
git remote add origin https://github.com/YOU/YOUR_REPO.git
git push -u origin main
```

## 2. Import on Vercel

1. Go to [vercel.com](https://vercel.com) → **Add New** → **Project**.
2. **Import** your GitHub repository.
3. Framework: **Next.js** (auto-detected). Root: project root. Build: `npm run build`, Output: default.
4. Expand **Environment Variables** and add:

| Name | Value |
|------|--------|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Publishable (anon) key |

5. Click **Deploy**.

## 3. Supabase: allow your Vercel URL

After the first deploy you get a URL like `https://game-predictor-xxx.vercel.app`.

In **Supabase Dashboard** → **Authentication** → **URL Configuration**:

- **Site URL**: `https://YOUR-PROJECT.vercel.app`
- **Redirect URLs**: add  
  `https://YOUR-PROJECT.vercel.app/**`  
  and for previews (optional):  
  `https://*.vercel.app/**`

Save. Without this, **sign-in / sign-up** can fail after deploy.

## 4. Share with a friend

Send them:

- The **Vercel URL**
- Optional: a **test account** email/password, or they **sign up** on `/auth`

They need the same Supabase backend (already wired via public env vars).  
For **Admin**, set `is_admin = true` on their `profiles` row in Supabase if they need the operator console.

## 5. CLI alternative (from your PC)

```bash
npm i -g vercel
cd game_predictor
vercel login
vercel        # preview
vercel --prod # production
```

Set env vars in the Vercel dashboard for that project, or:

```bash
vercel env add NEXT_PUBLIC_SUPABASE_URL
vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY
```

---

**Note:** Database lives in Supabase (not on Vercel). Run migrations + seed in Supabase once; all deployments use the same DB.
