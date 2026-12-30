import { describe, expect, test } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PremiumAvatar } from '../shared/components/ui/PremiumAvatar';

describe('PremiumAvatar Component', () => {
  test('renders avatar with photo when src is provided', () => {
    render(<PremiumAvatar name="Carlos Rocha" size="lg" src="https://example.com/photo.jpg" />);
    const img = screen.getByRole('img', { name: 'Carlos Rocha' });
    expect(img).toHaveAttribute('src', 'https://example.com/photo.jpg');
  });

  test('renders accessible initials when no photo is provided', () => {
    render(<PremiumAvatar name="Carlos Rocha" size="lg" />);
    const avatar = screen.getByRole('img', { name: 'Carlos Rocha' });
    expect(avatar).toHaveTextContent('CR');
  });

  test.each([
    ['sm', 'w-16'],
    ['md', 'w-24'],
    ['lg', 'w-32'],
    ['xl', 'w-40'],
  ] as const)('applies the %s size classes', (size, widthClass) => {
    render(<PremiumAvatar name="Carlos Rocha" size={size} />);
    expect(screen.getByRole('img', { name: 'Carlos Rocha' }).className).toContain(widthClass);
  });

  test('uses a readable deceased state', () => {
    render(<PremiumAvatar name="Carlos Rocha" deceased />);
    expect(screen.getByRole('img', { name: 'Carlos Rocha' })).toHaveTextContent('CR');
    expect(screen.getByText('✝')).toBeInTheDocument();
  });
});
