/**
 * Port of python.c conversion logic for the web API.
 */

function indent(level) {
  return "    ".repeat(level);
}

function normalizeLines(code) {
  const lines = code.split(/\r?\n/).map((l) => l.trimEnd());
  while (lines.length > 0 && lines[lines.length - 1].trim() === "") {
    lines.pop();
  }
  return lines;
}

function pythonToC(lines) {
  const out = [];
  out.push("#include <stdio.h>\n\n");
  out.push("int main() {\n");

  let indentLevel = 1;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.includes("print(")) {
      const match = line.match(/print\(([^)]+)\)/);
      const temp = match ? match[1] : "";
      out.push(indent(indentLevel) + `printf("%s\\n", ${temp});\n`);
    } else if (line.includes("input(")) {
      const match = line.match(/^([^=]+)\s*=\s*input\s*\(\s*\)/);
      const varName = match ? match[1].trim() : "x";
      out.push(indent(indentLevel) + `int ${varName};\n`);
      out.push(indent(indentLevel) + `scanf("%d", &${varName});\n`);
    } else if (/^if\s+/.test(line)) {
      const match = line.match(/^if\s+(.+)/);
      let condition = match ? match[1] : "";
      if (condition.endsWith(":")) condition = condition.slice(0, -1);
      out.push(indent(indentLevel) + `if (${condition}) {\n`);
      indentLevel++;
    } else if (/^else\s*:/.test(line)) {
      indentLevel--;
      out.push(indent(indentLevel) + "} else {\n");
      indentLevel++;
    } else if (/^while\s+/.test(line)) {
      const match = line.match(/^while\s+(.+)/);
      let condition = match ? match[1] : "";
      if (condition.endsWith(":")) condition = condition.slice(0, -1);
      out.push(indent(indentLevel) + `while (${condition}) {\n`);
      indentLevel++;
    } else if (/^for\s+/.test(line)) {
      const match = line.match(/for\s+(\S+)\s+in\s+range\s*\(\s*(\d+)\s*,\s*(\d+)\s*\)\s*:/);
      if (match) {
        const [, varName, start, end] = match;
        out.push(
          indent(indentLevel) +
            `for(int ${varName}=${start}; ${varName}<${end}; ${varName}++) {\n`
        );
        indentLevel++;
      } else {
        out.push(indent(indentLevel) + `${line};\n`);
      }
    } else {
      out.push(indent(indentLevel) + `${line};\n`);
    }
  }

  while (indentLevel > 1) {
    indentLevel--;
    out.push(indent(indentLevel) + "}\n");
  }

  out.push("\n    return 0;\n");
  out.push("}\n");
  return out.join("");
}

function cToPython(lines) {
  const out = [];
  let indentLevel = 0;

  for (const rawLine of lines) {
    let line = rawLine.trim();
    if (!line) continue;

    if (line.endsWith(";")) line = line.slice(0, -1);

    if (line.includes("}")) {
      indentLevel = Math.max(0, indentLevel - 1);
      continue;
    }

    const prefix = indent(indentLevel);

    if (line.includes("printf")) {
      const match = line.match(/printf\("%s\\n",\s*(.+)/);
      const temp = match ? match[1].trim() : "";
      out.push(prefix + `print(${temp})\n`);
    } else if (line.includes("scanf")) {
      const match = line.match(/scanf\("%d",\s*&([^)]+)\)/);
      const varName = match ? match[1].trim() : "x";
      out.push(prefix + `${varName} = int(input())\n`);
    } else if (/^if\s*\(/.test(line)) {
      const match = line.match(/if\s*\(([^)]+)\)/);
      const condition = match ? match[1] : "";
      out.push(prefix + `if ${condition}:\n`);
      indentLevel++;
    } else if (/^else\b/.test(line)) {
      out.push(prefix + "else:\n");
      indentLevel++;
    } else if (/^while\s*\(/.test(line)) {
      const match = line.match(/while\s*\(([^)]+)\)/);
      const condition = match ? match[1] : "";
      out.push(prefix + `while ${condition}:\n`);
      indentLevel++;
    } else if (/^for\s*\(/.test(line)) {
      const match = line.match(/for\s*\(\s*int\s+([^=]+)=\s*(\d+)\s*;\s*[^<]+<\s*(\d+)/);
      if (match) {
        const [, varName, start, end] = match;
        out.push(prefix + `for ${varName.trim()} in range(${start},${end}):\n`);
        indentLevel++;
      } else {
        out.push(prefix + `${line}\n`);
      }
    } else if (line.includes("#include")) {
      continue;
    } else if (line.includes("int main()")) {
      continue;
    } else if (line.includes("return 0")) {
      continue;
    } else if (/\bint\s+/.test(line)) {
      const assignMatch = line.match(/int\s+([^=]+)=\s*(\S+)/);
      if (assignMatch) {
        out.push(prefix + `${assignMatch[1].trim()} = ${assignMatch[2]}\n`);
      } else {
        out.push(prefix + `${line}\n`);
      }
    } else {
      out.push(prefix + `${line}\n`);
    }
  }

  return out.join("");
}

function convert(direction, code) {
  const lines = normalizeLines(code);

  if (direction === "python-to-c" || direction === 1) {
    return pythonToC(lines);
  }
  if (direction === "c-to-python" || direction === 2) {
    return cToPython(lines);
  }
  throw new Error("Invalid direction. Use python-to-c or c-to-python.");
}

module.exports = { convert, pythonToC, cToPython };
