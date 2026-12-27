export interface Localized {
  en: string
  ro: string
}

/** One file in content/projects. The CMS form in public/admin/config.yml mirrors it. */
export interface Project {
  title: Localized
  description: Localized
  year: number
  role: Localized
  technologies: string[]
  images: string[]
  link?: string
  type: 'live' | 'source' | 'in-progress'
  size: 'large' | 'small'
  order: number
}

const files = import.meta.glob<Project>('~~/content/projects/*.json', { eager: true, import: 'default' })

export const projects = Object.values(files).sort((a, b) => a.order - b.order)
