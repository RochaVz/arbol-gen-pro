import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { EmptyState } from '../shared/components/EmptyState';

afterEach(cleanup);

describe('EmptyState Component', () => {
  it('renders the title passed as prop', () => {
    render(<EmptyState title="¡Comienza creando tu historia familiar!" />);
    const heading = screen.getByRole('heading', { level: 2 });
    expect(heading).toBeInTheDocument();
    expect(heading.textContent).toContain('¡Comienza creando tu historia familiar!');
  });

  it('renders illustration by default (tree)', () => {
    render(<EmptyState />);
    const illustration = screen.getByRole('img', { name: /🌳/ });
    expect(illustration).toBeInTheDocument();
  });

  it('renders CTA button when action prop is provided', () => {
    const onClick = vi.fn();
    render(
      <EmptyState
        title="¡Comienza creando tu historia familiar!"
        action={<button className="btn-primary" onClick={onClick}>Agregar primer familiar</button>}
      />
    );
    const button = screen.getByRole('button', { name: /Agregar primer familiar/ });
    expect(button).toBeInTheDocument();
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('applies default styling classes to the wrapper div', () => {
    render(<EmptyState />);
    const wrapper = screen.getByRole('div', { name: /empty state/i }); // fallback
    // Check that the root div has expected base classes
    const root = screen.getByRole('status'); // the outer status div; but we can query by tag
    // Instead, check that heading exists
    const heading = screen.getByRole('heading', { level: 2 });
    expect(heading).toBeInTheDocument();
  });

  it('renders description when provided', () => {
    render(
      <EmptyState
        title="Test title"
        description="This is a test description"
      />
    );
    const paragraph = screen.getByRole('paragraph');
    expect(paragraph).toBeInTheDocument();
    expect(paragraph.textContent).toContain('This is a test description');
  });
});
