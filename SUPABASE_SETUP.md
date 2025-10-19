# Supabase Setup Guide

This guide provides step-by-step instructions for setting up Supabase for ToySwap.

## 1. Create Supabase Project

1. Go to [supabase.com](https://supabase.com)
2. Click "Start your project"
3. Sign up or log in with GitHub
4. Click "New project"
5. Choose your organization
6. Fill in project details:
   - **Name**: `toyswap` (or your preferred name)
   - **Database Password**: Generate a strong password (save this!)
   - **Region**: Choose closest to your users
7. Click "Create new project"
8. Wait for the project to be created (2-3 minutes)

## 2. Get Project Credentials

1. Go to **Settings** → **API**
2. Copy the following values to your `.env.local`:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role** key → `SUPABASE_SERVICE_ROLE_KEY`

## 3. Set Up Database Schema

1. Go to **SQL Editor**
2. Click "New query"
3. Copy the entire contents of `supabase/schema.sql`
4. Paste it into the SQL editor
5. Click "Run" to execute the schema
6. Verify tables were created in **Table Editor**

## 4. Configure Authentication

### Email Authentication (Default)
Email authentication is enabled by default. No additional setup required.

### Google OAuth (Optional)
1. Go to **Authentication** → **Providers**
2. Find **Google** and click "Enable"
3. Get Google OAuth credentials:
   - Go to [Google Cloud Console](https://console.cloud.google.com)
   - Create a new project or select existing
   - Enable Google+ API
   - Go to **Credentials** → **Create Credentials** → **OAuth 2.0 Client ID**
   - Application type: **Web application**
   - Authorized redirect URIs:
     - `http://localhost:3000/auth/callback` (development)
     - `https://yourdomain.com/auth/callback` (production)
4. Copy **Client ID** and **Client Secret** to Supabase Google provider settings
5. Save the configuration

## 5. Set Up Storage

1. Go to **Storage**
2. Click "Create bucket"
3. Configure the bucket:
   - **Name**: `toys`
   - **Public bucket**: ✅ **Yes** (important!)
   - **File size limit**: `10MB`
   - **Allowed MIME types**: `image/jpeg,image/png,image/webp`
4. Click "Create bucket"
5. Go to **Storage** → **Policies**
6. Create a policy for the `toys` bucket:
   ```sql
   -- Allow public read access
   CREATE POLICY "Public read access" ON storage.objects
   FOR SELECT USING (bucket_id = 'toys');
   
   -- Allow authenticated users to upload
   CREATE POLICY "Authenticated users can upload" ON storage.objects
   FOR INSERT WITH CHECK (
     bucket_id = 'toys' AND 
     auth.role() = 'authenticated'
   );
   
   -- Allow users to update their own files
   CREATE POLICY "Users can update own files" ON storage.objects
   FOR UPDATE USING (
     bucket_id = 'toys' AND 
     auth.uid()::text = (storage.foldername(name))[1]
   );
   
   -- Allow users to delete their own files
   CREATE POLICY "Users can delete own files" ON storage.objects
   FOR DELETE USING (
     bucket_id = 'toys' AND 
     auth.uid()::text = (storage.foldername(name))[1]
   );
   ```

## 6. Enable Realtime

1. Go to **Database** → **Replication**
2. Enable replication for these tables:
   - ✅ `toys`
   - ✅ `swaps`
   - ✅ `comments`
   - ✅ `impact_counter`
3. Click "Save" for each table

## 7. Configure Row Level Security

RLS policies are automatically created by the schema, but verify they're active:

1. Go to **Authentication** → **Policies**
2. Ensure all tables have RLS enabled:
   - `profiles` ✅
   - `toys` ✅
   - `swaps` ✅
   - `likes` ✅
   - `comments` ✅
   - `analytics` ✅
   - `push_subscriptions` ✅

## 8. Test the Setup

1. Run the seed admin script:
   ```bash
   node scripts/seed_admin.js
   ```
2. Start your development server:
   ```bash
   npm run dev
   ```
3. Visit `http://localhost:3000`
4. Try signing up with a test account
5. Verify you can list a toy and upload images

## 9. Production Configuration

### Update Redirect URLs
1. Go to **Authentication** → **URL Configuration**
2. Add your production domain:
   - **Site URL**: `https://yourdomain.com`
   - **Redirect URLs**: `https://yourdomain.com/auth/callback`

### Database Backups
1. Go to **Settings** → **Database**
2. Enable **Point-in-time Recovery** (recommended)
3. Set up automated backups

### Monitoring
1. Go to **Logs** to monitor API usage
2. Set up alerts for unusual activity
3. Monitor storage usage

## 10. Security Checklist

- ✅ RLS policies are enabled
- ✅ Service role key is kept secret
- ✅ Storage bucket has proper permissions
- ✅ Authentication providers are configured
- ✅ Redirect URLs are set correctly
- ✅ Database password is strong
- ✅ API keys are in environment variables only

## Troubleshooting

### Common Issues

**"Invalid API key"**
- Check that you copied the correct keys from Settings → API
- Ensure keys are in the right environment variables

**"RLS policy violation"**
- Verify RLS policies are created correctly
- Check that users are authenticated when accessing protected data

**"Storage upload failed"**
- Ensure the `toys` bucket exists and is public
- Check storage policies are configured
- Verify file size is under 10MB

**"Realtime not working"**
- Check that replication is enabled for the tables
- Verify the client is subscribed to the correct channels

### Getting Help

1. Check Supabase documentation: [supabase.com/docs](https://supabase.com/docs)
2. Join the Supabase Discord community
3. Check the logs in your Supabase dashboard
4. Review the troubleshooting section in the main README

## Next Steps

After completing this setup:
1. Follow the main README for local development
2. Set up your deployment environment
3. Configure monitoring and alerts
4. Test all features thoroughly
5. Deploy to production
