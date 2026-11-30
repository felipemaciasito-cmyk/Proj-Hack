import { Component, type ReactNode } from 'react';
import { ErrorState } from '@/components/feedback/feedback';

type State = { error: Error | null };

/** Capture les erreurs de rendu : la progression reste intacte, l'utilisateur peut recharger la vue. */
export class ErrorBoundary extends Component<{ children: ReactNode; resetKey?: string }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidUpdate(prev: { resetKey?: string }) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }

  render() {
    if (this.state.error) {
      return (
        <ErrorState title="Cette vue a rencontré une erreur" onRetry={() => this.setState({ error: null })}>
          Ta progression est sauvegardée localement et n’est pas affectée. Détail technique : {this.state.error.message}
        </ErrorState>
      );
    }
    return this.props.children;
  }
}
