import { Component } from "react";

// 화면을 그리다 오류가 나면 하얀 화면 대신 fallback을 보여 준다.
// fallback: ({ reset }) => 화면. reset()을 부르면 오류 상태가 풀리고 children을 다시 그린다.
// 라우터 바깥에 둘 수 있게 라우터 기능을 쓰지 않는다.
export default class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    // 개발 중에만 오류 내용을 남긴다
    if (import.meta.env.DEV) {
      console.error("[ErrorBoundary]", error, info.componentStack);
    }
  }

  reset = () => this.setState({ hasError: false });

  render() {
    if (this.state.hasError) return this.props.fallback({ reset: this.reset });
    return this.props.children;
  }
}
