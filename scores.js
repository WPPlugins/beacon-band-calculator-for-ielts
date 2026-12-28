/* SPDX-License-Identifier: GPL-2.0-or-later */
(() => {
  "use strict";
  // Minimum raw marks for bands 0, 1, 1.5, ... 9 in the public IELTSBeacon calculator.
  const thresholds = {
    listening: [0,1,2,3,4,6,8,10,13,16,18,23,26,30,32,35,37,39],
    academic:  [0,1,2,3,4,6,8,10,13,15,19,23,27,30,33,35,37,39],
    general:   [0,1,3,4,6,9,12,15,19,23,27,30,32,34,36,37,39,40]
  };
  const skills = ["Listening", "Reading", "Writing", "Speaking"];
  const validBand = value => Number.isInteger(value * 2) && Number.isFinite(value) && value >= 0 && value <= 9;

  function rawBand(marks, table) {
    if (!Number.isInteger(marks) || marks < 0 || marks > 40 || !Object.hasOwn(thresholds, table)) return null;
    const position = thresholds[table].filter(minimum => marks >= minimum).length - 1;
    return position === 0 ? 0 : (position + 1) / 2;
  }
  function overall(bands) {
    if (bands.length !== 4 || !bands.every(validBand)) return null;
    const total = bands.reduce((sum, value) => sum + value, 0);
    return Math.round(total / 2) / 2;
  }
  function plan(bands, focus, target, floor) {
    if (bands.length !== 4 || !Number.isInteger(focus) || focus < 0 || focus > 3 ||
        !validBand(target) || !validBand(floor)) return {status: "incomplete"};
    const other = bands.filter((_, index) => index !== focus);
    if (!other.every(validBand)) return {status: "incomplete"};
    const blockers = skills.filter((_, index) => index !== focus && bands[index] < floor);
    if (blockers.length) return {status: "floor", blockers};
    const candidate = bands.slice();
    for (let band = floor; band <= 9; band += 0.5) {
      candidate[focus] = band;
      const result = overall(candidate);
      if (result >= target) return {status: "possible", required: band, result};
    }
    return {status: "unreachable", maximum: overall(candidate)};
  }
  const api = {skills, validBand, rawBand, overall, plan};
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else window.IELTSBeaconBandMath = api;
})();
