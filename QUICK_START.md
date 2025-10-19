# Quick Start Guide

## Option 1: Run Without Supabase (Development Mode)

The app will now run in development mode with mock data. You can:

1. **Start the development server**:
   ```bash
   npm run dev
   ```

2. **Visit the app**: http://localhost:3000

3. **Browse the UI**: The app will show mock data and you can see all the features

## Option 2: Set Up Supabase (Full Functionality)

### Step 1: Create Supabase Project

1. Go to [supabase.com](https://supabase.com)
2. Click "Start your project" and sign up
3. Create a new project:
   - **Name**: `toyswap`
   - **Database Password**: Create a strong password (save it!)
   - **Region**: Choose closest to your location

### Step 2: Get Your Credentials

1. Go to **Settings** → **API** in your Supabase dashboard
2. Copy these values:
   - **Project URL** (looks like: `https://xyz.supabase.co`)
   - **anon public** key (starts with `eyJ...`)
   - **service_role** key (starts with `eyJ...`)

### Step 3: Create Environment File

Create a file named `.env.local` in your project root:

```env
# Replace with your actual Supabase credentials
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here

# Admin Configuration
FIRST_ADMIN_EMAIL=admin@example.com

# App Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_APP_NAME=ToySwap
```

### Step 4: Set Up Database

1. Go to **SQL Editor** in your Supabase dashboard
2. Copy the entire contents of `supabase/schema.sql`
3. Paste and run it to create all tables and policies

### Step 5: Create Admin User

```bash
node scripts/seed_admin.js
```

### Step 6: Start the App

```bash
npm run dev
```

## What You'll See

- **Landing Page**: Hero section with impact counter
- **Browse Toys**: Search and filter functionality
- **User Authentication**: Sign up, sign in, profile management
- **Toy Management**: List new toys, view details, swap requests
- **Admin Dashboard**: User management, analytics, moderation
- **PWA Features**: Install prompt, offline functionality
- **Internationalization**: English/Arabic language switching

## Troubleshooting

### If you see "Supabase not configured" warnings:
- This is normal in development mode
- The app will work with mock data
- Set up Supabase for full functionality

### If you get build errors:
- Make sure you're using Node.js 18+
- Run `npm install` to install dependencies
- Check that all files are in the correct locations

### If authentication doesn't work:
- Verify your Supabase credentials in `.env.local`
- Check that the database schema was imported correctly
- Ensure RLS policies are enabled

## Next Steps

1. **Test the app** in development mode
2. **Set up Supabase** for full functionality
3. **Customize** the content and styling
4. **Deploy** to Netlify for production

## Support

- Check `README.md` for detailed setup instructions
- See `SUPABASE_SETUP.md` for Supabase configuration
- Review `launch-checklist.md` for production deployment
