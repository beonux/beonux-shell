.pragma library

// The values of several settings in one object. `own` holds the settings that are kept, `table` those of
// LiveSettings. A name that neither knows is left out, and so is a value this computer does not have.
function collect(names, hasSetting, own, table) {
    const values = {};
    for (const name of names) {
        if (hasSetting(name))
            values[name] = own[name];
        else if (Object.prototype.hasOwnProperty.call(table, name))
            values[name] = table[name].read();
    }
    return values;
}
