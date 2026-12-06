import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import "@/App.css";
import { CityErrorBoundary } from "@/components/city/CityErrorBoundary";
import { LiteCityMap } from "@/components/city/LiteCityMap";
import { ControlBar } from "@/components/hud/ControlBar";
import { EventLog } from "@/components/hud/EventLog";
import { LiteToggle } from "@/components/hud/LiteToggle";
import { SafetyNotice } from "@/components/hud/SafetyNotice";
import { SystemPanel } from "@/components/hud/SystemPanel";
import { TopLeftHud } from "@/components/hud/TopLeftHud";
import { PlanDrawer } from "@/components/plan/PlanDrawer";
import { ProfileModal } from "@/components/plan/ProfileModal";
import { buildings as buildingDefinitions, opportunities } from "@/data/mockRun";
import { useLiveTinyfish } from "@/hooks/useLiveTinyfish";
import { useLocalProfile } from "@/hooks/useLocalProfile";
import { useRunController } from "@/hooks/useRunController";
import { profileSummary, rankOpportunities } from "@/lib/scoring";

const cycleOrder = ["day", "dusk", "night", "dusk"];
const CityScene = lazy(() => import("@/components/city/CityScene").then((module) => ({ default: module.CityScene })));

const detectWebGL = () => {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(window.WebGLRenderingContext && (canvas.getContext("webgl2") || canvas.getContext("webgl")));
  } catch {
    return false;
  }
};

const statusesForRun = (progress, complete, mode) => buildingDefinitions.map((building) => {
  if (mode === "mock") {
    return { ...building, status: building.id === "townhall" ? "Mock snapshot" : building.status };
  }
  if (complete) return building;
  const threshold = { nsp: 0.25, state: 0.5, watch: 0.62, private: 0.68, library: 0.78, opportunities: 0.9, cafeteria: 1 }[building.id];
  if (building.id === "townhall") return { ...building, status: `Running · ${Math.round(progress * 100)}%` };
  if (progress >= threshold) return building;
  if (["nsp", "state", "private"].includes(building.id)) return { ...building, status: progress + 0.18 >= threshold ? "Scanning…" : "Queued" };
  if (building.id === "watch") return { ...building, status: progress + 0.18 >= threshold ? "Verifying…" : "Queued" };
  if (building.id === "opportunities") return { ...building, status: "Preparing kits…" };
  return { ...building, status: "Queued" };
});

export default function App() {
  const [themeMode, setThemeMode] = useState("day");
  const [cycleIndex, setCycleIndex] = useState(0);
  const [mode, setMode] = useState("replay");
  const [lite, setLite] = useState(false);
  const [webglAvailable, setWebglAvailable] = useState(detectWebGL);
  const [planOpen, setPlanOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [systemOpen, setSystemOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(() => window.innerWidth > 720);
  const [selectedBuildingId, setSelectedBuildingId] = useState(null);
  const [profile, setProfile] = useLocalProfile();
  const run = useRunController();
  const liveResult = useLiveTinyfish(mode);

  useEffect(() => {
    if (themeMode !== "cycle") return undefined;
    const timer = window.setInterval(() => setCycleIndex((index) => (index + 1) % cycleOrder.length), 5000);
    return () => window.clearInterval(timer);
  }, [themeMode]);

  useEffect(() => {
    if (!webglAvailable) setLite(true);
  }, [webglAvailable]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth <= 720) setHistoryOpen(false);
    };
    window.addEventListener("resize", handleResize);
    handleResize();
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const activeTheme = themeMode === "cycle" ? cycleOrder[cycleIndex] : themeMode;
  const ranked = useMemo(() => rankOpportunities(opportunities, profile), [profile]);
  const cityBuildings = useMemo(() => statusesForRun(run.progress, run.complete, mode), [mode, run.complete, run.progress]);
  const events = useMemo(() => {
    if (mode !== "live" || liveResult.state === "idle" || liveResult.state === "loading") return run.events;
    const time = liveResult.checkedAt ? new Date(liveResult.checkedAt).toLocaleTimeString("en-IN", { hour12: false }) : "live";
    return [...run.events, {
      id: `live-${liveResult.state}`,
      time,
      agent: "Scout",
      text: liveResult.state === "success" ? `confirmed TinyFish live source: ${liveResult.title}` : "kept replay results active after a safe live-source failure",
    }];
  }, [liveResult, mode, run.events]);

  const runStatus = useMemo(() => {
    if (mode === "live") {
      if (liveResult.state === "loading") return "Checking NSP live source…";
      if (liveResult.state === "success") return `Live NSP connected · ${liveResult.title}`;
      if (liveResult.state === "error") return "Live check unavailable · replay plan active";
      return "Live connector ready";
    }
    if (mode === "mock") return "Mock mode · Offline-ready dataset";
    return run.complete ? "Run complete · Sources 4/4 done" : `Replay running · ${Math.round(run.progress * 100)}%`;
  }, [liveResult, mode, run.complete, run.progress]);

  const openBuilding = (id) => {
    setSelectedBuildingId(id);
    setPlanOpen(true);
  };

  const openPlan = () => {
    setSelectedBuildingId(null);
    setPlanOpen(true);
  };

  return (
    <main className={`lookout-app theme-${activeTheme}`} data-testid="lookout-app">
      <div className="atmosphere-overlay" aria-hidden="true" />
      {webglAvailable && (
        <div className={`city-view ${lite ? "is-hidden" : ""}`} aria-hidden={lite}>
          <CityErrorBoundary onFailure={() => { setWebglAvailable(false); setLite(true); }}>
            <Suspense fallback={<div className="city-loading" data-testid="city-loading-state">Building opportunity city…</div>}>
              <CityScene active={!lite} buildings={cityBuildings} theme={activeTheme} paused={run.paused} speed={run.speed} runId={run.runId} onSelectBuilding={openBuilding} />
            </Suspense>
          </CityErrorBoundary>
        </div>
      )}
      {(lite || !webglAvailable) && <LiteCityMap buildings={cityBuildings} onSelectBuilding={openBuilding} />}

      <div className="hud-layer">
        <TopLeftHud
          profileSummary={profileSummary(profile)}
          themeMode={themeMode}
          setThemeMode={setThemeMode}
          onSystem={() => setSystemOpen(!systemOpen)}
          onHistory={() => setHistoryOpen(true)}
          onProfile={() => setProfileOpen(true)}
        />
        <ControlBar
          status={runStatus}
          mode={mode}
          setMode={setMode}
          paused={run.paused}
          setPaused={run.setPaused}
          speed={run.speed}
          setSpeed={run.setSpeed}
          restart={run.restart}
          onViewPlan={openPlan}
        />
        <LiteToggle lite={lite} setLite={setLite} webglAvailable={webglAvailable} />
        {!webglAvailable && <p className="webgl-notice" data-testid="webgl-fallback-notice">3D is unavailable on this device. Lite view is active.</p>}
        <SystemPanel open={systemOpen} onClose={() => setSystemOpen(false)} progress={run.progress} liveState={liveResult.state} />
        <EventLog events={events} expanded={historyOpen} setExpanded={setHistoryOpen} />
        <SafetyNotice />
      </div>

      <PlanDrawer open={planOpen} setOpen={setPlanOpen} selectedBuildingId={selectedBuildingId} opportunities={ranked} mode={mode} />
      <ProfileModal open={profileOpen} setOpen={setProfileOpen} profile={profile} setProfile={setProfile} />
    </main>
  );
}