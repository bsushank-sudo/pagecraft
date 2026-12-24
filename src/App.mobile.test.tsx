import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { App } from './App';

describe('mobile studio navigation', () => {
  it('renders mobile bottom tab bar (Canvas, Slides, Style) and switches active pane', () => {
    render(<App />);
    // Close initial template picker
    fireEvent.click(screen.getByRole('button', { name: /Close templates/i }));

    const canvasTab = screen.getByRole('tab', { name: /Canvas/i });
    const slidesTab = screen.getByRole('tab', { name: /Slides/i });
    const styleTab = screen.getByRole('tab', { name: /Style/i });

    expect(canvasTab).toHaveAttribute('aria-selected', 'true');
    const body = document.querySelector('.st-body')!;
    expect(body).toHaveAttribute('data-mobile-pane', 'canvas');

    fireEvent.click(slidesTab);
    expect(slidesTab).toHaveAttribute('aria-selected', 'true');
    expect(body).toHaveAttribute('data-mobile-pane', 'slides');

    fireEvent.click(styleTab);
    expect(styleTab).toHaveAttribute('aria-selected', 'true');
    expect(body).toHaveAttribute('data-mobile-pane', 'style');

    fireEvent.click(canvasTab);
    expect(body).toHaveAttribute('data-mobile-pane', 'canvas');
  });
});
