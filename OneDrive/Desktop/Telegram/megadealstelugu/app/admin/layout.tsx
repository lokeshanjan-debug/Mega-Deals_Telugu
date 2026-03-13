import '../../styles/globals.css'

export const metadata = {
    title: 'Admin Panel - MegaDealsTelugu',
    robots: 'noindex, nofollow',
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en">
            <body style={{ minHeight: '100vh', background: '#0f172a', color: 'white' }}>
                {children}
            </body>
        </html>
    )
}
