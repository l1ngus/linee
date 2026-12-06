import type { SVGProps } from 'react'

type IconName = 'play' | 'pause' | 'back' | 'edit' | 'arrow'

const paths: Record<IconName, React.ReactNode> = {
  play: <path d="m9 6 10 6-10 6V6Z" fill="currentColor" stroke="none" />,
  pause: <><path d="M8 6h3v12H8z" fill="currentColor" stroke="none" /><path d="M15 6h3v12h-3z" fill="currentColor" stroke="none" /></>,
  back: <><path d="m14 6-6 6 6 6" /><path d="M8 12h10" /></>,
  edit: <><path d="m14 5 5 5" /><path d="m4 20 4.2-1 10.1-10.1a2.1 2.1 0 0 0-3-3L5.2 16 4 20Z" /></>,
  arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
}

export function Icon({ name, ...props }: SVGProps<SVGSVGElement> & { name: IconName }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {paths[name]}
    </svg>
  )
}
