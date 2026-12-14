import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = { hasError: false, message: '' };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Lỗi hiển thị không xác định' };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Chrono Lab UI Error:', error, info);
  }

  private handleResetAndReload = (): void => {
    try {
      localStorage.removeItem('chrono-lab-active-user-v1');
      localStorage.removeItem('chrono-lab-run-history-v1');
      localStorage.removeItem('chrono-lab-cms-questions-v1');
    } catch {
      // ignore
    }
    window.location.reload();
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24 }}>
          <div className="cartoon-card" style={{ maxWidth: 520, textAlign: 'center' }}>
            <h1 style={{ fontSize: '1.5rem', color: '#be123c' }}>
              Oops! Phòng Thí Nghiệm Gặp Sự Cố Nhỏ
            </h1>
            <p style={{ marginTop: 10, fontWeight: 700, color: 'var(--ink-soft)' }}>
              Chi tiết lỗi: <code>{this.state.message}</code>
            </p>
            <button
              type="button"
              className="game-btn game-btn-gold"
              style={{ marginTop: 18 }}
              onClick={this.handleResetAndReload}
            >
              Khôi Phục &amp; Tải Lại Game
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
