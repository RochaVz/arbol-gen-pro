import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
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
    const illustration = screen.getByRole('img', { name: /árbol familiar/i });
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
    const root = screen.getByRole('status');
    expect(root.className).toContain('flex');
    expect(root.className).toContain('items-center');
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
