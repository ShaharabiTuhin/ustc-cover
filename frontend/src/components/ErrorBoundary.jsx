import { Component } from 'react';

// Catches a render crash (e.g. switching cover types) so the whole app
// never goes white — the visitor gets a recovery screen instead, and the
// form draft saved in localStorage is restored on reload.
export default class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(err) {
    console.error('USTC Cover crashed:', err);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto max-w-xl px-4 py-16 text-center">
          <h2 className="text-xl font-bold text-slate-800">
            Something went wrong while showing this page.
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Your entries are saved as a draft on this device — reload the
            page and they will be back.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 rounded-lg bg-ustc-green px-5 py-2.5 font-bold text-white transition hover:bg-ustc-deep"
          >
            Reload the page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
