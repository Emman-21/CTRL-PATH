import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import {
  analyzeQuizAttempt,
  formatTrackScorecardDisplay,
  SAMPLE_DEMO_ATTEMPT,
} from '../src/utils/resultsAnalytics';
import { ResultsScorecards } from '../src/components/results/ResultsScorecards';
import { ResultsSpotlight } from '../src/components/results/ResultsSpotlight';
import { ResultsAnswerReview } from '../src/components/results/ResultsAnswerReview';
import { TrackBadge } from '../src/components/shared/Badge';
import { StudentProvider } from '../src/context/StudentContext';
import { SmartResultsPage } from '../src/pages/SmartResultsPage';
import { STUDENT_STORAGE_KEY } from '../src/utils/achievementStorage';

test('formatTrackScorecardDisplay returns --% and zero progress when no breakdown exists', () => {
  const empty = formatTrackScorecardDisplay(null);
  assert.equal(empty.percentageText, '--%');
  assert.equal(empty.rawText, '--/18 pts');
  assert.equal(empty.levelLabel, 'Quiz Not Taken');
  assert.equal(empty.progressValue, 0);

  const scored = formatTrackScorecardDisplay({
    raw: 27,
    total: 33,
    percentage: 82,
    level: 'High Alignment',
  });
  assert.equal(scored.percentageText, '82%');
  assert.equal(scored.rawText, '15/18 pts');
  assert.equal(scored.levelLabel, 'High Alignment');
  assert.equal(scored.progressValue, 82);
});

test('ResultsScorecards renders --% across all three tracks and zero gemstone images before quiz completion', () => {
  const html = renderToStaticMarkup(
    <MemoryRouter>
      <ResultsScorecards analysis={null} />
    </MemoryRouter>,
  );

  const dashMatches = html.match(/--%/g) ?? [];
  assert.equal(dashMatches.length, 3);
  const rawMatches = html.match(/--\/18 pts/g) ?? [];
  assert.equal(rawMatches.length, 3);
  assert.ok(html.includes('Quiz Not Taken'));
  assert.ok(!html.includes('<img'));
  assert.ok(!html.includes('gemstone'));
});

test('ResultsScorecards renders percentages and dark-mode classes for BA violet badge when scored', () => {
  const analysis = analyzeQuizAttempt(SAMPLE_DEMO_ATTEMPT);
  const html = renderToStaticMarkup(
    <MemoryRouter>
      <ResultsScorecards analysis={analysis} />
    </MemoryRouter>,
  );

  assert.ok(html.includes('82%'));
  assert.ok(html.includes('73%'));
  assert.ok(html.includes('61%'));
  assert.ok(html.includes('15/18 pts'));
  assert.ok(html.includes('13/18 pts'));
  assert.ok(html.includes('11/18 pts'));
  assert.ok(html.includes('dark:bg-[#1e1338]'));
  assert.ok(html.includes('dark:border-purple-800/70'));
});

test('TrackBadge and ResultsSpotlight include dark mode backgrounds and borders without white/grey bleed', () => {
  const baBadgeHtml = renderToStaticMarkup(<TrackBadge code="BA" size="sm" />);
  assert.ok(baBadgeHtml.includes('dark:bg-[#1e1338]'));
  assert.ok(baBadgeHtml.includes('dark:text-[#c4b5fd]'));
  assert.ok(baBadgeHtml.includes('dark:border-purple-800/70'));

  const analysis = analyzeQuizAttempt(SAMPLE_DEMO_ATTEMPT);
  const previousStorage = (globalThis as { localStorage?: Storage }).localStorage;
  const store = new Map<string, string>();
  (globalThis as { localStorage?: Storage }).localStorage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };

  try {
    const spotlightHtml = renderToStaticMarkup(
      <StudentProvider>
        <ResultsSpotlight analysis={analysis} />
      </StudentProvider>,
    );
    assert.ok(spotlightHtml.includes('dark:from-[#0c1a38]'));
    assert.ok(spotlightHtml.includes('dark:to-[#0f172a]'));
    assert.ok(spotlightHtml.includes('dark:bg-[#0b1222]/90!'));
  } finally {
    if (previousStorage === undefined) {
      delete (globalThis as { localStorage?: Storage }).localStorage;
    } else {
      (globalThis as { localStorage?: Storage }).localStorage = previousStorage;
    }
  }
});

test('ResultsAnswerReview includes dark mode styling for filter tabs and incorrect review rows', () => {
  const analysis = analyzeQuizAttempt(SAMPLE_DEMO_ATTEMPT);
  const html = renderToStaticMarkup(<ResultsAnswerReview analysis={analysis} />);

  assert.ok(html.includes('dark:bg-[#131d33]'));
  assert.ok(html.includes('dark:bg-[#1e2d4d]!'));
  assert.ok(html.includes('dark:bg-[#1a1509]'));
  assert.ok(html.includes('dark:border-amber-800/50'));
});

test('SmartResultsPage Ready for the Next Chapter card styles cleanly for Light Mode while keeping Dark Mode overrides', () => {
  const previousStorage = (globalThis as { localStorage?: Storage }).localStorage;
  const store = new Map<string, string>();
  store.set(
    STUDENT_STORAGE_KEY,
    JSON.stringify({
      quizAttempts: [SAMPLE_DEMO_ATTEMPT],
      preferences: { theme: 'light', themeExplicit: true },
    }),
  );

  (globalThis as { localStorage?: Storage }).localStorage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };

  try {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <StudentProvider>
          <SmartResultsPage />
        </StudentProvider>
      </MemoryRouter>,
    );

    assert.ok(html.includes('Ready for the Next Chapter?'));
    assert.ok(html.includes('from-blue-50 via-indigo-50/90 to-violet-50'));
    assert.ok(html.includes('dark:from-slate-900 dark:via-[#111b36] dark:to-indigo-950'));
    assert.ok(html.includes('bg-[var(--surface)]! hover:bg-blue-50/80! text-slate-800!'));
  } finally {
    if (previousStorage === undefined) {
      delete (globalThis as { localStorage?: Storage }).localStorage;
    } else {
      (globalThis as { localStorage?: Storage }).localStorage = previousStorage;
    }
  }
});

test('ResultsSpotlight maps dominant track to Track Explorer Luni pose (NT -> track_wifi, BA -> track_charts, SM -> track_files, tie -> star_eyes)', async () => {
  const { getResultsSpotlightLuniPose } = await import('../src/components/results/ResultsSpotlight');

  assert.equal(getResultsSpotlightLuniPose({ isTie: false, highestTrack: 'NT' }), 'track_wifi');
  assert.equal(getResultsSpotlightLuniPose({ isTie: false, highestTrack: 'BA' }), 'track_charts');
  assert.equal(getResultsSpotlightLuniPose({ isTie: false, highestTrack: 'SM' }), 'track_files');
  assert.equal(getResultsSpotlightLuniPose({ isTie: true, highestTrack: 'NT' }), 'star_eyes');

  const previousStorage = (globalThis as { localStorage?: Storage }).localStorage;
  const store = new Map<string, string>();
  (globalThis as { localStorage?: Storage }).localStorage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };

  try {
    const ntHtml = renderToStaticMarkup(
      <StudentProvider>
        <ResultsSpotlight analysis={analyzeQuizAttempt(SAMPLE_DEMO_ATTEMPT)} />
      </StudentProvider>,
    );
    assert.ok(ntHtml.includes('/assets/pictures/luni_track_nt_wifi_v2.png'));

    const baHtml = renderToStaticMarkup(
      <StudentProvider>
        <ResultsSpotlight
          analysis={analyzeQuizAttempt({
            ...SAMPLE_DEMO_ATTEMPT,
            id: 'ba-top',
            ntScore: 60,
            baScore: 90,
            smScore: 55,
          })}
        />
      </StudentProvider>,
    );
    assert.ok(baHtml.includes('/assets/pictures/luni_track_ba_charts_v2.png'));

    const smHtml = renderToStaticMarkup(
      <StudentProvider>
        <ResultsSpotlight
          analysis={analyzeQuizAttempt({
            ...SAMPLE_DEMO_ATTEMPT,
            id: 'sm-top',
            ntScore: 58,
            baScore: 64,
            smScore: 88,
          })}
        />
      </StudentProvider>,
    );
    assert.ok(smHtml.includes('/assets/pictures/luni_track_sm_files_v2.png'));

    const tieHtml = renderToStaticMarkup(
      <StudentProvider>
        <ResultsSpotlight
          analysis={analyzeQuizAttempt({
            ...SAMPLE_DEMO_ATTEMPT,
            id: 'tie-top',
            ntScore: 76,
            baScore: 76,
            smScore: 60,
          })}
        />
      </StudentProvider>,
    );
    assert.ok(tieHtml.includes('/assets/pictures/14_star-eyes_739eb9c7.png'));
  } finally {
    if (previousStorage === undefined) {
      delete (globalThis as { localStorage?: Storage }).localStorage;
    } else {
      (globalThis as { localStorage?: Storage }).localStorage = previousStorage;
    }
  }
});

test('SmartResultsPage displays the shock Luni image in PageHeader for both empty and populated states', () => {
  const previousStorage = (globalThis as { localStorage?: Storage }).localStorage;
  const store = new Map<string, string>();
  (globalThis as { localStorage?: Storage }).localStorage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };

  try {
    const emptyHtml = renderToStaticMarkup(
      <MemoryRouter>
        <StudentProvider>
          <SmartResultsPage />
        </StudentProvider>
      </MemoryRouter>,
    );
    assert.ok(emptyHtml.includes('/assets/aistudio/luni_shock_1f8c7ebc.png'));

    store.set(
      STUDENT_STORAGE_KEY,
      JSON.stringify({
        quizAttempts: [SAMPLE_DEMO_ATTEMPT],
      }),
    );

    const populatedHtml = renderToStaticMarkup(
      <MemoryRouter>
        <StudentProvider>
          <SmartResultsPage />
        </StudentProvider>
      </MemoryRouter>,
    );
    assert.ok(populatedHtml.includes('/assets/aistudio/luni_shock_1f8c7ebc.png'));
  } finally {
    if (previousStorage === undefined) {
      delete (globalThis as { localStorage?: Storage }).localStorage;
    } else {
      (globalThis as { localStorage?: Storage }).localStorage = previousStorage;
    }
  }
});

