import { MemoryRouter } from 'react-router-dom';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ResultsDashboard from '../components/ResultsDashboard';

const MOCK_RESULT = {
  score: 74.0,
  keyword_coverage: 75.0,
  semantic_similarity: 72.5,
  matched: [
    { keyword: 'Python', category: 'Languages' },
    { keyword: 'React', category: 'Frameworks & Libraries' },
    { keyword: 'PostgreSQL', category: 'Databases' },
  ],
  missing: [{ keyword: 'Kubernetes', category: 'Cloud & DevOps' }],
  tips: [
    {
      category: 'Cloud & DevOps',
      title: 'Include deployment and tooling context',
      detail: 'Missing cloud/DevOps terms: Kubernetes. Add this only if you truly have this skill.',
    },
  ],
  word_count: 245,
  limits:
    'This score combines curated skill keyword matching (60%) and text-embedding similarity (40%).',
  breakdown: {
    formula: 'final_score = 0.6 * keyword_coverage + 0.4 * semantic_similarity',
    keyword_weight: 0.6,
    semantic_weight: 0.4,
    matched_keywords_count: 3,
    total_jd_keywords_count: 4,
  },
  saved_to_history: false,
};

describe('ResultsDashboard', () => {
  it('renders score, guest banner, coverage bars, matched/missing chips, and formula panel', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ResultsDashboard result={MOCK_RESULT} isAuthenticated={false} />
      </MemoryRouter>
    );

    expect(
      screen.getByText(/create a free account to save your score history/i)
    ).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /overall match score 74/i })).toBeInTheDocument();
    expect(screen.getByText('75.0%')).toBeInTheDocument();
    expect(screen.getByText('72.5%')).toBeInTheDocument();
    expect(screen.getByText('Python')).toBeInTheDocument();
    expect(screen.getByText('Kubernetes')).toBeInTheDocument();
    expect(screen.getAllByText(/cloud & devops/i)).toHaveLength(2);

    const toggleBtn = screen.getByRole('button', { name: /how this score is calculated/i });
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');
    await user.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'true');
    expect(
      screen.getByText(/final_score = 0.6 \* keyword_coverage \+ 0.4 \* semantic_similarity/i)
    ).toBeInTheDocument();
  });
});
