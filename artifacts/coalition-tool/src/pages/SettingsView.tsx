import { useState } from "react";
import { Settings, Party, CoalitionMessage, DEFAULT_SETTINGS, allocateSeats } from "../types";

interface SettingsViewProps {
  settings: Settings;
  onSave: (settings: Settings, password: string) => Promise<{ ok: boolean; error?: string }>;
  onReset: (password: string) => Promise<{ ok: boolean; error?: string }>;
}

type SettingsTab = "parties" | "analysis" | "messages" | "general";

function generateCoalitionKey(leftIds: string[], rightIds: string[]): string {
  return `${[...leftIds].sort().join(",")}|${[...rightIds].sort().join(",")}`;
}

function getAllCoalitionCombinations(allParties: Party[]): Array<{ leftIds: string[]; rightIds: string[]; key: string; label: string }> {
  const combos: Array<{ leftIds: string[]; rightIds: string[]; key: string; label: string }> = [];
  const n = allParties.length;

  for (let mask = 1; mask < (1 << n) - 1; mask++) {
    const leftIds: string[] = [];
    const rightIds: string[] = [];
    for (let i = 0; i < n; i++) {
      if (mask & (1 << i)) leftIds.push(allParties[i].id);
      else rightIds.push(allParties[i].id);
    }
    const key = generateCoalitionKey(leftIds, rightIds);
    const leftLabel = leftIds.map(id => allParties.find(p => p.id === id)?.abbreviation || id).join("+");
    const rightLabel = rightIds.map(id => allParties.find(p => p.id === id)?.abbreviation || id).join("+");
    combos.push({ leftIds, rightIds, key, label: `${leftLabel} vs ${rightLabel}` });
  }

  const seen = new Set<string>();
  return combos.filter(c => {
    const normalized = [c.leftIds.sort().join(","), c.rightIds.sort().join(",")].sort().join("|");
    if (seen.has(normalized)) return false;
    seen.add(normalized);
    return true;
  });
}

function PartyEditor({
  party,
  computedSeats,
  onChange,
  onRemove,
}: {
  party: Party;
  computedSeats: number;
  onChange: (p: Party) => void;
  onRemove: () => void;
}) {
  return (
    <div className="border border-gray-200 rounded-lg p-3 mb-3 bg-gray-50">
      <div className="grid grid-cols-2 gap-2 mb-2">
        <div>
          <label className="text-xs text-gray-500 block mb-0.5">Abbreviation</label>
          <input
            className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
            value={party.abbreviation}
            onChange={e => onChange({ ...party, abbreviation: e.target.value })}
          />
        </div>
        <div>
          <label className="text-xs text-gray-500 block mb-0.5">Party name</label>
          <input
            className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
            value={party.name}
            onChange={e => onChange({ ...party, name: e.target.value })}
          />
        </div>
        <div>
          <label className="text-xs text-gray-500 block mb-0.5">Percentage (%)</label>
          <input
            className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
            type="number"
            step="0.1"
            value={party.percentage}
            onChange={e => onChange({ ...party, percentage: parseFloat(e.target.value) || 0 })}
          />
        </div>
        <div>
          <label className="text-xs text-gray-500 block mb-0.5">Seats (auto)</label>
          <div className="w-full border border-gray-200 rounded px-2 py-1 text-sm bg-white text-gray-500">
            {party.percentage < 1.0
              ? <span className="text-red-400">0 — below threshold</span>
              : computedSeats}
          </div>
        </div>
        <div className="flex gap-2">
          <div className="flex-1">
            <label className="text-xs text-gray-500 block mb-0.5">Background</label>
            <input
              className="w-full border border-gray-300 rounded px-1 py-1 h-8"
              type="color"
              value={party.color}
              onChange={e => onChange({ ...party, color: e.target.value })}
            />
          </div>
          <div className="flex-1">
            <label className="text-xs text-gray-500 block mb-0.5">Text color</label>
            <input
              className="w-full border border-gray-300 rounded px-1 py-1 h-8"
              type="color"
              value={party.textColor}
              onChange={e => onChange({ ...party, textColor: e.target.value })}
            />
          </div>
        </div>
      </div>
      <div
        className="rounded px-3 py-1 text-center font-bold text-sm mb-2"
        style={{ backgroundColor: party.color, color: party.textColor }}
      >
        {party.abbreviation || "—"} · {party.percentage}% · {computedSeats} seats
      </div>
      <button onClick={onRemove} className="text-xs text-red-500 hover:text-red-700">
        Remove party
      </button>
    </div>
  );
}

export default function SettingsView({ settings, onSave, onReset }: SettingsViewProps) {
  const [authenticated, setAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [activeTab, setActiveTab] = useState<SettingsTab>("parties");
  const [draft, setDraft] = useState<Settings>({ ...settings });
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saved" | "error">("idle");
  const [saveError, setSaveError] = useState("");

  const handlePasswordSubmit = () => {
    if (passwordInput === settings.settingsPassword) {
      setAuthenticated(true);
      setPasswordError("");
    } else {
      setPasswordError("Wrong password. Please try again.");
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveStatus("idle");
    const result = await onSave(draft, passwordInput);
    setSaving(false);
    if (result.ok) {
      setSaveStatus("saved");
      setTimeout(() => setSaveStatus("idle"), 2500);
    } else {
      setSaveStatus("error");
      setSaveError(result.error ?? "Save failed");
    }
  };

  const updateLeftParty = (index: number, updated: Party) => {
    const newLeft = [...draft.leftBlock];
    newLeft[index] = updated;
    setDraft({ ...draft, leftBlock: newLeft });
  };

  const updateRightParty = (index: number, updated: Party) => {
    const newRight = [...draft.rightBlock];
    newRight[index] = updated;
    setDraft({ ...draft, rightBlock: newRight });
  };

  const addParty = (block: "left" | "right") => {
    const newParty: Party = {
      id: `party-${Date.now()}`,
      name: "New party",
      abbreviation: "NP",
      color: "#888888",
      textColor: "#ffffff",
      percentage: 5.0,
      // seats are auto-computed from percentage
    } as Party;
    if (block === "left") {
      setDraft({ ...draft, leftBlock: [...draft.leftBlock, newParty] });
    } else {
      setDraft({ ...draft, rightBlock: [...draft.rightBlock, newParty] });
    }
  };

  const allParties = [...draft.leftBlock, ...draft.rightBlock];
  const allCombos = getAllCoalitionCombinations(allParties);

  const getMessageForKey = (key: string) =>
    draft.coalitionMessages.find(m => m.coalitionKey === key)?.message || "";

  const setMessageForKey = (key: string, message: string) => {
    const existing = draft.coalitionMessages.filter(m => m.coalitionKey !== key);
    const updated: CoalitionMessage[] = message.trim()
      ? [...existing, { coalitionKey: key, message }]
      : existing;
    setDraft({ ...draft, coalitionMessages: updated });
  };

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center px-4">
        <div className="bg-white rounded-xl shadow-md p-8 w-full max-w-sm">
          <h2 className="text-xl font-bold text-gray-800 mb-2">Settings</h2>
          <p className="text-sm text-gray-500 mb-5">Enter the password to access settings.</p>
          <input
            type="password"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 mb-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Password"
            value={passwordInput}
            onChange={e => setPasswordInput(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handlePasswordSubmit()}
            autoFocus
          />
          {passwordError && <p className="text-xs text-red-500 mb-3">{passwordError}</p>}
          <button
            className="w-full bg-blue-600 text-white rounded-lg py-2 text-sm font-medium hover:bg-blue-700 transition-colors"
            onClick={handlePasswordSubmit}
          >
            Log in
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-800">Settings</h1>
          <div className="flex gap-2 items-center">
            <button
              onClick={async () => {
                if (confirm("Reset all settings to defaults?")) {
                  const result = await onReset(passwordInput);
                  if (result.ok) setDraft({ ...DEFAULT_SETTINGS });
                }
              }}
              className="text-sm text-gray-400 hover:text-red-500 underline"
            >
              Reset all
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-60"
            >
              {saving ? "Saving…" : saveStatus === "saved" ? "✓ Saved!" : "Save"}
            </button>
            {saveStatus === "error" && (
              <span className="text-xs text-red-500">{saveError}</span>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 bg-white rounded-lg p-1 shadow-sm">
          {(["parties", "analysis", "messages", "general"] as SettingsTab[]).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-2 px-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === tab
                  ? "bg-blue-600 text-white"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              {tab === "parties" && "Parties"}
              {tab === "analysis" && "Analysis"}
              {tab === "messages" && "Coalition messages"}
              {tab === "general" && "General"}
            </button>
          ))}
        </div>

        {/* Tab: Parties */}
        {activeTab === "parties" && (
          <div>
            <div className="bg-white rounded-xl shadow-sm p-5 mb-4">
              <h2 className="font-semibold text-gray-700 mb-3">Left bloc</h2>
              {(() => {
                const allDraftParties = [...draft.leftBlock, ...draft.rightBlock];
                const seatsMap = allocateSeats(allDraftParties, draft.totalSeats);
                return draft.leftBlock.map((party, i) => (
                  <PartyEditor
                    key={party.id}
                    party={party}
                    computedSeats={seatsMap.get(party.id) ?? 0}
                    onChange={(updated) => updateLeftParty(i, updated)}
                    onRemove={() => setDraft({ ...draft, leftBlock: draft.leftBlock.filter((_, j) => j !== i) })}
                  />
                ));
              })()}
              <button
                onClick={() => addParty("left")}
                className="text-sm text-blue-600 hover:text-blue-800 font-medium"
              >
                + Add party
              </button>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-5">
              <h2 className="font-semibold text-gray-700 mb-3">Right bloc</h2>
              {(() => {
                const allDraftParties = [...draft.leftBlock, ...draft.rightBlock];
                const seatsMap = allocateSeats(allDraftParties, draft.totalSeats);
                return draft.rightBlock.map((party, i) => (
                  <PartyEditor
                    key={party.id}
                    party={party}
                    computedSeats={seatsMap.get(party.id) ?? 0}
                    onChange={(updated) => updateRightParty(i, updated)}
                    onRemove={() => setDraft({ ...draft, rightBlock: draft.rightBlock.filter((_, j) => j !== i) })}
                  />
                ));
              })()}
              <button
                onClick={() => addParty("right")}
                className="text-sm text-blue-600 hover:text-blue-800 font-medium"
              >
                + Add party
              </button>
            </div>
          </div>
        )}

        {/* Tab: Analysis */}
        {activeTab === "analysis" && (
          <div className="bg-white rounded-xl shadow-sm p-5">
            <h2 className="font-semibold text-gray-700 mb-4">Analysis text</h2>
            <div className="mb-3">
              <label className="text-xs text-gray-500 block mb-0.5">Headline</label>
              <input
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                value={draft.analysisText.title}
                onChange={e => setDraft({ ...draft, analysisText: { ...draft.analysisText, title: e.target.value } })}
              />
            </div>
            <div className="mb-3">
              <label className="text-xs text-gray-500 block mb-0.5">Author / byline</label>
              <input
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                value={draft.analysisText.author}
                onChange={e => setDraft({ ...draft, analysisText: { ...draft.analysisText, author: e.target.value } })}
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 block mb-0.5">Body text</label>
              <textarea
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                rows={8}
                value={draft.analysisText.content}
                onChange={e => setDraft({ ...draft, analysisText: { ...draft.analysisText, content: e.target.value } })}
              />
            </div>
          </div>
        )}

        {/* Tab: Coalition Messages */}
        {activeTab === "messages" && (
          <div className="bg-white rounded-xl shadow-sm p-5">
            <h2 className="font-semibold text-gray-700 mb-2">Coalition messages</h2>
            <p className="text-xs text-gray-500 mb-4">
              Write a message for each coalition combination. It appears automatically when that combination is active in the visualizer.
            </p>
            <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
              {allCombos.slice(0, 60).map(combo => (
                <div key={combo.key} className="border border-gray-200 rounded-lg p-3">
                  <span className="inline-block text-xs font-bold px-2 py-0.5 rounded bg-gray-100 text-gray-700 mb-2">
                    {combo.label}
                  </span>
                  <textarea
                    className="w-full border border-gray-200 rounded px-2 py-1.5 text-sm resize-none"
                    rows={3}
                    placeholder="Write a message for this coalition combination..."
                    value={getMessageForKey(combo.key)}
                    onChange={e => setMessageForKey(combo.key, e.target.value)}
                  />
                </div>
              ))}
              {allCombos.length === 0 && (
                <p className="text-sm text-gray-400">Add parties to see coalition combinations.</p>
              )}
            </div>
          </div>
        )}

        {/* Tab: General */}
        {activeTab === "general" && (
          <div className="bg-white rounded-xl shadow-sm p-5 space-y-4">
            <h2 className="font-semibold text-gray-700 mb-4">General settings</h2>
            <div>
              <label className="text-xs text-gray-500 block mb-0.5">Tool title</label>
              <input
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                value={draft.toolTitle}
                onChange={e => setDraft({ ...draft, toolTitle: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 block mb-0.5">Total seats</label>
              <input
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                type="number"
                value={draft.totalSeats}
                onChange={e => setDraft({ ...draft, totalSeats: parseInt(e.target.value) || 349 })}
              />
              <p className="text-xs text-gray-400 mt-1">Total number of seats in parliament.</p>
            </div>
            <div>
              <label className="text-xs text-gray-500 block mb-0.5">Majority threshold (seats)</label>
              <input
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                type="number"
                value={draft.majorityThreshold}
                onChange={e => setDraft({ ...draft, majorityThreshold: parseInt(e.target.value) || 99 })}
              />
              <p className="text-xs text-gray-400 mt-1">Number of seats required for a majority. Default is 99.</p>
            </div>
            <div>
              <label className="text-xs text-gray-500 block mb-0.5">Settings password</label>
              <input
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                type="text"
                value={draft.settingsPassword}
                onChange={e => setDraft({ ...draft, settingsPassword: e.target.value })}
              />
              <p className="text-xs text-gray-400 mt-1">Password required to access this settings page.</p>
            </div>
          </div>
        )}

        <div className="mt-6 flex justify-end gap-3 items-center">
          {saveStatus === "error" && (
            <span className="text-xs text-red-500">{saveError}</span>
          )}
          <button
            onClick={handleSave}
            disabled={saving}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-60"
          >
            {saving ? "Saving…" : saveStatus === "saved" ? "✓ Saved!" : "Save settings"}
          </button>
        </div>
      </div>
    </div>
  );
}
