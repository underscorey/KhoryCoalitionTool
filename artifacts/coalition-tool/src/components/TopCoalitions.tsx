import { useState } from "react";
import { Party, CompatibilityRatings, computeCoalitionScore } from "../types";

interface Props {
  parties: Party[];
  seatsMap: Map<string, number>;
  compatibilityRatings: CompatibilityRatings | undefined;
}

interface CoalitionResult {
  ids: string[];
  score: number;
  label: string;
  partyCount: number;
  maxPct: number;
  totalSeats: number;
  totalPct: number;
}

function scoreColor(score: number) {
  if (score >= 4.5) return "#4ade80";
  if (score >= 3.5) return "#86efac";
  if (score >= 2.5) return "#fbbf24";
  if (score >= 1.5) return "#f87171";
  return "#ef4444";
}

const STEP = 10;

export default function TopCoalitions({ parties, seatsMap, compatibilityRatings }: Props) {
  const [limit, setLimit] = useState(10);

  const seatedParties = parties.filter(p => (seatsMap.get(p.id) ?? 0) > 0);
  const n = seatedParties.length;

  const results: CoalitionResult[] = [];

  for (let mask = 1; mask < (1 << n); mask++) {
    const subset = seatedParties.filter((_, i) => (mask >> i) & 1);
    const ids = subset.map(p => p.id);
    const totalSeats = ids.reduce((s, id) => s + (seatsMap.get(id) ?? 0), 0);
    const totalPct = subset.reduce((s, p) => s + p.percentage, 0);
    const maxPct = Math.max(...subset.map(p => p.percentage));
    const { score, label } = computeCoalitionScore(ids, compatibilityRatings, totalPct, totalSeats, parties);
    results.push({ ids, score, label, partyCount: subset.length, maxPct, totalSeats, totalPct });
  }

  results.sort((a, b) => {
    if (Math.abs(b.score - a.score) > 0.0001) return b.score - a.score;
    if (a.partyCount !== b.partyCount) return a.partyCount - b.partyCount;
    return b.maxPct - a.maxPct;
  });

  const shown = results.slice(0, limit);
  const partyMap = new Map(parties.map(p => [p.id, p]));
  const canShowMore = limit < results.length;
  const canShowLess = limit > STEP;

  return (
    <div style={{
      width: 220,
      flexShrink: 0,
      borderLeft: "1px solid #1e293b",
      background: "#0f172a",
      overflowY: "auto",
      padding: "16px 14px",
      display: "flex",
      flexDirection: "column",
      gap: 0,
    }}>
      <div style={{
        fontSize: 9,
        fontWeight: 700,
        letterSpacing: 1.2,
        color: "#475569",
        textTransform: "uppercase",
        marginBottom: 12,
      }}>
        Top {limit > results.length ? results.length : limit} Coalitions
        <span style={{ color: "#334155", fontWeight: 400, marginLeft: 4 }}>/ {results.length}</span>
      </div>

      {shown.map((c, i) => {
        const hasMaj = c.totalSeats >= 50;
        return (
          <div key={c.ids.join("+")} style={{
            marginBottom: 8,
            background: "#0f172a",
            borderRadius: 8,
            border: "1px solid #1e293b",
            padding: "9px 10px",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 6 }}>
              <div style={{
                width: 18, height: 18, borderRadius: 4, background: "#1e293b",
                color: "#64748b", fontSize: 10, fontWeight: 800,
                display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
              }}>
                {i + 1}
              </div>
              <div style={{ fontSize: 14, fontWeight: 800, color: scoreColor(c.score), lineHeight: 1 }}>
                {c.score.toFixed(2).replace(".", ",")}
              </div>
              <div style={{ fontSize: 9, color: scoreColor(c.score), opacity: 0.8, lineHeight: 1.2, flex: 1 }}>
                {c.label}
              </div>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 3, marginBottom: 5 }}>
              {c.ids.map(id => {
                const p = partyMap.get(id);
                if (!p) return null;
                return (
                  <span key={id} style={{
                    background: p.color, color: p.textColor,
                    fontSize: 9, fontWeight: 700, padding: "2px 5px",
                    borderRadius: 3, letterSpacing: 0.3,
                  }}>
                    {p.abbreviation}
                  </span>
                );
              })}
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 10, color: "#64748b" }}>
                {c.totalSeats} seats · {c.totalPct.toFixed(1).replace(".", ",")}%
              </span>
              {hasMaj
                ? <span style={{ fontSize: 9, fontWeight: 700, color: "#4ade80" }}>Majority</span>
                : <span style={{ fontSize: 9, color: "#f87171" }}>Minority</span>
              }
            </div>
          </div>
        );
      })}

      {/* Show more / less buttons */}
      <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
        {canShowMore && (
          <button
            onClick={() => setLimit(l => l + STEP)}
            style={{ flex: 1, fontSize: 10, fontWeight: 600, padding: "6px 0", borderRadius: 6, border: "1px solid #1e293b", background: "#1e293b", color: "#64748b", cursor: "pointer" }}
          >
            Show {Math.min(STEP, results.length - limit)} more ▼
          </button>
        )}
        {canShowLess && (
          <button
            onClick={() => setLimit(l => Math.max(STEP, l - STEP))}
            style={{ flex: 1, fontSize: 10, fontWeight: 600, padding: "6px 0", borderRadius: 6, border: "1px solid #1e293b", background: "#1e293b", color: "#64748b", cursor: "pointer" }}
          >
            ▲ Show less
          </button>
        )}
      </div>
    </div>
  );
}
