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
  { id: "dashboard", label: "Overview", key: "01" },
  { id: "incidents", label: "Incidents", key: "02" },
  { id: "services", label: "Services", key: "03" },
  { id: "demo", label: "Demo", key: "04" },
];

export function WorkspaceApp({ publicDemo = false } = {}) {
  const [page, setPage] = useState(() => {
    if (typeof window === "undefined") return "dashboard";
    return new URLSearchParams(window.location.search).get("view") === "demo"
      ? "demo"
      : "dashboard";
  });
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
    setPage(nextPage);
    setSelectedIncident(null);
  }

  function openIncident(id) {
    if (id) {
      setSelectedIncident(id);
    } else {
      setSelectedIncident(null);
      setPage("incidents");
    }
  }

  function createIncident() {
    setSelectedIncident(null);
    setPage("incidents");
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
          <span className="workspace-chevron" aria-hidden="true">⌄</span>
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
              <span className="nav-key">{item.key}</span>
              <span>{item.label}</span>
              {item.id === "incidents" && <span className="nav-indicator" />}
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
