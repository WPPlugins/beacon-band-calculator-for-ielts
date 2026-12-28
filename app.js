/* SPDX-License-Identifier: GPL-2.0-or-later */
(() => {
  "use strict";
  if (customElements.get("beacon-band-planner")) return;
  const {skills, validBand, rawBand, overall, plan} = window.IELTSBeaconBandMath;
  const bandText = value => value.toFixed(1);
  const asNumber = value => value === "" || value == null ? null : Number(value);
  const preferenceKey = "beacon-band-target-v1";
  const scoreOptions = (end, step) => Array.from({length: end / step + 1}, (_, i) => {
    const value = i * step;
    return new Option(step === 1 ? String(value) : bandText(value), String(value));
  });
  function selectOptions(select, raw, prompt) {
    select.replaceChildren(new Option(prompt, ""), ...scoreOptions(raw ? 40 : 9, raw ? 1 : 0.5));
  }
  function choice(el, value, fallback) {
    const number = asNumber(value);
    el.value = String(validBand(number) ? number : fallback);
  }
  class BeaconPlanner extends HTMLElement {
    connectedCallback() {
      if (this.querySelector(".ibp")) return;
      const isExtension = ["chrome-extension:", "moz-extension:"].includes(location.protocol);
      this.innerHTML = `
        <section class="ibp" aria-label="Band calculator and target planner">
          <header class="ibp-head"><span class="ibp-mark" aria-hidden="true">b</span>
            <div><div class="ibp-brand">IELTSBeacon</div><h2>Band calculator <span>&amp; target planner</span></h2></div>
          </header>
          <nav class="ibp-tabs" aria-label="Choose a tool">
            <button type="button" data-action="calculator" aria-pressed="true">Calculate my band</button>
            <button type="button" data-action="planner" aria-pressed="false">Plan my target</button>
          </nav>
          <div class="ibp-main">
            <div class="ibp-form">
              <h3>Your scores</h3>
              <label class="ibp-field">Score format<select data-id="unit"><option value="band">Four skill bands</option><option value="raw">Listening and Reading marks out of 40</option></select></label>
              <label class="ibp-field" data-box="track" hidden>Test type<select data-id="track"><option value="academic">Academic</option><option value="general">General Training</option></select></label>
              <div class="ibp-skills"></div>
              <div class="ibp-links"><button type="button" data-action="example">Use example scores</button><button type="button" data-action="clear">Clear scores</button></div>
              <div class="ibp-goals" hidden>
                <h3>Your target</h3>
                <div class="ibp-grid">
                  <label class="ibp-field">Overall target<select data-id="target"></select></label>
                  <label class="ibp-field">Minimum in each skill<select data-id="floor"></select></label>
                </div>
                <label class="ibp-field">Skill to work on<select data-id="focus"></select></label>
              </div>
            </div>
            <div class="ibp-side"><div class="ibp-result" role="status" aria-live="polite" aria-atomic="true">
              <div class="ibp-result-label"></div><div class="ibp-value"></div><p class="ibp-detail"></p>
            </div><p class="ibp-note" hidden>Reading and Listening bands from raw marks are estimates. The exact marks can vary by test.</p></div>
          </div>
        </section>`;
      const q = selector => this.querySelector(selector);
      if (this.dataset.surface === "wordpress") {
        q(".ibp-mark").remove();
        q(".ibp-brand").remove();
      }
      const field = id => q('[data-id="' + id + '"]');
      const unit = field("unit"), track = field("track"), focus = field("focus");
      const target = field("target"), floor = field("floor");
      const skillHost = q(".ibp-skills");
      const skillInputs = skills.map((skill, index) => {
        const label = document.createElement("label");
        label.className = "ibp-field";
        const title = document.createElement("span");
        title.textContent = skill;
        const input = document.createElement("select");
        input.dataset.skill = String(index);
        const estimate = document.createElement("small");
        label.append(title, input, estimate);
        skillHost.append(label);
        selectOptions(input, false, "Choose band");
        return {input, estimate, title};
      });
      focus.replaceChildren(...skills.map((s, i) => new Option(s, String(i))));
      focus.value = "2";
      target.replaceChildren(...scoreOptions(9, 0.5).filter(o => Number(o.value) > 0));
      floor.replaceChildren(new Option("None", "0"), ...scoreOptions(9, 0.5).filter(o => Number(o.value) > 0));
      let saved = {};
      if (isExtension) {
        try { saved = JSON.parse(localStorage.getItem(preferenceKey)) || {}; } catch {}
      }
      choice(target, saved.target ?? this.dataset.target, 7);
      choice(floor, saved.floor ?? this.dataset.floor, 0);
      if (!target.value) target.value = "7";
      if (!floor.value) floor.value = "0";
      if (this.dataset.credit === "yes" || isExtension) {
        const footer = document.createElement("footer");
        footer.className = "ibp-footer";
        const link = document.createElement("a");
        link.href = "https://ieltsbeacon.com/";
        link.target = "_blank";
        link.rel = this.dataset.surface === "wordpress" ? "nofollow noopener" : "noopener";
        link.textContent = "IELTSBeacon.com";
        footer.append("Free IELTS Preparation on ", link);
        q(".ibp").append(footer);
      }
      let mode = "calculator";
      let lastUnit = "band";
      const memory = {band: ["",""], raw: ["",""]};
      function updateUnit() {
        const next = unit.value;
        for (let i = 0; i < 2; i++) {
          const {input} = skillInputs[i];
          memory[lastUnit][i] = input.value;
          selectOptions(input, next === "raw", next === "raw" ? "Choose marks" : "Choose band");
          input.value = memory[next][i];
        }
        lastUnit = next;
      }
      function paint() {
        const raw = unit.value === "raw";
        const planner = mode === "planner";
        const chosen = Number(focus.value);
        q('[data-box="track"]').hidden = !raw;
        q(".ibp-note").hidden = !raw;
        q(".ibp-goals").hidden = !planner;
        for (const name of ["calculator", "planner"]) {
          q('[data-action="' + name + '"]').setAttribute("aria-pressed", String(mode === name));
        }
        const bands = skillInputs.map(({input, title, estimate}, i) => {
          const number = asNumber(input.value);
          const fromMarks = raw && i < 2;
          const value = fromMarks ? rawBand(number, i === 0 ? "listening" : track.value) : number;
          title.textContent = skills[i] + (fromMarks ? " (out of 40)" : "");
          const parts = [];
          if (fromMarks && value !== null) parts.push("Estimated band " + bandText(value));
          if (planner && i === chosen) parts.push("Optional in the planner");
          estimate.textContent = parts.join(". ");
          return value;
        });
        let label = "Overall band", value = "—", detail;
        if (!planner) {
          const result = overall(bands);
          detail = "Enter your four scores to see your overall band.";
          if (result !== null) {
            const mean = bands.reduce((a, b) => a + b, 0) / 4;
            label = raw ? "Estimated overall band" : "Overall band";
            value = bandText(result);
            detail = "Your four scores average " + mean + ". Rounded to the nearest half band, that gives " + value + ".";
          }
        } else {
          label = skills[chosen] + " band needed";
          const result = plan(bands, chosen, Number(target.value), Number(floor.value));
          detail = "Enter the other three skill scores. You can leave " + skills[chosen] + " blank.";
          if (result.status === "floor") {
            label = "More than one skill to check";
            detail = "To meet your minimum, " + result.blockers.join(" and ") + " must also reach " + bandText(Number(floor.value)) + ".";
          } else if (result.status === "unreachable") {
            label = "Target out of reach";
            detail = "Even with 9.0 in " + skills[chosen] + ", your overall would be " + bandText(result.maximum) + ". Try improving another skill too.";
          } else if (result.status === "possible") {
            value = bandText(result.required);
            detail = "With the other scores as entered, " + value + " in " + skills[chosen] + " gives " + bandText(result.result) + " overall and meets your minimum.";
            if (bands[chosen] !== null && bands[chosen] >= result.required) detail = "Your current scores already meet this target. " + detail;
          }
        }
        q(".ibp-result-label").textContent = label;
        q(".ibp-value").textContent = value;
        q(".ibp-detail").textContent = detail;
      }
      this.addEventListener("change", event => {
        if (event.target === unit) updateUnit();
        if (isExtension && [floor, target].includes(event.target)) {
          try { localStorage.setItem(preferenceKey, JSON.stringify({target: target.value, floor: floor.value})); } catch {}
        }
        paint();
      });
      this.addEventListener("click", event => {
        const action = event.target.closest("button")?.dataset.action;
        if (!action) return;
        if (action === "example") {
          const example = unit.value === "band" ? [7.5,7,6,6.5] : [32,track.value === "general" ? 34 : 30,6,6.5];
          skillInputs.forEach(({input}, i) => { input.value = String(example[i]); });
        } else if (action === "clear") {
          for (const row of skillInputs) row.input.value = "";
          memory.raw.fill(""); memory.band.fill("");
        } else mode = action;
        paint();
      });
      paint();
    }
  }
  customElements.define("beacon-band-planner", BeaconPlanner);
})();
