# Deploying to Vercel

## Prerequisites
1. A Vercel account (sign up at https://vercel.com)
2. Your code pushed to a Git repository (GitHub, GitLab, or Bitbucket)
3. Your Supabase project URL and anon key

## Quick Deploy Steps

### Option 1: Deploy via Vercel Dashboard (Recommended)

1. **Push your code to GitHub/GitLab/Bitbucket**
   ```bash
   git add .
   git commit -m "Ready for deployment"
   git push
   ```

2. **Go to Vercel Dashboard**
   - Visit https://vercel.com/new
   - Import your Git repository

3. **Configure Environment Variables**
   Add these environment variables in Vercel:
   - `NEXT_PUBLIC_SUPABASE_URL` - Your Supabase project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Your Supabase anon/public key

4. **Deploy**
   - Click "Deploy"
   - Vercel will automatically detect Next.js and deploy

### Option 2: Deploy via Vercel CLI

1. **Install Vercel CLI**
   ```bash
   npm i -g vercel
   ```

2. **Login to Vercel**
   ```bash
   vercel login
   ```

3. **Deploy**
   ```bash
   vercel
   ```
   - Follow the prompts
   - Add environment variables when prompted, or add them later in the dashboard

4. **For production deployment**
   ```bash
   vercel --prod
   ```

## Environment Variables Required

Make sure to set these in your Vercel project settings:

- `NEXT_PUBLIC_SUPABASE_URL` - Your Supabase project URL (found in Supabase dashboard > Settings > API)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Your Supabase anon key (found in Supabase dashboard > Settings > API)

## Finding Your Supabase Credentials

1. Go to your Supabase project dashboard
2. Navigate to **Settings** → **API**
3. Copy:
   - **Project URL** → Use as `NEXT_PUBLIC_SUPABASE_URL`
   - **anon/public key** → Use as `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## Post-Deployment Checklist

- [ ] Verify environment variables are set correctly
- [ ] Test authentication (login/signup)
- [ ] Test all pages (Today, Intake, Ingredients, Goals)
- [ ] Verify database connections work
- [ ] Check that RLS policies are working correctly

## Troubleshooting

### Build Fails
- Check that all dependencies are in `package.json`
- Ensure TypeScript errors are resolved
- Check build logs in Vercel dashboard

### Environment Variables Not Working
- Verify variables start with `NEXT_PUBLIC_` for client-side access
- Check that variables are set in Vercel project settings (not just .env files)
- Redeploy after adding environment variables

### Database Connection Issues
- Verify Supabase URL and keys are correct
- Check Supabase dashboard for any restrictions
- Ensure RLS policies allow your application

## Notes

- Vercel automatically builds and deploys on every push to your main branch
- Preview deployments are created for pull requests
- Environment variables can be set per environment (Production, Preview, Development)


