import { render, screen } from '@testing-library/react';
import '../../src/i18n';
import { ExternalLink } from '../../src/shell/external-link';

it('NFR-06 / AC-07: external links open in a new tab with noopener noreferrer', () => {
  render(<ExternalLink href="https://preply.com/en/tutor/7504828">Preply</ExternalLink>);
  const a = screen.getByRole('link', { name: /Preply/ });
  expect(a).toHaveAttribute('target', '_blank');
  expect(a).toHaveAttribute('rel', 'noopener noreferrer');
});
