// 目标路径：app/residency/garden/page.js
import GardenShanshui from '@/components/GardenShanshui'

export const metadata = {
  title: '后庭万象 · 后院花园 · 驻地 · Cradle摇篮',
  description: '心象里，落笔成山水。城市里，循着晨昏与四季漫游臨安与豫章。课本里，读陶渊明《桃花源记》，赏王希孟《千里江山图》。',
}

export default async function GardenPage({ searchParams }) {
  const { mode, city, book, view } = await searchParams
  return <GardenShanshui
    initialCity={city === 'yuzhang' ? 'yuzhang' : 'linan'}
    initialMode={mode === 'textbook' || mode === 'city' ? mode : 'ink'}
    initialBook={book === 'jiangshan' ? 'jiangshan' : 'taohuayuan'}
    initialTour={book === 'jiangshan' && view === '3d'}
  />
}
