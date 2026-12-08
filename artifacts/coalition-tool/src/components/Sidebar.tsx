import { useEffect, useState } from "react";
import { Party, LIST_SEATS, CompatibilityRatings } from "../types";

type AxisKey = "economicAxis" | "socialAxis" | "foreignAxis";
const AXES: { key: AxisKey; label: string; negLabel: string; posLabel: string }[] = [
  { key: "economicAxis", label: "Economic", negLabel: "Left",          posLabel: "Right"           },
  { key: "socialAxis",   label: "Social",   negLabel: "Left",          posLabel: "Right"           },
  { key: "foreignAxis",  label: "Foreign",  negLabel: "Isolationist",  posLabel: "Internationalist" },
];

const PRESET_COLORS = [
  "#E53238","#008ED4","#942338","#008517","#0064D2","#F56202","#86B817",
  "#6A1B9A","#00838F","#37474F","#FF6F00","#558B2F","#4527A0","#0277BD",
];

function generateId() {
  return Math.random().toString(36).slice(2, 9);
}

function luminance(hex: string) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

interface SidebarProps {
  parties: Party[];
  listSeats: Map<string, number>;
  compatibilityRatings: CompatibilityRatings;
  onUpdateParties: (parties: Party[]) => void;
  onUpdateRatings: (ratings: CompatibilityRatings) => void;
  onSave: () => void;
  onReset: () => void;
  saving: boolean;
}

export default function Sidebar({
  parties, listSeats, compatibilityRatings,
  onUpdateParties, onUpdateRatings, onSave, onReset, saving,
}: SidebarProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    if (!confirmReset) return;
    const timeout = window.setTimeout(() => setConfirmReset(false), 4000);
    return () => window.clearTimeout(timeout);
  }, [confirmReset]);

  const update = (id: string, patch: Partial<Party>) => {
    onUpdateParties(parties.map(p => p.id === id ? { ...p, ...patch } : p));
  };

  const remove = (id: string) => {
    onUpdateParties(parties.filter(p => p.id !== id));
    if (expandedId === id) setExpandedId(null);
  };

  const addParty = () => {
    const usedColors = new Set(parties.map(p => p.color));
    const color = PRESET_COLORS.find(c => !usedColors.has(c)) ?? "#888888";
    const textColor = luminance(color) > 0.4 ? "#212121" : "#ffffff";
    const newParty: Party = { id: generateId(), name: "New Party", abbreviation: "NP", color, textColor, percentage: 0 };
    onUpdateParties([...parties, newParty]);
    setExpandedId(newParty.id);
  };

  const setRating = (fromId: string, toId: string, value: number) => {
    const next: CompatibilityRatings = {
      ...compatibilityRatings,
      [fromId]: { ...(compatibilityRatings[fromId] ?? {}), [toId]: value },
    };
    onUpdateRatings(next);
  };

  const totalPct = parties.reduce((s, p) => s + p.percentage, 0);
  const assignedListSeats = [...listSeats.values()].reduce((a, b) => a + b, 0);

  return (
    <aside style={{
      width: 280, minWidth: 280,
      background: "#1a1a2e", color: "#e0e0e0",
      display: "flex", flexDirection: "column",
      height: "100vh", overflowY: "auto",
      boxShadow: "2px 0 8px rgba(0,0,0,0.4)",
    }}>
      <div style={{ padding: "16px 12px 10px", borderBottom: "1px solid #252545" }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.5, color: "#555", textTransform: "uppercase", marginBottom: 3 }}>
          Party List
        </div>
        <div style={{ fontSize: 11, color: "#444" }}>
          {LIST_SEATS} proportional list seats (MMP)
        </div>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "12px 0" }}>
        {parties.map(p => {
          const seats = listSeats.get(p.id) ?? 0;
          const isExpanded = expandedId === p.id;
          const others = parties.filter(o => o.id !== p.id);
          return (
            <div key={p.id} style={{ borderBottom: "1px solid #1e1e38" }}>
              <div
                role="button"
                tabIndex={0}
                aria-expanded={isExpanded}
                aria-label={`${p.name}, ${p.percentage.toFixed(1)} percent. Open party settings.`}
                onClick={() => setExpandedId(isExpanded ? null : p.id)}
                onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setExpandedId(isExpanded ? null : p.id); } }}
                data-testid={`party-row-${p.id}`}
                style={{
                  display: "flex", alignItems: "center", gap: 8,
                  padding: "10px 8px", cursor: "pointer",
                  background: isExpanded ? "#252545" : "transparent",
                  transition: "background 0.15s",
                }}
              >
                <div style={{ width: 12, height: 12, borderRadius: 3, background: p.color, flexShrink: 0, border: "1px solid rgba(255,255,255,0.1)" }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: "#e8e8e8" }}>{p.abbreviation}</span>
                    <span style={{ fontSize: 12, color: "#aaa" }}>{p.percentage.toFixed(1)}%</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ fontSize: 10, color: "#555", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 140 }}>
                      {p.name}
                    </span>
                    <span style={{ fontSize: 10, color: "#444" }}>{seats} list seats</span>
                  </div>
                </div>
              </div>

              {isExpanded && (
                <div style={{ padding: "10px 8px 14px", background: "#1a1a30" }}>
                  <label style={labelStyle}>Full name</label>
                  <input style={inputStyle} value={p.name} onChange={e => update(p.id, { name: e.target.value })} />
                  <label style={labelStyle}>Abbreviation</label>
                  <input style={{ ...inputStyle, width: 80 }} value={p.abbreviation} onChange={e => update(p.id, { abbreviation: e.target.value })} />
                  <label style={labelStyle}>Popular vote %</label>
                  <input
                    type="number" min={0} max={100} step={0.1}
                    style={{ ...inputStyle, width: 90 }}
                    value={p.percentage}
                    onChange={e => update(p.id, { percentage: Math.max(0, Math.min(100, parseFloat(e.target.value) || 0)) })}
                  />
                  <label style={labelStyle}>Color</label>
                  <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginTop: 4 }}>
                    {PRESET_COLORS.map(c => (
                      <button type="button" key={c} aria-label={`Set ${p.name} color ${c}`} data-testid={`party-color-${p.id}-${c.slice(1)}`}
                        onClick={() => update(p.id, { color: c, textColor: luminance(c) > 0.4 ? "#212121" : "#ffffff" })}
                        style={{ width: 26, height: 26, borderRadius: 5, background: c, cursor: "pointer", border: p.color === c ? "2px solid #fff" : "1px solid #333", padding: 0 }} />
                    ))}
                    <input type="color" value={p.color}
                      onChange={e => update(p.id, { color: e.target.value, textColor: luminance(e.target.value) > 0.4 ? "#212121" : "#ffffff" })}
                      style={{ width: 20, height: 20, border: "none", padding: 0, cursor: "pointer", background: "none" }} />
                  </div>

                  {/* Coalition Compatibility Ratings */}
                  {others.length > 0 && (
                    <div style={{ marginTop: 12, borderTop: "1px solid #2a2a45", paddingTop: 10 }}>
                      <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1, color: "#555", textTransform: "uppercase", marginBottom: 8 }}>
                        Coalition Compatibility
                      </div>
                      {others.map(o => {
                        const current = (compatibilityRatings ?? {})[p.id]?.[o.id] ?? 3;
                        return (
                          <div key={o.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 5, minWidth: 0 }}>
                              <div style={{ width: 8, height: 8, borderRadius: 2, background: o.color, flexShrink: 0 }} />
                              <span style={{ fontSize: 11, color: "#94a3b8", fontWeight: 600 }}>{o.abbreviation}</span>
                            </div>
                            <div style={{ display: "flex", gap: 3 }}>
                              {[1, 2, 3, 4, 5].map(v => (
                                <button
                                  key={v}
                                  onClick={() => setRating(p.id, o.id, v)}
                                  style={{
                                    width: 22, height: 22, fontSize: 10, fontWeight: 700,
                                    borderRadius: 4, border: "none", cursor: "pointer",
                                    background: current === v ? "#6366f1" : "#1e1e38",
                                    color: current === v ? "#fff" : "#555",
                                    transition: "background 0.1s",
                                  }}
                                >
                                  {v}
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Ideological Axes */}
                  <div style={{ marginTop: 12, borderTop: "1px solid #2a2a45", paddingTop: 10 }}>
                    <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1, color: "#555", textTransform: "uppercase", marginBottom: 8 }}>
                      Ideological Axes
                    </div>
                    {AXES.map(axis => {
                      const val = p[axis.key] ?? 0;
                      return (
                        <div key={axis.key} style={{ marginBottom: 8 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 2 }}>
                            <span style={{ fontSize: 10, color: "#555", textTransform: "uppercase", letterSpacing: 0.8 }}>{axis.label}</span>
                            <span style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8" }}>{val > 0 ? "+" : ""}{val}</span>
                          </div>
                          <input
                            type="range" min={-5} max={5} step={1}
                            value={val}
                            onChange={e => update(p.id, { [axis.key]: parseInt(e.target.value) })}
                            style={{ width: "100%", cursor: "pointer", accentColor: p.color }}
                          />
                          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 1 }}>
                            <span style={{ fontSize: 8, color: "#444" }}>{axis.negLabel}</span>
                            <span style={{ fontSize: 8, color: "#444" }}>{axis.posLabel}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <button onClick={() => remove(p.id)}
                    style={{ marginTop: 10, fontSize: 11, color: "#ef5350", background: "transparent", border: "1px solid #4a1515", borderRadius: 4, padding: "3px 8px", cursor: "pointer" }}>
                    Remove party
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="sidebar-actions" style={{ padding: "12px 8px", borderTop: "1px solid var(--chassis-edge)", background: "var(--chassis-well)" }}>
        <div style={{ fontSize: 11, color: "var(--chassis-muted)", marginBottom: 6 }}>
          Total vote: <span style={{ color: Math.abs(totalPct - 100) < 0.5 ? "#66bb6a" : "#ef5350" }}>{totalPct.toFixed(1)}%</span>
          {"  "}List seats: <span style={{ color: assignedListSeats === LIST_SEATS ? "#66bb6a" : "#aaa" }}>{assignedListSeats}/{LIST_SEATS}</span>
        </div>
        <button onClick={addParty} style={{ width: "100%", marginBottom: 6, fontSize: 12, fontWeight: 600, background: "var(--chassis-panel)", color: "var(--chassis-muted)", border: "1px solid var(--chassis-edge)", borderRadius: 6, padding: "6px 0", cursor: "pointer" }}>
          + Add Party
        </button>
        <div style={{ display: "flex", gap: 8, marginBottom: 6 }}>
          <button onClick={onSave} disabled={saving} style={{ flex: 1, fontSize: 12, fontWeight: 700, background: saving ? "var(--chassis-raised)" : "var(--chassis-accent)", color: "var(--chassis-accent-ink)", border: "1px solid var(--chassis-edge)", borderRadius: 4, padding: "7px 0", cursor: saving ? "not-allowed" : "pointer" }}>
            {saving ? "Saving…" : "Save"}
          </button>
          {!confirmReset
            ? (
              <button onClick={() => setConfirmReset(true)} style={{ flex: 1, fontSize: 12, fontWeight: 600, background: "var(--chassis-panel)", color: "var(--chassis-muted)", border: "1px solid var(--chassis-edge)", borderRadius: 4, padding: "7px 0", cursor: "pointer" }}>
                Reset
              </button>
            ) : (
              <button
                onClick={() => { setConfirmReset(false); onReset(); }}
                style={{ flex: 1, fontSize: 12, fontWeight: 700, background: "#7f1d1d", color: "#fca5a5", border: "none", borderRadius: 6, padding: "7px 0", cursor: "pointer" }}
                onBlur={() => setConfirmReset(false)}
                autoFocus
              >
                Confirm?
              </button>
            )
          }
        </div>
      </div>
    </aside>
  );
}

const labelStyle: React.CSSProperties = {
  display: "block", fontSize: 10, color: "#555", marginTop: 8, marginBottom: 2,
  textTransform: "uppercase", letterSpacing: 0.8,
};

const inputStyle: React.CSSProperties = {
  width: "100%", fontSize: 12, background: "#111128", color: "#e0e0e0",
  border: "1px solid #2a2a45", borderRadius: 4, padding: "4px 7px", outline: "none",
};
