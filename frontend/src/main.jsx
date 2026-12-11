import React from "react";
import ReactDOM from "react-dom/client";
import "./styles/tokens.css";
import "./styles/global.css";
import App from "./App.jsx";
import ErrorBoundary from "./components/layout/ErrorBoundary";
import { ErrorFallback } from "./pages/entry/ErrorPage";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ErrorBoundary fallback={({ reset }) => <ErrorFallback onReset={reset} />}>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
