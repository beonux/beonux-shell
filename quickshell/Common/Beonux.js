.pragma library

// The panels of the light mode, from the one behind to the one in front.
function lightLadder(colours) {
    return {
        host: colours.background,
        card: colours.surface,
        chip: colours.background,
        nested: colours.surfaceContainerHigh
    };
}

function palette(light, contrast) {
    const mode = light ? "light" : "dark";
    const p = tokens[mode];
    const ink = contrast ? (light ? "#000000" : "#FFFFFF") : p.text_primary;
    const semantics = tokens.color_policy.fixed_semantics;
    return {
        name: p.name, primary: p.accent, primaryText: p.surface_page,
        secondary: p.accent, surfaceTint: p.accent, info: p.accent,
        inversePrimary: tokens[light ? "dark" : "light"].accent,
        background: p.surface_page, backgroundText: ink,
        surface: p.surface_card, surfaceText: ink,
        surfaceVariant: p.surface_raised, surfaceVariantText: contrast ? ink : p.text_secondary,
        surfaceContainerLowest: p.surface_page, surfaceContainerLow: p.surface_card,
        surfaceContainer: p.surface_card, surfaceContainerHigh: p.surface_raised,
        surfaceContainerHighest: p.surface_raised, outline: contrast ? ink : p.edge,
        success: semantics.success[mode], warning: semantics.warning[mode],
        error: semantics.danger[mode], errorContainerText: ink
    };
}

// Text without a translation is upstream's American English. A colon or equals sign marks code, not prose.
function inBritish(text, context) {
    if (context === "settings window title") return "System Settings";
    if (text === "nav") return "Choose";
    return text.replace(/\b([Cc])olor(s|ed|ful)?\b(?!\s*[:=])/g, "$1olour$2").replace(/\b([Gg])ray\b/g, "$1rey")
        .replace(/\b([Cc])enter(s|ed)?\b(?!\s*[:=])/g, (_, c, end) => c + (end === "ed" ? "entred" : "entre" + (end ?? "")));
}

// source is the English text. Translators often write Dux for DMS; Dux Calendar and the like are other apps.
function label(value, source, context) {
    if (typeof value !== "string") return value;
    if (value === source) value = inBritish(value, context);
    const own = /\bDMS\b/.test(source ?? value) ? value.replace(/\bDux\b(?! Modular Shell| Shell)/g, "Beonux") : value;
    return own.replace(/\b(?:Dux Modular Shell|Dank Material Shell|DankMaterialShell|DMS|Dux Shell)\b/g, "Beonux")
        .replace(/\b(?:DankBar|DBar)\b/g, "Bar")
        .replace(/\b(?:DankDash|DDash)\b/g, "Overview")
        .replace(/\bControl Center\b/g, "Control centre");
}

var tokens = {
  "name": "Beonux Ceramic & Beonux Symbols",
  "version": "2.0.0",
  "typography": {
    "brand": "Beonux Sans",
    "display": "Beonux Display",
    "ui_sans": "Beonux Sans",
    "mono": "Beonux Sans Mono",
    "display_tracking_em": -0.02,
    "ui_size_pt": 9.75,
    "mono_size_pt": 9.75
  },
  "geometry": {
    "concentric_rule": "R_outer = R_inner + padding",
    "window_radius_px": 13,
    "control_center_padding_px": 8,
    "control_center_tile_radius_px": 13,
    "control_center_outer_radius_px": 21,
    "dock_padding_px": 8,
    "dock_icon_radius_px": 13,
    "dock_outer_radius_px": 21,
    "dock_blur_px": 40,
    "dock_saturate_pct": 180
  },
  "sizes": {
    "rule": "Each size is a step of the golden ratio. 11 is for labels only.",
    "text_px": { "label": 11, "small": 13, "body": 13, "large": 18, "title": 21, "heading": 29, "display": 34, "hero": 55 },
    "space_px": { "xxs": 2, "xs": 5, "s": 8, "m": 13, "l": 13, "xl": 21 },
    "sidebar_px": 233,
    "window_px": [1165, 720]
  },
  "color_policy": {
    "matugen_scope": "accent_only",
    "fixed_neutrals": true,
    "fixed_semantics": {
      "success": { "dark": "#5AD08F", "light": "#175933" },
      "warning": { "dark": "#F2B451", "light": "#724300" },
      "danger": { "dark": "#FF8D80", "light": "#961F17" }
    }
  },
  "accessibility": {
    "reduce_transparency": false,
    "increase_contrast": false,
    "reduce_motion": false
  },
  "icon_themes": {
    "default": "beonux",
    "dark": "beonux-dark",
    "mono": "beonux-mono",
    "mono_dark": "beonux-mono-dark",
    "tinted": "beonux-tinted",
    "tinted_dark": "beonux-tinted-dark",
    "fallback": "Papirus,Adwaita,hicolor"
  },
  "dark": {
    "name": "Dusk",
    "wallpaper": "/usr/share/beonux/wallpapers/beonux-dark.png",
    "surface_page": "#0D0D18",
    "surface_card": "#16172A",
    "surface_raised": "#1D1E33",
    "surface_glass": "rgba(22, 21, 35, 0.764)",
    "surface_elevated": "rgba(22, 23, 42, 1)",
    "glass_dock": "rgba(20, 19, 32, 0.62)",
    "rim_border": "rgba(168, 172, 230, 0.16)",
    "rim_light": "rgba(169, 174, 234, 0.45)",
    "text_primary": "#F1F0F8",
    "text_secondary": "#B4B4CE",
    "text_tertiary": "#B4B4CE",
    "edge": "#7E80A8",
    "accent": "#ACB2FF",
    "accent_fill": "#4448C1",
    "window_ring": "#ACB2FF99",
    "window_shadow": "#04040C73"
  },
  "light": {
    "name": "Porcelain",
    "wallpaper": "/usr/share/beonux/wallpapers/beonux-light.png",
    "surface_page": "#F2ECE3",
    "surface_card": "#FBF8F3",
    "surface_raised": "#FFFFFF",
    "surface_glass": "rgba(250, 246, 240, 0.764)",
    "surface_elevated": "rgba(253, 251, 247, 1)",
    "glass_dock": "rgba(246, 240, 231, 0.66)",
    "rim_border": "rgba(74, 58, 46, 0.12)",
    "rim_light": "rgba(255, 251, 244, 0.95)",
    "text_primary": "#2A2320",
    "text_secondary": "#4A403A",
    "text_tertiary": "#4A403A",
    "edge": "#85776B",
    "accent": "#3E429A",
    "accent_fill": "#3E429A",
    "window_ring": "#3E429A99",
    "window_shadow": "#4A3A2E47"
  }
};
