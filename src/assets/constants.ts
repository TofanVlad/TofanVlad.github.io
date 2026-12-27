export interface IProject {
    title: { en: string, ro: string }
    href?: string
    year: number
    tehnologies: string[]
    description: { en: string, ro: string }
    video: string
    role?: string
}

export const myStack: string[] = ['Vue JS', 'Nuxt JS', 'Tailwind CSS', 'Three JS', 'API', 'SwiperJS', 'Typescript', 'git', 'SEO']

export const projectsInfo: IProject[] = [{
    href: 'https://github.com/TofanVlad/Minesweeper',
    title: {
        en: 'Minesweeper',
        ro: 'Minesweeper',
    },
    year: 2024,
    tehnologies: ['Vue', 'Typescript', 'TailwindCSS'],
    description: {
        en: 'In this project I recreated the popular game Minesweeper.',
        ro: 'În acest proiect am recreat jocul popular Minesweeper.',
    },
    video: '/images/MineSweeper.png'
}]
