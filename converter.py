"""Port of python.c conversion logic for the web API."""

import re


def _indent(level: int) -> str:
    return "    " * level


def _normalize_lines(code: str) -> list[str]:
    lines = [ln.rstrip("\r") for ln in code.splitlines()]
    while lines and not lines[-1].strip():
        lines.pop()
    return [ln.strip() for ln in lines if ln.strip()]


def python_to_c(lines: list[str]) -> str:
    out: list[str] = []
    out.append("#include <stdio.h>\n\n")
    out.append("int main() {\n")

    indent_level = 1

    for line in lines:
        if "print(" in line:
            m = re.search(r"print\(([^)]+)\)", line)
            temp = m.group(1) if m else ""
            out.append(_indent(indent_level) + f'printf("%s\\n", {temp});\n')
        elif "input(" in line:
            m = re.match(r"^([^=]+)\s*=\s*input\s*\(\s*\)", line)
            var_name = m.group(1).strip() if m else "x"
            out.append(_indent(indent_level) + f"int {var_name};\n")
            out.append(_indent(indent_level) + f'scanf("%d", &{var_name});\n')
        elif re.match(r"^if\s+", line):
            m = re.match(r"^if\s+(.+)", line)
            condition = m.group(1) if m else ""
            if condition.endswith(":"):
                condition = condition[:-1]
            out.append(_indent(indent_level) + f"if ({condition}) {{\n")
            indent_level += 1
        elif re.match(r"^else\s*:", line):
            indent_level -= 1
            out.append(_indent(indent_level) + "} else {\n")
            indent_level += 1
        elif re.match(r"^while\s+", line):
            m = re.match(r"^while\s+(.+)", line)
            condition = m.group(1) if m else ""
            if condition.endswith(":"):
                condition = condition[:-1]
            out.append(_indent(indent_level) + f"while ({condition}) {{\n")
            indent_level += 1
        elif re.match(r"^for\s+", line):
            m = re.search(
                r"for\s+(\S+)\s+in\s+range\s*\(\s*(\d+)\s*,\s*(\d+)\s*\)\s*:", line
            )
            if m:
                var_name, start, end = m.group(1), m.group(2), m.group(3)
                out.append(
                    _indent(indent_level)
                    + f"for(int {var_name}={start}; {var_name}<{end}; {var_name}++) {{\n"
                )
                indent_level += 1
            else:
                out.append(_indent(indent_level) + f"{line};\n")
        else:
            out.append(_indent(indent_level) + f"{line};\n")

    while indent_level > 1:
        indent_level -= 1
        out.append(_indent(indent_level) + "}\n")

    out.append("\n    return 0;\n")
    out.append("}\n")
    return "".join(out)


def c_to_python(lines: list[str]) -> str:
    out: list[str] = []
    indent_level = 0

    for raw in lines:
        line = raw.strip()
        if not line:
            continue

        if line.endswith(";"):
            line = line[:-1]

        if "}" in line:
            indent_level = max(0, indent_level - 1)
            continue

        prefix = _indent(indent_level)

        if "printf" in line:
            m = re.search(r'printf\("%s\\n",\s*(.+)', line)
            temp = m.group(1).strip() if m else ""
            out.append(prefix + f"print({temp})\n")
        elif "scanf" in line:
            m = re.search(r'scanf\("%d",\s*&([^)]+)\)', line)
            var_name = m.group(1).strip() if m else "x"
            out.append(prefix + f"{var_name} = int(input())\n")
        elif re.match(r"^if\s*\(", line):
            m = re.search(r"if\s*\(([^)]+)\)", line)
            condition = m.group(1) if m else ""
            out.append(prefix + f"if {condition}:\n")
            indent_level += 1
        elif re.match(r"^else\b", line):
            out.append(prefix + "else:\n")
            indent_level += 1
        elif re.match(r"^while\s*\(", line):
            m = re.search(r"while\s*\(([^)]+)\)", line)
            condition = m.group(1) if m else ""
            out.append(prefix + f"while {condition}:\n")
            indent_level += 1
        elif re.match(r"^for\s*\(", line):
            m = re.search(
                r"for\s*\(\s*int\s+([^=]+)=\s*(\d+)\s*;\s*[^<]+<\s*(\d+)", line
            )
            if m:
                var_name, start, end = m.group(1).strip(), m.group(2), m.group(3)
                out.append(prefix + f"for {var_name} in range({start},{end}):\n")
                indent_level += 1
            else:
                out.append(prefix + f"{line}\n")
        elif "#include" in line:
            continue
        elif "int main()" in line:
            continue
        elif "return 0" in line:
            continue
        elif re.search(r"\bint\s+", line):
            m = re.search(r"int\s+([^=]+)=\s*(\S+)", line)
            if m:
                out.append(prefix + f"{m.group(1).strip()} = {m.group(2)}\n")
            else:
                out.append(prefix + f"{line}\n")
        else:
            out.append(prefix + f"{line}\n")

    return "".join(out)


def convert(direction: str, code: str) -> str:
    lines = _normalize_lines(code)

    if direction in ("python-to-c", "1"):
        return python_to_c(lines)
    if direction in ("c-to-python", "2"):
        return c_to_python(lines)
    raise ValueError("Invalid direction. Use python-to-c or c-to-python.")
