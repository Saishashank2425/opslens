import { useEffect, useState } from "react";
import { connectWorkspace, request } from "./api/client.js";
import DemoPage from "./pages/DemoPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import AccessNoticePage from "./pages/AccessNoticePage.jsx";
import IncidentDetailPage from "./pages/IncidentDetailPage.jsx";
import IncidentsPage from "./pages/IncidentsPage.jsx";
import MarketingPage from "./pages/MarketingPage.jsx";
import ServicesPage from "./pages/ServicesPage.jsx";
import OpsLensMark from "./components/OpsLensMark.jsx";

const navigation = [
  { id: "dashboard", label: "Overview", icon: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z" },
  { id: "incidents", label: "Incidents", icon: "M2 13h5l3-9 4 16 3-7h5" },
  { id: "services", label: "Services", icon: "M3 4h18v6H3z M3 14h18v6H3z M6 7h2 M6 17h2" },
  { id: "demo", label: "Demo", icon: "M6 3l15 9-15 9z" },
];

export function WorkspaceApp({ publicDemo = false } = {}) {
  function currentView() {
    if (typeof window === "undefined") return "dashboard";
    const view = new URLSearchParams(window.location.search).get("view");
    return navigation.some((item) => item.id === view) ? view : "dashboard";
  }
  const [page, setPage] = useState(currentView);
  useEffect(() => {
    function restore() {
      setPage(currentView());
      setSelectedIncident(null);
    }
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [createSignal, setCreateSignal] = useState(0);
  const [apiStatus, setApiStatus] = useState("checking");

  useEffect(() => {
    let active = true;
    request("/api/health")
      .then((response) => {
        if (active) setApiStatus(response?.database === "connected" ? "connected" : "unavailable");
      })
      .catch(() => {
        if (active) setApiStatus("unavailable");
      });
    return () => {
      active = false;
    };
  }, [refreshKey]);

  function navigate(nextPage) {
    if (nextPage !== currentView()) {
      const url = new URL(window.location.href);
      url.searchParams.set("view", nextPage);
      window.history.pushState(null, "", url);
    }
    setPage(nextPage);
    setSelectedIncident(null);
  }

  function openIncident(id) {
    if (id) {
      setSelectedIncident(id);
    } else {
      setSelectedIncident(null);
      navigate("incidents");
    }
  }

  function createIncident() {
    setSelectedIncident(null);
    navigate("incidents");
    setCreateSignal((current) => current + 1);
  }

  function refreshData() {
    setRefreshKey((current) => current + 1);
  }

  const currentPage = selectedIncident ? "incidents" : page;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <button className="brand-lockup" onClick={() => navigate("dashboard")}>
          <OpsLensMark compact />
          <span className="brand-name">Ops<span>Lens</span></span>
        </button>
        <div className="workspace-switcher">
          <span className="workspace-avatar">D</span>
          <span className="workspace-copy">
            <strong>Demo workspace</strong>
            <small>{publicDemo ? "Private browser session" : "Local simulation only"}</small>
          </span>

        </div>
        <p className="nav-section-label">WORKSPACE</p>
        <nav className="primary-nav" aria-label="Main navigation">
          {navigation.map((item) => (
            <button
              className={`nav-item${currentPage === item.id ? " nav-item-active" : ""}`}
              key={item.id}
              onClick={() => navigate(item.id)}
              aria-current={currentPage === item.id ? "page" : undefined}
            >
              <svg className="nav-key" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
                <path d={item.icon} />
              </svg>
              <span>{item.label}</span>

            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className={`connection-status connection-${apiStatus}`}>
            <span className="connection-dot" />
            <span>
              <strong>{apiStatus === "connected" ? "API connected" : apiStatus === "checking" ? "Checking API" : "API unavailable"}</strong>
              <small>{apiStatus === "connected" ? "Database ready" : "Check local services"}</small>
            </span>
          </div>
          <div className="build-label">OPSLENS · {publicDemo ? "PUBLIC DEMO" : "DEVELOPMENT"}</div>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <div className="breadcrumbs">
            <a href="/">OpsLens</a>
            <span className="breadcrumb-separator">/</span>
            <strong>
              {selectedIncident ? "Incident details" : navigation.find((item) => item.id === page)?.label}
            </strong>
          </div>
          <div className="topbar-right">
            <span className="local-badge"><span /> {apiStatus === "connected" ? "Database connected" : apiStatus === "checking" ? "Checking connection" : "Database unavailable"}</span>
            <a className="workspace-mode-label" href="/signin">No account · Demo mode</a>
          </div>
        </header>

        <div className="page-content">
          {selectedIncident ? (
            <IncidentDetailPage
              id={selectedIncident}
              onBack={() => setSelectedIncident(null)}
              onChanged={refreshData}
            />
          ) : page === "services" ? (
            <ServicesPage refreshKey={refreshKey} onChanged={refreshData} />
          ) : page === "incidents" ? (
            <IncidentsPage
              refreshKey={refreshKey}
              createSignal={createSignal}
              onSelectIncident={openIncident}
              onChanged={refreshData}
              onGoServices={() => navigate("services")}
            />
          ) : page === "demo" ? (
            <DemoPage publicDemo={publicDemo} onChanged={refreshData} />
          ) : (
            <DashboardPage
              refreshKey={refreshKey}
              onCreateIncident={createIncident}
              onOpenIncident={openIncident}
              onGoServices={() => navigate("services")}
            />
          )}
        </div>
        <footer className="page-footer">
          <span>OpsLens · Incident operations</span>
          <span>Simulation only · No infrastructure changes</span>
        </footer>
      </main>
    </div>
  );
}

function WorkspaceEntry() {
  const [mode, setMode] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    connectWorkspace().then(
      (demo) => { if (active) setMode(demo); },
      (failure) => { if (active) setError(failure.message); },
    );
    return () => { active = false; };
  }, [attempt]);

  if (mode !== null) return <WorkspaceApp publicDemo={mode} />;
  return (
    <main className="page-content">
      {error ? <>
        <p role="alert">{error}</p>
        <button className="button button-primary" onClick={() => {
          setError("");
          setAttempt((value) => value + 1);
        }}>Retry connection</button>
      </> : <p role="status">Preparing your OpsLens workspace…</p>}
    </main>
  );
}

export default function App() {
  const pathname =
    typeof window === "undefined" ? "/" : window.location.pathname;
  if (pathname === "/signin") return <AccessNoticePage />;
  if (pathname === "/register") return <AccessNoticePage registration />;
  if (pathname.startsWith("/app")) return <WorkspaceEntry />;
  return <MarketingPage />;
}
