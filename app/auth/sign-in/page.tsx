import type { Metadata } from 'next'
import AuthForm from '@/components/auth/AuthForm'

export const metadata: Metadata = {
  title: 'Sign in · ToySwap',
  description: 'Sign in to ToySwap to list toys and manage your swaps.',
}

export default function SignInPage() {
  return <AuthForm mode="sign-in" />
}
