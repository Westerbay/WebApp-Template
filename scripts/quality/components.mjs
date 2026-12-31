import ts from "typescript"

function componentExpression(node) {
  if (ts.isArrowFunction(node) || ts.isFunctionExpression(node)) return true
  if (
    ts.isParenthesizedExpression(node) ||
    ts.isSatisfiesExpression(node) ||
    ts.isAsExpression(node)
  )
    return componentExpression(node.expression)
  if (!ts.isCallExpression(node)) return false
  return /^(?:React\.)?(?:memo|forwardRef|lazy)$/.test(
    node.expression.getText()
  )
}

// In TSX, PascalCase function declarations and bindings denote components.
// A callback passed to memo or a render prop isn't a second declaration.
function componentName(node) {
  if (ts.isFunctionDeclaration(node) && node.body)
    return node.name?.text ?? "default"
  if (
    ts.isVariableDeclaration(node) &&
    ts.isIdentifier(node.name) &&
    node.initializer &&
    componentExpression(node.initializer)
  )
    return node.name.text
  if (ts.isExportAssignment(node) && componentExpression(node.expression))
    return "default"
  if (
    ts.isClassDeclaration(node) &&
    node.members.some(
      (member) =>
        ts.isMethodDeclaration(member) && member.name.getText() === "render"
    )
  )
    return node.name?.text ?? "default"
}

export function componentViolations(path, source) {
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true)
  const isView = path.endsWith(".view.tsx") || path.includes("/components/")
  const failures = []
  const components = []
  function visit(node) {
    const name = componentName(node)
    if (name && (name === "default" || /^[A-Z]/.test(name)))
      components.push(name)
    if (
      isView &&
      ts.isCallExpression(node) &&
      /^(?:(?:window|globalThis)\.)?fetch$/.test(node.expression.getText())
    ) {
      const { line } = file.getLineAndCharacterOfPosition(node.getStart())
      failures.push(`${path}:${line + 1}: move fetch to a query or mutation`)
    }
    ts.forEachChild(node, visit)
  }
  visit(file)
  if (components.length > 1)
    failures.push(
      `${path}: keep one component per TSX file (found ${components.join(", ")})`
    )
  return failures
}
