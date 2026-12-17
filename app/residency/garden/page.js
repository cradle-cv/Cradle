// 目标路径：app/residency/garden/page.js
import GardenShanshui from '@/components/GardenShanshui'

export const metadata = {
  title: '后庭万象 · 后院花园 · 驻地 · Cradle摇篮',
  description: '心象里，落笔成山水。城市里，循着晨昏与四季漫游杭州西湖十景与南昌豫章十景。课本里，随陶渊明的《桃花源记》循文入境。',
}

export default async function GardenPage({ searchParams }) {
  const { mode, city } = await searchParams
  return <GardenShanshui initialCity={city === 'yuzhang' ? 'yuzhang' : 'hangzhou'} initialMode={mode === 'textbook' || mode === 'city' ? mode : 'ink'} />
}
