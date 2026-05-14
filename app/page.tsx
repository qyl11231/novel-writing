'use client'

import dynamic from 'next/dynamic'

// 动态加载分屏工作区（避免SSR问题，因为使用了IndexedDB）
const SplitWorkspace = dynamic(
  () => import('@/components/editor/split-workspace'),
  {
    loading: () => (
      <div className="h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">初始化创作工具...</p>
        </div>
      </div>
    ),
  }
)

export default function Home() {
  return <SplitWorkspace />
}
