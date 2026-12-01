import { Component, type ReactNode } from 'react';

/* Si le navigateur ne sait pas dessiner en 3D (WebGL absent ou désactivé),
   le flacon disparaît mais le parcours continue : sans ce garde-fou, la page entière se vide. */
export class BottleBoundary extends Component<{
  children: ReactNode;
  /* Ce qui prend la place de la scène quand elle ne peut pas se dessiner */
  fallback?: ReactNode;
}> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed
      ? (this.props.fallback ?? null)
      : this.props.children;
  }
}
