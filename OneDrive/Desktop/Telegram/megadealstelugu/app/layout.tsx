// app/layout.tsx
// Root layout required by Next.js — actual HTML/body is in app/[lang]/layout.tsx
export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html>
      <body>{children}</body>
    </html>
  )
}
