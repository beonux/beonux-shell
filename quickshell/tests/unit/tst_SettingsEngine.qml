import QtTest
import "../../Common/SettingsPages.js" as SettingsPages
import "../../Common/SettingsValues.js" as SettingsValues

// Node runs these too. This runs them in the engine that the desktop has.
TestCase {
    name: "SettingsEngine"

    function test_onlySettledValuesAreCollected() {
        const table = {
            volume: {
                read: () => 43
            },
            battery: {
                read: () => undefined
            }
        };
        const own = {
            fontScale: 1
        };
        const values = SettingsValues.collect(["fontScale", "volume", "battery", "constructor", "nothing"], key => key === "fontScale", own, table);
        compare(JSON.stringify(values), '{"fontScale":1,"volume":43}');
    }

    function test_searchFindsTitlesTextsAndWords() {
        const all = [
            {
                title: "Night light",
                about: "Warmer colours",
                words: "blue eyes",
                page: "displays"
            },
            {
                title: "Größe",
                about: "",
                words: "",
                page: "dock"
            }
        ];
        const titles = query => SettingsPages.search(all, query).map(item => item.title).join();
        compare(titles("blue li"), "Night light");
        compare(titles("größ"), "Größe");
        compare(titles("shadow"), "");
        compare(SettingsPages.pageFor("dock_widgets"), "dock");
    }
}
