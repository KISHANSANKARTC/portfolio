import { lazy } from 'react'

// Loads a 3D scene when it is needed. If the site was updated while this tab was open, the old
// file is gone: try again, then refresh the page once so the visitor gets the new version.
const KEY = 'refreshed-for'
const loaders = []
const version = () => document.querySelector('script[type="module"][src]')?.src || 'dev'

function refreshOnce() {
  try {
    if (sessionStorage.getItem(KEY) === version()) return false
    sessionStorage.setItem(KEY, version())
    sessionStorage.setItem('refreshed-at', String(window.scrollY))
  } catch {
    return false // no storage: refreshing could loop, so show the flat version instead
  }
  window.location.reload()
  return true
}

export function lazy3d(load) {
  loaders.push(load)
  return lazy(async () => {
    try {
      return await load()
    } catch {
      await new Promise((r) => setTimeout(r, 700))
      try {
        return await load()
      } catch (e) {
        if (refreshOnce()) return new Promise(() => {})
        throw e
      }
    }
  })
}

// Fetch the remaining scenes shortly after the page opens, so a later update cannot remove them.
export function preload3d() {
  // back to where the visitor was before the automatic refresh
  try {
    const y = Number(sessionStorage.getItem('refreshed-at'))
    sessionStorage.removeItem('refreshed-at')
    if (y) requestAnimationFrame(() => window.scrollTo(0, y))
  } catch { /* no storage */ }
  if (navigator.connection?.saveData) return
  setTimeout(() => loaders.forEach((l) => l().catch(() => {})), 3500)
}
