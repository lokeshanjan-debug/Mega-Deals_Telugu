// app/admin/setup/page.tsx — Firebase Setup Checklist
// Visit: http://localhost:3000/admin/setup
export default function SetupPage() {
  return (
    <div style={{ maxWidth: 700, margin: '0 auto', padding: '40px 20px', fontFamily: 'Sora, sans-serif', color: 'white' }}>
      <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 6 }}>🔧 Firebase Setup Checklist</h1>
      <p style={{ color: '#64748b', marginBottom: 32 }}>Fix Google Login and verify your project is wired up correctly.</p>

      <Step num={1} title="Enable Google Sign-In" color="#4285F4">
        <ol style={{ paddingLeft: 20, lineHeight: 2.2, color: '#94a3b8' }}>
          <li>Go to <A href="https://console.firebase.google.com/project/telegram-6d3f0/authentication/providers">Firebase Console → Authentication → Sign-in method</A></li>
          <li>Click <B>Google</B></li>
          <li>Toggle <B>Enable</B></li>
          <li>Enter your <B>Project support email</B> (your Gmail)</li>
          <li>Click <B>Save</B></li>
        </ol>
      </Step>

      <Step num={2} title="Add Authorized Domains" color="#FF6B00">
        <ol style={{ paddingLeft: 20, lineHeight: 2.2, color: '#94a3b8' }}>
          <li>Go to <A href="https://console.firebase.google.com/project/telegram-6d3f0/authentication/settings">Firebase Console → Authentication → Settings → Authorized domains</A></li>
          <li>Click <B>Add domain</B></li>
          <li>Add <code style={codeStyle}>localhost</code></li>
          <li>Later add <code style={codeStyle}>megadealstelugu.com</code> for production</li>
        </ol>
      </Step>

      <Step num={3} title="Enable Email/Password Sign-In" color="#00897B">
        <ol style={{ paddingLeft: 20, lineHeight: 2.2, color: '#94a3b8' }}>
          <li>Go to <A href="https://console.firebase.google.com/project/telegram-6d3f0/authentication/providers">Authentication → Sign-in method</A></li>
          <li>Click <B>Email/Password</B> → Toggle <B>Enable</B> → Save</li>
        </ol>
      </Step>

      <Step num={4} title="Create Firestore Database" color="#8e44ad">
        <ol style={{ paddingLeft: 20, lineHeight: 2.2, color: '#94a3b8' }}>
          <li>Go to <A href="https://console.firebase.google.com/project/telegram-6d3f0/firestore">Firebase Console → Firestore Database</A></li>
          <li>Click <B>Create database</B> → <B>Production mode</B></li>
          <li>Region: <code style={codeStyle}>asia-south1 (Mumbai)</code> → Done</li>
        </ol>
      </Step>

      <Step num={5} title="Deploy Firestore Rules" color="#e67e22">
        <p style={{ color: '#94a3b8', marginBottom: 12 }}>Run in your project folder (CMD or PowerShell):</p>
        <div style={{ background: '#0f172a', borderRadius: 10, padding: '16px 18px', fontFamily: 'monospace', fontSize: 13, lineHeight: 1.9 }}>
          <div style={{ color: '#4ade80' }}># Install Firebase CLI (one time)</div>
          <div>npm install -g firebase-tools</div>
          <br />
          <div style={{ color: '#4ade80' }}># Login</div>
          <div>firebase login</div>
          <br />
          <div style={{ color: '#4ade80' }}># Deploy rules and indexes</div>
          <div>firebase deploy --only firestore</div>
        </div>
      </Step>

      <Step num={6} title="Create Admin Account & Test" color="#229ED9">
        <ol style={{ paddingLeft: 20, lineHeight: 2.2, color: '#94a3b8' }}>
          <li>Go to <A href="http://localhost:3000/en/auth">http://localhost:3000/en/auth</A></li>
          <li>Click Sign Up → create account with your email</li>
          <li>Then go to <A href="http://localhost:3000/admin">http://localhost:3000/admin</A></li>
          <li>Login with the same email/password</li>
        </ol>
      </Step>

      <div style={{
        background: 'rgba(34,197,94,0.06)', border: '1px solid rgba(34,197,94,0.2)',
        borderRadius: 16, padding: '24px 26px', marginTop: 24,
      }}>
        <h2 style={{ fontSize: 16, fontWeight: 800, color: '#4ade80', marginBottom: 16 }}>Quick Links</h2>
        {[
          { label: '🔑 Auth Page (Login/Signup)', url: 'http://localhost:3000/en/auth' },
          { label: '⚙ Admin Panel', url: 'http://localhost:3000/admin' },
          { label: '🏠 Home Page', url: 'http://localhost:3000/en' },
          { label: '🔥 Firebase Auth Console', url: 'https://console.firebase.google.com/project/telegram-6d3f0/authentication' },
          { label: '📄 Firestore Console', url: 'https://console.firebase.google.com/project/telegram-6d3f0/firestore' },
        ].map(link => (
          <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer" style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            background: '#0f172a', border: '1px solid #1e293b',
            borderRadius: 10, padding: '11px 16px',
            color: '#94a3b8', fontSize: 13, fontWeight: 600, marginBottom: 8,
            textDecoration: 'none',
          }}>
            <span>{link.label}</span>
            <span style={{ color: '#334155', fontSize: 11 }}>Open →</span>
          </a>
        ))}
      </div>
    </div>
  )
}

function Step({ num, title, color, children }: { num: number; title: string; color: string; children: React.ReactNode }) {
  return (
    <div style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 16, padding: '22px 24px', marginBottom: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
        <div style={{ width: 30, height: 30, borderRadius: '50%', background: color, display: 'grid', placeItems: 'center', fontSize: 13, fontWeight: 800, flexShrink: 0 }}>{num}</div>
        <h2 style={{ fontSize: 15, fontWeight: 800 }}>{title}</h2>
      </div>
      {children}
    </div>
  )
}

function A({ href, children }: { href: string; children: React.ReactNode }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" style={{ color: '#60a5fa', textDecoration: 'underline' }}>{children}</a>
}

function B({ children }: { children: React.ReactNode }) {
  return <strong style={{ color: 'white' }}>{children}</strong>
}

const codeStyle: React.CSSProperties = {
  background: '#0f172a', padding: '2px 8px', borderRadius: 5,
  fontFamily: 'monospace', fontSize: 12, color: '#4ade80',
}
