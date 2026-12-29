package screenshot

import (
	"os"
	"strings"
)

// french holds the texts of this tool in the only other language of Beonux.
var french = map[string]string{
	"Space/Enter":         "Espace/Entrée",
	"capture":             "capturer",
	"Drag+Release":        "Glisser+relâcher",
	"copy":                "copier",
	"resize/move":         "redimensionner/déplacer",
	"hide cursor":         "masquer le pointeur",
	"show cursor":         "afficher le pointeur",
	"Esc":                 "Échap",
	"cancel":              "annuler",
	"Screenshot captured": "Capture d’écran",
	"Copied to clipboard": "Copiée dans le presse-papiers",
	"Open":                "Ouvrir",
	"window":              "fenêtre",
	// The beginning of a file's name.
	"screenshot": "capture",
}

// say gives a text in the language of the person.
func say(text string) string {
	for _, name := range []string{"LC_ALL", "LC_MESSAGES", "LANG"} {
		value := os.Getenv(name)
		if value == "" {
			continue
		}
		if said, ok := french[text]; ok && strings.HasPrefix(value, "fr") {
			return said
		}
		break
	}
	return text
}
