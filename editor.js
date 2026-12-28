/* SPDX-License-Identifier: GPL-2.0-or-later */
(() => {
  const h = wp.element.createElement;
  const {SelectControl, ToggleControl} = wp.components;
  const {__} = wp.i18n;
  const options = Array.from({length: 18}, (_, i) => {
    const value = (i + 1) / 2;
    return {label: value.toFixed(1), value: String(value)};
  });
  wp.blocks.registerBlockType("beacon/band-planner", {
    edit({attributes, setAttributes}) {
      function bandSelect(label, key, values) {
        return h(SelectControl, {label, value: String(attributes[key]), options: values,
          onChange: value => setAttributes({[key]: Number(value)})});
      }
      return h("div", wp.blockEditor.useBlockProps(),
        h("h3", null, __("Beacon Band Calculator and Target Planner for IELTS", "beacon-band-calculator-for-ielts")),
        bandSelect(__("Starting overall target", "beacon-band-calculator-for-ielts"), "target", options),
        bandSelect(__("Starting minimum in each skill", "beacon-band-calculator-for-ielts"), "minimum", [{label: __("None", "beacon-band-calculator-for-ielts"), value: "0"}, ...options]),
        h(ToggleControl, {
          label: __("Show a credit link to IELTSBeacon.com below this calculator", "beacon-band-calculator-for-ielts"),
          checked: attributes.credit,
          onChange: value => setAttributes({credit: value})
        }));
    },
    save() { return null; }
  });
})();
