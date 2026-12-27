'use strict';

const FINAL_MACOS_26_RELEASE = '0.9.1.2';
const FINAL_MACOS_26_RELEASE_TAG = `v${FINAL_MACOS_26_RELEASE}`;
const NAVIGATOR_VERSION_PATTERN = /^v?(\d+)\.(\d+)\.(\d+)\.(\d+)$/;

function parseNavigatorVersion(version) {
    if (typeof version !== 'string') return null;
    const match = NAVIGATOR_VERSION_PATTERN.exec(version);
    if (!match) return null;
    const parts = match.slice(1).map(Number);
    return parts.every(Number.isSafeInteger) ? parts : null;
}

function navigatorMacOSRequirement(version) {
    const parts = parseNavigatorVersion(version);
    if (!parts) return null;

    const finalParts = parseNavigatorVersion(FINAL_MACOS_26_RELEASE);
    for (let index = 0; index < parts.length; index++) {
        if (parts[index] !== finalParts[index]) {
            return parts[index] > finalParts[index] ? 27 : 26;
        }
    }
    return 26;
}

module.exports = {
    FINAL_MACOS_26_RELEASE,
    FINAL_MACOS_26_RELEASE_TAG,
    parseNavigatorVersion,
    navigatorMacOSRequirement
};
