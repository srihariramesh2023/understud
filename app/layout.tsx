import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Understud — your AI tutor',
  description: 'Paste any notes or topic. Understud teaches it back through Socratic dialogue.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
