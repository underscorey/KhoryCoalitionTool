import { useCallback, useState } from "react";
import { useAppState } from "./hooks/useAppState";
import { allocateListSeats, countConstituencySeats, DEFAULT_STATE, DEFAULT_STATE_CURRENT, DEFAULT_STATE_NOV1991, AppState } from "./types";
import Sidebar from "./components/Sidebar";
import CoalitionBlocs from "./components/CoalitionBlocs";
import ConstituencyPanel from "./components/ConstituencyPanel";
import TopCoalitions from "./components/TopCoalitions";
import PresetTabs from "./components/PresetTabs";
import CabinetBuilder from "./components/CabinetBuilder";

const PRESETS: { id: string; label: string; defaultState: AppState }[] = [
  { id: "current", label: "Current", defaultState: DEFAULT_STATE_CURRENT },
  { id: "1992", label: "1992", defaultState: DEFAULT_STATE },
  { id: "nov1991", label: "November 1991", defaultState: DEFAULT_STATE_NOV1991 },
];
type PhoneSection = "parties" | "assembly" | "seats" | "rankings" | "cabinet" | "election";
const PHONE_NAV: { id: PhoneSection; label: string; marker: string }[] = [
  { id: "parties", label: "Parties", marker: "01" },
  { id: "assembly", label: "Assembly", marker: "02" },
  { id: "seats", label: "Seats", marker: "03" },
  { id: "rankings", label: "Rankings", marker: "04" },
  { id: "election", label: "Election", marker: "05" },
  { id: "cabinet", label: "Cabinet", marker: "06" },
];

function App() {
  const [activePresetId, setActivePresetId] = useState("1992");
  const [cabinetOpen, setCabinetOpen] = useState(false);
  const [cabinetResetKey, setCabinetResetKey] = useState(0);
  const [phoneSection, setPhoneSection] = useState<PhoneSection>("assembly");
  const [mode, setMode] = useState<"phone" | "pc">(() => {
    try {
      const remembered = localStorage.getItem("coalition-display-mode-v2");
      if (remembered === "phone" || remembered === "pc") return remembered;
    } catch { /* storage may be unavailable */ }
    return typeof window !== "undefined" && window.matchMedia("(max-width: 760px)").matches ? "phone" : "pc";
  });
  const activePreset = PRESETS.find(p => p.id === activePresetId) ?? PRESETS[0];
  const { state, loading, saving, updateBlocs, updateCompatibilityRatings, saveAll, setState, save } =
    useAppState(activePresetId, activePreset.defaultState);

  const handleConstituencyUpdate = useCallback((id: string, partyId: string | null) => {
    const next = state.constituencies.map(c => c.id === id ? { ...c, assignedPartyId: partyId } : c);
    setState(prev => ({ ...prev, constituencies: next }));
    saveAll({ constituencies: next });
  }, [state.constituencies, setState, saveAll]);

  const handleUpdateParties = useCallback((newParties: typeof state.parties) => {
    const unassigned = newParties.filter(p => !state.leftBlocIds.includes(p.id) && !state.rightBlocIds.includes(p.id));
    const newLeft = unassigned.length > 0 ? [...state.leftBlocIds, ...unassigned.map(p => p.id)] : state.leftBlocIds;
    const next = { ...state, parties: newParties, leftBlocIds: newLeft };
    setState(next);
    if (newParties.length !== state.parties.length) save(next);
  }, [state, setState, save]);

  const handleReset = useCallback(() => {
    const def = activePreset.defaultState;
    setState(def);
    saveAll({ ...def });
    setCabinetResetKey(k => k + 1);
  }, [activePreset.defaultState, setState, saveAll]);

  const constituencySeats = countConstituencySeats(state.constituencies);
  const listSeats = allocateListSeats(state.parties, constituencySeats);
  const combinedSeats = new Map<string, number>();
  for (const p of state.parties) combinedSeats.set(p.id, (listSeats.get(p.id) ?? 0) + (constituencySeats.get(p.id) ?? 0));

  if (loading) return <div className="loading-screen" role="status">Preparing the assembly record…</div>;

  const selectPhoneSection = (section: PhoneSection) => {
    setPhoneSection(section);
    setCabinetOpen(section === "cabinet");
  };
  const setPreset = (id: string) => {
    setActivePresetId(id);
    setCabinetOpen(false);
    setPhoneSection("assembly");
  };
  const chooseMode = (next: "phone" | "pc") => {
    setMode(next);
    if (next === "phone") setPhoneSection(cabinetOpen ? "cabinet" : "assembly");
    try { localStorage.setItem("coalition-display-mode-v2", next); } catch { /* storage may be unavailable */ }
  };
  const setBlocs = (left: string[], right: string[]) => {
    updateBlocs(left, right);
    saveAll({ leftBlocIds: left, rightBlocIds: right });
  };

  return (
    <div className={`app-root ${mode === "phone" ? "phone-mode" : "pc-mode"} section-${phoneSection}`}>
      <div className="mode-toolbar">
        <div className="mode-switch" role="group" aria-label="Display mode">
          <button type="button" aria-pressed={mode === "pc"} onClick={() => chooseMode("pc")} data-testid="mode-pc">PC</button>
          <button type="button" aria-pressed={mode === "phone"} onClick={() => chooseMode("phone")} data-testid="mode-phone">Phone</button>
        </div>
      </div>
      <header className="phone-head">
        <div className="phone-brandline"><span className="brand-mark">K</span><span>KHORY / ASSEMBLY DESK</span></div>
        <div className="phone-head-title">National Assembly</div>
        <div className="phone-head-sub">99 seats · 50 for a working majority</div>
      </header>
      <Sidebar
        parties={state.parties}
        listSeats={listSeats}
        compatibilityRatings={state.compatibilityRatings}
        onUpdateParties={handleUpdateParties}
        onUpdateRatings={ratings => { updateCompatibilityRatings(ratings); saveAll({ compatibilityRatings: ratings }); }}
        onSave={() => saveAll()}
        onReset={handleReset}
        saving={saving}
      />

      <main className="app-main">
        <div className="desktop-cabinet" style={{ display: cabinetOpen ? "flex" : "none", flex: 1, overflow: "hidden", flexDirection: "column" }}>
          <CabinetBuilder presetId={activePresetId} leftBlocIds={state.leftBlocIds} parties={state.parties} resetKey={cabinetResetKey}
            onBack={() => { setCabinetOpen(false); setPhoneSection("assembly"); }} />
        </div>
        {cabinetOpen && mode === "pc" && <PresetTabs presets={PRESETS} activeId={activePresetId} onSelect={setPreset} />}

        <section className="phone-section assembly-phone" aria-label="Coalition assembly">
          <div className="assembly-topline">
            <div><div className="assembly-kicker">KHORIAN NATIONAL ASSEMBLY</div><h1 className="assembly-title">Coalition desk</h1><div className="assembly-subtitle">48 list seats · 51 constituencies · majority 50</div></div>
            <div className="assembly-seats">
              {state.parties.map(p => <span className="assembly-party" key={p.id}><i style={{ background: p.color }} /><b>{p.abbreviation}</b><span>{combinedSeats.get(p.id) ?? 0}</span></span>)}
            </div>
          </div>
          <p className="drag-instruction">Touch and drag a party block to move or reorder it.</p>
          <div className="coalition-blocs">
            <CoalitionBlocs parties={state.parties} leftBlocIds={state.leftBlocIds} rightBlocIds={state.rightBlocIds}
              seatsMap={combinedSeats} compatibilityRatings={state.compatibilityRatings} onUpdateBlocs={setBlocs}
              compact={mode === "phone"}
              onOpenCabinet={() => { setCabinetOpen(true); setPhoneSection("cabinet"); }} />
          </div>
        </section>

        <section className="phone-section seats-phone" aria-label="Constituency assignments">
          <div className="phone-section-intro"><div className="assembly-kicker">DISTRICT RETURNS</div><h1 className="phone-section-title">Constituency seats</h1><p className="phone-section-kicker">Choose a party, then tap districts to assign. Tap a district without a selection to cycle the result.</p></div>
          <ConstituencyPanel constituencies={state.constituencies} parties={state.parties} onUpdateConstituency={handleConstituencyUpdate} />
        </section>

        <section className="phone-section rankings-phone" aria-label="Ranked coalitions">
          <div className="phone-section-intro"><div className="assembly-kicker">SCENARIO INDEX</div><h1 className="phone-section-title">Coalition rankings</h1><p className="phone-section-kicker">Ranked by compatibility score, with seat threshold and vote share beside every arrangement.</p></div>
          <TopCoalitions parties={state.parties} seatsMap={combinedSeats} compatibilityRatings={state.compatibilityRatings} />
        </section>

        <section className="phone-section election-phone" aria-label="Election presets">
          <div className="phone-section-intro"><div className="assembly-kicker">HISTORICAL RECORD</div><h1 className="phone-section-title">Election presets</h1><p className="phone-section-kicker">Load an election snapshot. Each preset retains its own saved settings.</p></div>
          <PresetTabs presets={PRESETS} activeId={activePresetId} onSelect={setPreset} />
        </section>

        {/* Desktop composition remains the familiar three-column planning workbench. */}
        <div className="desktop-workbench" style={{ display: mode === "pc" && !cabinetOpen ? "flex" : "none" }}>
          <div className="desktop-main-column">
            <div className="desktop-assembly-heading">
              <div><div className="desktop-kicker">KHORIAN NATIONAL ASSEMBLY</div><div className="desktop-title">{state.toolTitle}</div><div className="desktop-subtitle">99 seats · 48 MMP list seats + 51 constituencies · Majority: 50</div></div>
              <div className="desktop-party-key">{state.parties.map(p => <span key={p.id}><i style={{ background: p.color }} />{p.abbreviation}<b>{combinedSeats.get(p.id) ?? 0}</b></span>)}</div>
            </div>
            <div className="desktop-coalition"><CoalitionBlocs parties={state.parties} leftBlocIds={state.leftBlocIds} rightBlocIds={state.rightBlocIds}
              seatsMap={combinedSeats} compatibilityRatings={state.compatibilityRatings} onUpdateBlocs={setBlocs}
              compact={mode === "phone"} onOpenCabinet={() => { setCabinetOpen(true); setPhoneSection("cabinet"); }} /></div>
            <div className="desktop-constituency"><ConstituencyPanel constituencies={state.constituencies} parties={state.parties} onUpdateConstituency={handleConstituencyUpdate} /></div>
          </div>
          <TopCoalitions parties={state.parties} seatsMap={combinedSeats} compatibilityRatings={state.compatibilityRatings} />
          <PresetTabs presets={PRESETS} activeId={activePresetId} onSelect={setPreset} />
        </div>
      </main>
      {mode === "phone" && <nav className="phone-nav" aria-label="Phone sections">
        {PHONE_NAV.map(item => <button key={item.id} type="button" aria-current={phoneSection === item.id ? "page" : undefined}
          onClick={() => selectPhoneSection(item.id)} data-testid={`nav-${item.id}`}>
          <span aria-hidden="true">{item.marker}</span><span>{item.label}</span>
        </button>)}
      </nav>}
    </div>
  );
}

export default App;
