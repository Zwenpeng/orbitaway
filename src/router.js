// Sparse, unit-length character and word features. Shared by training and inference.
export function features(text) {
  const grams = new Map()
  const add = (token, w) => grams.set(token, w)
  const words =
    text
      .normalize('NFKC')
      .toLowerCase()
      .match(/[\p{Script=Han}]+|[a-z0-9+]+/gu) || []
  for (const word of words) {
    if (/\p{Script=Han}/u.test(word)) {
      for (let n = 1; n <= 3; n++) {
        for (let i = 0; i + n <= word.length; i++) {
          const s = word.slice(i, i + n)
          if (
            n === 1 &&
            '的了我不想又一直在是人好很要没了有个到太天还真来时着得多完去都么大点说'.includes(s)
          )
            continue
          add(s, [0, 0.43, 1, 0.85][n])
        }
      }
    } else if (
      !/^(a|my|the|is|at|this|by|of|and|that|its|i|im|me|it|so|am|are|we|an|all|in|for|do|very|on|to|want|with|can|too|out|s|t|what|just|how|you|have|need|more|again|feel)$/.test(
        word,
      )
    ) {
      add('$' + word, 1.5)
      for (let j = 0; j < word.length - 2; j++) add(':' + word.slice(j, j + 3), 0.37)
    }
  }
  return grams
}

export function vector(text, dict) {
  const entries = []
  let norm = 0
  for (const [key, val] of features(text)) {
    if (!Object.hasOwn(dict, key)) continue
    const [id, factor] = dict[key]
    const w = val * factor
    norm += w * w
    entries.push([id, w])
  }
  return entries.map(([i, w]) => [i, w / Math.sqrt(norm)])
}

export function logits(x, weights) {
  const scores = Array(weights[0].length).fill(0)
  for (const [j, v] of x) {
    for (let c = 0; c < scores.length; c++) scores[c] += v * weights[j][c]
  }
  return scores
}

export function predict(text, model) {
  const x = vector(text, model.dict)
  const scores = logits(x, model.weights)
  const known = [...features(text).keys()].filter((k) => Object.hasOwn(model.dict, k))
  // A stray character from an unrelated phrase is a poor reason to book a flight.
  const evidence =
    known.some((k) => k.length > 1 && !k.startsWith(':')) ||
    known.length >= 3 ||
    (text.trim().length <= 3 && /[睡累困穷烦]/.test(text))
  const ranking = scores.map((score, i) => ({ score, i })).sort((a, b) => b.score - a.score)
  return { best: !evidence || ranking[0].score < 0.32 ? null : ranking[0].i, ranking }
}
