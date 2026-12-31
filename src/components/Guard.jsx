import { Component } from 'react'

// 3D is decoration: if a scene cannot load or crashes, show the fallback and keep the page alive.
// (Browsers without WebGL are handled earlier: see Stage3D.)
export default class Guard extends Component {
  state = { bad: false }
  static getDerivedStateFromError() {
    return { bad: true }
  }
  render() {
    return this.state.bad ? this.props.fallback ?? null : this.props.children
  }
}
