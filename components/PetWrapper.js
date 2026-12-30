'use client'

import { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import ParallelPet from './ParallelPet'

// 独立全屏子站不显示主站宠物
const HIDE_PREFIXES = ['/seewayphoto', '/lulu', '/zhitiao', '/aistudy', '/pei', '/migong', '/cyberclass']

export default function PetWrapper() {
  const pathname = usePathname() || ''
  const [profile, setProfile] = useState(null)

  useEffect(() => {
    let revision = 0
    let timer
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'TOKEN_REFRESHED') return
      const current = ++revision
      const id = session?.user?.id
      clearTimeout(timer)
      setProfile(previous => id && previous?.authId === id ? previous : null)
      if (!id) return
      // Run the query after the auth callback releases the session lock.
      timer = setTimeout(async () => {
        const { data } = await supabase.from('users').select('id, level').eq('auth_id', id).maybeSingle()
        if (revision === current) setProfile(data ? { ...data, authId: id } : null)
      }, 0)
    })
    return () => {
      revision++
      clearTimeout(timer)
      subscription.unsubscribe()
    }
  }, [])

  if (HIDE_PREFIXES.some(p => pathname.startsWith(p))) return null
  if (!profile?.id || !(profile.level >= 3)) return null
  return <ParallelPet key={profile.id} userId={profile.id} userLevel={profile.level} />
}
