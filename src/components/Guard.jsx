import { Component } from 'react'

// Test once whether the browser can start WebGL at all (off in some in-app browsers,
// remote desktops, and when hardware acceleration is disabled).
let gl
export function hasWebGL() {
  if (gl === undefined) {
    try {
      const ctx = document.createElement('canvas').getContext('webgl2')
      gl = !!ctx
      ctx?.getExtension('WEBGL_lose_context')?.loseContext()
    } catch {
      gl = false
    }
  }
  return gl
}

// 3D is decoration: if it cannot run, show the fallback and keep the page alive.
export default class Guard extends Component {
  state = { bad: !hasWebGL() }
  static getDerivedStateFromError() {
    return { bad: true }
  }
  render() {
    return this.state.bad ? this.props.fallback ?? null : this.props.children
  }
}
