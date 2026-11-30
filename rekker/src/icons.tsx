// One stroke icon set (24px grid, 2px stroke, round caps) so every control speaks the same visual language.
type P = { size?: number }

const base = (size: number) => ({
  width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true,
})

export function IconSend({ size = 20 }: P) {
  return <svg {...base(size)}><path d="M12 19V5" /><path d="M5 12l7-7 7 7" /></svg>
}

export function IconClose({ size = 16 }: P) {
  return <svg {...base(size)}><path d="M6 6l12 12" /><path d="M18 6L6 18" /></svg>
}

export function IconLocate({ size = 20 }: P) {
  return (
    <svg {...base(size)}>
      <circle cx="12" cy="12" r="7" />
      <circle cx="12" cy="12" r="2.5" fill="currentColor" stroke="none" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
    </svg>
  )
}
