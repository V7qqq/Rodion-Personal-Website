import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router';
import '../../src/i18n';
import { App } from '../../src/app';

function Where() {
  const { pathname } = useLocation();
  return <output data-testid="where">{pathname}</output>;
}
const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
      <Where />
    </MemoryRouter>,
  );

beforeEach(() => localStorage.clear());

describe('routing and language sync', () => {
  it('AC-04: "/" opens the remembered language', async () => {
    localStorage.setItem('lang', 'ru');
    renderAt('/');
    await waitFor(() => expect(screen.getByTestId('where')).toHaveTextContent('/ru/'));
  });

  it('AC-03: /kk/music sets <html lang>, the Kazakh title and remembers kk', async () => {
    renderAt('/kk/music');
    await waitFor(() => expect(document.documentElement.lang).toBe('kk'));
    expect(document.title).toBe('Музыка | Родион');
    expect(localStorage.getItem('lang')).toBe('kk');
  });

  it('an unknown language falls back to English on the same page', async () => {
    renderAt('/de/education');
    await waitFor(() => expect(screen.getByTestId('where')).toHaveTextContent('/en/education'));
  });

  it('AC-17: unknown page shows the translated 404 with a link home', async () => {
    renderAt('/es/no-existe');
    expect(await screen.findByRole('heading', { level: 1, name: 'Página no encontrada' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver al inicio' })).toHaveAttribute('href', '/es/');
  });

  it('AC-01: the menu offers all 7 pages', async () => {
    renderAt('/en/education');
    fireEvent.click(await screen.findByRole('button', { name: /menu/i }));
    const nav = await screen.findByRole('navigation', { name: 'Main' });
    for (const name of ['Home', 'Education', 'Teaching', 'Code', 'Music', 'Future', 'Contact'])
      expect(within(nav).getByRole('link', { name })).toBeInTheDocument();
  });
});
