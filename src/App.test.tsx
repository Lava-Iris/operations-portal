import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';

const tasks = [
  { taskId: 'T-1', taskName: 'Intro Workshop', status: 'Pending', driveUrl: '', qrUrl: '', createdAt: '', eventDate: '2026-05-14', eventLocation: 'Hall B', eventOneLiner: 'Hands-on.' },
];

function mockTasksApi(status = 200) {
  const fetchMock = vi.fn(async () => new Response(JSON.stringify({ status: 'success', tasks }), { status }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

beforeEach(() => sessionStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe('App routing', () => {
  it('opens an event from the dashboard', async () => {
    sessionStorage.setItem('wds-portal-password', 'pw');
    window.history.pushState({}, '', '/');
    mockTasksApi();
    render(<App />);
    await userEvent.click(await screen.findByRole('link', { name: 'Intro Workshop' }));
    expect(window.location.pathname).toBe('/events/T-1');
    expect(await screen.findByRole('heading', { level: 1, name: 'Intro Workshop' })).toBeInTheDocument();
  });

  it('returns to a deep-linked event after the password gate', async () => {
    window.history.pushState({}, '', '/events/T-1');
    mockTasksApi();
    render(<App />);
    await userEvent.type(await screen.findByLabelText('Portal Password'), 'pw');
    await userEvent.click(screen.getByRole('button', { name: 'Unlock' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Intro Workshop' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/events/T-1');
  });

  it('keeps the stored password when the API is unreachable and clears it on 401', async () => {
    sessionStorage.setItem('wds-portal-password', 'pw');
    window.history.pushState({}, '', '/events/T-1');
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('offline'); }));
    const first = render(<App />);
    expect(await screen.findByLabelText('Portal Password')).toBeInTheDocument();
    expect(sessionStorage.getItem('wds-portal-password')).toBe('pw');
    first.unmount();

    window.history.pushState({}, '', '/events/T-1');
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 401 })));
    render(<App />);
    expect(await screen.findByText('Incorrect password.')).toBeInTheDocument();
    expect(sessionStorage.getItem('wds-portal-password')).toBeNull();
  });
});
