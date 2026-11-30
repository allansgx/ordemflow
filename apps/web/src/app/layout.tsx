import './global.css';

export const metadata = {
  title: 'OrdemFlow',
  description: 'Sistema de ordens de serviço',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
