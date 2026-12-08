import { useState } from "react";
import { Party, Settings, allocateSeats } from "../types";

interface CoalitionViewProps {
  settings: Settings;
}

function getCoalitionKey(leftParties: Party[], rightParties: Party[]): string {
  const leftIds = [...leftParties].map(p => p.id).sort().join(",");
  const rightIds = [...rightParties].map(p => p.id).sort().join(",");
  return `${leftIds}|${rightIds}`;
}

const COLUMN_HEIGHT = 700;

// ── drag state shared across the tree ───────────────────────────────────────
interface DragState {
  party: Party;
  from: "left" | "right";
}

function calcFontSize(px: number) {
  const size = Math.min(px * 0.48, 160);
  return `${Math.max(size, 11)}px`;
}

// ── single party block ───────────────────────────────────────────────────────
function PartyBlock({
  party,
  seats,
  totalSeats,
  faded,
  onDragStart,
}: {
  party: Party;
  seats: number;
  totalSeats: number;
  faded: boolean;
  onDragStart: (e: React.DragEvent) => void;
}) {
  const share = totalSeats > 0 ? Math.max(seats / totalSeats, 0.01) : 0.01;
  const px = share * COLUMN_HEIGHT;

  return (
    <div
      draggable
      onDragStart={onDragStart}
      className="relative flex items-center justify-center cursor-grab active:cursor-grabbing select-none w-full shrink-0"
      style={{
        backgroundColor: party.color,
        height: `${px}px`,
        opacity: faded ? 0.25 : 1,
        transition: "opacity 0.12s",
      }}
      title={`${party.name} — ${seats} seats`}
    >
      <span
        className="font-black tracking-tight leading-none select-none"
        style={{ color: party.textColor, fontSize: calcFontSize(px) }}
      >
        {party.abbreviation}
      </span>
    </div>
  );
}

// ── thin drop-zone strip rendered BETWEEN blocks for reordering ──────────────
function DropZone({
  active,
  onDragOver,
  onDragLeave,
  onDrop,
}: {
  active: boolean;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: () => void;
  onDrop: (e: React.DragEvent) => void;
}) {
  return (
    <div
      onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); onDragOver(e); }}
      onDragLeave={onDragLeave}
      onDrop={(e) => { e.preventDefault(); e.stopPropagation(); onDrop(e); }}
      style={{
        height: active ? "8px" : "8px",
        background: active ? "rgba(59,130,246,0.75)" : "transparent",
        marginTop: active ? "0" : "-8px",
        transition: "background 0.1s",
        flexShrink: 0,
        position: "relative",
        zIndex: 10,
      }}
    />
  );
}

// ── one column ───────────────────────────────────────────────────────────────
function BlocColumn({
  side,
  parties,
  setParties,
  drag,
  setDrag,
  majority,
  totalSeats,
  seatsMap,
}: {
  side: "left" | "right";
  parties: Party[];
  setParties: (p: Party[]) => void;
  drag: DragState | null;
  setDrag: (d: DragState | null) => void;
  majority: number;
  totalSeats: number;
  seatsMap: Map<string, number>;
}) {
  // which drop-zone index is currently hovered (-1 = none, 0 = before first, n = after index n-1)
  const [hoverZone, setHoverZone] = useState<number>(-1);
  // whether the whole column (empty-drop area) is highlighted
  const [colOver, setColOver] = useState(false);

  const totalBlocSeats = parties.reduce((s, p) => s + (seatsMap.get(p.id) ?? 0), 0);
  const pct = parties.reduce((s, p) => s + p.percentage, 0);
  const hasMajority = totalBlocSeats >= majority;
  const label = parties.length > 0 ? parties.map(p => p.abbreviation).join(" + ") : (side === "left" ? "Left bloc" : "Right bloc");

  // Insert dragged party into this column at `insertIdx`
  const insertAt = (insertIdx: number) => {
    if (!drag) return;
    const otherSide = side === "left" ? "right" : "left";

    // If coming from the other column: cross-column move, append
    if (drag.from !== side) {
      setParties([...parties, drag.party]);
      return;
    }

    // Same-column reorder
    const without = parties.filter(p => p.id !== drag.party.id);
    const target = Math.min(insertIdx, without.length);
    const reordered = [...without.slice(0, target), drag.party, ...without.slice(target)];
    setParties(reordered);
    void otherSide; // suppress lint
  };

  const handleColumnDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setColOver(false);
    setHoverZone(-1);
    if (!drag) return;
    if (drag.from !== side) {
      // Cross-column drop on empty area → append
      setParties([...parties, drag.party]);
    }
    setDrag(null);
  };

  const handleZoneDrop = (insertIdx: number) => {
    insertAt(insertIdx);
    setHoverZone(-1);
    setDrag(null);
  };

  const reversedParties = [...parties].reverse(); // display top = largest below threshold, SVT style

  return (
    <div className="flex flex-col items-center" style={{ width: "300px" }}>
      {/* Header */}
      <div className="text-center mb-3 w-full">
        <div className="font-black text-gray-900 text-lg leading-tight mb-0.5">{label}</div>
        <div
          className="font-black leading-none tracking-tight"
          style={{ fontSize: "3.4rem", color: hasMajority ? "#111" : "#aaa" }}
        >
          {pct.toFixed(1).replace(".", ",")}%
        </div>
        <div className="text-sm text-gray-500 mt-0.5">{totalBlocSeats} Seats</div>
        {hasMajority
          ? <div className="text-xs font-bold text-green-700 mt-1">✓ Majority</div>
          : totalBlocSeats > 0
            ? <div className="text-xs text-red-400 mt-1">{majority - totalBlocSeats} short</div>
            : null}
      </div>

      {/* Block stack with drop-zones */}
      <div
        className="w-full flex flex-col"
        onDragOver={(e) => { e.preventDefault(); setColOver(true); }}
        onDragLeave={() => setColOver(false)}
        onDrop={handleColumnDrop}
        style={{
          outline: colOver && drag && drag.from !== side && parties.length === 0
            ? "3px solid rgba(59,130,246,0.5)"
            : "3px solid transparent",
          outlineOffset: "2px",
          minHeight: "48px",
        }}
      >
        {parties.length === 0 ? (
          <div
            className="flex items-center justify-center text-gray-400 text-sm border-2 border-dashed border-gray-300"
            style={{ height: "64px" }}
          >
            Drop here
          </div>
        ) : (
          <>
            {/* Drop zone before first block (index 0) */}
            <DropZone
              active={hoverZone === 0}
              onDragOver={() => setHoverZone(0)}
              onDragLeave={() => setHoverZone(-1)}
              onDrop={() => handleZoneDrop(0)}
            />
            {reversedParties.map((party, i) => {
              // reversedParties[0] is visually topmost; its insertion index in the original array is parties.length - 1 - 0
              const insertAfterThisIdx = reversedParties.length - i; // insertion index AFTER this block
              return (
                <div key={party.id} className="flex flex-col">
                  <PartyBlock
                    party={party}
                    seats={seatsMap.get(party.id) ?? 0}
                    totalSeats={totalSeats}
                    faded={drag?.party.id === party.id && drag.from === side}
                    onDragStart={(e) => {
                      e.stopPropagation();
                      setDrag({ party, from: side });
                      e.dataTransfer.effectAllowed = "move";
                    }}
                  />
                  <DropZone
                    active={hoverZone === insertAfterThisIdx}
                    onDragOver={() => setHoverZone(insertAfterThisIdx)}
                    onDragLeave={() => setHoverZone(-1)}
                    onDrop={() => handleZoneDrop(insertAfterThisIdx)}
                  />
                </div>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}

// ── main view ────────────────────────────────────────────────────────────────
export default function CoalitionView({ settings }: CoalitionViewProps) {
  const [leftParties, setLeftParties] = useState<Party[]>(settings.leftBlock);
  const [rightParties, setRightParties] = useState<Party[]>(settings.rightBlock);
  const [drag, setDragState] = useState<DragState | null>(null);

  const majority = settings.majorityThreshold;
  const totalSeats = settings.totalSeats;
  const seatsMap = allocateSeats([...leftParties, ...rightParties], totalSeats);

  const coalitionKey = getCoalitionKey(leftParties, rightParties);
  const coalitionMessage = settings.coalitionMessages.find(m => m.coalitionKey === coalitionKey);

  // When a block is dropped on the OTHER column we need to remove it from this one
  const setLeft = (parties: Party[]) => {
    if (drag && drag.from === "right") {
      setRightParties(prev => prev.filter(p => p.id !== drag.party.id));
    }
    setLeftParties(parties);
  };

  const setRight = (parties: Party[]) => {
    if (drag && drag.from === "left") {
      setLeftParties(prev => prev.filter(p => p.id !== drag.party.id));
    }
    setRightParties(parties);
  };

  return (
    <div className="min-h-screen bg-white flex flex-col" onDragEnd={() => setDragState(null)}>
      <div className="text-center pt-10 pb-4 px-4">
        <h1 className="text-xl font-bold text-gray-800">{settings.toolTitle}</h1>
        <p className="text-xs text-gray-400 mt-1">Drag blocks between or within columns</p>
      </div>

      <div className="flex justify-center items-start gap-14 px-4 pb-6">
        <BlocColumn
          side="left"
          parties={leftParties}
          setParties={setLeft}
          drag={drag}
          setDrag={setDragState}
          majority={majority}
          totalSeats={totalSeats}
          seatsMap={seatsMap}
        />

        <div className="flex flex-col items-center self-stretch pt-28">
          <div className="flex-1 border-l-2 border-dashed border-gray-300" />
          <div className="text-xs text-gray-400 text-center py-2 whitespace-nowrap">
            <span className="block font-semibold text-gray-500">{majority}</span>
            <span className="block">Seats</span>
          </div>
          <div className="flex-1 border-l-2 border-dashed border-gray-300" />
        </div>

        <BlocColumn
          side="right"
          parties={rightParties}
          setParties={setRight}
          drag={drag}
          setDrag={setDragState}
          majority={majority}
          totalSeats={totalSeats}
          seatsMap={seatsMap}
        />
      </div>

      <div className="flex justify-center mb-6">
        <button
          className="text-xs text-gray-400 hover:text-gray-600 underline"
          onClick={() => { setLeftParties(settings.leftBlock); setRightParties(settings.rightBlock); }}
        >
          Reset to original layout
        </button>
      </div>

      {coalitionMessage && (
        <div className="max-w-2xl mx-auto px-4 mb-4 w-full">
          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
            <p className="text-gray-700 text-sm leading-relaxed">{coalitionMessage.message}</p>
          </div>
        </div>
      )}

      {settings.analysisText.content && (
        <div className="max-w-2xl mx-auto px-4 pb-10 w-full">
          <div className="bg-gray-50 rounded-lg p-5 border border-gray-200">
            <h2 className="font-bold text-gray-800 text-base">{settings.analysisText.title}</h2>
            <p className="text-xs text-gray-400 mb-3">{settings.analysisText.author}</p>
            <p className="text-gray-700 text-sm leading-relaxed whitespace-pre-wrap">
              {settings.analysisText.content}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
