import { Component } from "react";

export class CityErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onFailure?.();
  }

  render() {
    if (this.state.failed) {
      return <div className="city-loading" data-testid="webgl-error-fallback">Switching to Lite 2D view…</div>;
    }
    return this.props.children;
  }
}