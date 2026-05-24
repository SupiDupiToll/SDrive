type RtfStyle = {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  fontSizeHalfPoints: number | null;
};

type RtfState = RtfStyle & {
  skip: boolean;
  ucSkip: number;
  seenControlWord: boolean;
  pendingFallbackChars: number;
};

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function styleToHtml(style: RtfStyle, text: string) {
  if (!text) {
    return "";
  }

  const tags: string[] = [];
  const closers: string[] = [];

  if (style.bold) {
    tags.push("<strong>");
    closers.unshift("</strong>");
  }

  if (style.italic) {
    tags.push("<em>");
    closers.unshift("</em>");
  }

  if (style.underline) {
    tags.push("<u>");
    closers.unshift("</u>");
  }

  if (style.fontSizeHalfPoints) {
    const sizeRem = Math.max(0.75, Math.min(2.5, style.fontSizeHalfPoints / 24));
    tags.push(`<span style="font-size:${sizeRem}rem">`);
    closers.unshift("</span>");
  }

  return `${tags.join("")}${escapeHtml(text)}${closers.join("")}`;
}

function decodeHexByte(value: string) {
  const parsed = Number.parseInt(value, 16);
  return Number.isFinite(parsed) ? String.fromCharCode(parsed) : "";
}

function decodeSignedCodePoint(value: number) {
  if (!Number.isFinite(value)) {
    return "";
  }

  const normalized = value < 0 ? 65536 + value : value;
  if (normalized <= 0 || normalized > 0x10ffff) {
    return "";
  }

  return String.fromCodePoint(normalized);
}

function createDefaultState(): RtfState {
  return {
    bold: false,
    italic: false,
    underline: false,
    fontSizeHalfPoints: null,
    skip: false,
    ucSkip: 1,
    seenControlWord: false,
    pendingFallbackChars: 0,
  };
}

const SKIPPED_DESTINATIONS = new Set([
  "fonttbl",
  "colortbl",
  "stylesheet",
  "info",
  "pict",
  "header",
  "footer",
  "datastore",
  "filetbl",
  "xmlnstbl",
]);

function flushText(
  paragraphSegments: string[],
  buffer: string,
  state: RtfStyle,
) {
  if (!buffer) {
    return "";
  }

  paragraphSegments.push(styleToHtml(state, buffer));
  return "";
}

function flushParagraph(paragraphs: string[], paragraphSegments: string[]) {
  paragraphs.push(paragraphSegments.join(""));
  paragraphSegments.length = 0;
}

export function rtfToHtml(input: string) {
  const source = input.replaceAll("\r\n", "\n").replaceAll("\r", "\n");
  const paragraphs: string[] = [];
  const paragraphSegments: string[] = [];
  const stateStack: RtfState[] = [createDefaultState()];
  let buffer = "";

  const currentState = () => stateStack[stateStack.length - 1];

  const commitBuffer = () => {
    buffer = flushText(paragraphSegments, buffer, currentState());
  };

  const commitParagraph = () => {
    commitBuffer();
    flushParagraph(paragraphs, paragraphSegments);
  };

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    const state = currentState();

    if (state.skip) {
      if (char === "{") {
        stateStack.push({ ...state, skip: true, seenControlWord: false, pendingFallbackChars: 0 });
      } else if (char === "}") {
        stateStack.pop();
      }
      continue;
    }

    if (state.pendingFallbackChars > 0) {
      state.pendingFallbackChars -= 1;
      continue;
    }

    if (char === "{") {
      stateStack.push({
        ...state,
        skip: false,
        seenControlWord: false,
        pendingFallbackChars: 0,
      });
      continue;
    }

    if (char === "}") {
      commitBuffer();
      if (stateStack.length > 1) {
        stateStack.pop();
      }
      continue;
    }

    if (char !== "\\") {
      if (char !== "\n") {
        buffer += char;
      }
      continue;
    }

    const next = source[index + 1];
    if (!next) {
      break;
    }

    if (next === "\\" || next === "{" || next === "}") {
      buffer += next;
      index += 1;
      continue;
    }

    if (next === "~") {
      buffer += "\u00a0";
      index += 1;
      continue;
    }

    if (next === "-") {
      buffer += "\u00ad";
      index += 1;
      continue;
    }

    if (next === "'") {
      const hex = source.slice(index + 2, index + 4);
      if (/^[0-9a-fA-F]{2}$/.test(hex)) {
        buffer += decodeHexByte(hex);
        index += 3;
        continue;
      }
    }

    let cursor = index + 1;
    let controlWord = "";
    while (cursor < source.length && /[a-zA-Z]/.test(source[cursor])) {
      controlWord += source[cursor];
      cursor += 1;
    }

    let hasParameter = false;
    let parameter = "";
    if (source[cursor] === "-") {
      hasParameter = true;
      parameter += "-";
      cursor += 1;
    }

    while (cursor < source.length && /[0-9]/.test(source[cursor])) {
      hasParameter = true;
      parameter += source[cursor];
      cursor += 1;
    }

    if (source[cursor] === " ") {
      cursor += 1;
    }

    if (!controlWord) {
      index = cursor - 1;
      continue;
    }

    const parameterValue = hasParameter ? Number.parseInt(parameter, 10) : null;
    const lowerWord = controlWord.toLowerCase();

    if (!state.seenControlWord && SKIPPED_DESTINATIONS.has(lowerWord)) {
      state.skip = true;
      index = cursor - 1;
      continue;
    }

    state.seenControlWord = true;
    commitBuffer();

    if (lowerWord === "b") {
      state.bold = parameterValue !== 0;
    } else if (lowerWord === "i") {
      state.italic = parameterValue !== 0;
    } else if (lowerWord === "ul") {
      state.underline = parameterValue !== 0;
    } else if (lowerWord === "ulnone") {
      state.underline = false;
    } else if (lowerWord === "plain") {
      state.bold = false;
      state.italic = false;
      state.underline = false;
      state.fontSizeHalfPoints = null;
    } else if (lowerWord === "fs" && parameterValue !== null) {
      state.fontSizeHalfPoints = parameterValue;
    } else if (lowerWord === "uc" && parameterValue !== null) {
      state.ucSkip = Math.max(0, parameterValue);
    } else if (lowerWord === "u" && parameterValue !== null) {
      buffer += decodeSignedCodePoint(parameterValue);
      state.pendingFallbackChars = state.ucSkip;
    } else if (lowerWord === "par") {
      commitParagraph();
    } else if (lowerWord === "line") {
      commitBuffer();
      paragraphSegments.push("<br/>");
    } else if (lowerWord === "tab") {
      buffer += "\u00a0\u00a0\u00a0\u00a0";
    }

    index = cursor - 1;
  }

  commitBuffer();
  if (paragraphSegments.length > 0 || paragraphs.length === 0) {
    flushParagraph(paragraphs, paragraphSegments);
  }

  return paragraphs
    .map((paragraph) => `<p>${paragraph || "<br/>"}</p>`)
    .join("");
}
