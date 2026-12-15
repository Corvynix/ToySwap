import type { Metadata } from 'next'
import AuthForm from '@/components/auth/AuthForm'

export const metadata: Metadata = {
  title: 'Sign up · ToySwap',
  description: 'Create a ToySwap account to swap toys with families near you.',
}

export default function SignUpPage() {
  return <AuthForm mode="sign-up" />
}
