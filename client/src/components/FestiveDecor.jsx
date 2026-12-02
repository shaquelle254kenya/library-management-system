// Christmas decorations drawn as inline SVG, so no image files are needed.
// To switch them off after the holidays, remove <FestiveDecor /> from the pages.

function Tree({ className }) {
  return (
    <svg className={className} viewBox="0 0 120 160" focusable="false">
      <polygon points="60,4 65,17 79,17 68,25 72,39 60,31 48,39 52,25 41,17 55,17" fill="#ffd25e" />
      <polygon points="60,20 92,70 28,70" fill="#4fbf86" />
      <polygon points="60,45 100,105 20,105" fill="#3fa371" />
      <polygon points="60,75 108,138 12,138" fill="#2f9362" />
      <rect x="52" y="138" width="16" height="18" fill="#8b5a2b" />
      <circle cx="48" cy="62" r="4" fill="#ff9f45" />
      <circle cx="72" cy="92" r="4.5" fill="#ffe9c7" />
      <circle cx="44" cy="112" r="5" fill="#d93a3a" />
      <circle cx="78" cy="120" r="5" fill="#ff9f45" />
      <circle cx="60" cy="100" r="4" fill="#ffd25e" />
      <circle cx="30" cy="128" r="4" fill="#ffe9c7" />
      <circle cx="92" cy="128" r="4" fill="#d93a3a" />
    </svg>
  );
}

function Flower({ className }) {
  return (
    <svg className={className} viewBox="0 0 100 100" focusable="false">
      <ellipse cx="50" cy="18" rx="9" ry="26" fill="#2f9362" transform="rotate(30 50 50)" />
      <ellipse cx="50" cy="18" rx="9" ry="26" fill="#2f9362" transform="rotate(150 50 50)" />
      <ellipse cx="50" cy="18" rx="9" ry="26" fill="#2f9362" transform="rotate(270 50 50)" />
      <g fill="#d93a3a" stroke="#a82222" strokeWidth="1.5">
        <ellipse cx="50" cy="28" rx="10" ry="22" />
        <ellipse cx="50" cy="28" rx="10" ry="22" transform="rotate(60 50 50)" />
        <ellipse cx="50" cy="28" rx="10" ry="22" transform="rotate(120 50 50)" />
        <ellipse cx="50" cy="28" rx="10" ry="22" transform="rotate(180 50 50)" />
        <ellipse cx="50" cy="28" rx="10" ry="22" transform="rotate(240 50 50)" />
        <ellipse cx="50" cy="28" rx="10" ry="22" transform="rotate(300 50 50)" />
      </g>
      <g fill="#e85a5a">
        <ellipse cx="50" cy="35" rx="7" ry="15" transform="rotate(30 50 50)" />
        <ellipse cx="50" cy="35" rx="7" ry="15" transform="rotate(90 50 50)" />
        <ellipse cx="50" cy="35" rx="7" ry="15" transform="rotate(150 50 50)" />
        <ellipse cx="50" cy="35" rx="7" ry="15" transform="rotate(210 50 50)" />
        <ellipse cx="50" cy="35" rx="7" ry="15" transform="rotate(270 50 50)" />
        <ellipse cx="50" cy="35" rx="7" ry="15" transform="rotate(330 50 50)" />
      </g>
      <circle cx="50" cy="50" r="7" fill="#ffd25e" />
      <circle cx="47" cy="48" r="1.5" fill="#d98e04" />
      <circle cx="53" cy="49" r="1.5" fill="#d98e04" />
      <circle cx="50" cy="53" r="1.5" fill="#d98e04" />
    </svg>
  );
}

function Doll({ className }) {
  return (
    <svg className={className} viewBox="0 0 80 130" focusable="false">
      <ellipse cx="20" cy="82" rx="5" ry="13" fill="#f6d2b0" transform="rotate(15 20 82)" />
      <ellipse cx="62" cy="82" rx="5" ry="13" fill="#f6d2b0" transform="rotate(-15 62 82)" />
      <rect x="28" y="110" width="9" height="14" fill="#d93a3a" />
      <rect x="45" y="110" width="9" height="14" fill="#d93a3a" />
      <rect x="26" y="122" width="13" height="6" rx="3" fill="#3b2a20" />
      <rect x="43" y="122" width="13" height="6" rx="3" fill="#3b2a20" />
      <path d="M26,64 Q41,58 56,64 L66,114 L16,114 Z" fill="#ffe9c7" />
      <rect x="24" y="88" width="34" height="6" fill="#d93a3a" />
      <circle cx="41" cy="76" r="2.5" fill="#d93a3a" />
      <circle cx="41" cy="102" r="2.5" fill="#d93a3a" />
      <circle cx="41" cy="48" r="16" fill="#f6d2b0" />
      <circle cx="35" cy="49" r="2" fill="#3b2a20" />
      <circle cx="47" cy="49" r="2" fill="#3b2a20" />
      <circle cx="30" cy="55" r="3" fill="#f2a29b" />
      <circle cx="52" cy="55" r="3" fill="#f2a29b" />
      <path d="M36,57 Q41,61 46,57" stroke="#3b2a20" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      <polygon points="18,34 44,2 64,34" fill="#d93a3a" />
      <rect x="14" y="30" width="54" height="10" rx="5" fill="#ffffff" />
      <circle cx="46" cy="4" r="6" fill="#ffffff" />
    </svg>
  );
}

// Placed inside the card, so the decorations move with it
export default function FestiveDecor() {
  return (
    <div className="ring" aria-hidden="true">
      {/* Sitting on the top edge */}
      <Tree className="ring-item ring-tree-top" />
      <Doll className="ring-item ring-doll-top" />

      {/* Hanging below the bottom edge */}
      <Flower className="ring-item ring-flower-bl" />
      <Tree className="ring-item ring-tree-bottom" />
      <Flower className="ring-item ring-flower-br" />

      {/* Peeking over the side edges */}
      <Flower className="ring-item ring-flower-left" />
      <Flower className="ring-item ring-flower-right" />

      {/* Extra pieces beside the card on wide screens */}
      <Tree className="ring-item ring-wide ring-tree-outside" />
      <Doll className="ring-item ring-wide ring-doll-outside" />
      <Flower className="ring-item ring-wide ring-flower-outside" />
    </div>
  );
}
