// 目标路径：app/residency/garden/page.js
import GardenShanshui from '@/components/GardenShanshui'

export const metadata = {
  title: '后庭万象 · 后院花园 · 驻地 · Cradle摇篮',
  description: '心象裡，落筆成山水。舊城裡，循著晨昏與四季漫遊臨安與豫章。藝境裡，讀陶淵明《桃花源記》與《紅樓夢》，賞王希孟《千里江山圖》。趣界裡，開著小車，為林間的朋友送糖，或在自己的房間裡駕機護送小火車。',
}

export default async function GardenPage({ searchParams }) {
  const { mode, city, book, view, game } = await searchParams
  return <GardenShanshui
    initialCity={city === 'yuzhang' ? 'yuzhang' : 'linan'}
    initialGame={game === 'flight' ? 'flight' : 'candy'}
    initialMode={mode === 'fun' || mode === 'textbook' || mode === 'city' ? mode : 'ink'}
    initialBook={book === 'jiangshan' || book === 'honglou' ? book : 'taohuayuan'}
    initialTour={book === 'jiangshan' && view === '3d'}
  />
}
