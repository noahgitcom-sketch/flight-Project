import { useEffect, useMemo, useState } from "react";
import GlobeView from "./components/GlobeView";
import { WORLD_LOCATIONS } from "./world/locations";

type ApiState = "checking" | "online" | "offline";

function formatCoordinate(value: number, positive: string, negative: string) {
  const direction = value >= 0 ? positive : negative;
  return Math.abs(value).toFixed(3) + "° " + direction;
}

export default function App() {
  const [seed, setSeed] = useState(240612);
  const [showCities, setShowCities] = useState(true);
  const [showAirports, setShowAirports] = useState(true);
  const [selectedId, setSelectedId] = useState("MKJP");
  const [apiState, setApiState] = useState<ApiState>("checking");

  useEffect(() => {
    let active = true;
    fetch("/api/health")
      .then((response) => {
        if (!response.ok) throw new Error("API unavailable");
        return response.json();
      })
      .then(() => {
        if (active) setApiState("online");
      })
      .catch(() => {
        if (active) setApiState("offline");
      });
    return () => {
      active = false;
    };
  }, []);

  const selected = useMemo(
    () => WORLD_LOCATIONS.find((location) => location.id === selectedId) ?? WORLD_LOCATIONS[0],
    [selectedId],
  );

  const airports = WORLD_LOCATIONS.filter((location) => location.kind === "airport");
  const cities = WORLD_LOCATIONS.filter((location) => location.kind === "city");

  function regenerateTerrain() {
    setSeed((current) => (Math.imul(current, 1664525) + 1013904223) >>> 0);
  }

  return (
    <main className="app-shell">
      <GlobeView
        seed={seed}
        locations={WORLD_LOCATIONS}
        showCities={showCities}
        showAirports={showAirports}
        selectedId={selectedId}
        onSelect={setSelectedId}
      />

      <header className="topbar">
        <div className="brand-lockup">
          <div className="brand-symbol"><span /><span /><span /></div>
          <div>
            <div className="brand-name">ATLAS<span> / </span>FLIGHT</div>
            <div className="brand-subtitle">PLANETARY WORLD ENGINE</div>
          </div>
        </div>
        <div className="topbar-center">
          <span className="phase-tag">PHASE 01</span>
          <span className="topbar-divider" />
          <span className="topbar-context">WORLD GENERATION</span>
        </div>
        <div className="system-status">
          <span className={"status-dot " + (apiState === "online" ? "is-online" : apiState === "offline" ? "is-offline" : "")} />
          <span>{apiState === "online" ? "API CONNECTED" : apiState === "offline" ? "LOCAL VIEW" : "CONNECTING"}</span>
        </div>
      </header>

      <section className="panel panel-left">
        <div className="panel-eyebrow"><span className="eyebrow-line" /> WORLD CONTROLS</div>
        <div className="panel-heading-row">
          <div>
            <h1>World<br />generation</h1>
            <p className="muted-copy">A living canvas for the simulation.</p>
          </div>
          <div className="planet-icon">◉</div>
        </div>

        <div className="control-section">
          <div className="section-label">WORLD LAYERS <span>02 ACTIVE</span></div>
          <button className={"layer-toggle " + (showAirports ? "active" : "")} onClick={() => setShowAirports((value) => !value)}>
            <span className="layer-indicator airport-indicator" />
            <span className="layer-copy"><strong>Airports</strong><small>Runways & aerodromes</small></span>
            <span className="toggle-switch"><i /></span>
          </button>
          <button className={"layer-toggle " + (showCities ? "active" : "")} onClick={() => setShowCities((value) => !value)}>
            <span className="layer-indicator city-indicator" />
            <span className="layer-copy"><strong>Major cities</strong><small>Urban reference points</small></span>
            <span className="toggle-switch"><i /></span>
          </button>
        </div>

        <div className="control-section seed-section">
          <div className="section-label">PROCEDURAL SEED <span>DETERMINISTIC</span></div>
          <div className="seed-display"><span className="seed-value">{seed.toString().padStart(8, "0")}</span><span className="seed-status">LOCKED</span></div>
          <button className="primary-action" onClick={regenerateTerrain}>
            <span className="action-glyph">↻</span> Regenerate terrain
          </button>
          <p className="helper-copy">Same seed, same terrain. Generate a new world pattern at any time.</p>
        </div>

        <div className="panel-footer">
          <span className="footer-key">WORLD ENGINE</span>
          <span className="footer-value">BUILD 0.1.0</span>
        </div>
      </section>

      <section className="panel panel-right">
        <div className="panel-eyebrow"><span className="eyebrow-line" /> WORLD TELEMETRY</div>
        <div className="selected-kicker">SELECTED LOCATION</div>
        <div className="selected-title-row">
          <div>
            <h2>{selected.name}</h2>
            <p>{selected.country}</p>
          </div>
          <span className={"location-type " + selected.kind}>{selected.kind === "airport" ? "AIRPORT" : "CITY"}</span>
        </div>
        <div className="coordinate-grid">
          <div><span>LATITUDE</span><strong>{formatCoordinate(selected.latitude, "N", "S")}</strong></div>
          <div><span>LONGITUDE</span><strong>{formatCoordinate(selected.longitude, "E", "W")}</strong></div>
          <div><span>ALTITUDE</span><strong>{selected.elevationM === undefined ? "—" : selected.elevationM + " m"}</strong></div>
          <div><span>REFERENCE ID</span><strong>{selected.shortName}</strong></div>
        </div>
        <p className="location-description">{selected.description}</p>

        <div className="control-section destination-section">
          <div className="section-label">QUICK DESTINATIONS <span>{airports.length} AIRPORTS</span></div>
          <div className="destination-list">
            {airports.slice(0, 6).map((airport) => (
              <button
                key={airport.id}
                className={"destination-item " + (selectedId === airport.id ? "selected" : "")}
                onClick={() => setSelectedId(airport.id)}
              >
                <span className="destination-code">{airport.shortName}</span>
                <span className="destination-name">{airport.name}</span>
                <span className="destination-arrow">↗</span>
              </button>
            ))}
          </div>
        </div>

        <div className="panel-footer">
          <span className="footer-key">DATASET</span>
          <span className="footer-value">{airports.length} AIRPORTS · {cities.length} CITIES</span>
        </div>
      </section>

      <div className="bottom-hud">
        <div className="hud-cell"><span className="hud-icon">⌖</span><div><small>WORLD POSITION</small><strong>{formatCoordinate(selected.latitude, "N", "S")} / {formatCoordinate(selected.longitude, "E", "W")}</strong></div></div>
        <div className="hud-separator" />
        <div className="hud-cell"><span className="hud-icon">◌</span><div><small>TERRAIN SYSTEM</small><strong>PROCEDURAL · SEED {seed}</strong></div></div>
        <div className="hud-separator" />
        <div className="hud-cell"><span className="hud-icon">◎</span><div><small>SIMULATION SYSTEMS</small><strong>WORLD ONLY · PHASE 01</strong></div></div>
      </div>

      <div className="interaction-hint"><span>DRAG</span> ROTATE <i /> <span>SCROLL</span> ZOOM</div>
      <div className="scope-note">VISUAL DEVELOPMENT BUILD · NOT FOR NAVIGATION</div>
    </main>
  );
}
