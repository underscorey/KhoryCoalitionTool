interface Preset {
  id: string;
  label: string;
}

interface Props {
  presets: Preset[];
  activeId: string;
  onSelect: (id: string) => void;
}

export default function PresetTabs({ presets, activeId, onSelect }: Props) {
  return (
    <div style={{
      width: 130,
      flexShrink: 0,
      borderLeft: "1px solid #1e293b",
      background: "#0f172a",
      display: "flex",
      flexDirection: "column",
      padding: "16px 10px",
      gap: 6,
    }}>
      <div style={{
        fontSize: 9,
        fontWeight: 700,
        letterSpacing: 1.2,
        color: "#475569",
        textTransform: "uppercase",
        marginBottom: 6,
      }}>
        Election
      </div>

      {presets.map(p => {
        const isActive = p.id === activeId;
        return (
          <button
            key={p.id}
            onClick={() => onSelect(p.id)}
            style={{
              width: "100%",
              textAlign: "left",
              padding: "8px 10px",
              borderRadius: 7,
              border: isActive ? "1px solid #334155" : "1px solid transparent",
              background: isActive ? "#1e293b" : "transparent",
              color: isActive ? "#f1f5f9" : "#64748b",
              fontSize: 11,
              fontWeight: isActive ? 700 : 500,
              cursor: "pointer",
              transition: "all 0.1s",
              lineHeight: 1.4,
            }}
            onMouseEnter={e => {
              if (!isActive) (e.currentTarget as HTMLButtonElement).style.color = "#94a3b8";
            }}
            onMouseLeave={e => {
              if (!isActive) (e.currentTarget as HTMLButtonElement).style.color = "#64748b";
            }}
          >
            {p.label}
          </button>
        );
      })}
    </div>
  );
}
