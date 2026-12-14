import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import App from './App';
import { THEME_STORAGE_KEY } from './hooks/useTheme';
import { MAIN_STORAGE_KEY, SAMPLE_STORAGE_KEY } from './utils/storage';

function signInWithNameAndClass(name = 'Aarav', className = 'Class 10') {
  fireEvent.change(screen.getByLabelText(/Your Name/i), { target: { value: name } });
  fireEvent.change(screen.getByLabelText(/Class \/ Target Exam/i), {
    target: { value: className },
  });
  fireEvent.click(
    screen.getByRole('button', { name: /Start Study Maxer|Enter Sample Planner/i }),
  );
  // Confirm subjects popup when triggered
  const dialog = screen.queryByRole('dialog');
  if (dialog) {
    fireEvent.click(within(dialog).getByRole('button', { name: /Save &|Apply Subjects/i }));
  }
}

function openView(name: RegExp) {
  const tabs = screen.getAllByRole('tab', { name });
  fireEvent.click(tabs[0]);
}

describe('Study Maxer App Integration (/, /app, /demo, /sample, Subject Picker, Theme, F1–F6)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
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

  it('renders scrollable Landing Page with rotating hero typography, no header version, footer version, and Aradhya credit', () => {
    render(<App />);

    // Header must NOT contain the app version
    const header = screen.getByRole('banner');
    expect(within(header).queryByText(/v\d+\.\d+\.\d+/i)).not.toBeInTheDocument();

    // Footer holds v3.2.5 + Aradhya credit (no "Last deployed" text)
    expect(screen.getByTestId('build-version-badge')).toHaveTextContent('v3.2.5');
    expect(screen.queryByText(/deployed/i)).not.toBeInTheDocument();
    const creditLink = screen.getByRole('link', { name: /^Aradhya$/i });
    expect(creditLink).toHaveAttribute('href', 'https://nowaradhya.vercel.app');

    expect(screen.getByRole('heading', { name: /Study\s*Sharper\./i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Smart Presets/i })).toBeInTheDocument();
    expect(screen.getAllByRole('tab', { name: /Syllabus %/i }).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByRole('tab', { name: /Live Study Room/i })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /DP Studio/i })).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /100% Offline PWA/i })).toBeInTheDocument();

    // Interactive feature tile updates detail panel
    fireEvent.click(screen.getByRole('tab', { name: /Live Study Room/i }));
    expect(screen.getByRole('tabpanel')).toHaveTextContent(/Fullscreen Spacebar stopwatch/i);

    fireEvent.click(screen.getAllByRole('button', { name: /Launch App/i })[1]);
    expect(window.location.pathname).toBe('/app');
    expect(screen.getByLabelText(/Your Name/i)).toBeInTheDocument();
  });

  it('navigates from Landing Page Try Demo button directly to /demo', () => {
    render(<App />);
    fireEvent.click(screen.getAllByRole('button', { name: /Try Demo/i })[0]);
    expect(window.location.pathname).toBe('/demo');
    expect(screen.getByText('/demo')).toBeInTheDocument();
  });

  it('opens class/stream subject customizer popup for Class 12 and custom unknown tracks', () => {
    window.history.replaceState({}, '', '/app');
    render(<App />);

    fireEvent.change(screen.getByLabelText(/Your Name/i), { target: { value: 'Riya' } });

    // Click Class 12 -> opens popup asking for Stream
    fireEvent.click(screen.getByRole('button', { name: /^Class 12$/ }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/Select Stream \(Class 12\)/i)).toBeInTheDocument();

    // Switch stream to Commerce and add a custom subject, remove one
    fireEvent.click(within(dialog).getByRole('button', { name: /^Commerce$/ }));
    expect(within(dialog).getByTestId('modal-selected-subjects')).toHaveTextContent('Accountancy');
    fireEvent.click(within(dialog).getByRole('button', { name: /Remove English/i }));
    fireEvent.change(within(dialog).getByLabelText(/Add Custom Subject/i), {
      target: { value: 'Entrepreneurship' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: /^Add$/ }));
    expect(within(dialog).getByTestId('modal-selected-subjects')).toHaveTextContent(
      'Entrepreneurship',
    );
    fireEvent.click(within(dialog).getByRole('button', { name: /Apply Subjects/i }));

    // Launch app and verify custom subjects appear inside Log Session presets
    fireEvent.click(screen.getByRole('button', { name: /Start Study Maxer/i }));
    openView(/Log Session/i);
    expect(screen.getByRole('button', { name: /^Accountancy$/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Entrepreneurship$/ })).toBeInTheDocument();
  });

  it('allows blank or unknown custom class/exam tracks with manual subject entry', () => {
    window.history.replaceState({}, '', '/app');
    render(<App />);

    fireEvent.change(screen.getByLabelText(/Your Name/i), { target: { value: 'Sam' } });
    fireEvent.change(screen.getByLabelText(/Class \/ Target Exam/i), {
      target: { value: 'French B2' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Start Study Maxer/i }));

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/No built-in syllabus found/i)).toBeInTheDocument();
    fireEvent.change(within(dialog).getByLabelText(/Add Custom Subject/i), {
      target: { value: 'Grammar & Listening' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: /^Add$/ }));
    fireEvent.click(within(dialog).getByRole('button', { name: /Save & Launch App/i }));

    expect(screen.getAllByText(/^Sam$/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/French B2/i)).toBeInTheDocument();
    expect(window.localStorage.getItem(MAIN_STORAGE_KEY)).toBeTruthy();
  });

  it('prompts Target & Syllabus setup after /app onboarding, shows NEW badge on Syllabus until unlocked, and removes Target & Pace from Target view', () => {
    window.history.replaceState({}, '', '/app');
    render(<App />);
    signInWithNameAndClass('Riya', 'Class 10');

    // Post-onboarding popup guide opens in portal
    const guideDialog = screen.getByRole('dialog', { name: /Set Target & Add Syllabus/i });
    expect(guideDialog).toBeInTheDocument();
    fireEvent.click(within(guideDialog).getByRole('button', { name: /^Later$/i }));

    // Syllabus tab shows NEW badge until onboarded
    const syllabusTab = screen.getAllByRole('tab', { name: /Syllabus/i })[0];
    expect(within(syllabusTab).getByText('NEW')).toBeInTheDocument();

    // Target tab has ONLY Target Subjects & Status (no Target & Pace)
    openView(/Target/i);
    expect(screen.getByText(/Target Subjects & Status/i)).toBeInTheDocument();
    expect(screen.queryByText(/Target & Pace/i)).not.toBeInTheDocument();

    // Opening Syllabus before onboarding shows setup gate + Copy AI Prompt (no empty window, no Quick-Start shortcut)
    openView(/Syllabus/i);
    const gate = screen.getByTestId('syllabus-onboarding-gate');
    expect(gate).toBeInTheDocument();
    expect(within(gate).getByRole('button', { name: /Copy AI Prompt/i })).toBeInTheDocument();
    expect(within(gate).queryByRole('button', { name: /Quick-Start/i })).not.toBeInTheDocument();

    fireEvent.change(within(gate).getByLabelText(/Exam \/ Target Name/i), {
      target: { value: 'Board Finals' },
    });
    fireEvent.change(within(gate).getByLabelText(/Paste AI Syllabus Output/i), {
      target: { value: '# Maths\n1. Quadratics\n- Roots\n' },
    });
    fireEvent.click(
      within(gate).getByRole('button', { name: /Set Target & Unlock Syllabus/i }),
    );

    // Syllabus Matrix unlocks immediately and clears NEW badge
    expect(screen.getByTestId('syllabus-matrix-view')).toBeInTheDocument();
    expect(within(syllabusTab).queryByText('NEW')).not.toBeInTheDocument();
    expect(screen.getByTestId('matrix-master-pct')).toHaveTextContent('0%');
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

    // Also verify Focus Timer panel opens cleanly and switches presets
    fireEvent.click(screen.getByTestId('focus-timer-toggle'));
    const timerPanel = screen.getByTestId('focus-timer-panel');
    expect(timerPanel).toBeInTheDocument();
    expect(screen.getByTestId('focus-timer-clock')).toHaveTextContent('25:00');
    fireEvent.click(within(timerPanel).getByRole('button', { name: /^45m$/ }));
    expect(screen.getByTestId('focus-timer-clock')).toHaveTextContent('45:00');

    openView(/Overview/i);
    expect(screen.getByTestId('weekly-hours-total')).toHaveTextContent('7h');
    expect(screen.getByTestId('weekly-progress-percent')).toHaveTextContent('70%');

    const alerts = screen.getByTestId('smart-alerts-list');
    expect(alerts).not.toHaveTextContent('You haven’t studied Science for 3 days');
    expect(alerts).toHaveTextContent('You’re 3 hours short of this week’s target.');
  });

  it('supports editing, goal updates, deleting with Undo, filtering in History, and Syllabus tracking', () => {
    window.history.replaceState({}, '', '/demo');
    render(<App />);
    signInWithNameAndClass('Demo User', 'Class 10');

    expect(screen.getAllByText(/Demo Mode \(\/demo\)/i).length).toBeGreaterThan(0);
    expect(screen.getByTestId('current-streak-value')).toHaveTextContent('4d');
    expect(screen.getByTestId('best-streak-value')).toHaveTextContent('4d');

    fireEvent.click(screen.getByRole('button', { name: /Edit weekly study hours goal/i }));
    fireEvent.change(screen.getByLabelText(/Weekly target/i), { target: { value: '20' } });
    fireEvent.click(screen.getByRole('button', { name: /^Save$/ }));
    expect(screen.getByTestId('weekly-progress-percent')).toHaveTextContent('25%');

    openView(/Target/i);
    expect(screen.getByTestId('high-priority-revision-box')).toBeInTheDocument();
    expect(within(screen.getByTestId('syllabus-list')).getAllByRole('article')).toHaveLength(5);

    openView(/Syllabus/i);
    expect(screen.getByTestId('syllabus-matrix-view')).toBeInTheDocument();
    const initialMaster = screen.getByTestId('matrix-master-pct').textContent;
    const practiceBtns = within(screen.getByTestId('syllabus-subjects-accordion')).getAllByRole(
      'button',
      { name: /^Practice$/i },
    );
    fireEvent.click(practiceBtns[0]);
    expect(screen.getByTestId('matrix-master-pct').textContent).not.toBe(initialMaster);

    const dpBtns = screen.getAllByRole('button', { name: /Edit display picture/i });
    const dpImg = within(dpBtns[0]).getByRole('img');
    expect(dpImg.getAttribute('src')).toMatch(/^data:image\/svg\+xml/);
    fireEvent.click(dpBtns[0]);
    const dpDialog = screen.getByRole('dialog', { name: /Edit Display Picture/i });
    expect(dpDialog).toBeInTheDocument();
    fireEvent.click(within(dpDialog).getByRole('button', { name: /^Random$/i }));
    fireEvent.click(screen.getByRole('button', { name: /Close DP editor/i }));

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

  it('persists Syllabus accordion open/closed states and History filters across tab switches and page reloads', () => {
    window.history.replaceState({}, '', '/demo');
    const firstMount = render(<App />);
    signInWithNameAndClass('Demo User', 'Class 10');

    openView(/Syllabus/i);
    const mathsBtn = screen.getByRole('button', { name: /^Maths\s+\d/i });
    const scienceBtn = screen.getByRole('button', { name: /^Science\s+\d/i });
    expect(mathsBtn).toHaveAttribute('aria-expanded', 'true');
    expect(scienceBtn).toHaveAttribute('aria-expanded', 'false');

    // Close Maths and open Science
    fireEvent.click(mathsBtn);
    fireEvent.click(scienceBtn);
    expect(mathsBtn).toHaveAttribute('aria-expanded', 'false');
    expect(scienceBtn).toHaveAttribute('aria-expanded', 'true');

    // Switch to History and apply filter
    openView(/History/i);
    fireEvent.change(screen.getByLabelText(/^Subject$/i, { selector: 'select' }), {
      target: { value: 'Science' },
    });
    expect(within(screen.getByTestId('history-list')).getAllByRole('article')).toHaveLength(1);

    // Switch back to Syllabus — Maths must stay closed and Science must stay open
    openView(/Syllabus/i);
    expect(screen.getByRole('button', { name: /^Maths\s+\d/i })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(screen.getByRole('button', { name: /^Science\s+\d/i })).toHaveAttribute(
      'aria-expanded',
      'true',
    );

    // Simulate full browser reload while still in Syllabus
    firstMount.unmount();
    render(<App />);
    expect(screen.getByTestId('syllabus-matrix-view')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Maths\s+\d/i })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(screen.getByRole('button', { name: /^Science\s+\d/i })).toHaveAttribute(
      'aria-expanded',
      'true',
    );

    // Switch back to History — Subject filter should still be preserved!
    openView(/History/i);
    expect(screen.getByLabelText(/^Subject$/i, { selector: 'select' })).toHaveValue('Science');
    expect(within(screen.getByTestId('history-list')).getAllByRole('article')).toHaveLength(1);
  });

  it('auto-opens /app whenever a signed-in user visits the root URL /', () => {
    window.history.replaceState({}, '', '/app');
    const firstVisit = render(<App />);
    signInWithNameAndClass('Riya', 'Class 10');

    const guideDialog = screen.getByRole('dialog', { name: /Set Target & Add Syllabus/i });
    fireEvent.click(within(guideDialog).getByRole('button', { name: /^Later$/i }));
    firstVisit.unmount();

    // User opens root URL `/` in a fresh visit -> auto-redirects to `/app` without showing Landing
    window.history.replaceState({}, '', '/');
    render(<App />);
    expect(window.location.pathname).toBe('/app');
    expect(screen.queryByRole('heading', { name: /Study\s*Sharper\./i })).not.toBeInTheDocument();
    expect(screen.getAllByText(/Riya/i).length).toBeGreaterThan(0);
  });

  it('requires double confirmation to Total Reset all app data cleanly', () => {
    window.history.replaceState({}, '', '/app');
    render(<App />);
    signInWithNameAndClass('Riya', 'Class 10');

    const guideDialog = screen.getByRole('dialog', { name: /Set Target & Add Syllabus/i });
    fireEvent.click(within(guideDialog).getByRole('button', { name: /^Later$/i }));

    // Trigger Total Reset -> Confirmation Step 1
    fireEvent.click(screen.getAllByRole('button', { name: /Total Reset/i })[0]);
    const resetStep1 = screen.getByRole('dialog', { name: /Reset All App Data\?/i });
    expect(resetStep1).toBeInTheDocument();
    fireEvent.click(within(resetStep1).getByRole('button', { name: /Continue/i }));

    // Confirmation Step 2: Erase button must stay disabled until checkbox is ticked
    const resetStep2 = screen.getByRole('dialog', { name: /Final Confirmation/i });
    const eraseBtn = within(resetStep2).getByRole('button', { name: /Erase Everything/i });
    expect(eraseBtn).toBeDisabled();

    fireEvent.click(within(resetStep2).getByRole('checkbox'));
    expect(eraseBtn).toBeEnabled();
    fireEvent.click(eraseBtn);

    // Profile & data wiped -> user returns cleanly to Name & Class onboarding
    expect(screen.getByLabelText(/Your Name/i)).toBeInTheDocument();
    const persisted = JSON.parse(window.localStorage.getItem(MAIN_STORAGE_KEY) || '{}');
    expect(persisted.profile).toBeNull();
    expect(persisted.logs).toHaveLength(0);
  });

  it('defaults Daily Study Goal to 3h (21h/week), derives target hours, and allows changing Daily in Profile or Weekly separately', () => {
    window.history.replaceState({}, '', '/app');
    render(<App />);

    // Onboarding defaults Daily Study Goal to 3 hours -> 21h weekly
    expect(screen.getByLabelText(/Daily Study Goal \(hours\)/i)).toHaveValue(3);
    expect(screen.getByText(/Weekly:\s*21h/i)).toBeInTheDocument();

    signInWithNameAndClass('Riya', 'Class 10');
    const guideDialog = screen.getByRole('dialog', { name: /Set Target & Add Syllabus/i });
    fireEvent.click(within(guideDialog).getByRole('button', { name: /^Later$/i }));

    // Dashboard shows derived 21h weekly goal & 3h/d pace
    expect(screen.getByText(/0\.0h\s*\/\s*21h/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Daily:\s*3h\/d/i })).toBeInTheDocument();

    // Opening Syllabus setup derives default exam Goal Hours from 3h/day * 14 days = 42h
    openView(/Syllabus/i);
    expect(screen.getByLabelText(/Goal Hours/i)).toHaveValue(42);

    // Edit Daily Goal inside Profile Settings -> 4h/day derives 28h/week
    fireEvent.click(screen.getByRole('button', { name: /Open profile settings/i }));
    const profileDialog = screen.getByRole('dialog', { name: /Student Profile/i });
    fireEvent.change(within(profileDialog).getByLabelText(/Daily Study Goal \(hours\)/i), {
      target: { value: '4' },
    });
    expect(within(profileDialog).getByText(/Weekly:\s*28h/i)).toBeInTheDocument();
    fireEvent.click(within(profileDialog).getByRole('button', { name: /Save Profile/i }));

    openView(/Overview/i);
    expect(screen.getByText(/0\.0h\s*\/\s*28h/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Daily:\s*4h\/d/i })).toBeInTheDocument();

    // User can still change Weekly Goal independently on Dashboard
    fireEvent.click(screen.getByRole('button', { name: /Edit weekly study hours goal/i }));
    fireEvent.change(screen.getByLabelText(/Weekly target/i), { target: { value: '18' } });
    fireEvent.click(screen.getByRole('button', { name: /^Save$/ }));
    expect(screen.getByText(/0\.0h\s*\/\s*18h/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Daily:\s*4h\/d/i })).toBeInTheDocument();
  });

  it('supports Fullscreen Study Mode, Floating Timer, daily remaining/+overtime counter, and single-subject logging', () => {
    window.history.replaceState({}, '', '/app');
    render(<App />);
    signInWithNameAndClass('Riya', 'Class 10');

    const guideDialog = screen.getByRole('dialog', { name: /Set Target & Add Syllabus/i });
    fireEvent.click(within(guideDialog).getByRole('button', { name: /^Later$/i }));

    // Study Room tab is positioned right after Overview/Home in sidebar navigation
    const desktopNav = screen.getByRole('tablist', { name: 'App views' });
    const tabs = within(desktopNav).getAllByRole('tab');
    expect(tabs[0]).toHaveTextContent(/Overview/i);
    expect(tabs[1]).toHaveTextContent(/Study Room/i);

    // Home Overview also provides direct Start Study launcher button & Daily Left counter
    expect(screen.getByTestId('overview-daily-balance')).toHaveTextContent('03:00:00');
    fireEvent.click(screen.getByTestId('overview-open-study-btn'));

    // Pre-start single-subject rule visible cleanly before starting & zero tip cards
    expect(screen.getByTestId('study-room-clock')).toHaveTextContent('00:00:00');
    expect(screen.getByTestId('study-room-daily-balance')).toHaveTextContent('03:00:00');
    expect(screen.getByTestId('study-single-subject-rule')).toHaveTextContent(/1 subject per timer/i);
    expect(screen.queryByText(/Zero pre-set timer/i)).not.toBeInTheDocument();

    // Pick Science before starting via single-subject radio chip
    fireEvent.click(screen.getByRole('radio', { name: /^Science$/ }));

    // Spacebar starts live session and automatically opens distraction-free Fullscreen Overlay
    fireEvent.keyDown(window, { code: 'Space', key: ' ' });
    const fsOverlay = screen.getByTestId('study-fullscreen-overlay');
    expect(within(fsOverlay).getByTestId('study-fs-status')).toHaveTextContent(/Live/i);
    expect(within(fsOverlay).getByTestId('study-fs-subject')).toHaveTextContent('Science');
    expect(within(fsOverlay).getByTestId('study-fs-daily-balance')).toHaveTextContent('03:00:00');

    // Clicking "Back to App" inside Fullscreen stays right on the Study Room tab (does NOT kick user to Home)
    fireEvent.click(screen.getByTestId('study-fs-back-btn'));
    expect(screen.queryByTestId('study-fullscreen-overlay')).not.toBeInTheDocument();
    expect(screen.getByTestId('study-room-clock')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Full Screen/i }));
    expect(screen.getByTestId('study-fullscreen-overlay')).toBeInTheDocument();

    // Leaving app while timer is running switches out of Fullscreen cleanly; on Study Room only main timer shows (never 2 timers)
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
    fireEvent(document, new Event('visibilitychange'));
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
    expect(screen.queryByTestId('study-fullscreen-overlay')).not.toBeInTheDocument();
    expect(screen.getByTestId('study-room-clock')).toBeInTheDocument();
    expect(screen.queryByTestId('floating-study-timer')).not.toBeInTheDocument();

    // Switching to another tab (e.g. Overview) displays the Floating Capsule cleanly without repeating the clock in Overview button
    openView(/Overview/i);
    expect(screen.getByTestId('floating-study-timer')).toBeInTheDocument();
    expect(screen.getByTestId('overview-open-study-btn')).toHaveTextContent(/^Study Room$/);

    // Clicking floating clock reveals Pause and Stop, and toggle works cleanly from floating
    fireEvent.click(screen.getByTestId('floating-timer-clock'));
    fireEvent.click(screen.getByTestId('floating-pause-btn'));
    expect(screen.getByTestId('floating-pause-btn')).toHaveTextContent(/Resume/i);
    fireEvent.click(screen.getByTestId('floating-pause-btn'));

    // Re-enter Study Room -> Fullscreen -> second Spacebar pauses -> Float Timer returns cleanly without duplicate timer on Study Room
    openView(/Study Room/i);
    expect(screen.queryByTestId('floating-study-timer')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Full Screen/i }));
    const resumedFsOverlay = screen.getByTestId('study-fullscreen-overlay');
    fireEvent.keyDown(window, { code: 'Space', key: ' ' });
    expect(within(resumedFsOverlay).getByTestId('study-fs-status')).toHaveTextContent(/Paused/i);

    fireEvent.click(screen.getByTestId('study-fs-float-btn'));
    expect(screen.queryByTestId('study-fullscreen-overlay')).not.toBeInTheDocument();
    expect(screen.queryByTestId('floating-study-timer')).not.toBeInTheDocument();

    openView(/Overview/i);
    const floating = screen.getByTestId('floating-study-timer');
    expect(screen.getByTestId('floating-timer-clock')).toHaveTextContent(/^\d{2}:\d{2}$/);
    expect(floating).not.toHaveTextContent('Science');
    expect(screen.queryByTestId('floating-timer-actions')).not.toBeInTheDocument();

    openView(/Overview/i);
    expect(screen.getByTestId('floating-study-timer')).toBeInTheDocument();

    // Clicking floating clock reveals Pause and Stop, and Stop redirects back to Study Room + subject modal
    fireEvent.click(screen.getByTestId('floating-timer-clock'));
    expect(screen.getByTestId('floating-timer-actions')).toBeInTheDocument();
    expect(screen.getByTestId('floating-pause-btn')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('floating-stop-btn'));

    expect(screen.getByTestId('study-room-clock')).toBeInTheDocument();
    const finishDialog = screen.getByRole('dialog', { name: /What did you study\?/i });
    expect(within(finishDialog).getByLabelText(/Minutes Studied/i)).toHaveValue(1);

    // Rejects multiple comma-separated subjects in one timer log
    fireEvent.change(within(finishDialog).getByLabelText(/Subject Studied/i), {
      target: { value: 'Maths, Science' },
    });
    fireEvent.click(within(finishDialog).getByTestId('study-save-session-btn'));
    expect(within(finishDialog).getByRole('alert')).toHaveTextContent(/1 subject per timer/i);

    // Save 200m Science (> 3h daily target) -> Daily balance flips into +00:20:00 overtime
    fireEvent.click(within(finishDialog).getByRole('button', { name: /^Science$/ }));
    fireEvent.change(within(finishDialog).getByLabelText(/Minutes Studied/i), {
      target: { value: '200' },
    });
    fireEvent.click(within(finishDialog).getByTestId('study-save-session-btn'));

    expect(screen.queryByTestId('floating-study-timer')).not.toBeInTheDocument();
    openView(/Overview/i);
    expect(screen.getByTestId('weekly-hours-total')).toHaveTextContent(/3h 20m/i);
    expect(screen.getByTestId('overview-daily-balance')).toHaveTextContent('+00:20:00');
  });
});
