import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle } from "lucide-react";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

/** Catches render-time errors (e.g. webcam crashes) and shows a friendly panel. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: "" };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // eslint-disable-next-line no-console
    console.error("FaceScan ErrorBoundary:", error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <div className="glass glass-cyan flex h-full min-h-[320px] flex-col items-center justify-center gap-3 p-8 text-center">
          <AlertTriangle className="h-10 w-10 text-signal-warn" aria-hidden />
          <p className="font-display text-lg text-slate-100">Module fault</p>
          <p className="max-w-sm font-mono text-xs text-muted">
            {this.state.message || "An unexpected error occurred in this panel."}
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}
