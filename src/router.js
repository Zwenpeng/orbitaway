// Strip only explicit denials. "I can't sleep" and "不想上班" are complaints;
// "not work, just homesick" rules work out as a topic, even for souvenirs.
const deniedZh =
  /^(?:我|其实|并|真的?|倒|又|也|完全|今天|最近|现在)*(?:不是|并非|没(?:有)?(?:失恋|加班|生气|焦虑|想家|分手)|不(?:困|累|生气|焦虑|孤单|孤独|紧张|害怕))/
const deniedEn =
  /^(?:(?:i'm|i am|it is|it's|this is|im|its|really|actually|i)\s+)*(?:not (?!enough|sure|sleeping|getting|loved|being able|knowing|happy|only|paid|feeling)|(?:don't|do not) need )/i

export function focusText(text) {
  const normalized = text.normalize('NFKC').replaceAll('’', "'")
  // A specific wish after a refusal has priority over the refused activity.
  const wish = normalized.match(
    /(?:不想|不要|别再|don't want|do not want|no more).+?(只想|就想|只希望|只需要|i just want|all i want|i'd rather)(.+)/iu,
  )
  if (wish) return wish[1] + wish[2]
  return normalized
    .split(/[,;.!?。\n]|而是|但是|可是|(?:我)?只是|(?:我)?就是|\b(?:but|instead|i just)\b/iu)
    .map((part) => part.trim())
    .filter((s) => s && !deniedZh.test(s) && !deniedEn.test(s))
    .join(' ')
}

// A match on a pronoun, greeting or generic time expression should not
// by itself earn a ticket. Longer phrases still contain that context.
const weakZh = new Set(
  '不想 今天 昨天 明天 最近 现在 一直 有点 一点 就是 自己 好想 想去 我想 真的 觉得 还是 什么 一个 一下 喜欢 每天 世界 突然 怎么 我们 谁都 起来 又要 我也 没事 想要 我是 时候 一样 个人 我有 不知 知道 不知道 好的 想找 找个 让我 个地 地方 个地方 东西 被拉 有人 一会 会儿 一会儿 去看 看看 想去看 去哪 只想 朋友'.split(
    ' ',
  ),
)
const weakEn = new Set(
  'a my the is at this by of and that its i im me it so am are we an all in for do very on to want with can too out s t what just how you have need more again feel today thing something day days go no not nothing when will get like life old up even morning love enough off back only really about keep cannot been one every now take here'.split(
    ' ',
  ),
)

// Sparse, unit-length character and word features. Shared by training and inference.
export function features(text) {
  const grams = new Map()
  const normalized = text.normalize('NFKC').toLowerCase()
  if (/\bnothing to do\b/.test(normalized)) grams.set('$nothing to do', 1.5)
  const words = normalized.match(/[\p{Script=Han}]+|[a-z0-9+]+/gu) || []
  for (const word of words) {
    if (/\p{Script=Han}/u.test(word)) {
      for (let n = 1; n <= 3; n++) {
        for (let i = 0; i + n <= word.length; i++) {
          const s = word.slice(i, i + n)
          if (n === 1) {
            if (!'睡累困穷烦慌'.includes(s)) continue
            // Preserve standalone feelings like 困 without reading 困难 as sleepy.
            if (s === '困' && /^[难惑境扰局住]/.test(word[i + 1] ?? '')) continue
            if (s === '累' && (word[i - 1] === '积' || /^[积计]/.test(word[i + 1] ?? ''))) continue
          }
          if (!weakZh.has(s)) grams.set(s, [0, 0.53, 1, 0.85][n])
        }
      }
    } else if (!weakEn.has(word)) {
      grams.set('$' + word, 1.5)
      for (let j = 0; j < word.length - 2; j++) grams.set(':' + word.slice(j, j + 3), 0.25)
    }
  }
  return grams
}

export function vector(text, dict) {
  return encode(features(text), dict)
}

function encode(grams, dict) {
  const entries = []
  let norm = 0
  for (const [key, val] of grams) {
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
  const focus = focusText(text)
  const grams = features(focus)
  const x = encode(grams, model.dict)
  const scores = logits(x, model.weights)
  // English character trigrams alone can match unrelated words. Require
  // a whole word (including common inflections) or a known Chinese feature.
  const evidence = [...grams.keys()].some(
    (k) =>
      !k.startsWith(':') &&
      (Object.hasOwn(model.dict, k) ||
        (k.startsWith('$') && Object.hasOwn(model.dict, k.replace(/(?:s|ing|ed)$/, '')))),
  )
  const ranking = scores.map((score, i) => ({ score, i })).sort((a, b) => b.score - a.score)
  return { best: !evidence || ranking[0].score < 0.32 ? null : ranking[0].i, ranking }
}
