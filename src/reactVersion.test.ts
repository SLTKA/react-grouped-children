import { version } from "react"
import { version as domVersion } from "react-dom/server"

it("runs against the expected React version", () => {
  const expected = process.env.REACT_VERSION ?? "19"
  expect(version.split(".")[0]).toBe(expected)
  expect(domVersion.split(".")[0]).toBe(expected)
})
