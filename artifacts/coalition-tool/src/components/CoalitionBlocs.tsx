import { useState, useEffect, useRef, useCallback } from "react";
import { Party, MAJORITY, CompatibilityRatings, computeCoalitionScore, CoalitionScoreResult } from "../types";

interface CoalitionBlocsProps {
  parties: Party[];
  leftBlocIds: string[];
  rightBlocIds: string[];
  seatsMap: Map<string, number>;
  compatibilityRatings: CompatibilityRatings;
  onUpdateBlocs: (left: string[], right: string[]) => void;
  onOpenCabinet?: () => void;
  compact?: boolean;
}

const COL_HEIGHT = 540;
const COL_WIDTH = 270;

interface DragState {
  partyId: string;
  from: "left" | "right";
  pointerId: number;
  x: number;
  y: number;
  offsetX: number;
  offsetY: number;
  width: number;
  height: number;
}

export default function CoalitionBlocs({
  parties, leftBlocIds, rightBlocIds, seatsMap, compatibilityRatings, onUpdateBlocs, onOpenCabinet, compact = false,
}: CoalitionBlocsProps) {
  const [drag, setDrag] = useState<DragState | null>(null);
  const [dropTarget, setDropTarget] = useState<"left" | "right" | null>(null);
  const [insertIndex, setInsertIndex] = useState<{ side: "left" | "right"; index: number } | null>(null);

  const leftColRef = useRef<HTMLDivElement>(null);
  const rightColRef = useRef<HTMLDivElement>(null);

  const leftBlocIdsRef = useRef(leftBlocIds);
  const rightBlocIdsRef = useRef(rightBlocIds);
  const dragRef = useRef(drag);
  const dropTargetRef = useRef(dropTarget);
  const insertIndexRef = useRef(insertIndex);
  const onUpdateBlocsRef = useRef(onUpdateBlocs);

  useEffect(() => { leftBlocIdsRef.current = leftBlocIds; });
  useEffect(() => { rightBlocIdsRef.current = rightBlocIds; });
  useEffect(() => { onUpdateBlocsRef.current = onUpdateBlocs; }, [onUpdateBlocs]);

  const totalSeats = [...seatsMap.values()].reduce((a, b) => a + b, 0) || 1;

  const getPartyBlockHeight = useCallback((partyId: string) => {
    const seats = seatsMap.get(partyId) ?? 0;
    return compact
      ? Math.max(12, seats * 2.5)
      : Math.max(12, (seats / totalSeats) * COL_HEIGHT);
  }, [compact, seatsMap, totalSeats]);

  const computeDropInfo = useCallback((clientX: number, clientY: number, currentDrag: DragState) => {
    const leftRect = leftColRef.current?.getBoundingClientRect();
    const rightRect = rightColRef.current?.getBoundingClientRect();

    let side: "left" | "right" | null = null;
    if (leftRect && clientX >= leftRect.left && clientX <= leftRect.right && clientY >= leftRect.top && clientY <= leftRect.bottom) {
      side = "left";
    } else if (rightRect && clientX >= rightRect.left && clientX <= rightRect.right && clientY >= rightRect.top && clientY <= rightRect.bottom) {
      side = "right";
    }

    if (!side) return { target: null, insert: null };

    const column = side === "left" ? leftColRef.current : rightColRef.current;
    if (!column) return { target: null, insert: null };
    const blocks = Array.from(column.querySelectorAll<HTMLElement>(".bloc-party-block"))
      .filter(block => side !== currentDrag.from || block.dataset.partyId !== currentDrag.partyId);
    const idx = blocks.findIndex(block => {
      const rect = block.getBoundingClientRect();
      return clientY < rect.top + rect.height / 2;
    });

    return { target: side, insert: { side, index: idx === -1 ? blocks.length : idx } };
  }, []);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const currentDrag = dragRef.current;
      if (!currentDrag || currentDrag.pointerId !== e.pointerId) return;
      const nextDrag = { ...currentDrag, x: e.clientX, y: e.clientY };
      dragRef.current = nextDrag;
      setDrag(nextDrag);
      const { target, insert } = computeDropInfo(e.clientX, e.clientY, currentDrag);
      dropTargetRef.current = target;
      insertIndexRef.current = insert;
      setDropTarget(target);
      setInsertIndex(insert);
    };

    const finishDrag = (e: PointerEvent, cancelled = false) => {
      const d = dragRef.current;
      if (!d || d.pointerId !== e.pointerId) return;
      const target = dropTargetRef.current;
      const ins = insertIndexRef.current;

      if (!cancelled && target) {
        const { partyId, from } = d;
        let newLeft = leftBlocIdsRef.current.filter(id => id !== partyId);
        let newRight = rightBlocIdsRef.current.filter(id => id !== partyId);
        const idx = ins && ins.side === target ? ins.index : (target === "left" ? newLeft.length : newRight.length);

        if (target === "left") {
          newLeft = [...newLeft.slice(0, idx), partyId, ...newLeft.slice(idx)];
        } else {
          newRight = [...newRight.slice(0, idx), partyId, ...newRight.slice(idx)];
        }
        onUpdateBlocsRef.current(newLeft, newRight);
      }

      dragRef.current = null;
      dropTargetRef.current = null;
      insertIndexRef.current = null;
      setDrag(null);
      setDropTarget(null);
      setInsertIndex(null);
    };

    const onUp = (e: PointerEvent) => finishDrag(e);
    const onCancel = (e: PointerEvent) => finishDrag(e, true);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
    };
  }, [computeDropInfo]);

  const startDrag = (e: React.PointerEvent<HTMLDivElement>, partyId: string, from: "left" | "right", visualHeight: number) => {
    if (dragRef.current || !e.isPrimary || e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    const nextDrag = {
      partyId, from, pointerId: e.pointerId,
      x: e.clientX, y: e.clientY,
      offsetX: e.clientX - rect.left,
      offsetY: Math.min(visualHeight, Math.max(0, e.clientY - rect.top - (rect.height - visualHeight) / 2)),
      width: rect.width,
      height: visualHeight,
    };
    dragRef.current = nextDrag;
    dropTargetRef.current = null;
    insertIndexRef.current = null;
    setDrag(nextDrag);
    setDropTarget(null);
    setInsertIndex(null);
  };

  const leftParties = leftBlocIds.map(id => parties.find(p => p.id === id)).filter(p => p && (seatsMap.get(p.id) ?? 0) > 0) as Party[];
  const rightParties = rightBlocIds.map(id => parties.find(p => p.id === id)).filter(p => p && (seatsMap.get(p.id) ?? 0) > 0) as Party[];

  const leftBlocPct = leftParties.reduce((s, p) => s + p.percentage, 0);
  const leftBlocSeats = leftParties.reduce((s, p) => s + (seatsMap.get(p.id) ?? 0), 0);
  const leftHasMajority = leftBlocSeats >= MAJORITY;
  const rightBlocSeats = rightParties.reduce((s, p) => s + (seatsMap.get(p.id) ?? 0), 0);
  const rightHasMajority = rightBlocSeats >= MAJORITY;

  const { score, label, minorPenaltyPct, overPenaltyPct, vetoPairs, basePairs } = computeCoalitionScore(
    leftParties.map(p => p.id),
    compatibilityRatings,
    leftBlocPct,
    leftBlocSeats,
    parties,
  );

  const scoreColor =
    score >= 4.5 ? "#4ade80" :
    score >= 3.5 ? "#86efac" :
    score >= 2.5 ? "#fbbf24" :
    score >= 1.5 ? "#f87171" :
    "#ef4444";

  const partyMap = new Map(parties.map(p => [p.id, p]));

  const renderColumn = (side: "left" | "right", colParties: Party[], colRef: React.RefObject<HTMLDivElement | null>) => {
    const total = side === "left" ? leftBlocSeats : rightBlocSeats;
    const pct = colParties.reduce((s, p) => s + p.percentage, 0);
    const hasMaj = side === "left" ? leftHasMajority : rightHasMajority;
    const label2 = colParties.length > 0 ? colParties.map(p => p.abbreviation).join(" + ") : (side === "left" ? "Left Bloc" : "Right Bloc");
    const isTarget = dropTarget === side;

    return (
      <div className="bloc-column" style={{ display: "flex", flexDirection: "column", alignItems: "center", width: COL_WIDTH }}>
        <div style={{ marginBottom: 10, textAlign: "center", minHeight: 76 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", letterSpacing: 0.5, maxWidth: COL_WIDTH - 20, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginBottom: 2 }}>
            {label2}
          </div>
          <div style={{ fontSize: 36, fontWeight: 800, color: hasMaj ? "#f1f5f9" : "#475569", lineHeight: 1.1 }}>
            {pct.toFixed(1).replace(".", ",")}%
          </div>
          <div style={{ fontSize: 12, color: "#64748b", marginTop: 1 }}>{total} Seats</div>
          {hasMaj
            ? <div style={{ fontSize: 11, fontWeight: 700, color: "#4ade80", marginTop: 2 }}>✓ Majority</div>
            : total > 0
              ? <div style={{ fontSize: 11, color: "#f87171", marginTop: 2 }}>{MAJORITY - total} short</div>
              : null}
        </div>

        <div
          ref={colRef}
          style={{
            width: COL_WIDTH,
            height: COL_HEIGHT,
            background: isTarget ? "rgba(99,102,241,0.06)" : "#1e293b",
            border: isTarget ? "2px solid #6366f1" : "2px solid #334155",
            borderRadius: 12,
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            transition: "border-color 0.15s, background 0.15s",
            position: "relative",
            userSelect: "none",
          }}
          className={`bloc-stack${isTarget ? " is-drop-target" : ""}`}
        >
          {colParties.length === 0 && (
            <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: "#334155", fontSize: 12, pointerEvents: "none" }}>
              Drop parties here
            </div>
          )}

          {colParties.map((p, idx) => {
            const isDragging = drag?.partyId === p.id;
            const h = getPartyBlockHeight(p.id);
            const fontSize = Math.max(8, Math.min(h * 0.42, 52));
            const showInsertBefore = insertIndex?.side === side && insertIndex.index === idx;

            return (
              <div key={p.id} style={{ flexShrink: 0 }}>
                <div style={{
                  height: showInsertBefore ? 4 : 0,
                  background: "#6366f1",
                  borderRadius: 2,
                  transition: "height 0.12s",
                  margin: showInsertBefore ? "1px 0" : 0,
                }} />
                <div
                  onPointerDown={e => startDrag(e, p.id, side, h)}
                  className="bloc-party-block"
                  data-party-id={p.id}
                  data-testid={`bloc-party-${p.id}`}
                  title="Drag to move or reorder this party"
                  style={{
                    height: isDragging ? Math.max(4, h * 0.15) : h,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: isDragging ? "grabbing" : "grab",
                    position: "relative",
                    touchAction: "none",
                    flexShrink: 0,
                  }}
                >
                  <div style={{
                    background: p.color,
                    height: isDragging ? Math.max(4, h * 0.15) : h,
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    position: "relative",
                    opacity: isDragging ? 0.25 : 1,
                    transition: isDragging ? "height 0.15s, opacity 0.12s" : "height 0.3s, opacity 0.12s",
                    overflow: "hidden",
                    flexShrink: 0,
                  }}>
                    {!isDragging && (
                      <div style={{ textAlign: "center", pointerEvents: "none" }}>
                        <div style={{ color: p.textColor, fontSize, fontWeight: 900, letterSpacing: -1, lineHeight: 1, whiteSpace: "nowrap" }}>
                          {p.abbreviation}
                        </div>
                      </div>
                    )}
                    <span
                      className="bloc-drag-grip"
                      aria-hidden="true"
                      style={{
                        color: p.textColor,
                        transform: h < 18 ? "translateY(-50%) scale(.65)" : undefined,
                      }}
                    >
                      <i /><i /><i /><i /><i /><i />
                    </span>
                  </div>
                </div>
              </div>
            );
          })}

          {insertIndex?.side === side && insertIndex.index >= colParties.length && (
            <div style={{ height: 4, background: "#6366f1", borderRadius: 2, margin: "1px 0", flexShrink: 0 }} />
          )}
        </div>
      </div>
    );
  };

  const dragParty = drag ? parties.find(p => p.id === drag.partyId) : null;

  return (
    <div className="coalition-blocs" style={{ padding: "20px 16px 0" }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "center", gap: 0, cursor: drag ? "grabbing" : undefined }}>

        {renderColumn("left", leftParties, leftColRef)}

        {/* Centre divider */}
        <div className="bloc-centre" style={{ display: "flex", flexDirection: "column", alignItems: "center", alignSelf: "stretch", paddingTop: 86 }}>
          <div style={{ flex: 1, borderLeft: "2px dashed #334155" }} />
          <div style={{ fontSize: 10, color: "#475569", textAlign: "center", padding: "8px 10px", whiteSpace: "nowrap" }}>
            <span style={{ display: "block", fontWeight: 700, color: "#64748b", fontSize: 13 }}>{MAJORITY}</span>
            <span style={{ display: "block" }}>Seats</span>
          </div>
          <div style={{ flex: 1, borderLeft: "2px dashed #334155" }} />
        </div>

        {renderColumn("right", rightParties, rightColRef)}

        {/* Coalition Score Panel */}
        <div className="score-panel" style={{ marginLeft: 28, marginTop: 86, width: 190, flexShrink: 0, display: "flex", flexDirection: "column", gap: 8 }}>
          {onOpenCabinet && (
            <button
              onClick={onOpenCabinet}
              style={{
                width: "100%", padding: "9px 0", border: "none", borderRadius: 8,
                background: "#1e293b", color: "#94a3b8", fontSize: 12, fontWeight: 700,
                cursor: "pointer", letterSpacing: 0.3, transition: "background 0.15s, color 0.15s",
              }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = "#334155"; (e.currentTarget as HTMLElement).style.color = "#f1f5f9"; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = "#1e293b"; (e.currentTarget as HTMLElement).style.color = "#94a3b8"; }}
            >
              Build cabinet
            </button>
          )}
          <div className="score-card" style={{
            background: "#1e293b",
            border: "1px solid #334155",
            borderRadius: 12,
            padding: "16px 14px",
            flex: 1,
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          }}>
            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1.2, color: "#475569", textTransform: "uppercase", marginBottom: 12 }}>
              Coalition Score
            </div>

            {/* Big score */}
            <div style={{ textAlign: "center", marginBottom: 10 }}>
              <div style={{ fontSize: 52, fontWeight: 900, lineHeight: 1, color: scoreColor, letterSpacing: -2 }}>
                {score.toFixed(1).replace(".", ",")}
              </div>
              <div style={{ fontSize: 11, fontWeight: 700, color: scoreColor, marginTop: 4, lineHeight: 1.3 }}>
                {label}
              </div>
            </div>

            <div style={{ borderTop: "1px solid #334155", paddingTop: 10, flex: 1, overflowY: "auto" }}>
              {leftParties.length < 2 ? (
                <div style={{ fontSize: 11, color: "#475569", textAlign: "center", marginTop: 8 }}>
                  Add at least 2 parties to the left bloc to calculate compatibility.
                </div>
              ) : (
                <>
                  <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: 1, color: "#475569", textTransform: "uppercase", marginBottom: 6 }}>
                    Pair Compatibility
                  </div>
                  {basePairs.map(({ a, b, avg, hasVeto }) => {
                    const pa = partyMap.get(a);
                    const pb = partyMap.get(b);
                    if (!pa || !pb) return null;
                    const pairColor = avg >= 4 ? "#4ade80" : avg >= 3 ? "#fbbf24" : "#f87171";
                    return (
                      <div key={`${a}-${b}`} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 5 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 3, minWidth: 0 }}>
                          <div style={{ width: 6, height: 6, borderRadius: 1, background: pa.color, flexShrink: 0 }} />
                          <span style={{ fontSize: 10, color: "#94a3b8", fontWeight: 600 }}>{pa.abbreviation}</span>
                          <span style={{ fontSize: 9, color: "#475569" }}>↔</span>
                          <div style={{ width: 6, height: 6, borderRadius: 1, background: pb.color, flexShrink: 0 }} />
                          <span style={{ fontSize: 10, color: "#94a3b8", fontWeight: 600 }}>{pb.abbreviation}</span>
                          {hasVeto && <span style={{ fontSize: 8, color: "#ef7771", fontWeight: 800, letterSpacing: ".06em" }} title="Veto — ×0.5 penalty">VETO</span>}
                        </div>
                        <span style={{ fontSize: 11, fontWeight: 700, color: pairColor, flexShrink: 0, marginLeft: 4 }}>
                          {avg.toFixed(1).replace(".", ",")}
                        </span>
                      </div>
                    );
                  })}

                  {(minorPenaltyPct > 0 || overPenaltyPct > 0 || vetoPairs > 0) && (
                    <div style={{ marginTop: 8, paddingTop: 8, borderTop: "1px solid #1e293b" }}>
                      <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: 1, color: "#475569", textTransform: "uppercase", marginBottom: 5 }}>
                        Modifiers
                      </div>
                      {minorPenaltyPct > 0 && (
                        <div style={{ fontSize: 10, color: "#f87171", marginBottom: 3 }}>
                          −{(0.15 + 0.012 * minorPenaltyPct * minorPenaltyPct).toFixed(2).replace(".", ",")} {minorPenaltyPct === 1
                            ? "Ohanyan PTSD"
                            : `minority (${minorPenaltyPct} seat${minorPenaltyPct !== 1 ? "s" : ""} below majority)`}
                        </div>
                      )}
                      {overPenaltyPct > 0 && (
                        <div style={{ fontSize: 10, color: "#fb923c", marginBottom: 3 }}>
                          −{(0.02 * overPenaltyPct * overPenaltyPct).toFixed(2).replace(".", ",")} oversized ({overPenaltyPct.toFixed(1).replace(".", ",")}% above 60%)
                        </div>
                      )}
                      {vetoPairs > 0 && (
                        <div style={{ fontSize: 10, color: "#f87171", marginBottom: 3 }}>
                          ×0,5 per veto pair ({vetoPairs} pair{vetoPairs > 1 ? "s" : ""})
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Floating ghost */}
      {drag && dragParty && (
        <div
          style={{
            position: "fixed",
            left: drag.x - drag.offsetX,
            top: drag.y - drag.offsetY,
            width: drag.width,
            height: drag.height,
            background: dragParty.color,
            borderRadius: 8,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            pointerEvents: "none",
            zIndex: 9999,
            boxShadow: "0 20px 48px rgba(0,0,0,0.55), 0 8px 16px rgba(0,0,0,0.35)",
            transform: "scale(1.06) rotate(-1deg)",
            opacity: 0.95,
          }}
        >
          <div style={{ color: dragParty.textColor, fontSize: Math.min(drag.height * 0.38, 48), fontWeight: 900, letterSpacing: -1, lineHeight: 1, pointerEvents: "none" }}>
            {dragParty.abbreviation}
          </div>
        </div>
      )}
    </div>
  );
}
