// YAML / JSON import and export for the editor (pure, no DOM).
// The parser covers the YAML subset Home Assistant dashboards use: block
// mappings and sequences, flow [..] and {..}, plain / single / double quoted
// scalars, | and > block scalars, comments. Anchors, aliases, tags and multiple
// documents are rejected (no alias expansion, so no "billion laughs").
// Scalars follow the YAML 1.2 core schema like the HA frontend: on/off/yes/no
// stay strings.

const YAML_MAX_BYTES = 512 * 1024;
const YAML_MAX_DEPTH = 40;
const YAML_MAX_NODES = 200000;

function YamlError(code, line) {
  this.code = code;
  this.line = line;
}

// ---- dump ----

const YAML_RESERVED = /^(?:null|true|false|~|yes|no|on|off|y|n)$/i;

function yamlKey(k) {
  return /^[A-Za-z_][A-Za-z0-9_]*$/.test(k) ? k : JSON.stringify(k);
}

function yamlScalar(v) {
  if (v === null || v === undefined) return "null";
  if (typeof v === "boolean") return v ? "true" : "false";
  if (typeof v === "number") return Number.isFinite(v) ? String(v) : "null";
  const s = String(v);
  if (
    s !== "" &&
    /^[A-Za-z_][A-Za-z0-9_ .()/%+°-]*$/.test(s) &&
    !YAML_RESERVED.test(s) &&
    s.trim() === s &&
    s.indexOf(": ") < 0 &&
    s.indexOf(" #") < 0
  ) {
    return s;
  }
  return JSON.stringify(s);
}

function yamlIsScalar(v) {
  return v === null || typeof v !== "object";
}

// Short arrays of scalars (or of scalar arrays, like pipe points) go on one line.
function yamlFlow(v) {
  if (!Array.isArray(v)) return null;
  const ok = v.every((x) => yamlIsScalar(x) || (Array.isArray(x) && x.every(yamlIsScalar)));
  if (!ok) return null;
  const text = "[" + v.map((x) => (Array.isArray(x) ? "[" + x.map(yamlScalar).join(", ") + "]" : yamlScalar(x))).join(", ") + "]";
  return text.length <= 120 || v.every((x) => Array.isArray(x)) ? text : null;
}

function yamlLines(v, indent, out) {
  const pad = " ".repeat(indent);
  if (Array.isArray(v)) {
    for (const item of v) {
      if (yamlIsScalar(item)) out.push(pad + "- " + yamlScalar(item));
      else {
        const flow = yamlFlow(item);
        if (flow !== null) {
          out.push(pad + "- " + flow);
          continue;
        }
        if (Array.isArray(item) && !item.length) {
          out.push(pad + "- []");
          continue;
        }
        if (!Array.isArray(item) && !Object.keys(item).length) {
          out.push(pad + "- {}");
          continue;
        }
        const sub = [];
        yamlLines(item, indent + 2, sub);
        out.push(pad + "- " + sub[0].slice(indent + 2));
        for (let i = 1; i < sub.length; i++) out.push(sub[i]);
      }
    }
    return;
  }
  for (const k of Object.keys(v)) {
    const val = v[k];
    if (yamlIsScalar(val)) {
      out.push(pad + yamlKey(k) + ": " + yamlScalar(val));
      continue;
    }
    const flow = yamlFlow(val);
    if (flow !== null) out.push(pad + yamlKey(k) + ": " + flow);
    else if (Array.isArray(val) && !val.length) out.push(pad + yamlKey(k) + ": []");
    else if (!Array.isArray(val) && !Object.keys(val).length) out.push(pad + yamlKey(k) + ": {}");
    else {
      out.push(pad + yamlKey(k) + ":");
      yamlLines(val, Array.isArray(val) ? indent : indent + 2, out);
    }
  }
}

function yamlDump(v) {
  const data = safeClone(v, 32);
  if (yamlIsScalar(data)) return yamlScalar(data) + "\n";
  const out = [];
  yamlLines(data, 0, out);
  return out.join("\n") + "\n";
}

// ---- parse ----

function yamlStripComment(s) {
  let q = null;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q === '"') {
      if (c === "\\") i++;
      else if (c === '"') q = null;
    } else if (q === "'") {
      if (c === "'") {
        if (s[i + 1] === "'") i++;
        else q = null;
      }
    } else if ((c === '"' || c === "'") && (i === 0 || " \t[{,:-".indexOf(s[i - 1]) >= 0)) {
      q = c;
    } else if (c === "#" && (i === 0 || s[i - 1] === " " || s[i - 1] === "\t")) {
      return s.slice(0, i);
    }
  }
  return s;
}

function yamlTokenize(text) {
  const raw = text.replace(/\r\n?/g, "\n").split("\n");
  const lines = [];
  raw.forEach((line, i) => {
    const no = i + 1;
    const m = /^( *)/.exec(line);
    const indent = m[1].length;
    if (line[indent] === "\t") throw new YamlError("yaml_tab", no);
    const body = yamlStripComment(line.slice(indent)).replace(/\s+$/, "");
    lines.push({ no, indent, text: body, raw: line, blank: body === "" });
  });
  // One document only: an optional leading "---", nothing after "..." or a second "---".
  let first = lines.findIndex((l) => !l.blank);
  if (first >= 0 && lines[first].indent === 0 && /^---(?:\s|$)/.test(lines[first].text)) {
    const rest = lines[first].text.slice(3).trim();
    if (rest) throw new YamlError("yaml_unsupported", lines[first].no);
    lines[first].blank = true;
    lines[first].text = "";
  }
  for (const l of lines) {
    if (!l.blank && l.indent === 0 && (/^---(?:\s|$)/.test(l.text) || /^\.\.\.(?:\s|$)/.test(l.text))) {
      throw new YamlError("yaml_multi_doc", l.no);
    }
  }
  return lines;
}

function yamlUnescape(body, no) {
  let out = "";
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (c !== "\\") {
      out += c;
      continue;
    }
    const e = body[++i];
    const simple = { n: "\n", t: "\t", r: "\r", "0": "\0", b: "\b", f: "\f", '"': '"', "\\": "\\", "/": "/", " ": " ", e: "\x1b" };
    if (Object.prototype.hasOwnProperty.call(simple, e)) out += simple[e];
    else if (e === "x" || e === "u" || e === "U") {
      const len = e === "x" ? 2 : e === "u" ? 4 : 8;
      const hex = body.slice(i + 1, i + 1 + len);
      if (!/^[0-9a-fA-F]+$/.test(hex) || hex.length !== len) throw new YamlError("yaml_syntax", no);
      const cp = parseInt(hex, 16);
      if (cp > 0x10ffff) throw new YamlError("yaml_syntax", no);
      out += String.fromCodePoint(cp);
      i += len;
    } else throw new YamlError("yaml_syntax", no);
  }
  return out;
}

function yamlPlain(s) {
  if (s === "" || s === "~" || /^(?:null|Null|NULL)$/.test(s)) return null;
  if (/^(?:true|True|TRUE)$/.test(s)) return true;
  if (/^(?:false|False|FALSE)$/.test(s)) return false;
  if (/^[-+]?(?:0|[1-9][0-9]*)$/.test(s) || /^[-+]?(?:\.[0-9]+|[0-9]+(?:\.[0-9]*)?)(?:[eE][-+]?[0-9]+)?$/.test(s)) {
    const n = Number(s);
    if (Number.isFinite(n)) return n;
  }
  return s;
}

function YamlParser(text) {
  this.lines = yamlTokenize(text);
  this.i = 0;
  this.nodes = 0;
}

YamlParser.prototype.count = function (no, depth) {
  if (++this.nodes > YAML_MAX_NODES || depth > YAML_MAX_DEPTH) throw new YamlError("yaml_too_big", no);
};

YamlParser.prototype.skip = function () {
  while (this.i < this.lines.length && this.lines[this.i].blank) this.i++;
  return this.i < this.lines.length ? this.lines[this.i] : null;
};

YamlParser.prototype.isSeq = function (l) {
  return l.text === "-" || l.text.startsWith("- ");
};

// Position of the mapping colon in a line, or -1.
YamlParser.prototype.keyColon = function (s) {
  if (s[0] === '"' || s[0] === "'") {
    const q = s[0];
    let i = 1;
    for (; i < s.length; i++) {
      if (q === '"' && s[i] === "\\") i++;
      else if (s[i] === q) {
        if (q === "'" && s[i + 1] === "'") i++;
        else break;
      }
    }
    const rest = s.slice(i + 1);
    const m = /^\s*:(?:\s|$)/.exec(rest);
    return m ? i + 1 + m[0].indexOf(":") : -1;
  }
  if (s[0] === "[" || s[0] === "{") return -1;
  const m = /:(?:\s|$)/.exec(s);
  return m ? m.index : -1;
};

YamlParser.prototype.parseKey = function (s, no) {
  s = s.trim();
  let k;
  if (s[0] === '"') k = yamlUnescape(s.slice(1, -1), no);
  else if (s[0] === "'") k = s.slice(1, -1).replace(/''/g, "'");
  else if (/^[&*!?|>%@`]/.test(s)) throw new YamlError("yaml_unsupported", no);
  else k = s;
  return k;
};

YamlParser.prototype.parseNode = function (indent, depth) {
  const l = this.skip();
  if (!l || l.indent < indent) return null;
  this.count(l.no, depth);
  if (this.isSeq(l)) return this.parseSeq(l.indent, depth);
  if (this.keyColon(l.text) >= 0) return this.parseMap(l.indent, depth);
  this.i++;
  return this.parseInline(l.text, l, depth);
};

YamlParser.prototype.parseSeq = function (indent, depth) {
  const out = [];
  for (;;) {
    const l = this.skip();
    if (!l || l.indent !== indent || !this.isSeq(l)) {
      if (l && l.indent > indent) throw new YamlError("yaml_indent", l.no);
      break;
    }
    this.count(l.no, depth);
    const rest = l.text.slice(1);
    const off = rest.length - rest.replace(/^ +/, "").length;
    const body = rest.slice(off);
    if (!body) {
      this.i++;
      const n = this.skip();
      out.push(n && n.indent > indent ? this.parseNode(n.indent, depth + 1) : null);
      continue;
    }
    // "- key: value" or "- - x": continue as a virtual line indented past the dash.
    l.indent = indent + 1 + off;
    l.text = body;
    out.push(this.parseNode(l.indent, depth + 1));
  }
  return out;
};

YamlParser.prototype.parseMap = function (indent, depth) {
  const out = {};
  const seen = new Set();
  for (;;) {
    const l = this.skip();
    if (!l || l.indent !== indent || this.isSeq(l)) {
      if (l && l.indent > indent) throw new YamlError("yaml_indent", l.no);
      break;
    }
    const c = this.keyColon(l.text);
    if (c < 0) throw new YamlError("yaml_syntax", l.no);
    this.count(l.no, depth);
    const key = this.parseKey(l.text.slice(0, c), l.no);
    if (seen.has(key)) throw new YamlError("yaml_dup_key", l.no);
    seen.add(key);
    const rest = l.text.slice(c + 1).trim();
    this.i++;
    let val;
    if (!rest) {
      const n = this.skip();
      if (n && n.indent > indent) val = this.parseNode(n.indent, depth + 1);
      else if (n && n.indent === indent && this.isSeq(n)) val = this.parseSeq(indent, depth + 1);
      else val = null;
    } else if (/^[|>][-+0-9]*$/.test(rest)) {
      val = this.parseBlock(rest, indent);
    } else {
      val = this.parseInline(rest, l, depth + 1);
    }
    if (!FORBIDDEN_KEYS.has(key)) out[key] = val;
  }
  return out;
};

YamlParser.prototype.parseBlock = function (head, indent) {
  const lines = [];
  let ind = -1;
  while (this.i < this.lines.length) {
    const l = this.lines[this.i];
    const rawIndent = /^( *)/.exec(l.raw)[1].length;
    const empty = l.raw.trim() === "";
    if (!empty && rawIndent <= indent) break;
    if (!empty && ind < 0) ind = rawIndent;
    if (!empty && rawIndent < ind) throw new YamlError("yaml_indent", l.no);
    lines.push(empty ? "" : l.raw.slice(ind));
    this.i++;
  }
  while (lines.length && lines[lines.length - 1] === "") lines.pop();
  let text;
  if (head[0] === "|") text = lines.join("\n");
  else {
    text = "";
    lines.forEach((s, k) => {
      if (k === 0) text = s;
      else if (s === "") text += "\n";
      else text += (text.endsWith("\n") || text === "" ? "" : " ") + s;
    });
  }
  if (head.indexOf("-") < 0 && text) text += "\n";
  return text;
};

YamlParser.prototype.parseInline = function (s, l, depth) {
  if (s[0] === "[" || s[0] === "{") {
    // A flow collection may continue on the following lines.
    let text = s;
    const balanced = (x) => {
      let d = 0;
      let q = null;
      for (let k = 0; k < x.length; k++) {
        const ch = x[k];
        if (q) {
          if (q === '"' && ch === "\\") k++;
          else if (ch === q) q = null;
        } else if (ch === '"' || ch === "'") q = ch;
        else if (ch === "[" || ch === "{") d++;
        else if (ch === "]" || ch === "}") d--;
      }
      return d <= 0;
    };
    while (!balanced(text)) {
      if (this.i >= this.lines.length) throw new YamlError("yaml_syntax", l.no);
      text += " " + this.lines[this.i].text.trim();
      this.i++;
    }
    const f = { s: text, p: 0, no: l.no };
    const v = this.flowValue(f, depth);
    this.flowWs(f);
    if (f.p !== f.s.length) throw new YamlError("yaml_syntax", l.no);
    return v;
  }
  if (s[0] === '"' || s[0] === "'") {
    const f = { s, p: 0, no: l.no };
    const v = this.flowQuoted(f);
    if (f.s.slice(f.p).trim()) throw new YamlError("yaml_syntax", l.no);
    return v;
  }
  if (/^[&*!%@`]/.test(s)) throw new YamlError("yaml_unsupported", l.no);
  if (s.startsWith("- ") || s === "-") throw new YamlError("yaml_syntax", l.no);
  return yamlPlain(s.trim());
};

YamlParser.prototype.flowWs = function (f) {
  while (f.p < f.s.length && /\s/.test(f.s[f.p])) f.p++;
};

YamlParser.prototype.flowQuoted = function (f) {
  const q = f.s[f.p];
  let k = f.p + 1;
  let body = "";
  for (; k < f.s.length; k++) {
    const ch = f.s[k];
    if (q === '"' && ch === "\\") {
      body += ch + f.s[k + 1];
      k++;
    } else if (ch === q) {
      if (q === "'" && f.s[k + 1] === "'") {
        body += "'";
        k++;
      } else break;
    } else body += ch;
  }
  if (k >= f.s.length) throw new YamlError("yaml_syntax", f.no);
  f.p = k + 1;
  return q === '"' ? yamlUnescape(body, f.no) : body;
};

YamlParser.prototype.flowValue = function (f, depth) {
  this.count(f.no, depth);
  this.flowWs(f);
  const c = f.s[f.p];
  if (c === "[") {
    f.p++;
    const out = [];
    for (;;) {
      this.flowWs(f);
      if (f.s[f.p] === "]") {
        f.p++;
        return out;
      }
      out.push(this.flowValue(f, depth + 1));
      this.flowWs(f);
      if (f.s[f.p] === ",") f.p++;
      else if (f.s[f.p] !== "]") throw new YamlError("yaml_syntax", f.no);
    }
  }
  if (c === "{") {
    f.p++;
    const out = {};
    const seen = new Set();
    for (;;) {
      this.flowWs(f);
      if (f.s[f.p] === "}") {
        f.p++;
        return out;
      }
      let key;
      if (f.s[f.p] === '"' || f.s[f.p] === "'") key = this.flowQuoted(f);
      else {
        const m = /^[^:,{}[\]]*/.exec(f.s.slice(f.p));
        key = m[0].trim();
        f.p += m[0].length;
        if (/^[&*!]/.test(key)) throw new YamlError("yaml_unsupported", f.no);
      }
      this.flowWs(f);
      let val = null;
      if (f.s[f.p] === ":") {
        f.p++;
        this.flowWs(f);
        val = f.s[f.p] === "," || f.s[f.p] === "}" ? null : this.flowValue(f, depth + 1);
      }
      if (seen.has(key)) throw new YamlError("yaml_dup_key", f.no);
      seen.add(key);
      if (!FORBIDDEN_KEYS.has(key)) out[key] = val;
      this.flowWs(f);
      if (f.s[f.p] === ",") f.p++;
      else if (f.s[f.p] !== "}") throw new YamlError("yaml_syntax", f.no);
    }
  }
  if (c === '"' || c === "'") return this.flowQuoted(f);
  if (c === undefined) throw new YamlError("yaml_syntax", f.no);
  const m = /^[^,{}[\]]*/.exec(f.s.slice(f.p));
  f.p += m[0].length;
  const s = m[0].trim();
  if (/^[&*!%@`]/.test(s)) throw new YamlError("yaml_unsupported", f.no);
  return yamlPlain(s);
};

// Parses YAML text. Returns { ok: true, value } or { ok: false, code, line }.
function yamlParse(text) {
  try {
    if (typeof text !== "string") return { ok: false, code: "import_empty", line: 0 };
    const p = new YamlParser(text);
    const first = p.skip();
    if (!first) return { ok: false, code: "import_empty", line: 0 };
    const v = p.parseNode(first.indent, 0);
    const extra = p.skip();
    if (extra) return { ok: false, code: extra.indent < first.indent ? "yaml_indent" : "yaml_syntax", line: extra.no };
    return { ok: true, value: v };
  } catch (e) {
    if (e instanceof YamlError) return { ok: false, code: e.code, line: e.line };
    return { ok: false, code: "yaml_syntax", line: 0 };
  }
}

// Import: JSON or YAML text -> raw card config. Checks the size, parses, and
// validates with normalizeConfig. Result: { ok, config, errors, format } or
// { ok: false, code, line }. `config` is the raw (cleaned) object.
function edImportText(text) {
  if (typeof text !== "string" || !text.trim()) return { ok: false, code: "import_empty", line: 0 };
  let bytes = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c < 0x80) bytes += 1;
    else if (c < 0x800) bytes += 2;
    else if (c >= 0xd800 && c <= 0xdbff && i + 1 < text.length && text.charCodeAt(i + 1) >= 0xdc00 && text.charCodeAt(i + 1) <= 0xdfff) {
      bytes += 4;
      i++;
    } else bytes += 3;
    if (bytes > YAML_MAX_BYTES) return { ok: false, code: "import_too_big", line: 0, params: { kb: YAML_MAX_BYTES / 1024 } };
  }
  const s = text.trim();
  let value;
  let format;
  if (s[0] === "{") {
    try {
      value = JSON.parse(s);
      format = "json";
    } catch (e) {
      value = undefined;
    }
  }
  if (format !== "json") {
    const r = yamlParse(text);
    if (!r.ok) return r;
    value = r.value;
    format = "yaml";
  }
  if (!isPlainObject(value)) return { ok: false, code: "import_not_object", line: 0 };
  const clean = safeClone(value, 16);
  const res = normalizeConfig(clean);
  if (res.fatal) return { ok: false, code: "import_not_object", line: 0 };
  return { ok: true, config: clean, errors: res.errors, format };
}

// Export text of the editor document (card config incl. type).
function edExportText(doc, format) {
  const out = edOutput(doc);
  return format === "json" ? JSON.stringify(out, null, 2) + "\n" : yamlDump(out);
}
