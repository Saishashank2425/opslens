import { useEffect, useRef, useState } from "react";
import InfrastructureIllustration from "./InfrastructureIllustration.jsx";

export default function ServiceScene() {
  const host = useRef(null);
  const engine = useRef(null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    let active = true;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setPaused(motion.matches);
    sync();
    motion.addEventListener("change", sync);
    import("./serviceRenderer.js").then(({ mountScene }) => {
      if (!active) return;
      engine.current = mountScene(host.current);
      setReady(true);
    }).catch(() => { /* The SVG diagram also works without WebGL. */ });
    return () => {
      active = false;
      motion.removeEventListener("change", sync);
      engine.current?.dispose();
      engine.current = null;
    };
  }, []);

  useEffect(() => {
    engine.current?.update(failed, paused);
  }, [failed, paused, ready]);

  return (
    <div className="marketing-hero-art">
      <div className="scene-stage">
        <div className="scene-host" ref={host} aria-hidden="true" />
        {!ready && <InfrastructureIllustration failed={failed} />}
      </div>
      <div className="scene-tools">
        <span role="status" className={failed ? "scene-alert" : ""}>
          {failed ? "Database down · 4 services at risk" : "Simulation · 5 healthy services"}
        </span>
        <button onClick={() => setFailed(!failed)}>{failed ? "Restore database" : "Simulate outage"}</button>
        {ready && <button onClick={() => setPaused(!paused)} aria-label={paused ? "Play motion" : "Pause motion"}>{paused ? "▶" : "Ⅱ"}</button>}
      </div>
    </div>
  );
}
