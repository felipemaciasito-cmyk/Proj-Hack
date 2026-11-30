import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { HubView } from './HubView';

describe('hub without WebGL', () => {
  it('renders the 2D fallback with the same four destinations', () => {
    // jsdom ne fournit pas de contexte WebGL : la vue doit basculer sur le plan 2D.
    render(<MemoryRouter><HubView /></MemoryRouter>);
    expect(screen.getByText(/WebGL indisponible/)).toBeTruthy();
    for (const label of ['Academy', 'Laboratory', 'Cyber Range', 'Simulateur']) {
      expect(screen.getAllByText(label).length).toBeGreaterThan(0);
    }
    fireEvent.click(screen.getByRole('button', { name: 'Cyber' }));
    expect(screen.getByRole('button', { name: /Entrer/ })).toBeTruthy();
  });
});
