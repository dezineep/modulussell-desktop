/** An address in one line; a part an earlier one already says ("Station Road, Chanditala" + "Chanditala") is left out. */
export const oneLine = (...parts: string[]) =>
  parts.map(p => p.trim()).filter((v, i, l) => v && !l.slice(0, i).some(p => p.split(/,\s*/).includes(v))).join(', ')
