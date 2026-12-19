import type { SVGProps } from 'react'
import { AtSign, Mail, PlayCircle } from 'lucide-react'
import type { Platform } from '../../lib/types'
import { DiscordIcon, GithubIcon, InstagramIcon, LinkedinIcon, WhatsappIcon } from './BrandIcons'

export const PLATFORM_STYLE: Record<Platform, { bg: string; hover: string; label: string }> = {
  whatsapp: { bg: 'bg-[#25D366]', hover: 'hover:border-[#25D366]/50', label: 'WhatsApp' },
  linkedin: { bg: 'bg-[#0077b5]', hover: 'hover:border-[#0077b5]/50', label: 'LinkedIn' },
  instagram: { bg: 'bg-linear-to-tr from-[#f09433] via-[#dc2743] to-[#bc1888]', hover: 'hover:border-[#dc2743]/50', label: 'Instagram' },
  discord: { bg: 'bg-[#5865F2]', hover: 'hover:border-[#5865F2]/50', label: 'Discord' },
  github: { bg: 'bg-[#181717]', hover: 'hover:border-neutral-500', label: 'GitHub' },
  x: { bg: 'bg-black', hover: 'hover:border-neutral-500', label: 'X' },
  youtube: { bg: 'bg-[#ff0000]', hover: 'hover:border-[#ff0000]/50', label: 'YouTube' },
  email: { bg: 'bg-[#1a73e8]', hover: 'hover:border-[#1a73e8]/50', label: 'Email' },
}

export function SocialIcon({ platform, ...props }: { platform: Platform } & SVGProps<SVGSVGElement>) {
  switch (platform) {
    case 'whatsapp':
      return <WhatsappIcon {...props} />
    case 'linkedin':
      return <LinkedinIcon {...props} />
    case 'instagram':
      return <InstagramIcon {...props} />
    case 'discord':
      return <DiscordIcon {...props} />
    case 'github':
      return <GithubIcon {...props} />
    case 'youtube':
      return <PlayCircle {...(props as object)} />
    case 'email':
      return <Mail {...(props as object)} />
    default:
      return <AtSign {...(props as object)} />
  }
}
