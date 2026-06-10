import { useCallback, useEffect, useRef, useState } from "react";
import Header from "./components/Header.jsx";
import SketchFrame from "./components/SketchFrame.jsx";
import PitchMap from "./components/PitchMap.jsx";
import MissionConsole from "./components/MissionConsole.jsx";
import DataPanel from "./components/DataPanel.jsx";
import { startMission, approveOption, getState, getHealth } from "./lib/api.js";

export default function App() {
  const [health, setHealth] = useState(null);
  const [snapshot, setSnapshot] = useState(null);
  const [events, setEvents] = useState([]);
  const [busy, setBusy] = useState(false);
  const [awaiting, setAwaiting] = useState(false);
  const [options, setOptions] = useState([]);
  const [phase, setPhase] = useState("idle"); // idle|planning|awaiting|executing|done
  const [pivoted, setPivoted] = useState(false);
  const [scenario, setScenario] = useState("fan_reroute");
  const missionRef = useRef(null);

  const refreshState = useCallback(() => getState().then(setSnapshot).catch(() => {}), []);

  useEffect(() => {
    getHealth().then(setHealth).catch(() => {});
    refreshState();
  }, [refreshState]);

  const push = (e) => setEvents((prev) => [...prev, e]);

  const handleEvent = useCallback((evt) => {
    switch (evt.kind) {
      case "mission_started":
        missionRef.current = evt.mission_id;
        setScenario(evt.scenario);
        break;
      case "proposal":
        setOptions(evt.options);
        break;
      case "awaiting_approval":
        setAwaiting(true);
        setPhase("awaiting");
        setBusy(false);
        break;
      case "pivot":
        setPivoted(true);
        push(evt);
        break;
      case "state":
        setSnapshot(evt.snapshot);
        break;
      case "done":
        setPhase("done");
        push(evt);
        break;
      default:
        push(evt);
    }
  }, []);

  const onSend = useCallback(async (msg) => {
    setEvents([{ kind: "user", text: msg }]);
    setBusy(true);
    setAwaiting(false);
    setOptions([]);
    setPivoted(false);
    setPhase("planning");
    try {
      await startMission(msg, "fan-001", handleEvent);
    } catch (e) {
      push({ kind: "thinking", text: `⚠ lost radio contact with the backend (${e.message}). Is uvicorn running on :8000?` });
      setBusy(false);
      setPhase("idle");
    }
  }, [handleEvent]);

  const onApprove = useCallback(async (optionId) => {
    setAwaiting(false);
    setBusy(true);
    setPhase("executing");
    const chosen = options.find((o) => o.id === optionId);
    push({ kind: "user", text: `✓ approved: ${chosen?.title || optionId}` });
    try {
      await approveOption(missionRef.current, optionId, handleEvent);
      refreshState();
    } catch (e) {
      push({ kind: "thinking", text: `⚠ execution hiccup: ${e.message}` });
    } finally {
      setBusy(false);
    }
  }, [options, handleEvent, refreshState]);

  return (
    <div className="mx-auto flex h-screen max-w-[1500px] flex-col">
      <Header health={health} />
      <main className="grid min-h-0 flex-1 grid-cols-1 gap-5 p-5 pt-3 lg:grid-cols-[1.25fr_1fr]">
        <div className="grid min-h-0 grid-rows-[1.4fr_1fr] gap-5">
          <SketchFrame label="the pitch — live tactics map" seed={11} className="min-h-0">
            <PitchMap phase={phase} pivoted={pivoted} scenario={scenario} />
          </SketchFrame>
          <SketchFrame label="team sheet — MongoDB (live)" labelColor="var(--sky)" seed={23} className="min-h-0">
            <DataPanel snapshot={snapshot} />
          </SketchFrame>
        </div>
        <SketchFrame label="dugout radio — agent comms" labelColor="var(--tape)" seed={37} className="min-h-0">
          <MissionConsole
            events={events} busy={busy} awaiting={awaiting} options={options}
            onSend={onSend} onApprove={onApprove}
          />
        </SketchFrame>
      </main>
      <footer className="font-chalk pb-2 text-center text-base" style={{ color: "rgba(240,234,216,0.35)" }}>
        Globus 2026 — Gemini reasoning · MongoDB MCP state · human-in-the-loop before every booking
      </footer>
    </div>
  );
}
