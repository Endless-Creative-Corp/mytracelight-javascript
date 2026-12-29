const mytracelightCarrier = window?.__MYTRACELIGHT__;

/**
 * Simulate an SDK that still uses hubs obtaining the hub from the global mytracelight carrier
 * and checking for the hub version.
 */
const res = mytracelightCarrier.hub?.isOlderThan(7);

// Write back result into the document
document.getElementById('olderThan').innerText = res;
