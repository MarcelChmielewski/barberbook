import { Component } from 'react';

// "Siatka bezpieczeństwa" dla całej aplikacji: jeśli w którymś komponencie wystąpi
// nieoczekiwany błąd, zamiast białej strony pokazujemy komunikat i przycisk odświeżenia.
// (To jeden z niewielu przypadków, gdzie React wymaga komponentu klasowego.)
class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('Nieoczekiwany błąd aplikacji:', error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <main className="app">
        <div className="alert alert--error" role="alert">
          <span>Coś poszło nie tak. Odśwież stronę – jeśli problem się powtórzy, spróbuj później.</span>
          <button type="button" className="button button--secondary" onClick={() => window.location.reload()}>
            Odśwież
          </button>
        </div>
      </main>
    );
  }
}

export default ErrorBoundary;
