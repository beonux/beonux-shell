.pragma library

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
        error: semantics.danger[mode]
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

// The brand lettering draws these letters. A title with any other is set in the text font as a whole,
// so that no title mixes two fonts.
var LETTERING = /^[\x20-\x7E\u00A0\u00AB\u00B7\u00BB\u00C0\u00C1\u00C2\u00C4\u00C7\u00C8\u00C9\u00CA\u00CB\u00CC\u00CD\u00CE\u00CF\u00D2\u00D3\u00D4\u00D6\u00D7\u00D9\u00DA\u00DB\u00DC\u00DD\u00E0\u00E1\u00E2\u00E4\u00E7\u00E8\u00E9\u00EA\u00EB\u00EC\u00ED\u00EE\u00EF\u00F2\u00F3\u00F4\u00F6\u00F9\u00FA\u00FB\u00FC\u00FD\u00FF\u0131\u0152\u0153\u0178\u0300\u0301\u0302\u0308\u0327\u2013\u2014\u2018\u2019\u201C\u201D\u2026\u202F\u2190\u2191\u2192\u2193\u2713\u2715\uE000]*$/;

function hasLettering(text) {
    return LETTERING.test(text);
}

var tokens = {
  "name": "Beonux Ceramic & Beonux Symbols",
  "version": "2.0.0",
  "typography": {
    "brand": "Beonux Sans",
    "display": "Beonux Edition",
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
    "surface_raised": "#1F2036",
    "surface_glass": "rgba(22, 21, 35, 0.70)",
    "surface_elevated": "rgba(30, 32, 54, 0.78)",
    "glass_dock": "rgba(20, 19, 32, 0.62)",
    "rim_border": "rgba(168, 172, 230, 0.16)",
    "rim_light": "rgba(169, 174, 234, 0.45)",
    "text_primary": "#F1F0F8",
    "text_secondary": "#B4B4CE",
    "text_tertiary": "#B4B4CE",
    "edge": "#7E80A8",
    "accent": "#9CA2FF",
    "accent_fill": "#4448C1"
  },
  "light": {
    "name": "Porcelain",
    "wallpaper": "/usr/share/beonux/wallpapers/beonux-light.png",
    "surface_page": "#F2ECE3",
    "surface_card": "#FBF8F3",
    "surface_raised": "#FFFFFF",
    "surface_glass": "rgba(250, 246, 240, 0.72)",
    "surface_elevated": "rgba(253, 251, 247, 0.84)",
    "glass_dock": "rgba(246, 240, 231, 0.66)",
    "rim_border": "rgba(74, 58, 46, 0.12)",
    "rim_light": "rgba(255, 251, 244, 0.95)",
    "text_primary": "#2A2320",
    "text_secondary": "#564B43",
    "text_tertiary": "#564B43",
    "edge": "#85776B",
    "accent": "#3E429A",
    "accent_fill": "#3E429A"
  }
};
