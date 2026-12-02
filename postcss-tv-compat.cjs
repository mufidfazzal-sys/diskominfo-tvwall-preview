const postcss = require("postcss");
const lightningcss = require("lightningcss");

function splitTopLevelSpaces(value) {
  const parts = [];
  let current = "";
  let depth = 0;
  for (let i = 0; i < value.length; i += 1) {
    const ch = value[i];
    if (ch === "(") depth += 1;
    else if (ch === ")" && depth > 0) depth -= 1;
    if (/\s/.test(ch) && depth === 0) {
      if (current) {
        parts.push(current);
        current = "";
      }
    } else {
      current += ch;
    }
  }
  if (current) parts.push(current);
  return parts;
}

function expandInsetDecl(decl) {
  const parts = splitTopLevelSpaces(decl.value.trim());
  if (parts.length === 0 || parts.length > 4) return;
  const [a, b, c, d] = parts;
  const top = a;
  const right = b !== undefined ? b : a;
  const bottom = c !== undefined ? c : a;
  const left = d !== undefined ? d : right;
  decl.cloneBefore({ prop: "top", value: top });
  decl.cloneBefore({ prop: "right", value: right });
  decl.cloneBefore({ prop: "bottom", value: bottom });
  decl.cloneBefore({ prop: "left", value: left });
  decl.remove();
}

function unwrapCompatAtRules(container) {
  let changed = true;
  while (changed) {
    changed = false;
    container.walkAtRules((atRule) => {
      const isLayer = atRule.name === "layer";
      const isTwPropertiesGuard =
        atRule.name === "supports" &&
        atRule.params.includes("-webkit-hyphens") &&
        atRule.params.includes("margin-trim");

      if (!isLayer && !isTwPropertiesGuard) return;

      if (atRule.nodes && atRule.nodes.length > 0) {
        atRule.replaceWith(atRule.nodes);
      } else {
        atRule.remove();
      }
      changed = true;
    });
  }
}

module.exports = () => ({
  postcssPlugin: "postcss-tv-compat",
  Once(root, { result }) {
    unwrapCompatAtRules(root);

    const compiled = lightningcss.transform({
      filename: result.opts.from || "globals.css",
      code: Buffer.from(root.toString(), "utf8"),
      minify: false,
      targets: {
        // LG webOS 5.0 (2020) uses Chromium 68; covers webOS 5/6/22/23/24+
        chrome: 68 << 16,
      },
    });

    const parsed = postcss.parse(compiled.code.toString("utf8"), {
      from: result.opts.from,
    });

    parsed.walkDecls((decl) => {
      if (decl.prop === "inset") {
        expandInsetDecl(decl);
        return;
      }
      if (
        (decl.prop === "height" ||
          decl.prop === "min-height" ||
          decl.prop === "max-height") &&
        /\bdvh\b/.test(decl.value)
      ) {
        decl.cloneBefore({ value: decl.value.replace(/\bdvh\b/g, "vh") });
      }
      if (decl.prop === "overflow-x" && decl.value === "clip") {
        decl.cloneBefore({ value: "hidden" });
      }
    });

    root.removeAll();
    root.append(parsed.nodes);
  },
});

module.exports.postcss = true;
