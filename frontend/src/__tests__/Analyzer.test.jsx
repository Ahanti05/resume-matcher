import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Analyzer from '../components/Analyzer';

describe('Analyzer', () => {
  it('validates missing PDF and short job description before calling onAnalyze', async () => {
    const user = userEvent.setup();
    const onAnalyze = vi.fn();

    render(
      <Analyzer
        onAnalyze={onAnalyze}
        isLoading={false}
        loadingStepIndex={0}
        errorMessage=""
        onClearError={() => {}}
      />
    );

    await user.click(screen.getByRole('button', { name: /analyze match/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/upload your resume pdf/i);
    expect(onAnalyze).not.toHaveBeenCalled();
  });

  it('fills sample JD and displays character count', async () => {
    const user = userEvent.setup();
    render(
      <Analyzer
        onAnalyze={vi.fn()}
        isLoading={false}
        loadingStepIndex={0}
        errorMessage=""
        onClearError={() => {}}
      />
    );

    await user.click(screen.getByRole('button', { name: /frontend intern/i }));
    const textarea = screen.getByLabelText(/paste internship job description/i);
    expect(textarea.value).toContain('React');
    expect(screen.getByText(/\/ 25,000 chars/i)).toBeInTheDocument();
  });

  it('rejects non-PDF files on upload', () => {
    render(
      <Analyzer
        onAnalyze={vi.fn()}
        isLoading={false}
        loadingStepIndex={0}
        errorMessage=""
        onClearError={() => {}}
      />
    );

    const input = document.getElementById('resume-upload-input');
    const txtFile = new File(['hello'], 'resume.txt', { type: 'text/plain' });
    fireEvent.change(input, { target: { files: [txtFile] } });

    expect(screen.getByRole('alert')).toHaveTextContent(/only pdf files/i);
  });
});
