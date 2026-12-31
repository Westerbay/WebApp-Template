import assert from "node:assert/strict"
import test from "node:test"
import { componentViolations } from "../quality/components.mjs"

const path = "apps/web/src/features/users/users.view.tsx"

test("distinguishes components from router records, types and render callbacks", () => {
  const view = `
    type RowProps = { items: string[] }
    const Route = createFileRoute("/")({ component: Rows })
    export function Rows({ items }: RowProps) {
      return <ul>{items.map(item => <li key={item}>{item}</li>)}</ul>
    }
  `
  assert.deepEqual(componentViolations(path, view), [])
  assert.deepEqual(
    componentViolations(
      path,
      "export const A = memo(function A(){return <b/>})"
    ),
    []
  )
})

test("reports multiple TSX components including local, wrapped and anonymous components", () => {
  const first = "function Main() { return <main/> }"
  for (const second of [
    "const Button = () => <button/>",
    "const Button = React.forwardRef((props, ref) => <button ref={ref} />)",
    "export default function () { return <button/> }",
    "class Button extends React.Component { render() { return null } }",
  ]) {
    assert.match(
      componentViolations(path, first + "\n" + second).join(),
      /one component/
    )
  }
  assert.match(
    componentViolations(
      path,
      "function Main(){ function Child(){return <i/>} return <Child/> }"
    ).join(),
    /Child/
  )
})

test("direct fetch belongs outside a view, even without client imports", () => {
  const source =
    'export function Users(){ return <button onClick={() => fetch("/api/users")}/> }'
  assert.match(componentViolations(path, source).join(), /fetch/)
})
