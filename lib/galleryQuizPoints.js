// Earlier puzzles award 10 for free responses even when their stored weights differ.
// Only the three Winter Is Coming puzzles opt in to the authored open-question score.
const weightedOpenPuzzles = new Set([
  'e57af8b5-5dfc-4e51-88ef-9708d4b710b6',
  '8f13f4d9-8d2e-4231-b56e-62d44e2f1734',
  '5f459fb2-478f-4ed9-9399-ac0dbfd1a260',
])

export function openQuestionPoints(question) {
  if (!weightedOpenPuzzles.has(question.article_id)) return 10
  const value = question.points
  return Number.isInteger(value) && value > 0 ? Math.min(value, 20) : 10
}
