import React from "react";

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || "An unexpected error occurred in this section."
    };
  }

  componentDidCatch(error, info) {
    if (typeof this.props.onError === "function") {
      this.props.onError(error, info);
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: "" });
    if (typeof this.props.onReset === "function") {
      this.props.onReset();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="dashboard-panel-card" role="alert" style={{ margin: "16px 0" }}>
          <h3 style={{ margin: "0 0 8px", color: "var(--danger)" }}>
            ⚠️ {this.props.title || "Something went wrong"}
          </h3>
          <p style={{ margin: "0 0 14px", fontSize: "13.5px", color: "var(--text-muted)" }}>
            {this.state.errorMessage}
          </p>
          <button
            type="button"
            className="btn-primary-gradient"
            onClick={this.handleReset}
          >
            Try Again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
