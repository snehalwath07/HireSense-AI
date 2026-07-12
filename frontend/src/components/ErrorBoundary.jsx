import React, { Component } from 'react';
import GlassCard from './GlassCard';
import Button from './Button';
import { AlertTriangle } from 'lucide-react';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    if (this.props.onReset) {
      this.props.onReset();
    } else {
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[350px] w-full flex items-center justify-center p-6">
          <GlassCard className="max-w-md w-full border-rose-500/20 bg-rose-950/5 text-center p-6 md:p-8 space-y-6" hover={false}>
            <div className="w-14 h-14 bg-rose-500/10 rounded-full flex items-center justify-center mx-auto border border-rose-500/20">
              <AlertTriangle className="w-7 h-7 text-rose-500" />
            </div>
            <div className="space-y-2">
              <h3 className="text-base font-bold text-white uppercase tracking-wider">Something went wrong</h3>
              <p className="text-xs text-gray-400 leading-relaxed">
                An error occurred while loading this section of the assessment page. Please try refreshing or contact support if the issue persists.
              </p>
              {this.state.error && (
                <div className="text-left bg-black/40 p-3 rounded-lg border border-white/5 max-h-32 overflow-y-auto mt-4">
                  <code className="text-[10px] text-rose-400 font-mono break-all leading-normal block">
                    {this.state.error.toString()}
                  </code>
                </div>
              )}
            </div>
            <Button 
              onClick={this.handleReset}
              variant="secondary"
              className="w-full bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30"
            >
              Reload Page
            </Button>
          </GlassCard>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
