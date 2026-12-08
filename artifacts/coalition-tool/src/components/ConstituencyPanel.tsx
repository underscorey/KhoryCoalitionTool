import { useState, useCallback } from "react";
import { Constituency, Party, Region } from "../types";

const REGION_ORDER: Region[] = ["north", "west", "central", "south"];
const REGION_LABELS: Record<Region, string> = {
  north: "North", west: "West", central: "Central", south: "South",
};

interface ConstituencyPanelProps {
  constituencies: Constituency[];
  parties: Party[];
  onUpdateConstituency: (id: string, partyId: string | null) => void;
}

export default function ConstituencyPanel({ constituencies, parties, onUpdateConstituency }: ConstituencyPanelProps) {
  const [selectedPartyId, setSelectedPartyId] = useState<string | "tossup" | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const partyMap = new Map(parties.map(p => [p.id, p]));

  const handleConstituencyClick = useCallback((c: Constituency) => {
    if (selectedPartyId !== null) {
      onUpdateConstituency(c.id, selectedPartyId === "tossup" ? null : selectedPartyId);
    } else {
      if (c.assignedPartyId === null) {
        onUpdateConstituency(c.id, parties[0]?.id ?? null);
      } else {
        const idx = parties.findIndex(p => p.id === c.assignedPartyId);
        onUpdateConstituency(c.id, idx === -1 || idx === parties.length - 1 ? null : parties[idx + 1].id);
      }
    }
  }, [selectedPartyId, parties, onUpdateConstituency]);

  const seatCounts = new Map<string | "tossup", number>();
  for (const c of constituencies) {
    const key = c.assignedPartyId ?? "tossup";
    seatCounts.set(key, (seatCounts.get(key) ?? 0) + 1);
  }

  return (
    <div className="constituency-panel" style={{ padding: "0 16px 28px" }}>
      <div style={{ background: "#1e293b", borderRadius: 12, border: "1px solid #334155", overflow: "hidden" }}>

        {/* Header */}
        <div style={{ padding: "12px 16px", borderBottom: "1px solid #334155", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
          <div style={{ fontWeight: 700, fontSize: 13, color: "#e2e8f0" }}>
            Constituency Results — {constituencies.length} seats
          </div>
          <div style={{ display: "flex", gap: 5, flexWrap: "wrap", alignItems: "center" }}>
            <button
              onClick={() => setSelectedPartyId(selectedPartyId === "tossup" ? null : "tossup")}
              style={{ fontSize: 11, padding: "3px 9px", borderRadius: 12, cursor: "pointer", background: selectedPartyId === "tossup" ? "#f1f5f9" : "#334155", border: selectedPartyId === "tossup" ? "2px solid #94a3b8" : "1px solid #475569", color: selectedPartyId === "tossup" ? "#0f172a" : "#94a3b8", fontWeight: 600 }}
            >
              Tossup {seatCounts.get("tossup") ?? 0}
            </button>
            {parties.map(p => (
              <button key={p.id} onClick={() => setSelectedPartyId(selectedPartyId === p.id ? null : p.id)}
                style={{ fontSize: 11, padding: "3px 9px", borderRadius: 12, cursor: "pointer", background: p.color, color: p.textColor, fontWeight: 600, border: selectedPartyId === p.id ? "2px solid #f1f5f9" : "2px solid transparent", opacity: selectedPartyId !== null && selectedPartyId !== p.id ? 0.45 : 1, transform: selectedPartyId === p.id ? "scale(1.1)" : "scale(1)", transition: "all 0.12s" }}
              >
                {p.abbreviation} {seatCounts.get(p.id) ?? 0}
              </button>
            ))}
          </div>
        </div>

        {selectedPartyId !== null && (
          <div style={{ padding: "6px 16px", background: "#0f172a", borderBottom: "1px solid #334155", fontSize: 11, color: "#64748b" }}>
            {selectedPartyId === "tossup"
              ? "Click a chip below to mark as Tossup"
              : `Assigning to ${partyMap.get(selectedPartyId)?.name ?? selectedPartyId} — click the badge again to deselect`}
          </div>
        )}

        {/* Chip list */}
        <div className="constituency-content" style={{ padding: "12px 16px" }}>
          {REGION_ORDER.map(region => {
            const group = constituencies.filter(c => c.region === region);
            return (
              <div key={region} style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1.2, color: "#475569", textTransform: "uppercase", marginBottom: 6, paddingBottom: 3, borderBottom: "1px solid #334155" }}>
                  {REGION_LABELS[region]} ({group.length})
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                  {group.map(c => {
                    const party = c.assignedPartyId ? partyMap.get(c.assignedPartyId) : null;
                    const isHov = hoveredId === c.id;
                    return (
                      <button key={c.id}
                        onClick={() => handleConstituencyClick(c)}
                        onMouseEnter={() => setHoveredId(c.id)}
                        onMouseLeave={() => setHoveredId(null)}
                        style={{ fontSize: 11, fontWeight: 600, padding: "3px 8px", borderRadius: 6, cursor: "pointer", border: party ? "none" : "1px dashed #475569", background: party ? party.color : "#0f172a", color: party ? party.textColor : "#475569", outline: isHov ? "2px solid #f1f5f9" : "none", outlineOffset: 1, whiteSpace: "nowrap" }}
                      >
                        {c.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
