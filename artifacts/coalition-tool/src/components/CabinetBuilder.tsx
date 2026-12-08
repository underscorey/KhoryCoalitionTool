import { useState, useEffect, useRef, useCallback } from "react";
import { toPng } from "html-to-image";
import { Party } from "../types";
import { Person, CabinetSlot, ALL_PERSONS, VACANT_PERSON_ID, getPersonPartyId, getCabinetDefaults, genSlotId } from "../data/persons";

interface Props {
  presetId: string;
  leftBlocIds: string[];
  parties: Party[];
  resetKey?: number;
  onBack: () => void;
}

interface ContextMenu {
  slotId: string | "speaker" | "pief";
  x: number;
  y: number;
}

const VACANT_PARTY_COLOR = "#050505";
const VACANT_OUTLINE_COLOR = "#64748b";
const VACANT_TEXT_COLOR = "#f8fafc";
const VACANT_PERSON: Person = {
  id: VACANT_PERSON_ID,
  name: "VACANT",
  defaultPartyId: VACANT_PERSON_ID,
};

function Portrait({
  person,
  partyColor,
  size,
}: {
  person: Person | null;
  partyColor: string;
  size: number;
}) {
  if (!person) {
    return (
      <div style={{
        width: size, height: size, border: "2px dashed #334155", borderRadius: 4,
        display: "flex", alignItems: "center", justifyContent: "center",
        color: "#334155", fontSize: 9, background: "#0f172a", flexShrink: 0,
      }}>
        Empty
      </div>
    );
  }
  if (person.id === VACANT_PERSON_ID) {
    return (
      <div style={{
        width: size, height: size, border: `2px solid ${VACANT_OUTLINE_COLOR}`,
        borderRadius: 4, display: "flex", alignItems: "center", justifyContent: "center",
        boxSizing: "border-box", background: VACANT_PARTY_COLOR,
        color: VACANT_TEXT_COLOR, fontSize: Math.max(10, size * 0.14),
        fontWeight: 900, letterSpacing: 1, flexShrink: 0,
      }}>
        VACANT
      </div>
    );
  }
  const initials = person.name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase();
  const nameFontSize = Math.max(6, Math.min(9, size * 0.085));
  return (
    <div style={{ width: size, height: size, border: `3px solid ${partyColor}`, borderRadius: 4, overflow: "hidden", position: "relative", flexShrink: 0, background: partyColor + "22" }}>
      {person.imageUrl
        ? <img src={person.imageUrl} alt={person.name} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top center", display: "block" }} onError={e => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} />
        : <div style={{ width: "100%", height: "100%", background: partyColor, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ color: "#fff", fontSize: size * 0.3, fontWeight: 800 }}>{initials}</span>
          </div>
      }
      <div style={{
        position: "absolute", bottom: 2, right: 2,
        background: "rgba(0,0,0,0.72)", color: "#fff",
        fontSize: nameFontSize, padding: "1px 3px", borderRadius: 2,
        maxWidth: "85%", textAlign: "right", lineHeight: 1.15,
        wordBreak: "break-word",
      }}>
        {person.name}
      </div>
    </div>
  );
}

function SlotCard({
  slot, person, partyColor, dragOverSlot, onDragOver, onDragLeave, onDrop, onDragStart, onContextMenu, onClick, size = 108,
}: {
  slot: CabinetSlot;
  person: Person | null;
  partyColor: string;
  dragOverSlot: string | "speaker" | "pief" | null;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: () => void;
  onDrop: (e: React.DragEvent) => void;
  onDragStart: (e: React.DragEvent) => void;
  onContextMenu: (e: React.MouseEvent) => void;
  onClick: () => void;
  size?: number;
}) {
  const over = dragOverSlot === slot.id;
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`${slot.title}: ${person?.name ?? "empty"}. Tap to assign selected person.`}
      onClick={onClick}
      onKeyDown={e => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick();
        }
      }}
      data-testid={`cabinet-slot-${slot.id}`}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      onContextMenu={onContextMenu}
      style={{
        background: over ? "rgba(99,102,241,0.1)" : "#1e293b",
        border: over ? "1px solid #6366f1" : "1px solid #334155",
        borderRadius: 8, padding: "8px 8px 10px",
        display: "flex", flexDirection: "column", alignItems: "center", gap: 6,
        transition: "border-color 0.12s, background 0.12s",
        width: size + 24,
        boxSizing: "border-box",
        color: "inherit",
        font: "inherit",
        cursor: "pointer",
      }}
    >
      <div style={{ fontSize: 9, color: "#64748b", textAlign: "center", lineHeight: 1.3, fontWeight: 600, minHeight: 22 }}>
        {slot.title}
      </div>
      <div
        draggable={!!person}
        onDragStart={person ? onDragStart : undefined}
        style={{ cursor: person ? "grab" : "default" }}
      >
        <Portrait person={person} partyColor={partyColor} size={size} />
      </div>
      {person && person.id !== VACANT_PERSON_ID && (
        <div style={{ fontSize: 9, color: "#64748b", textAlign: "center", lineHeight: 1.2 }}>{person.name}</div>
      )}
    </div>
  );
}

export default function CabinetBuilder({ presetId, leftBlocIds, parties, resetKey, onBack }: Props) {
  const defaults = getCabinetDefaults(presetId);

  const [slots, setSlots] = useState<CabinetSlot[]>(defaults.slots);
  const [speakerPersonId, setSpeakerPersonId] = useState<string | null>(defaults.speakerPersonId);
  const [piefPersonId, setPiefPersonId] = useState<string | null>(defaults.piefPersonId);

  const [sortMode, setSortMode] = useState<"coalition" | "all">("coalition");
  const [showNonCoalition, setShowNonCoalition] = useState(false);
  const [customPersons, setCustomPersons] = useState<Person[]>([]);
  const [contextMenu, setContextMenu] = useState<ContextMenu | null>(null);

  const [showAddSlot, setShowAddSlot] = useState(false);
  const [addSlotTitle, setAddSlotTitle] = useState("");
  const [addSlotPosition, setAddSlotPosition] = useState<number>(-1);

  const [showRemoveSlot, setShowRemoveSlot] = useState(false);
  const [removeSlotId, setRemoveSlotId] = useState<string>("");

  const [showAddPerson, setShowAddPerson] = useState(false);
  const [newPersonName, setNewPersonName] = useState("");
  const [newPersonParty, setNewPersonParty] = useState(parties[0]?.id ?? "");
  const [newPersonImageUrl, setNewPersonImageUrl] = useState<string>("");

  const [knutClickCount, setKnutClickCount] = useState(0);
  const knutTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleKnutClick = useCallback(() => {
    if (knutTimerRef.current) clearTimeout(knutTimerRef.current);
    setKnutClickCount(c => {
      const next = c + 1;
      if (next >= 5) {
        // Easter egg: everybody becomes Knut
        setSlots(s => s.map(slot => ({ ...slot, personId: "knut_nozadze" })));
        setSpeakerPersonId("knut_nozadze");
        setPiefPersonId("knut_nozadze");
        return 0;
      }
      knutTimerRef.current = setTimeout(() => setKnutClickCount(0), 1500);
      return next;
    });
  }, []);

  const [dragPersonId, setDragPersonId] = useState<string | null>(null);
  const [dragFromSlot, setDragFromSlot] = useState<string | "speaker" | null>(null);
  const [dragOverSlot, setDragOverSlot] = useState<string | "speaker" | "pief" | null>(null);
  const [pickedPersonId, setPickedPersonId] = useState<string | null>(null);
  const [pickedFrom, setPickedFrom] = useState<string | "speaker" | "pief" | null>(null);

  const [exporting, setExporting] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);
  const prevBlocKey = useRef<string | null>(null);
  const prevBlocIds = useRef<string[]>([]);
  const allPersonsRef = useRef<Person[]>([]);

  useEffect(() => {
    const d = getCabinetDefaults(presetId);
    setSlots(d.slots);
    setSpeakerPersonId(d.speakerPersonId);
    setPiefPersonId(d.piefPersonId);
    prevBlocKey.current = null;
    prevBlocIds.current = [];
  }, [presetId]);

  useEffect(() => {
    if (resetKey === undefined || resetKey === 0) return;
    const d = getCabinetDefaults(presetId);
    setSlots(d.slots);
    setSpeakerPersonId(d.speakerPersonId);
    setPiefPersonId(d.piefPersonId);
    prevBlocKey.current = null;
    prevBlocIds.current = [];
  }, [resetKey, presetId]);

  useEffect(() => {
    const key = [...leftBlocIds].sort().join(",");
    if (prevBlocKey.current !== null && prevBlocKey.current !== key) {
      const removedPartyIds = prevBlocIds.current.filter(id => !leftBlocIds.includes(id));
      if (removedPartyIds.length > 0) {
        const persons = allPersonsRef.current;
        const partyOfPerson = (personId: string) => {
          const p = persons.find(x => x.id === personId);
          return p ? getPersonPartyId(p, presetId) : null;
        };
        setSlots(s => s.map(slot => {
          if (!slot.personId) return slot;
          const party = partyOfPerson(slot.personId);
          return party && removedPartyIds.includes(party) ? { ...slot, personId: null } : slot;
        }));
      }
    }
    prevBlocKey.current = key;
    prevBlocIds.current = leftBlocIds;
  }, [leftBlocIds, presetId]);

  const partyMap = new Map(parties.map(p => [p.id, p]));
  const allPersons = [
    ...ALL_PERSONS.filter(person => !person.availableInPresets || person.availableInPresets.includes(presetId)),
    ...customPersons,
  ];
  allPersonsRef.current = allPersons;
  const personMap = new Map([...allPersons, VACANT_PERSON].map(p => [p.id, p]));

  const getPartyColor = useCallback((personId: string | null) => {
    if (personId === VACANT_PERSON_ID) return VACANT_PARTY_COLOR;
    if (!personId) return "#334155";
    const person = personMap.get(personId);
    if (!person) return "#334155";
    return partyMap.get(getPersonPartyId(person, presetId))?.color ?? "#334155";
  }, [personMap, partyMap, presetId]);

  const coalitionPersons = allPersons.filter(p => leftBlocIds.includes(getPersonPartyId(p, presetId)));
  const nonCoalitionPersons = allPersons.filter(p => !leftBlocIds.includes(getPersonPartyId(p, presetId)));

  const rosterPersons = sortMode === "all" ? allPersons : coalitionPersons;

  const byParty = new Map<string, Person[]>();
  for (const p of rosterPersons) {
    const pid = getPersonPartyId(p, presetId);
    if (!byParty.has(pid)) byParty.set(pid, []);
    byParty.get(pid)!.push(p);
  }

  const nonCoalByParty = new Map<string, Person[]>();
  if (sortMode === "coalition") {
    for (const p of nonCoalitionPersons) {
      const pid = getPersonPartyId(p, presetId);
      if (!nonCoalByParty.has(pid)) nonCoalByParty.set(pid, []);
      nonCoalByParty.get(pid)!.push(p);
    }
  }

  const onDragStart = (e: React.DragEvent, personId: string, fromSlot?: string | "speaker") => {
    e.dataTransfer.effectAllowed = "move";
    setDragPersonId(personId);
    setDragFromSlot(fromSlot ?? null);
  };

  const onDrop = (e: React.DragEvent, target: string | "speaker" | "pief") => {
    e.preventDefault();
    if (!dragPersonId) return;
    if (target === "speaker") setSpeakerPersonId(dragPersonId);
    else if (target === "pief") setPiefPersonId(dragPersonId);
    else setSlots(s => s.map(slot => slot.id === target ? { ...slot, personId: dragPersonId } : slot));

    if (dragFromSlot && dragFromSlot !== target) {
      if (dragFromSlot === "speaker") setSpeakerPersonId(null);
      else if (dragFromSlot === "pief") setPiefPersonId(null);
      else {
        const others = slots.filter(s => s.personId === dragPersonId && s.id !== dragFromSlot);
        if (others.length > 0) setSlots(s => s.filter(slot => slot.id !== dragFromSlot));
        else setSlots(s => s.map(slot => slot.id === dragFromSlot ? { ...slot, personId: null } : slot));
      }
    }
    setDragPersonId(null);
    setDragFromSlot(null);
    setDragOverSlot(null);
  };

  const onDropRoster = (e: React.DragEvent) => {
    e.preventDefault();
    if (!dragFromSlot || !dragPersonId) return;
    if (dragFromSlot === "speaker") setSpeakerPersonId(null);
    else setSlots(s => s.map(slot => slot.id === dragFromSlot ? { ...slot, personId: null } : slot));
    setDragPersonId(null);
    setDragFromSlot(null);
  };

  const pickPerson = (personId: string, from: string | "speaker" | "pief" | null = null) => {
    setPickedPersonId(personId);
    setPickedFrom(from);
  };

  const assignPicked = (target: string | "speaker" | "pief") => {
    if (!pickedPersonId) return;
    if (target === "speaker") setSpeakerPersonId(pickedPersonId);
    else if (target === "pief") setPiefPersonId(pickedPersonId);
    else setSlots(current => current.map(slot => slot.id === target ? { ...slot, personId: pickedPersonId } : slot));
    if (pickedFrom && pickedFrom !== target) {
      if (pickedFrom === "speaker") setSpeakerPersonId(null);
      else if (pickedFrom === "pief") setPiefPersonId(null);
      else setSlots(current => current.map(slot => slot.id === pickedFrom ? { ...slot, personId: null } : slot));
    }
    setPickedPersonId(null);
    setPickedFrom(null);
  };

  const onContextMenu = (e: React.MouseEvent, slotId: string | "speaker" | "pief") => {
    e.preventDefault();
    setContextMenu({ slotId, x: e.clientX, y: e.clientY });
  };

  const clearSlot = (slotId: string | "speaker" | "pief") => {
    if (slotId === "speaker") setSpeakerPersonId(null);
    else if (slotId === "pief") setPiefPersonId(null);
    else setSlots(s => s.map(slot => slot.id === slotId ? { ...slot, personId: null } : slot));
    setContextMenu(null);
  };

  const removeSlot = (slotId: string) => {
    setSlots(s => s.filter(slot => slot.id !== slotId));
    setContextMenu(null);
  };

  const addSlot = () => {
    if (!addSlotTitle.trim()) return;
    const newSlot: CabinetSlot = { id: genSlotId(), title: addSlotTitle.trim(), personId: null };
    setSlots(s => {
      const pos = addSlotPosition <= 0 || addSlotPosition > s.length ? s.length : addSlotPosition;
      const next = [...s];
      next.splice(pos, 0, newSlot);
      return next;
    });
    setAddSlotTitle("");
    setAddSlotPosition(-1);
    setShowAddSlot(false);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setNewPersonImageUrl((ev.target?.result as string) ?? "");
    reader.readAsDataURL(file);
  };

  const addPerson = () => {
    if (!newPersonName.trim()) return;
    setCustomPersons(prev => [...prev, {
      id: `custom_${Date.now()}`,
      name: newPersonName.trim(),
      defaultPartyId: newPersonParty,
      imageUrl: newPersonImageUrl || undefined,
    }]);
    setNewPersonName("");
    setNewPersonImageUrl("");
    setShowAddPerson(false);
  };

  const exportCabinet = async () => {
    if (!exportRef.current || exporting) return;
    setExporting(true);
    try {
      const dataUrl = await toPng(exportRef.current, { pixelRatio: 2, backgroundColor: "#0f172a" });
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `cabinet_${presetId}.png`;
      a.click();
    } catch (err) {
      console.error("Export failed:", err);
    } finally {
      setExporting(false);
    }
  };

  const closeMenu = useCallback(() => setContextMenu(null), []);

  const isFirst = (s: CabinetSlot) => s.title.toLowerCase().startsWith("first minister");
  const isSecond = (s: CabinetSlot) => s.title.toLowerCase().startsWith("second minister");

  const firstSlots = slots.filter(isFirst);
  const secondSlots = slots.filter(isSecond);
  const otherSlots = slots.filter(s => !isFirst(s) && !isSecond(s));


  function renderRosterGroup(partyId: string, persons: Person[]) {
    const party = partyMap.get(partyId);
    return (
      <div key={partyId} style={{ marginBottom: 6 }}>
        <div style={{ padding: "3px 12px 2px", display: "flex", alignItems: "center", gap: 5 }}>
          <div style={{ width: 7, height: 7, borderRadius: 2, background: party?.color ?? "#555", flexShrink: 0 }} />
          <span style={{ fontSize: 8, fontWeight: 700, color: "#475569", textTransform: "uppercase", letterSpacing: 1 }}>{party?.abbreviation ?? partyId}</span>
        </div>
        {persons.map(person => (
          <div
            key={person.id}
            draggable
            onDragStart={e => onDragStart(e, person.id)}
            onClick={() => { pickPerson(person.id); if (person.id === "knut_nozadze") handleKnutClick(); }}
            title={person.name}
            role="button"
            tabIndex={0}
            aria-pressed={pickedPersonId === person.id}
            onKeyDown={e => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                pickPerson(person.id);
                if (person.id === "knut_nozadze") handleKnutClick();
              }
            }}
            style={{ padding: "5px 8px 5px 10px", cursor: "pointer", display: "flex", alignItems: "center", gap: 7, userSelect: "none", minHeight: 48, background: pickedPersonId === person.id ? "#29352d" : "transparent", borderLeft: pickedPersonId === person.id ? "3px solid #d7e85a" : "3px solid transparent" }}
          >
            <div style={{ width: 38, height: 38, flexShrink: 0, border: `2px solid ${party?.color ?? "#334155"}`, borderRadius: 3, overflow: "hidden", background: (party?.color ?? "#334155") + "22", position: "relative" }}>
              {person.imageUrl
                ? <img src={person.imageUrl} alt={person.name} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top center" }} onError={e => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} />
                : <div style={{ width: "100%", height: "100%", background: party?.color ?? "#334155", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <span style={{ color: "#fff", fontSize: 11, fontWeight: 800 }}>{person.name.split(" ").map(n => n[0]).join("").slice(0, 2)}</span>
                  </div>
              }
            </div>
            <span style={{ fontSize: 10, color: "#94a3b8", lineHeight: 1.25, wordBreak: "break-word" }}>{person.name}</span>
          </div>
        ))}
      </div>
    );
  }

  function renderSlotCard(slot: CabinetSlot, size = 108) {
    const person = slot.personId ? (personMap.get(slot.personId) ?? null) : null;
    const pColor = getPartyColor(slot.personId);
    return (
      <div key={slot.id} className="cabinet-slot-wrap" style={{ width: size + 24, display: "flex", flexDirection: "column", alignItems: "stretch", gap: 4 }}>
        <SlotCard
          slot={slot}
          person={person}
          partyColor={pColor}
          size={size}
          dragOverSlot={dragOverSlot}
          onDragOver={e => { e.preventDefault(); setDragOverSlot(slot.id); }}
          onDragLeave={() => setDragOverSlot(d => d === slot.id ? null : d)}
          onDrop={e => onDrop(e, slot.id)}
          onDragStart={person ? e => onDragStart(e, person.id, slot.id) : () => {}}
          onContextMenu={e => onContextMenu(e, slot.id)}
          onClick={() => pickedPersonId ? assignPicked(slot.id) : person && pickPerson(person.id, slot.id)}
        />
        {person && (
          <button type="button" className="phone-clear-control" onClick={() => clearSlot(slot.id)} aria-label={`Clear ${slot.title} assignment`}>
            Clear position
          </button>
        )}
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", overflow: "hidden", background: "#0f172a" }} onClick={closeMenu}>
      {/* Header */}
      <div style={{ padding: "10px 20px", borderBottom: "1px solid #1e293b", display: "flex", alignItems: "center", gap: 12, flexShrink: 0, background: "#0a0f1e" }}>
        <button onClick={onBack} style={{ background: "#1e293b", border: "none", color: "#94a3b8", padding: "5px 14px", borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: 600 }}>
          ← Back
        </button>
        <div style={{ fontSize: 15, fontWeight: 800, color: "#f1f5f9", letterSpacing: -0.3 }}>Cabinet Builder</div>
        <div style={{ flex: 1 }} />
        <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
          <span style={{ fontSize: 10, color: "#475569" }}>Roster:</span>
          <button
            onClick={() => setSortMode(m => m === "coalition" ? "all" : "coalition")}
            style={{ fontSize: 10, fontWeight: 700, padding: "4px 10px", borderRadius: 5, cursor: "pointer", border: "none", background: sortMode === "coalition" ? "#6366f1" : "#1e293b", color: sortMode === "coalition" ? "#fff" : "#64748b" }}
          >
            {sortMode === "coalition" ? "Coalition parties" : "All parties"}
          </button>
        </div>
      </div>

      <div className="cabinet-layout" style={{ display: "flex", flex: 1, overflow: "hidden" }}>

        {/* ── Left: Roster ── */}
        <div
          className="cabinet-roster"
          style={{ width: 185, flexShrink: 0, borderRight: "1px solid #1e293b", overflowY: "auto", background: "#080d1a", padding: "8px 0", display: "flex", flexDirection: "column" }}
          onDragOver={e => e.preventDefault()}
          onDrop={onDropRoster}
        >
          <div style={{ padding: "4px 12px 6px", fontSize: 9, fontWeight: 700, color: pickedPersonId ? "#d7e85a" : "#718187", textTransform: "uppercase", letterSpacing: 1 }}>
            {pickedPersonId ? "Person selected · tap a position" : "Roster · select a person"}
          </div>

          <div style={{ flex: 1 }}>
            {[...byParty.entries()].map(([pid, persons]) => renderRosterGroup(pid, persons))}
            {rosterPersons.length === 0 && (
              <div style={{ padding: "16px 12px", fontSize: 10, color: "#334155", textAlign: "center" }}>
                {sortMode === "coalition" ? "No parties in the left bloc." : "No people found."}
              </div>
            )}
            <div
              draggable
              onDragStart={e => onDragStart(e, VACANT_PERSON_ID)}
              onClick={() => pickPerson(VACANT_PERSON_ID)}
              onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pickPerson(VACANT_PERSON_ID); } }}
              role="button"
              tabIndex={0}
              aria-pressed={pickedPersonId === VACANT_PERSON_ID}
              title="Drag VACANT onto a cabinet position"
              style={{
                margin: "8px 10px 4px",
                padding: "7px",
                cursor: "grab",
                display: "flex",
                alignItems: "center",
                gap: 8,
                userSelect: "none",
                border: `1px solid ${VACANT_OUTLINE_COLOR}`,
                borderRadius: 6,
                background: VACANT_PARTY_COLOR,
              }}
            >
              <div style={{
                width: 38,
                height: 38,
                flexShrink: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: `2px solid ${VACANT_OUTLINE_COLOR}`,
                borderRadius: 3,
                background: VACANT_PARTY_COLOR,
                color: VACANT_TEXT_COLOR,
                fontSize: 6,
                fontWeight: 900,
                letterSpacing: 0.3,
              }}>
                VACANT
              </div>
              <span style={{ fontSize: 10, color: VACANT_TEXT_COLOR, fontWeight: 800 }}>VACANT</span>
            </div>
          </div>

          {/* Non-coalition toggle (only in coalition mode) */}
          {sortMode === "coalition" && nonCoalitionPersons.length > 0 && (
            <div style={{ borderTop: "1px solid #1e293b", marginTop: 4 }}>
              <button
                onClick={() => setShowNonCoalition(v => !v)}
                style={{ width: "100%", padding: "7px 12px", background: "none", border: "none", color: "#475569", fontSize: 10, fontWeight: 700, cursor: "pointer", textAlign: "left", display: "flex", alignItems: "center", justifyContent: "space-between" }}
              >
                <span>Other parties</span>
                <span style={{ fontSize: 10 }}>{showNonCoalition ? "▲" : "▼"}</span>
              </button>
              {showNonCoalition && (
                <div>
                  {[...nonCoalByParty.entries()].map(([pid, persons]) => renderRosterGroup(pid, persons))}
                </div>
              )}
            </div>
          )}

          {/* Add custom person */}
          <div style={{ padding: "8px 10px", borderTop: "1px solid #111827", marginTop: 4 }}>
            {!showAddPerson
              ? <button onClick={() => setShowAddPerson(true)} style={{ width: "100%", fontSize: 10, background: "#1e293b", color: "#475569", border: "none", borderRadius: 4, padding: "5px 0", cursor: "pointer" }}>+ Add person</button>
              : (
                <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                  <input value={newPersonName} onChange={e => setNewPersonName(e.target.value)} placeholder="Name" autoFocus
                    style={{ fontSize: 11, background: "#111128", color: "#e0e0e0", border: "1px solid #2a2a45", borderRadius: 4, padding: "4px 6px", outline: "none" }} />
                  <select value={newPersonParty} onChange={e => setNewPersonParty(e.target.value)}
                    style={{ fontSize: 10, background: "#111128", color: "#e0e0e0", border: "1px solid #2a2a45", borderRadius: 4, padding: "3px 5px" }}>
                    {parties.map(p => <option key={p.id} value={p.id}>{p.abbreviation}</option>)}
                  </select>
                  <div>
                    <div style={{ fontSize: 9, color: "#475569", marginBottom: 3 }}>Photo (optional)</div>
                    <input type="file" accept="image/*" onChange={handleImageUpload}
                      style={{ fontSize: 10, color: "#94a3b8", width: "100%" }} />
                    {newPersonImageUrl && (
                      <img src={newPersonImageUrl} alt="preview" style={{ width: 40, height: 40, objectFit: "cover", borderRadius: 3, marginTop: 4, border: "1px solid #334155" }} />
                    )}
                  </div>
                  <div style={{ display: "flex", gap: 4 }}>
                    <button onClick={addPerson} style={{ flex: 1, fontSize: 10, background: "#1b5e20", color: "#fff", border: "none", borderRadius: 4, padding: "4px 0", cursor: "pointer" }}>Add</button>
                    <button onClick={() => { setShowAddPerson(false); setNewPersonName(""); setNewPersonImageUrl(""); }} style={{ flex: 1, fontSize: 10, background: "#1e293b", color: "#94a3b8", border: "none", borderRadius: 4, padding: "4px 0", cursor: "pointer" }}>Cancel</button>
                  </div>
                </div>
              )
            }
          </div>
        </div>

        {/* ── Centre + Right export wrapper ── */}
        <div className="cabinet-main" style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>

          {/* Bottom toolbar */}
          <div style={{ padding: "8px 14px", borderBottom: "1px solid #1e293b", display: "flex", gap: 8, flexShrink: 0, flexWrap: "wrap", alignItems: "center", background: "#0a0f1e" }}>
            {/* Add position */}
            {!showAddSlot && !showRemoveSlot && (
              <>
                <button onClick={() => { setAddSlotPosition(slots.length); setShowAddSlot(true); }}
                  style={{ fontSize: 11, background: "transparent", color: "#64748b", border: "1px dashed #334155", borderRadius: 6, padding: "5px 12px", cursor: "pointer" }}>
                  + Add position
                </button>
                <button onClick={() => { setRemoveSlotId(slots[slots.length - 1]?.id ?? ""); setShowRemoveSlot(true); }}
                  style={{ fontSize: 11, background: "transparent", color: "#64748b", border: "1px dashed #334155", borderRadius: 6, padding: "5px 12px", cursor: "pointer" }}>
                  − Remove position
                </button>
                <button onClick={exportCabinet} disabled={exporting}
                  style={{ fontSize: 11, background: exporting ? "#1e293b" : "#1e3a5f", color: exporting ? "#334155" : "#60a5fa", border: "1px solid #1e3a5f", borderRadius: 6, padding: "5px 12px", cursor: exporting ? "wait" : "pointer" }}>
                  {exporting ? "Exporting…" : "Export as PNG"}
                </button>
              </>
            )}

            {/* Add slot form */}
            {showAddSlot && (
              <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                <input value={addSlotTitle} onChange={e => setAddSlotTitle(e.target.value)} placeholder="Position title…" autoFocus
                  onKeyDown={e => e.key === "Enter" && addSlot()}
                  style={{ fontSize: 12, background: "#1e293b", color: "#e0e0e0", border: "1px solid #334155", borderRadius: 6, padding: "5px 9px", outline: "none", width: 210 }} />
                <select value={addSlotPosition} onChange={e => setAddSlotPosition(Number(e.target.value))}
                  style={{ fontSize: 11, background: "#1e293b", color: "#e0e0e0", border: "1px solid #334155", borderRadius: 5, padding: "5px 6px" }}>
                  <option value={0}>At beginning</option>
                  {slots.map((s, i) => <option key={s.id} value={i + 1}>After: {s.title.length > 32 ? s.title.slice(0, 32) + "…" : s.title}</option>)}
                </select>
                <button onClick={addSlot} style={{ fontSize: 11, background: "#1b5e20", color: "#fff", border: "none", borderRadius: 6, padding: "5px 12px", cursor: "pointer" }}>Add</button>
                <button onClick={() => { setShowAddSlot(false); setAddSlotTitle(""); }} style={{ fontSize: 11, background: "#1e293b", color: "#94a3b8", border: "none", borderRadius: 6, padding: "5px 10px", cursor: "pointer" }}>Cancel</button>
              </div>
            )}

            {/* Remove slot form */}
            {showRemoveSlot && (
              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <select value={removeSlotId} onChange={e => setRemoveSlotId(e.target.value)}
                  style={{ fontSize: 11, background: "#1e293b", color: "#e0e0e0", border: "1px solid #334155", borderRadius: 5, padding: "5px 6px", minWidth: 220 }}>
                  {slots.map((s, i) => <option key={s.id} value={s.id}>{i + 1}. {s.title}</option>)}
                </select>
                <button onClick={() => { if (removeSlotId) removeSlot(removeSlotId); setShowRemoveSlot(false); }}
                  style={{ fontSize: 11, background: "#7f1d1d", color: "#fca5a5", border: "none", borderRadius: 6, padding: "5px 12px", cursor: "pointer" }}>Remove</button>
                <button onClick={() => setShowRemoveSlot(false)} style={{ fontSize: 11, background: "#1e293b", color: "#94a3b8", border: "none", borderRadius: 6, padding: "5px 10px", cursor: "pointer" }}>Cancel</button>
              </div>
            )}
          </div>

          {/* Exportable area */}
          <div ref={exportRef} className="cabinet-export" style={{ flex: 1, display: "flex", overflow: "hidden", background: "#0f172a" }}>

            {/* Cabinet grid */}
            <div className="cabinet-grid" style={{ flex: 1, overflowY: "auto", padding: "18px 16px" }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: "#334155", textTransform: "uppercase", letterSpacing: 1.2, marginBottom: 14, textAlign: "center" }}>Cabinet</div>

              {/* First Minister + Second Minister on the same row */}
              {(firstSlots.length > 0 || secondSlots.length > 0) && (
                <div style={{ display: "flex", justifyContent: "center", gap: 10, marginBottom: 10 }}>
                  {firstSlots.map(s => renderSlotCard(s, 120))}
                  {secondSlots.map(s => renderSlotCard(s, 108))}
                </div>
              )}

              {/* All other positions - centred grid */}
              {otherSlots.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 10 }}>
                  {otherSlots.map(s => renderSlotCard(s, 108))}
                </div>
              )}

            </div>

            {/* ── Right: Constitutional offices ── */}
            <div className="cabinet-offices" style={{ width: 162, flexShrink: 0, borderLeft: "1px solid #1e293b", overflowY: "auto", background: "#080d1a", padding: "14px 10px", display: "flex", flexDirection: "column" }}>
              <div style={{ marginBottom: 4 }}>
                <div style={{ fontSize: 8, fontWeight: 800, color: "#475569", textTransform: "uppercase", letterSpacing: 1.2, textAlign: "center", marginBottom: 8 }}>
                  Pief of Khory
                </div>
                <div
                  onDragOver={e => { e.preventDefault(); setDragOverSlot("pief"); }}
                  onDragLeave={() => setDragOverSlot(d => d === "pief" ? null : d)}
                  onDrop={e => onDrop(e, "pief")}
                  onContextMenu={e => onContextMenu(e, "pief")}
                  onClick={() => pickedPersonId ? assignPicked("pief") : piefPersonId && pickPerson(piefPersonId, "pief")}
                  onKeyDown={e => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      if (pickedPersonId) assignPicked("pief");
                      else if (piefPersonId) pickPerson(piefPersonId, "pief");
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label="Pief of Khory assignment"
                  style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 5, border: dragOverSlot === "pief" ? "1px solid #6366f1" : "1px solid transparent", borderRadius: 6, padding: 2, transition: "border-color 0.12s" }}
                >
                  <div
                    draggable={!!piefPersonId}
                    onDragStart={piefPersonId ? e => onDragStart(e, piefPersonId, "pief") : undefined}
                    style={{ cursor: piefPersonId ? "grab" : "default" }}
                  >
                    <Portrait person={piefPersonId ? (personMap.get(piefPersonId) ?? null) : null} partyColor={getPartyColor(piefPersonId)} size={130} />
                  </div>
                  {piefPersonId && personMap.get(piefPersonId) && (
                    <div style={{ fontSize: 10, color: "#64748b", textAlign: "center", lineHeight: 1.25 }}>{personMap.get(piefPersonId)!.name}</div>
                  )}
                  {!piefPersonId && <div style={{ fontSize: 9, color: "#334155", textAlign: "center" }}>Drag a person here</div>}
                </div>
              </div>
              {piefPersonId && (
                <button type="button" className="phone-clear-control office-clear" onClick={() => clearSlot("pief")}>Clear Pief assignment</button>
              )}

              <div style={{ borderTop: "1px solid #1e293b", margin: "14px 0" }} />

              <div>
                <div style={{ fontSize: 8, fontWeight: 800, color: "#475569", textTransform: "uppercase", letterSpacing: 1.2, textAlign: "center", marginBottom: 2, lineHeight: 1.5 }}>Speaker of the</div>
                <div style={{ fontSize: 8, fontWeight: 800, color: "#475569", textTransform: "uppercase", letterSpacing: 1.2, textAlign: "center", marginBottom: 8, lineHeight: 1.5 }}>National Assembly</div>
                <div
                  onDragOver={e => { e.preventDefault(); setDragOverSlot("speaker"); }}
                  onDragLeave={() => setDragOverSlot(d => d === "speaker" ? null : d)}
                  onDrop={e => onDrop(e, "speaker")}
                  onContextMenu={e => onContextMenu(e, "speaker")}
                  onClick={() => pickedPersonId ? assignPicked("speaker") : speakerPersonId && pickPerson(speakerPersonId, "speaker")}
                  onKeyDown={e => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      if (pickedPersonId) assignPicked("speaker");
                      else if (speakerPersonId) pickPerson(speakerPersonId, "speaker");
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label="Speaker of the National Assembly assignment"
                  style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 5, border: dragOverSlot === "speaker" ? "1px solid #6366f1" : "1px solid transparent", borderRadius: 6, padding: 2, transition: "border-color 0.12s" }}
                >
                  <div
                    draggable={!!speakerPersonId}
                    onDragStart={speakerPersonId ? e => onDragStart(e, speakerPersonId, "speaker") : undefined}
                    style={{ cursor: speakerPersonId ? "grab" : "default" }}
                  >
                    <Portrait person={speakerPersonId ? (personMap.get(speakerPersonId) ?? null) : null} partyColor={getPartyColor(speakerPersonId)} size={130} />
                  </div>
                  {speakerPersonId && personMap.get(speakerPersonId) && (
                    <div style={{ fontSize: 10, color: "#64748b", textAlign: "center", lineHeight: 1.25 }}>{personMap.get(speakerPersonId)!.name}</div>
                  )}
                  {!speakerPersonId && <div style={{ fontSize: 9, color: "#334155", textAlign: "center" }}>Drag a person here</div>}
                </div>
              </div>
              {speakerPersonId && (
                <button type="button" className="phone-clear-control office-clear" onClick={() => clearSlot("speaker")}>Clear Speaker assignment</button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Context menu */}
      {contextMenu && (
        <div onClick={e => e.stopPropagation()}
          style={{ position: "fixed", left: contextMenu.x, top: contextMenu.y, background: "#1e293b", border: "1px solid #334155", borderRadius: 7, zIndex: 1000, overflow: "hidden", minWidth: 140, boxShadow: "0 8px 24px rgba(0,0,0,0.5)" }}>
          <button onClick={() => clearSlot(contextMenu.slotId)} style={ctxBtnStyle}>Clear</button>
          {contextMenu.slotId !== "speaker" && contextMenu.slotId !== "pief" && (
            <button onClick={() => removeSlot(contextMenu.slotId as string)} style={{ ...ctxBtnStyle, color: "#ef5350" }}>Remove slot</button>
          )}
        </div>
      )}
    </div>
  );
}

const ctxBtnStyle: React.CSSProperties = {
  width: "100%", display: "block", padding: "9px 14px",
  background: "none", border: "none", color: "#94a3b8",
  fontSize: 12, textAlign: "left", cursor: "pointer",
};
