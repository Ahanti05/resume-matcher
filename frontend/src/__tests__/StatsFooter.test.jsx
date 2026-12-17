import { MemoryRouter } from 'react-router-dom';
import { render, screen } from '@testing-library/react';
import StatsFooter from '../components/StatsFooter';

describe('StatsFooter', () => {
  it('shows honest zero values and dash for null rating from real API data', () => {
    render(
      <MemoryRouter>
        <StatsFooter
          stats={{
            total_analyses: 0,
            total_feedback: 0,
            average_rating: null,
            registered_users: 0,
          }}
          loading={false}
          error={false}
        />
      </MemoryRouter>
    );

    expect(screen.getByText('Total Analyses')).toBeInTheDocument();
    expect(screen.getAllByText('0')).toHaveLength(2);
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('shows real non-zero stats and offline retry state', () => {
    const { rerender } = render(
      <MemoryRouter>
        <StatsFooter
          stats={{
            total_analyses: 12,
            total_feedback: 4,
            average_rating: 4.25,
            registered_users: 3,
          }}
          loading={false}
          error={false}
        />
      </MemoryRouter>
    );

    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('4.3 / 5')).toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <StatsFooter stats={null} loading={false} error onRetry={vi.fn()} />
      </MemoryRouter>
    );
    expect(screen.getByText(/server is waking up or offline/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
  });
});
