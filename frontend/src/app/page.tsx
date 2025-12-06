import { redirect } from 'next/navigation';

export default function Home() {
  // Redirect to dashboard if user is authenticated
  // In a real implementation, you would check authentication status
  // For now, we'll redirect to login
  redirect('/auth/login');
}

// This is a temporary page that will redirect to the login page
// In a real implementation, you would have a landing page