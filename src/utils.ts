import type * as React from "react"
import type { ChildMatcher, GeneratedGroupingComponent, OptimizedReactChild, TraverseChildren } from "./types"

/**
 * Lowercases the first character, e.g. `"GroupName"` -> `"groupName"`.
 * The return type is guaranteed to be `Uncapitalize<S>`, so callers never get a plain `string`.
 */
export const uncapitalize = <S extends string>(text: S): Uncapitalize<S> =>
  // TS cannot prove that a template literal built at runtime equals `Uncapitalize<S>`,
  // so the result has to be asserted. A type guard such as
  // const isUncapitalized = <S extends string>(text: string): text is Uncapitalize<S> =>
  //   text.charAt(0).toLowerCase() === text.charAt(0);
  // would force an unnecessary `undefined` branch, e.g. `return isUncapitalized(...) ? ... : undefined`.
  // The implementation above lowercases the first character, so the assertion always holds.
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- see explanation above
  `${text.charAt(0).toLowerCase()}${text.slice(1)}` as Uncapitalize<S>

/**
 * Finds matching children using @param componentMatcher and traverse them
 * using @param traverseChildren if provided.
 * NOTE: This method mutates the source array and removes all matched elements.
 * @param children array of children to extract matching components.
 * @param componentMatcher a matcher function which. SHould return `true` to confirm match.
 * @param traverseChildren a function to traverse children of matched components. Use for Proxy
 * components to skip them and use their children only
 * @returns array of matched elements. For traversed elements each element of returned array will
 * contain children of a single Proxy Component.
 */
export const spliceChildrenByType = <T>(
  children: OptimizedReactChild,
  key: PropertyKey,
  type: string | React.ComponentType,
  componentMatcher: ChildMatcher,
  traverseChildren?: TraverseChildren<T>,
): Array<React.ReactNode | T> => {
  const located: Array<React.ReactNode | T> = []
  let componentPos = -1
  while ((componentPos = children.findIndex((c) => componentMatcher(c, key, type))) > -1) {
    const locatedComponent = children.splice(componentPos, 1)[0]
    const traversed = typeof traverseChildren === "function" ? traverseChildren(locatedComponent) : locatedComponent
    if (traversed) {
      located.push(traversed)
    }
  }
  return located
}

export const isGenerated = (c: unknown): c is GeneratedGroupingComponent =>
  !!c && (typeof c === "object" || typeof c === "function") && "_groupGenerated" in c && Boolean(c._groupGenerated)
