import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// Many cameras read only dark on light. In the dark look the codes were light on dark.
for (const path of ["Modals/QRGeneratorModal.qml", "Modules/Network/WifiQRCodeDialog.qml"]) {
    test(`${path} shows its code black on a white card in both looks`, () => {
        const text = readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
        const shown = [...text.matchAll(/source: root\.(\w+QrCodePath)/g)].map(found => found[1]);
        assert.deepEqual(shown, ["normalQrCodePath"]);
        assert.ok(!text.includes("colorization"), "the code takes a colour of the theme");
        const card = text.slice(text.lastIndexOf("Rectangle {", text.indexOf("source: root.normalQrCodePath")));
        assert.match(card, /^Rectangle \{[^{}]*color: "#ffffff"/);
    });
}
