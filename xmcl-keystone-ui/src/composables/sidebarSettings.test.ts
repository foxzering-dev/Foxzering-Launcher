// @vitest-environment happy-dom
import { describe, expect, test } from 'vitest'
import { DEFAULT_TOP_ITEMS, useSidebarSettings } from './sidebarSettings'

describe('fixed Foxzering sidebar', () => {
  test('ignores layout changes', () => {
    const s = useSidebarSettings()
    s.position.value = 'right'
    s.importSettings(JSON.stringify({ style: 'notch', topItems: ['settings'] }))
    s.resetSidebarSettings()
    expect(s.position.value).toBe('left')
    expect(s.style.value).toBe('classic')
    expect(s.topItems.value).toEqual(DEFAULT_TOP_ITEMS)
  })
})
