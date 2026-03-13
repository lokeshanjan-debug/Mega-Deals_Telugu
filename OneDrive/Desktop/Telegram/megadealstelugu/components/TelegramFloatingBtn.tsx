'use client'
// components/TelegramFloatingBtn.tsx
import { Lang } from '@/lib/translations'

export default function TelegramFloatingBtn({ lang }: { lang: Lang }) {
  return (
    <a
      href="https://t.me/megadealstelugu"
      target="_blank"
      rel="noopener noreferrer"
      className="floating-tg"
      aria-label="Join MegaDealsTelugu on Telegram"
    >
      {/* Telegram SVG icon */}
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ flexShrink: 0 }}>
        <path d="M20.665 3.717L2.965 10.852C1.726 11.373 1.766 12.088 2.767 12.408L7.308 13.844L17.846 7.152C18.344 6.837 18.799 7.009 18.425 7.348L9.989 15.088L9.958 15.093L9.655 19.673C10.098 19.673 10.293 19.467 10.539 19.229L12.668 17.144L17.095 20.456C17.912 20.913 18.497 20.678 18.699 19.689L21.6 5.869C21.897 4.653 21.161 4.102 20.665 3.717Z" fill="white" />
      </svg>
      {/* This span is hidden on mobile via CSS .floating-tg .tg-label { display: none } */}
      <span className="tg-label">
        {lang === 'te' ? 'జాయిన్ అవ్వండి' : 'Join Channel'}
      </span>
    </a>
  )
}
