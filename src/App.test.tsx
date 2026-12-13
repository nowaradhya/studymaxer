import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import App from './App';
import { MAIN_STORAGE_KEY, SAMPLE_STORAGE_KEY } from './utils/storage';

function signInWithNameAndClass(name = 'Aarav', className = 'Class 10') {
  fireEvent.change(screen.getByLabelText(/Your Name/i), { target: { value: name } });
  fireEvent.change(screen.getByLabelText(/Class \/ Grade/i), { target: { value: className } });
  fireEvent.click(
    screen.getByRole('button', { name: /Start Study Maxer|Enter Sample Planner/i }),
  );
}

describe('Study Maxer App Integration (/, /sample, F1–F6)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState({}, '', '/');
  });

  it('starts on Main App (/) with Name & Class onboarding (no credentials) and opens an empty planner', () => {
    const { unmount } = render(<App />);

    // Rejects blank Name & Class
    fireEvent.click(screen.getByRole('button', { name: /Start Study Maxer/i }));
    expect(screen.getByText(/Please enter your name/i)).toBeInTheDocument();
    expect(screen.getByText(/Please enter or select your class/i)).toBeInTheDocument();

    signInWithNameAndClass('Sam', 'Class 12');
    expect(screen.getByText(/Sam · Class 12/i)).toBeInTheDocument();
    expect(screen.getByText(/Your study log is empty/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Sample Mode/i })).not.toBeInTheDocument();

    // Persists profile and empty state across refresh
    unmount();
    render(<App />);
    expect(screen.getByText(/Sam · Class 12/i)).toBeInTheDocument();
    expect(screen.getByText(/Your study log is empty/i)).toBeInTheDocument();
    expect(window.localStorage.getItem(MAIN_STORAGE_KEY)).toBeTruthy();
  });

  it('starts /sample with Name & Class login and seeds sample data with 7-day progress, weakest subject, and smart alerts', () => {
    window.history.replaceState({}, '', '/sample');
    render(<App />);

    expect(screen.getByText(/\/sample Demo/i)).toBeInTheDocument();
    signInWithNameAndClass('Demo Learner', 'Class 10');

    expect(screen.getByTestId('weekly-hours-total')).toHaveTextContent('5h');
    expect(screen.getByTestId('weekly-progress-percent')).toHaveTextContent('50%');
    expect(screen.getByTestId('weakest-subject-name')).toHaveTextContent('History');

    const alerts = screen.getByTestId('smart-alerts-list');
    expect(alerts).toHaveTextContent('You haven’t studied Science for 3 days. Time to revise it!');
    expect(alerts).toHaveTextContent('You’re 5 hours short of this week’s target.');
    expect(window.localStorage.getItem(SAMPLE_STORAGE_KEY)).toBeTruthy();
  });

  it('validates F1 form strictly and blocks invalid submissions with inline errors', () => {
    window.history.replaceState({}, '', '/sample');
    render(<App />);
    signInWithNameAndClass();

    const minutesInput = screen.getByLabelText(/Minutes Studied/i);
    fireEvent.change(minutesInput, { target: { value: '0' } });

    const submitBtn = screen.getByRole('button', { name: /Save Study Session/i });
    fireEvent.click(submitBtn);

    expect(screen.getByText(/Please select or enter a subject name/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Minutes studied must be a positive number greater than 0/i),
    ).toBeInTheDocument();
  });

  it('adds a Science session, updates dashboard & localStorage, and clears the inactivity alert', () => {
    window.history.replaceState({}, '', '/sample');
    render(<App />);
    signInWithNameAndClass();

    fireEvent.click(screen.getByRole('button', { name: /^Science$/ }));
    fireEvent.change(screen.getByLabelText(/Minutes Studied/i), { target: { value: '120' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Study Session/i }));

    expect(screen.getByTestId('weekly-hours-total')).toHaveTextContent('7h');
    expect(screen.getByTestId('weekly-progress-percent')).toHaveTextContent('70%');

    const alerts = screen.getByTestId('smart-alerts-list');
    expect(alerts).not.toHaveTextContent('You haven’t studied Science for 3 days');
    expect(alerts).toHaveTextContent('You’re 3 hours short of this week’s target.');

    const saved = JSON.parse(window.localStorage.getItem(SAMPLE_STORAGE_KEY) ?? '{}');
    expect(saved.logs).toHaveLength(7);
  });

  it('supports editing a session, updating weekly goal, deleting with Undo, and filtering/searching history', () => {
    window.history.replaceState({}, '', '/sample');
    render(<App />);
    signInWithNameAndClass();

    // Update weekly goal from 10h to 20h -> 5h / 20h = 25%
    fireEvent.click(screen.getByRole('button', { name: /Edit weekly study hours goal/i }));
    fireEvent.change(screen.getByLabelText(/Weekly target/i), { target: { value: '20' } });
    fireEvent.click(screen.getByRole('button', { name: /^Save$/ }));
    expect(screen.getByTestId('weekly-progress-percent')).toHaveTextContent('25%');

    // Edit the newest entry (Computer Science, 90m -> 150m => +1h total)
    const historyList = screen.getByTestId('history-list');
    const editButtons = within(historyList).getAllByRole('button', { name: /^Edit /i });
    fireEvent.click(editButtons[0]);
    const editMinutes = within(historyList).getByLabelText(/^Minutes$/i);
    fireEvent.change(editMinutes, { target: { value: '150' } });
    fireEvent.click(within(historyList).getByRole('button', { name: /Save Changes/i }));
    expect(screen.getByTestId('weekly-hours-total')).toHaveTextContent('6h');

    // Filter by subject
    fireEvent.change(screen.getByLabelText(/^Subject$/i, { selector: 'select' }), {
      target: { value: 'Maths' },
    });
    expect(within(screen.getByTestId('history-list')).getAllByRole('article')).toHaveLength(1);

    // Clear filters
    fireEvent.click(screen.getByRole('button', { name: /Clear filters/i }));
    expect(within(screen.getByTestId('history-list')).getAllByRole('article')).toHaveLength(6);

    // Delete a session and Undo
    const deleteButtons = within(screen.getByTestId('history-list')).getAllByRole('button', {
      name: /^Delete /i,
    });
    fireEvent.click(deleteButtons[0]);
    expect(within(screen.getByTestId('history-list')).getAllByRole('article')).toHaveLength(5);

    fireEvent.click(screen.getByRole('button', { name: /Undo/i }));
    expect(within(screen.getByTestId('history-list')).getAllByRole('article')).toHaveLength(6);
  });

  it('tracks syllabus readiness, target-date burn rate, and study streaks end-to-end', () => {
    window.history.replaceState({}, '', '/sample');
    render(<App />);
    signInWithNameAndClass();

    // Sample data has today + yesterday + 2d ago + 3d ago => 4-day active streak!
    expect(screen.getByTestId('current-streak-value')).toHaveTextContent('4d');
    expect(screen.getByTestId('best-streak-value')).toHaveTextContent('4d');

    // Sample burn rate: 340m (~5.67h) logged toward 20h in 14 days
    expect(screen.getByTestId('burn-rate-pace')).toHaveTextContent(/h\/day/);

    // High-priority revision callout & syllabus topic creation
    expect(screen.getByTestId('high-priority-revision-box')).toBeInTheDocument();
    const initialList = screen.getByTestId('syllabus-list');
    expect(within(initialList).getAllByRole('article')).toHaveLength(5);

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
