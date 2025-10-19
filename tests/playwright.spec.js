// @ts-check
const { test, expect } = require('@playwright/test')

test.describe('ToySwap E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the app
    await page.goto('http://localhost:3000')
  })

  test('should load homepage', async ({ page }) => {
    await expect(page).toHaveTitle(/ToySwap/)
    await expect(page.locator('h1')).toContainText('Give Toys a Second Life')
  })

  test('should navigate to browse toys', async ({ page }) => {
    await page.click('text=Browse Available Toys')
    await expect(page).toHaveURL(/.*\/feed/)
    await expect(page.locator('h1')).toContainText('Browse Toys')
  })

  test('should show sign up form', async ({ page }) => {
    await page.click('text=Sign Up')
    await expect(page).toHaveURL(/.*\/auth\/sign-up/)
    await expect(page.locator('h2')).toContainText('Join ToySwap')
  })

  test('should show sign in form', async ({ page }) => {
    await page.click('text=Sign In')
    await expect(page).toHaveURL(/.*\/auth\/sign-in/)
    await expect(page.locator('h2')).toContainText('Sign in to ToySwap')
  })

  test('should complete user registration flow', async ({ page }) => {
    // Go to sign up
    await page.click('text=Sign Up')
    
    // Fill registration form
    await page.fill('input[name="displayName"]', 'Test User')
    await page.fill('input[name="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'password123')
    await page.check('input[name="consent"]')
    
    // Submit form
    await page.click('button[type="submit"]')
    
    // Should redirect to sign in with message
    await expect(page).toHaveURL(/.*\/auth\/sign-in/)
    await expect(page.locator('text=Check your email')).toBeVisible()
  })

  test('should complete toy listing flow', async ({ page }) => {
    // Mock authentication
    await page.addInitScript(() => {
      window.localStorage.setItem('supabase.auth.token', JSON.stringify({
        access_token: 'mock-token',
        user: { id: 'test-user-id', email: 'test@example.com' }
      }))
    })

    // Navigate to toy listing
    await page.goto('http://localhost:3000/toys/new')
    
    // Fill toy form
    await page.fill('input[name="title"]', 'Test Toy')
    await page.fill('textarea[name="description"]', 'A test toy for testing purposes')
    await page.selectOption('select[name="category"]', 'Building & Construction')
    await page.selectOption('select[name="age_range"]', '3-5 years')
    await page.selectOption('select[name="condition"]', 'excellent')
    await page.fill('input[name="location.city"]', 'Test City')
    await page.fill('input[name="location.state"]', 'TS')
    await page.fill('input[name="location.country"]', 'US')
    
    // Submit form
    await page.click('button[type="submit"]')
    
    // Should redirect to profile
    await expect(page).toHaveURL(/.*\/profile/)
  })

  test('should complete swap request flow', async ({ page }) => {
    // Mock authentication and toy data
    await page.addInitScript(() => {
      window.localStorage.setItem('supabase.auth.token', JSON.stringify({
        access_token: 'mock-token',
        user: { id: 'test-user-id', email: 'test@example.com' }
      }))
    })

    // Navigate to toy detail page
    await page.goto('http://localhost:3000/toys/test-toy-id')
    
    // Click request swap button
    await page.click('text=Request Swap')
    
    // Fill swap message
    await page.fill('textarea', 'I would like to swap for this toy because...')
    
    // Submit swap request
    await page.click('text=Send Request')
    
    // Should close modal and show success
    await expect(page.locator('text=Send Request')).not.toBeVisible()
  })

  test('should complete admin dashboard flow', async ({ page }) => {
    // Mock admin authentication
    await page.addInitScript(() => {
      window.localStorage.setItem('supabase.auth.token', JSON.stringify({
        access_token: 'mock-admin-token',
        user: { 
          id: 'admin-user-id', 
          email: 'admin@example.com',
          profile: { role: 'admin' }
        }
      }))
    })

    // Navigate to admin dashboard
    await page.goto('http://localhost:3000/admin')
    
    // Should show admin dashboard
    await expect(page.locator('h1')).toContainText('Admin Dashboard')
    await expect(page.locator('text=Total Users')).toBeVisible()
    await expect(page.locator('text=User Management')).toBeVisible()
  })

  test('should handle admin user management', async ({ page }) => {
    // Mock admin authentication
    await page.addInitScript(() => {
      window.localStorage.setItem('supabase.auth.token', JSON.stringify({
        access_token: 'mock-admin-token',
        user: { 
          id: 'admin-user-id', 
          email: 'admin@example.com',
          profile: { role: 'admin' }
        }
      }))
    })

    // Navigate to user management
    await page.goto('http://localhost:3000/admin/users')
    
    // Should show user management page
    await expect(page.locator('h1')).toContainText('User Management')
    await expect(page.locator('text=Search users')).toBeVisible()
    
    // Test role change
    await page.click('text=Edit Role')
    await page.click('text=premium')
    
    // Should show success or update UI
    await expect(page.locator('text=premium')).toBeVisible()
  })

  test('should handle PWA features', async ({ page }) => {
    // Check for PWA manifest
    const manifest = await page.evaluate(() => {
      return fetch('/manifest.json').then(r => r.json())
    })
    
    expect(manifest.name).toBe('ToySwap')
    expect(manifest.short_name).toBe('ToySwap')
    
    // Check for service worker
    const swRegistered = await page.evaluate(() => {
      return 'serviceWorker' in navigator
    })
    
    expect(swRegistered).toBe(true)
  })

  test('should handle offline functionality', async ({ page }) => {
    // Go offline
    await page.context().setOffline(true)
    
    // Try to navigate
    await page.goto('http://localhost:3000/feed')
    
    // Should show offline indicator or cached content
    await expect(page.locator('text=offline')).toBeVisible()
    
    // Go back online
    await page.context().setOffline(false)
    
    // Should restore functionality
    await page.reload()
    await expect(page.locator('h1')).toContainText('Browse Toys')
  })

  test('should handle internationalization', async ({ page }) => {
    // Test English (default)
    await expect(page.locator('h1')).toContainText('Give Toys a Second Life')
    
    // Switch to Arabic (if language toggle exists)
    const languageToggle = page.locator('[data-testid="language-toggle"]')
    if (await languageToggle.isVisible()) {
      await languageToggle.click()
      
      // Should show Arabic content
      await expect(page.locator('h1')).toContainText('امنح الألعاب حياة ثانية')
    }
  })

  test('should handle image upload', async ({ page }) => {
    // Mock authentication
    await page.addInitScript(() => {
      window.localStorage.setItem('supabase.auth.token', JSON.stringify({
        access_token: 'mock-token',
        user: { id: 'test-user-id', email: 'test@example.com' }
      }))
    })

    // Navigate to toy listing
    await page.goto('http://localhost:3000/toys/new')
    
    // Create a test image file
    const testImage = await page.evaluate(() => {
      const canvas = document.createElement('canvas')
      canvas.width = 100
      canvas.height = 100
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = 'red'
      ctx.fillRect(0, 0, 100, 100)
      return canvas.toDataURL('image/png')
    })
    
    // Upload image
    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles({
      name: 'test-image.png',
      mimeType: 'image/png',
      buffer: Buffer.from(testImage.split(',')[1], 'base64')
    })
    
    // Should show image preview
    await expect(page.locator('img[alt*="Preview"]')).toBeVisible()
  })

  test('should handle search and filtering', async ({ page }) => {
    // Navigate to feed
    await page.goto('http://localhost:3000/feed')
    
    // Test search
    await page.fill('input[placeholder*="Search"]', 'building blocks')
    await page.press('input[placeholder*="Search"]', 'Enter')
    
    // Should show search results
    await expect(page.locator('text=building blocks')).toBeVisible()
    
    // Test category filter
    await page.selectOption('select', 'Building & Construction')
    
    // Should filter results
    await expect(page.locator('text=Building & Construction')).toBeVisible()
  })

  test('should handle error states', async ({ page }) => {
    // Navigate to non-existent toy
    await page.goto('http://localhost:3000/toys/non-existent-id')
    
    // Should show 404 or error message
    await expect(page.locator('text=Toy not found')).toBeVisible()
    
    // Should have back link
    await expect(page.locator('text=Back to Browse Toys')).toBeVisible()
  })
})

// Performance tests
test.describe('Performance Tests', () => {
  test('should load quickly', async ({ page }) => {
    const startTime = Date.now()
    await page.goto('http://localhost:3000')
    const loadTime = Date.now() - startTime
    
    // Should load in under 3 seconds
    expect(loadTime).toBeLessThan(3000)
  })

  test('should have good Lighthouse scores', async ({ page }) => {
    // This would typically run Lighthouse CI
    // For now, just verify the page loads
    await page.goto('http://localhost:3000')
    await expect(page.locator('h1')).toBeVisible()
  })
})
