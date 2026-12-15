import { useEffect, useState } from "react";
import DashboardPage from "./pages/DashboardPage.jsx";
import IncidentDetailPage from "./pages/IncidentDetailPage.jsx";
import IncidentsPage from "./pages/IncidentsPage.jsx";
import ServicesPage from "./pages/ServicesPage.jsx";

const navigation = [
  { id: "dashboard", label: "Overview", key: "01" },
  { id: "incidents", label: "Incidents", key: "02" },
  { id: "services", label: "Services", key: "03" },
];

export default function App() {
  const [page, setPage] = useState("dashboard");
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [createSignal, setCreateSignal] = useState(0);
  const [apiStatus, setApiStatus] = useState("checking");

  useEffect(() => {
    let active = true;
    fetch("/api/health")
      .then((response) => {
        if (active) setApiStatus(response.ok ? "connected" : "unavailable");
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
          <span className="brand-mark">O</span>
          <span className="brand-name">Ops<span>Lens</span></span>
        </button>
        <div className="workspace-switcher">
          <span className="workspace-avatar">F</span>
          <span className="workspace-copy">
            <strong>OpsLens workspace</strong>
            <small>Incident operations</small>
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
          <div className="build-label">OPSLENS · DEVELOPMENT</div>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <div className="breadcrumbs">
            <span>Workspace</span>
            <span className="breadcrumb-separator">/</span>
            <strong>
              {selectedIncident ? "Incident details" : navigation.find((item) => item.id === page)?.label}
            </strong>
          </div>
          <div className="topbar-right">
            <span className="local-badge"><span /> Local environment</span>
            <span className="user-avatar" aria-label="Local demo user">OP</span>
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
          ) : (
            <DashboardPage
              refreshKey={refreshKey}
              onCreateIncident={createIncident}
              onOpenIncident={openIncident}
            />
          )}
        </div>
        <footer className="page-footer">
          <span>OpsLens incident management</span>
          <span>Local development · Data may be incomplete</span>
        </footer>
      </main>
    </div>
  );
}
