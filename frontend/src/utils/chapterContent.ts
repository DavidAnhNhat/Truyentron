function cleanLine(line: string): string {
  return line.replace(/\s+/g, ' ').trim()
}

function splitBySentences(text: string, groupSize = 2): string[] {
  const sentences = text.match(/[^.!?…]+[.!?…]["”»]?/g) ?? [text]
  if (sentences.length <= groupSize) return [cleanLine(text)]

  const paragraphs: string[] = []
  let chunk: string[] = []
  for (const sentence of sentences) {
    const cleaned = cleanLine(sentence)
    if (!cleaned) continue
    chunk.push(cleaned)
    if (chunk.length >= groupSize) {
      paragraphs.push(chunk.join(' '))
      chunk = []
    }
  }
  if (chunk.length) paragraphs.push(chunk.join(' '))
  return paragraphs
}

function splitLongBlock(text: string): string[] {
  if (text.length <= 320) return [text]

  const byDialogue = text
    .split(/(?<=[.!?…]["”»])\s+|(?<=[.!?…])\s+(?=["“「『«\-–—])/)
    .map(cleanLine)
    .filter(Boolean)
  if (byDialogue.length > 1) return byDialogue

  return splitBySentences(text, 2)
}

export function splitChapterParagraphs(content: string): string[] {
  const normalized = content.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
  if (!normalized) return []

  const byBlankLine = normalized
    .split(/\n{2,}/)
    .map(cleanLine)
    .filter(Boolean)
  if (byBlankLine.length > 1) {
    return byBlankLine.flatMap((paragraph) => (paragraph.length > 400 ? splitLongBlock(paragraph) : [paragraph]))
  }

  const bySingleLine = normalized
    .split(/\n/)
    .map(cleanLine)
    .filter(Boolean)
  if (bySingleLine.length > 1) {
    return bySingleLine.flatMap((paragraph) => (paragraph.length > 400 ? splitLongBlock(paragraph) : [paragraph]))
  }

  return splitLongBlock(cleanLine(normalized))
}

export function formatChapterContent(content: string): string[] {
  return splitChapterParagraphs(content)
}
