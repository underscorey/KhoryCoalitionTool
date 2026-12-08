import { useState, useCallback, useEffect, useRef } from "react";
import { AppState, CURRENT_GLOVELI_PARTY_ID } from "../types";

const SETTINGS_VERSION = "v25";

async function fetchState(presetId: string, defaultState: AppState): Promise<AppState> {
  try {
    const res = await fetch(`/api/settings?preset=${encodeURIComponent(presetId)}`);
    if (!res.ok) throw new Error("fetch failed");
    const data = await res.json();
    if (data.settings && typeof data.settings === "object") {
      const savedSettings = data.settings as Partial<AppState>;
      const savedVersion = (data.settings as { _v?: string })._v;
      const migratePresetSeats = savedVersion !== SETTINGS_VERSION;
      const state: AppState = {
        ...defaultState,
        ...savedSettings,
      };
      const baseParties = Array.isArray(savedSettings.parties)
        ? savedSettings.parties
        : defaultState.parties;
      const canonicalParties = new Map(defaultState.parties.map(party => [party.id, party]));
      let parties = baseParties.map(party => {
        if (presetId !== "1992" && presetId !== "current") return party;
        const canonical = canonicalParties.get(party.id);
        if (!canonical) return party;
        if (presetId === "current" && party.id === CURRENT_GLOVELI_PARTY_ID) {
          return { ...party, ...canonical };
        }
        const migrateShare =
          migratePresetSeats &&
          ((presetId === "1992" && (party.id === "lu" || party.id === "dlpk")) ||
            (presetId === "current" &&
              (party.id === "lu" || party.id === "kd" || party.id === "dlpk")));
        return {
          ...party,
          name: canonical.name,
          abbreviation: canonical.abbreviation,
          ...(migrateShare ? { percentage: canonical.percentage } : {}),
        };
      });
      let initializeCurrentSeats = false;

      if (presetId === "current") {
        const personalParty = defaultState.parties.find(party => party.id === CURRENT_GLOVELI_PARTY_ID);
        if (personalParty && !parties.some(party => party.id === CURRENT_GLOVELI_PARTY_ID)) {
          parties = [...parties, personalParty];
          initializeCurrentSeats = true;
        }
      } else {
        parties = parties.filter(party => party.id !== CURRENT_GLOVELI_PARTY_ID);
      }

      const partyIds = new Set(parties.map(party => party.id));
      state.parties = parties;
      const compatibilityRatings = Object.fromEntries(
        Object.entries(state.compatibilityRatings ?? {}).map(([partyId, ratings]) => [
          partyId,
          { ...ratings },
        ]),
      ) as AppState["compatibilityRatings"];
      if (presetId === "current") {
        for (const [partyId, ratings] of Object.entries(defaultState.compatibilityRatings)) {
          const defaultRating = ratings[CURRENT_GLOVELI_PARTY_ID];
          if (defaultRating === undefined) continue;
          const currentRatings = compatibilityRatings[partyId] ?? {};
          compatibilityRatings[partyId] = {
            ...currentRatings,
            [CURRENT_GLOVELI_PARTY_ID]: currentRatings[CURRENT_GLOVELI_PARTY_ID] ?? defaultRating,
          };
        }
        compatibilityRatings[CURRENT_GLOVELI_PARTY_ID] = {
          ...defaultState.compatibilityRatings[CURRENT_GLOVELI_PARTY_ID],
          ...compatibilityRatings[CURRENT_GLOVELI_PARTY_ID],
        };
      } else {
        delete compatibilityRatings[CURRENT_GLOVELI_PARTY_ID];
        for (const ratings of Object.values(compatibilityRatings)) {
          delete ratings[CURRENT_GLOVELI_PARTY_ID];
        }
      }
      state.compatibilityRatings = compatibilityRatings;
      state.leftBlocIds = (Array.isArray(state.leftBlocIds) ? state.leftBlocIds : defaultState.leftBlocIds)
        .filter(id => partyIds.has(id));
      state.rightBlocIds = (Array.isArray(state.rightBlocIds) ? state.rightBlocIds : defaultState.rightBlocIds)
        .filter(id => partyIds.has(id));
      if (
        presetId === "current" &&
        partyIds.has(CURRENT_GLOVELI_PARTY_ID) &&
        !state.leftBlocIds.includes(CURRENT_GLOVELI_PARTY_ID) &&
        !state.rightBlocIds.includes(CURRENT_GLOVELI_PARTY_ID)
      ) {
        state.rightBlocIds = [...state.rightBlocIds, CURRENT_GLOVELI_PARTY_ID];
      }
      state.constituencies = (Array.isArray(state.constituencies) ? state.constituencies : defaultState.constituencies)
        .map(constituency => {
          if (presetId === "1992" && migratePresetSeats) {
            if (constituency.id === "rayaz") return { ...constituency, assignedPartyId: "lu" };
            if (constituency.id.startsWith("daisyn-")) return { ...constituency, assignedPartyId: "kd" };
          }
          if (presetId === "current" && (initializeCurrentSeats || migratePresetSeats)) {
            if (constituency.id === "daisyn-west" || constituency.id === "daisyn-east") {
              return { ...constituency, assignedPartyId: "kd" };
            }
            if (constituency.id === "daisyn-city") return { ...constituency, assignedPartyId: "dlpk" };
          }
          if (initializeCurrentSeats && constituency.id === "rayaz") {
            return { ...constituency, assignedPartyId: CURRENT_GLOVELI_PARTY_ID };
          }
          return (
          constituency.assignedPartyId && !partyIds.has(constituency.assignedPartyId)
            ? { ...constituency, assignedPartyId: null }
            : constituency
          );
        });
      return state;
    }
  } catch { /* fall through */ }
  return defaultState;
}

export function useAppState(presetId: string, defaultState: AppState) {
  const [state, setState] = useState<AppState>(defaultState);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const presetIdRef = useRef(presetId);
  useEffect(() => { presetIdRef.current = presetId; }, [presetId]);

  useEffect(() => {
    setLoading(true);
    setState(defaultState);
    let cancelled = false;
    fetchState(presetId, defaultState).then(s => {
      if (cancelled) return;
      setState(s);
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [presetId]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = useCallback(async (next: AppState) => {
    setState(next);
    setSaving(true);
    try {
      await fetch(`/api/settings?preset=${encodeURIComponent(presetIdRef.current)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings: { ...next, _v: SETTINGS_VERSION } }),
      });
    } finally {
      setSaving(false);
    }
  }, []);

  const updateBlocs = useCallback((leftBlocIds: string[], rightBlocIds: string[]) => {
    setState(prev => ({ ...prev, leftBlocIds, rightBlocIds }));
  }, []);

  const updateCompatibilityRatings = useCallback((compatibilityRatings: AppState["compatibilityRatings"]) => {
    setState(prev => ({ ...prev, compatibilityRatings }));
  }, []);

  const saveAll = useCallback((overrides?: Partial<AppState>) => {
    const next = overrides ? { ...state, ...overrides } : state;
    return save(next);
  }, [state, save]);

  return {
    state, loading, saving, setState, save, saveAll,
    updateBlocs, updateCompatibilityRatings,
  };
}
