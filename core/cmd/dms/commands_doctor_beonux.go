package main

import "github.com/duxlabs-dev/dux-shell/core/internal/utils"

// leftOutOfBeonux names the optional parts that Beonux does not ship, each with the reason a person reads.
var leftOutOfBeonux = map[string]string{
	"cups-pk-helper":   "Beonux sets up printers in System Settings",
	"kimageformats":    "Beonux opens HEIC and AVIF pictures in Preview",
	"matugen":          "Beonux has its own colours",
	"cava":             "Beonux shows music in Audio Player",
	"Global shortcuts": "Only the shortcuts of the desktop work in every window",
}

// judgeForBeonux reads the results as Beonux means them: the system is known, its own terminal counts, and a part that
// is left out on purpose is a note instead of a warning. On every other system it changes nothing, and never an error.
func judgeForBeonux(results []checkResult, osRelease map[string]string, commandExists func(string) bool) []checkResult {
	if osRelease["ID"] != "beonux" {
		return results
	}
	for i := range results {
		r := &results[i]
		if r.status != statusWarn {
			continue
		}
		switch reason, leftOut := leftOutOfBeonux[r.name]; {
		case r.name == "Operating System":
			r.status, r.message, r.details = statusOK, osRelease["PRETTY_NAME"], ""
		case r.name == "Terminal" && commandExists("beonux-terminal"):
			r.status, r.message, r.details = statusOK, "beonux-terminal", ""
		case leftOut:
			r.status, r.message, r.details = statusInfo, "Not part of Beonux", reason
		}
	}
	return results
}

func judgedHere(results []checkResult) []checkResult {
	return judgeForBeonux(results, readOSRelease(), utils.CommandExists)
}
