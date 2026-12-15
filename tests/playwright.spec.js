/* eslint-disable @typescript-eslint/no-require-imports */
// @ts-check
const { test, expect } = require('@playwright/test')

test.describe('public routes', () => {
  test('home page renders the value proposition', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Give Toys a')
    await expect(page.getByRole('link', { name: 'Browse Available Toys' })).toBeVisible()
  })

  test('feed renders without a Supabase project', async ({ page }) => {
    await page.goto('/feed')
    await expect(page.getByText('No toys found')).toBeVisible()
  })

  test('sign-in form is reachable from the header', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: 'Sign In' }).click()
    await expect(page).toHaveURL(/\/auth\/sign-in$/)
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible()
  })

  test('sign-up form accepts input', async ({ page }) => {
    await page.goto('/auth/sign-up')
    await page.getByLabel('Email').fill('tester@example.com')
    await page.getByLabel('Password').fill('password123')
    await expect(page.getByRole('button', { name: 'Sign up' })).toBeEnabled()
  })
})
