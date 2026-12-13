import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import App from './App';
import { THEME_STORAGE_KEY } from './hooks/useTheme';
import { MAIN_STORAGE_KEY, SAMPLE_STORAGE_KEY } from './utils/storage';

function signInWithNameAndClass(name = 'Aarav', className = 'Class 10') {
  fireEvent.change(screen.getByLabelText(/Your Name/i), { target: { value: name } });
  fireEvent.change(screen.getByLabelText(/Class \/ Grade/i), { target: { value: className } });
  fireEvent.click(
    screen.getByRole('button', { name: /Start Study Maxer|Enter Sample Planner/i }),
  );
}

function openView(name: RegExp) {
  const tabs = screen.getAllByRole('tab', { name });
  fireEvent.click(tabs[0]);
}

describe('Study Maxer App Integration (/, /app, /demo, /sample, Theme, F1–F6)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState({}, '', '/');
    document.documentElement.setAttribute('data-theme', 'dark');
  });

  it('defaults to dark theme, toggles cleanly to light, and persists theme preference', () => {
    render(<App />);

    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    const toggleBtn = screen.getByRole('button', { name: /Switch to light theme/i });
    fireEvent.click(toggleBtn);

    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
  });

  it('renders minimalist Landing Page with version, Aradhya credit, Launch App (/app), and Try Demo (/demo)', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: /Study\s*Sharper\./i })).toBeInTheDocument();
    expect(screen.getByTestId('build-version-badge')).toHaveTextContent(/v\d+\.\d+\.\d+/);

    const creditLink = screen.getByRole('link', { name: /^Aradhya$/i });
    expect(creditLink).toHaveAttribute('href', 'https://nowaradhya.vercel.app');

    // Launch App navigates to /app
    fireEvent.click(screen.getAllByRole('button', { name: /Launch App/i })[1]);
    expect(window.location.pathname).toBe('/app');
    expect(screen.getByLabelText(/Your Name/i)).toBeInTheDocument();
  });

  it('navigates from Landing Page Try Demo button directly to /demo', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Try Demo/i }));
    expect(window.location.pathname).toBe('/demo');
    expect(screen.getByText('/demo')).toBeInTheDocument();
  });

  it('starts on Main App (/app) with Name & Class onboarding and opens clean multi-view shell', () => {
    window.history.replaceState({}, '', '/app');
    const { unmount } = render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /Start Study Maxer/i }));
    expect(screen.getByText(/Please enter your name/i)).toBeInTheDocument();
    expect(screen.getByText(/Please enter or select your class/i)).toBeInTheDocument();

    signInWithNameAndClass('Sam', 'Class 12');
    expect(screen.getAllByText(/Sam · Class 12/i).length).toBeGreaterThan(0);
    expect(screen.getByTestId('app-version-meta')).toHaveTextContent(/v\d+\.\d+\.\d+/);
    expect(screen.queryByRole('button', { name: /Sample Mode/i })).not.toBeInTheDocument();

    openView(/History/i);
    expect(screen.getByText(/Your study log is empty/i)).toBeInTheDocument();

    unmount();
    render(<App />);
    expect(screen.getAllByText(/Sam · Class 12/i).length).toBeGreaterThan(0);
    expect(window.localStorage.getItem(MAIN_STORAGE_KEY)).toBeTruthy();
  });

  it('starts /sample with Name & Class login and displays Overview metrics, 3D tracker, and smart alerts', () => {
    window.history.replaceState({}, '', '/sample');
    render(<App />);

    expect(screen.getByText('/sample')).toBeInTheDocument();
    signInWithNameAndClass('Demo Learner', 'Class 10');

    expect(screen.getByTestId('weekly-hours-total')).toHaveTextContent('5h');
    expect(screen.getByTestId('weekly-progress-percent')).toHaveTextContent('50%');
    expect(screen.getByTestId('weakest-subject-name')).toHaveTextContent('History');
    expect(screen.getByTestId('weekly-3d-tracker')).toBeInTheDocument();

    const alerts = screen.getByTestId('smart-alerts-list');
    expect(alerts).toHaveTextContent('You haven’t studied Science for 3 days. Time to revise it!');
    expect(alerts).toHaveTextContent('You’re 5 hours short of this week’s target.');
    expect(window.localStorage.getItem(SAMPLE_STORAGE_KEY)).toBeTruthy();
  });

  it('validates F1 form strictly, logs a Science session, and clears the inactivity alert', () => {
    window.history.replaceState({}, '', '/sample');
    render(<App />);
    signInWithNameAndClass();

    openView(/Log Session/i);
    const minutesInput = screen.getByLabelText(/Minutes Studied/i);
    fireEvent.change(minutesInput, { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Study Session/i }));

    expect(screen.getByText(/Please select or enter a subject name/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Minutes studied must be a positive number greater than 0/i),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Science$/ }));
    fireEvent.change(minutesInput, { target: { value: '120' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Study Session/i }));

    openView(/Overview/i);
    expect(screen.getByTestId('weekly-hours-total')).toHaveTextContent('7h');
    expect(screen.getByTestId('weekly-progress-percent')).toHaveTextContent('70%');

    const alerts = screen.getByTestId('smart-alerts-list');
    expect(alerts).not.toHaveTextContent('You haven’t studied Science for 3 days');
    expect(alerts).toHaveTextContent('You’re 3 hours short of this week’s target.');
  });

  it('supports editing, goal updates, deleting with Undo, and filtering in History view', () => {
    window.history.replaceState({}, '', '/sample');
    render(<App />);
    signInWithNameAndClass();

    fireEvent.click(screen.getByRole('button', { name: /Edit weekly study hours goal/i }));
    fireEvent.change(screen.getByLabelText(/Weekly target/i), { target: { value: '20' } });
    fireEvent.click(screen.getByRole('button', { name: /^Save$/ }));
    expect(screen.getByTestId('weekly-progress-percent')).toHaveTextContent('25%');

    openView(/History/i);
    const historyList = screen.getByTestId('history-list');
    const editButtons = within(historyList).getAllByRole('button', { name: /^Edit /i });
    fireEvent.click(editButtons[0]);
    const editMinutes = within(historyList).getByLabelText(/^Minutes$/i);
    fireEvent.change(editMinutes, { target: { value: '150' } });
    fireEvent.click(within(historyList).getByRole('button', { name: /Save Changes/i }));

    openView(/Overview/i);
    expect(screen.getByTestId('weekly-hours-total')).toHaveTextContent('6h');

    openView(/History/i);
    fireEvent.change(screen.getByLabelText(/^Subject$/i, { selector: 'select' }), {
      target: { value: 'Maths' },
    });
    expect(within(screen.getByTestId('history-list')).getAllByRole('article')).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: /Clear filters/i }));
    expect(within(screen.getByTestId('history-list')).getAllByRole('article')).toHaveLength(6);

    const deleteButtons = within(screen.getByTestId('history-list')).getAllByRole('button', {
      name: /^Delete /i,
    });
    fireEvent.click(deleteButtons[0]);
    expect(within(screen.getByTestId('history-list')).getAllByRole('article')).toHaveLength(5);

    fireEvent.click(screen.getByRole('button', { name: /Undo/i }));
    expect(within(screen.getByTestId('history-list')).getAllByRole('article')).toHaveLength(6);
  });

  it('supports /demo route and tracks syllabus readiness, burn rate, and streaks across views', () => {
    window.history.replaceState({}, '', '/demo');
    render(<App />);

    signInWithNameAndClass('Demo User', 'Class 11');
    expect(screen.getAllByText(/Demo Mode \(\/demo\)/i).length).toBeGreaterThan(0);
    expect(screen.getByTestId('current-streak-value')).toHaveTextContent('4d');
    expect(screen.getByTestId('best-streak-value')).toHaveTextContent('4d');
    expect(screen.getByTestId('burn-rate-pace')).toHaveTextContent(/h\/d/);

    openView(/Syllabus/i);
    expect(screen.getByTestId('high-priority-revision-box')).toBeInTheDocument();
    expect(within(screen.getByTestId('syllabus-list')).getAllByRole('article')).toHaveLength(5);

    fireEvent.click(screen.getByRole('button', { name: /Add Topic/i }));
    const syllabusForm = screen.getByRole('form', { name: /Add syllabus topic/i });
    fireEvent.change(within(syllabusForm).getByLabelText(/^Subject$/i), {
      target: { value: 'Maths' },
    });
    fireEvent.change(within(syllabusForm).getByLabelText(/Topic \/ Chapter/i), {
      target: { value: 'Linear Algebra' },
    });
    fireEvent.click(within(syllabusForm).getByRole('button', { name: /Save Topic/i }));

    expect(within(screen.getByTestId('syllabus-list')).getAllByRole('article')).toHaveLength(6);
    expect(screen.getByText('Linear Algebra')).toBeInTheDocument();
  });
});
