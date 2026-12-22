// Repo rules that used to be prose in CLAUDE.md. Loaded by .oxlintrc.json;
// tools/oxlint-portfolio.test.ts holds the cases.

const EFFECTS = new Set(["useEffect", "useLayoutEffect", "useGSAP"]);

const isFunction = (node) =>
  node?.type === "ArrowFunctionExpression" ||
  node?.type === "FunctionExpression" ||
  node?.type === "FunctionDeclaration";

/** `foo`, `window.foo` and `a.b?.foo` all give "foo". */
function calleeName(callee) {
  if (callee?.type === "ChainExpression") return calleeName(callee.expression);
  if (callee?.type === "Identifier") return callee.name;
  if (callee?.type === "MemberExpression" && !callee.computed) return callee.property.name;
  return null;
}

const isOnce = (options) =>
  options?.type === "ObjectExpression" &&
  options.properties.some((p) => p.key?.name === "once" && p.value?.value === true);

/** What a node leaves running once the effect has returned, or null. */
function leftover(node, hook) {
  if (node.type === "NewExpression" && /Observer$/.test(calleeName(node.callee) ?? "")) {
    return `new ${calleeName(node.callee)}`;
  }
  if (node.type !== "CallExpression") return null;
  const name = calleeName(node.callee);
  if (name === "setInterval" || name === "setTimeout" || name === "requestAnimationFrame") {
    return name;
  }
  if (name === "addEventListener") return isOnce(node.arguments[2]) ? null : name;
  const object = node.callee.type === "MemberExpression" ? node.callee.object : null;
  if (name === "add" && object?.type === "MemberExpression" && object.property.name === "ticker") {
    return "gsap.ticker.add";
  }
  // useGSAP reverts its own context; a plain effect has to do it.
  if (
    hook !== "useGSAP" &&
    object?.name === "gsap" &&
    (name === "context" || name === "matchMedia")
  ) {
    return `gsap.${name}`;
  }
  return null;
}

/** Visits the effect's own statements, not the functions it defines. */
function walkOwn(node, visit) {
  if (!node || typeof node.type !== "string") return;
  visit(node);
  for (const [key, value] of Object.entries(node)) {
    if (key === "parent") continue;
    for (const child of Array.isArray(value) ? value : [value]) {
      if (child && typeof child.type === "string" && !isFunction(child)) walkOwn(child, visit);
    }
  }
}

const effectCleanup = {
  create(context) {
    return {
      CallExpression(node) {
        const hook = calleeName(node.callee);
        const effect = node.arguments[0];
        if (!EFFECTS.has(hook) || !isFunction(effect) || effect.body.type !== "BlockStatement")
          return;
        let returnsCleanup = false;
        const found = [];
        walkOwn(effect.body, (child) => {
          if (child.type === "ReturnStatement" && child.argument) returnsCleanup = true;
          const what = leftover(child, hook);
          if (what) found.push({ child, what });
        });
        if (returnsCleanup) return;
        for (const { child, what } of found) {
          context.report({
            node: child,
            message: `${what} in ${hook} without a cleanup. Next keeps visited pages mounted but hidden (cacheComponents), so it would keep running there and start again on every return. Return a function that stops it.`,
          });
        }
      },
    };
  },
};

const isLabFile = (filename) =>
  /\/src\/(components\/lab|app\/\(site\)\/lab)\//.test(filename.replaceAll("\\", "/"));

const labBoundary = {
  create(context) {
    if (isLabFile(context.filename)) return {};
    const report = (node, message) => context.report({ node, message });
    return {
      ImportDeclaration(node) {
        if (/(^|\/)lab\//.test(node.source.value)) {
          report(
            node,
            "The site does not import /lab prototypes. Move the part that ships out of lab.",
          );
        }
      },
      Literal(node) {
        if (typeof node.value === "string" && /^\/lab(\/|$|\?)/.test(node.value)) {
          report(node, "The site does not link to /lab: production redirects it to the home page.");
        }
      },
    };
  },
};

export default {
  meta: { name: "portfolio" },
  rules: { "effect-cleanup": effectCleanup, "lab-boundary": labBoundary },
};
