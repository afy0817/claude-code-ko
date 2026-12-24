"use strict";

const acorn = require("acorn");

const UI_PROP_KEYS = new Set([
  "children",
  "label",
  "title",
  "description",
  "menuDescription",
  "placeholder",
  "placeHolder",
  "aria-label",
  "aria-description",
  "aria-placeholder",
  "aria-roledescription",
  "ariaLabel",
  "tooltip",
  "closeTooltip",
  "heading",
  "subtitle",
  "sublabel",
  "message",
  "emptyState",
  "emptyMessage",
  "errorMessage",
  "warningMessage",
  "confirmLabel",
  "cancelLabel",
  "closeLabel",
  "busyLabel",
  "learnMoreLabel",
  "signInLabel",
  "copyLabel",
  "submitLabel",
  "actionLabel",
  "buttonLabel",
  "buttonText",
  "confirmText",
  "cancelText",
  "okText",
  "actionText",
  "helperText",
  "secondaryText",
  "primaryText",
  "emptyText",
  "loadingText",
  "errorText",
  "titleText",
  "descriptionText",
  "hint",
  "detail",
  "prompt",
  "header",
  "footer",
  "caption",
  "text",
  "body",
  "summary",
  "shortLabel",
  "longLabel",
  "notice",
  "warning",
  "fallback",
  "alt",
  "badgeText",
  "statusText",
  "wordsIfEmpty",
]);

const ANCESTOR_FORBIDDEN_PROPS = new Set(["style", "contains", "variants"]);

const FORBIDDEN_PROP_KEYS = new Set([
  "id",
  "type",
  "kind",
  "key",
  "className",
  "class",
  "role",
  "mode",
  "action",
  "event",
  "eventName",
  "command",
  "when",
  "scheme",
  "method",
  "path",
  "url",
  "href",
  "src",
  "target",
  "rel",
  "style",
  "color",
  "fill",
  "stroke",
  "viewBox",
  "d",
  "xmlns",
  "transform",
  "fontFamily",
  "contentType",
  "mimeType",
  "encoding",
  "channel",
  "scope",
  "source",
  "group",
  "icon",
  "htmlFor",
  "autoComplete",
  "inputMode",
  "dir",
  "lang",
  "tagName",
  "fillRule",
  "clipRule",
  "strokeLinecap",
  "strokeLinejoin",
  "display",
  "position",
  "overflow",
  "cursor",
  "pointerEvents",
  "userSelect",
  "whiteSpace",
  "textAlign",
  "alignItems",
  "justifyContent",
  "flexDirection",
  "fontWeight",
  "fontSize",
  "code",
  "subtype",
  "namespace",
  "keyword",
  "schemaType",
  "validation",
  "format",
  "confidence",
  "needs",
  "severity",
  "origin",
  "family",
  "begin",
  "beginKeywords",
  "endKeywords",
  "relevance",
  "variants",
  "contains",
  "lexemes",
  "illegal",
  "value",
  "name",
  "answer",
  "status",
  "behavior",
  "contextValue",
  "categoryId",
  "sectionId",
]);

const UI_CALL_METHODS = new Set([
  "showInformationMessage",
  "showWarningMessage",
  "showErrorMessage",
  "showQuickPick",
  "showInputBox",
  "setStatusBarMessage",
  "withProgress",
  "createStatusBarItem",
  "createCommentController",
  "showNotification",
  "insertMetaMessage",
  "CodeAction",
]);

const LOG_OR_CODE_CALLEES = new Set([
  "log",
  "warn",
  "error",
  "info",
  "debug",
  "trace",
  "assert",
  "logEvent",
  "reportSessionUsage",
  "querySelector",
  "querySelectorAll",
  "closest",
  "matches",
  "matchMedia",
  "getComputedStyle",
  "getPropertyValue",
  "setProperty",
  "getElementById",
  "getElementsByClassName",
  "createElement",
  "createElementNS",
  "setAttribute",
  "getAttribute",
  "removeAttribute",
  "addEventListener",
  "removeEventListener",
  "startsWith",
  "endsWith",
  "includes",
  "indexOf",
  "lastIndexOf",
  "split",
  "replace",
  "replaceAll",
  "match",
  "matchAll",
  "test",
  "exec",
  "RegExp",
  "Error",
  "TypeError",
  "RangeError",
  "SyntaxError",
  "URIError",
  "Symbol",
  "require",
  "getConfiguration",
  "executeCommand",
  "registerCommand",
  "setContext",
  "postMessage",
  "onDidChangeConfiguration",
  "describe",
  "refine",
  "superRefine",
  "check",
  "defineProperty",
  "createContext",
]);

const HTML_TAGS = new Set([
  "a", "abbr", "b", "bdi", "br", "button", "canvas", "circle", "code", "col",
  "dd", "del", "details", "defs", "div", "dl", "dt", "ellipse", "em", "fieldset",
  "figcaption", "figure", "footer", "form", "g", "h1", "h2", "h3", "h4", "h5", "h6",
  "head", "header", "hr", "html", "i", "iframe", "img", "input", "ins", "kbd",
  "label", "legend", "li", "line", "linearGradient", "link", "main", "mark", "mask",
  "meta", "nav", "ol", "optgroup", "option", "p", "path", "polygon", "polyline",
  "pre", "rect", "s", "script", "section", "select", "small", "span", "stop",
  "strong", "style", "sub", "summary", "sup", "svg", "table", "tbody", "td",
  "template", "textarea", "tfoot", "th", "thead", "title", "tr", "u", "ul", "use",
]);

function parseJs(code) {
  try {
    return acorn.parse(code, { ecmaVersion: "latest", sourceType: "module", allowHashBang: true });
  } catch {
    return acorn.parse(code, { ecmaVersion: "latest", sourceType: "script", allowHashBang: true });
  }
}

function getPropName(prop) {
  if (!prop || prop.type !== "Property" || prop.computed) return null;
  if (prop.key.type === "Identifier") return prop.key.name;
  if (prop.key.type === "Literal") return String(prop.key.value);
  return null;
}

function getCalleeName(callNode) {
  if (!callNode || (callNode.type !== "CallExpression" && callNode.type !== "NewExpression")) return null;
  const c = callNode.callee;
  if (c.type === "Identifier") return c.name;
  if (c.type === "MemberExpression" && !c.computed && c.property.type === "Identifier") {
    return c.property.name;
  }
  return null;
}

function templateToPattern(tplNode) {
  let out = "";
  for (let i = 0; i < tplNode.quasis.length; i++) {
    out += tplNode.quasis[i].value.cooked ?? tplNode.quasis[i].value.raw;
    if (i < tplNode.expressions.length) {
      out += `\${${i}}`;
    }
  }
  return out;
}

function walk(node, ancestors, fn) {
  if (!node || typeof node !== "object") return;
  fn(node, ancestors);
  ancestors.push(node);
  for (const k of Object.keys(node)) {
    if (k === "start" || k === "end" || k === "loc") continue;
    const v = node[k];
    if (Array.isArray(v)) {
      for (const item of v) walk(item, ancestors, fn);
    } else if (v && typeof v.type === "string") {
      walk(v, ancestors, fn);
    }
  }
  ancestors.pop();
}

function isInsideUnsafeContext(node, ancestors) {
  let directExpr = true;
  let directPropExpr = true;
  for (let i = ancestors.length - 1; i >= 0; i--) {
    const anc = ancestors[i];
    const child = i === ancestors.length - 1 ? node : ancestors[i + 1];

    if (directExpr) {
      if (
        anc.type === "BinaryExpression" &&
        ["===", "!==", "==", "!=", "<", "<=", ">", ">=", "in", "instanceof"].includes(anc.operator)
      ) {
        return true;
      }
      if (anc.type === "SwitchCase" && anc.test === child) return true;
      if (anc.type === "MemberExpression" && anc.property === child && anc.computed) return true;
      if (anc.type === "Property" && anc.key === child) return true;
      if (anc.type === "TaggedTemplateExpression" && anc.quasi === child) return true;
    }

    if (anc.type === "Property" && anc.value === child) {
      const pk = getPropName(anc);
      if (pk) {
        if (ANCESTOR_FORBIDDEN_PROPS.has(pk)) return true;
        if (directPropExpr && (FORBIDDEN_PROP_KEYS.has(pk) || pk.startsWith("data-") || /^on[A-Z]/.test(pk))) {
          return true;
        }
      }
    }

    if (
      anc.type !== "ConditionalExpression" &&
      anc.type !== "LogicalExpression"
    ) {
      directExpr = false;
    }
    if (
      anc.type !== "ConditionalExpression" &&
      anc.type !== "LogicalExpression" &&
      anc.type !== "ArrayExpression"
    ) {
      directPropExpr = false;
    }

    if (
      anc.type === "ImportDeclaration" ||
      anc.type === "ExportNamedDeclaration" ||
      anc.type === "ExportAllDeclaration"
    ) {
      return true;
    }
    if (anc.type === "NewExpression") {
      const callee = getCalleeName(anc);
      if (callee && LOG_OR_CODE_CALLEES.has(callee)) return true;
    }
    if (anc.type === "CallExpression") {
      const cname = getCalleeName(anc);
      if (cname && LOG_OR_CODE_CALLEES.has(cname)) return true;
    }
  }
  return false;
}

function classifyUiContext(node, ancestors, dialogWrappers = null) {
  let curr = node;
  for (let i = ancestors.length - 1; i >= 0; i--) {
    const anc = ancestors[i];

    if (anc.type === "ArrayExpression") {
      curr = anc;
      continue;
    }
    if (anc.type === "AssignmentPattern" && anc.right === curr) {
      curr = anc;
      continue;
    }
    if (anc.type === "ConditionalExpression" && (anc.consequent === curr || anc.alternate === curr)) {
      curr = anc;
      continue;
    }
    if (anc.type === "LogicalExpression" && (anc.left === curr || anc.right === curr)) {
      curr = anc;
      continue;
    }

    if (anc.type === "Property" && anc.value === curr) {
      const pk = getPropName(anc);
      if (pk && UI_PROP_KEYS.has(pk)) {
        if (pk === "children" && i >= 2) {
          const obj = ancestors[i - 1];
          const call = ancestors[i - 2];
          if (
            call?.type === "CallExpression" &&
            call.arguments[1] === obj &&
            call.arguments[0]?.type === "Literal" &&
            call.arguments[0].value === "style"
          ) {
            return null;
          }
        }
        return `prop:${pk}`;
      }
      return null;
    }

    if ((anc.type === "CallExpression" || anc.type === "NewExpression") && anc.arguments.includes(curr)) {
      const cname = getCalleeName(anc);
      if (cname && UI_CALL_METHODS.has(cname)) {
        return `call:${cname}`;
      }
      if (
        dialogWrappers &&
        anc.type === "CallExpression" &&
        anc.callee.type === "Identifier" &&
        dialogWrappers.has(anc.callee.name)
      ) {
        const wrapper = dialogWrappers.get(anc.callee.name);
        const argIdx = anc.arguments.indexOf(curr);
        if (
          wrapper.uiParamIndices.has(argIdx) ||
          (wrapper.restStartIndex !== null && argIdx >= wrapper.restStartIndex)
        ) {
          return `call-wrapper:${anc.callee.name}`;
        }
      }
      return null;
    }

    if (anc.type === "AssignmentExpression" && anc.right === curr) {
      if (anc.left.type === "MemberExpression" && !anc.left.computed && anc.left.property.type === "Identifier") {
        const pn = anc.left.property.name;
        if (UI_PROP_KEYS.has(pn)) return `assign:${pn}`;
      }
      return null;
    }

    return null;
  }
  return null;
}

const UI_DIALOG_METHODS = new Set([
  "showInformationMessage",
  "showWarningMessage",
  "showErrorMessage",
  "showQuickPick",
  "showNotification",
]);

function walkWithinFunction(node, fn) {
  if (!node || typeof node !== "object") return;
  fn(node);
  for (const k of Object.keys(node)) {
    if (k === "start" || k === "end" || k === "loc") continue;
    const v = node[k];
    const visit = (child) => {
      if (!child || typeof child.type !== "string") return;
      if (
        child.type === "FunctionDeclaration" ||
        child.type === "FunctionExpression" ||
        child.type === "ArrowFunctionExpression"
      ) {
        return;
      }
      walkWithinFunction(child, fn);
    };
    if (Array.isArray(v)) {
      for (const item of v) visit(item);
    } else {
      visit(v);
    }
  }
}

function findDialogWrappers(ast) {
  const candidates = new Map();
  const blockedNames = new Set();

  walk(ast, [], (node) => {
    if (node.type === "FunctionDeclaration" && node.id?.type === "Identifier") {
      const name = node.id.name;
      if (candidates.has(name)) blockedNames.add(name);
      else candidates.set(name, node);
      for (const p of node.params || []) {
        walk(p, [], (pn) => {
          if (pn.type === "Identifier") blockedNames.add(pn.name);
        });
      }
    } else if (node.type === "VariableDeclarator" && node.id.type === "Identifier") {
      const name = node.id.name;
      if (
        !candidates.has(name) &&
        node.init &&
        (node.init.type === "FunctionExpression" || node.init.type === "ArrowFunctionExpression")
      ) {
        candidates.set(name, node.init);
      } else {
        blockedNames.add(name);
      }
    } else if (node.type === "FunctionExpression" || node.type === "ArrowFunctionExpression") {
      if (node.id?.type === "Identifier") blockedNames.add(node.id.name);
      for (const p of node.params || []) {
        walk(p, [], (pn) => {
          if (pn.type === "Identifier") blockedNames.add(pn.name);
        });
      }
    } else if (node.type === "ClassDeclaration" || node.type === "ClassExpression") {
      if (node.id?.type === "Identifier") blockedNames.add(node.id.name);
    } else if (node.type === "CatchClause" && node.param) {
      walk(node.param, [], (pn) => {
        if (pn.type === "Identifier") blockedNames.add(pn.name);
      });
    } else if (
      node.type === "ImportSpecifier" ||
      node.type === "ImportDefaultSpecifier" ||
      node.type === "ImportNamespaceSpecifier"
    ) {
      if (node.local?.type === "Identifier") blockedNames.add(node.local.name);
    } else if (node.type === "AssignmentExpression" && node.left.type === "Identifier") {
      blockedNames.add(node.left.name);
    }
  });

  for (const name of blockedNames) candidates.delete(name);

  const wrappers = new Map();

  for (const [name, fnNode] of candidates.entries()) {
    const paramByName = new Map();
    for (let i = 0; i < fnNode.params.length; i++) {
      const p = fnNode.params[i];
      if (p.type === "Identifier") paramByName.set(p.name, { index: i, isRest: false });
      else if (p.type === "RestElement" && p.argument.type === "Identifier") {
        paramByName.set(p.argument.name, { index: i, isRest: true });
      }
    }
    if (paramByName.size === 0) continue;

    const dialogCalls = [];
    walkWithinFunction(fnNode.body, (n) => {
      if (n.type === "CallExpression") {
        const cname = getCalleeName(n);
        if (cname && UI_DIALOG_METHODS.has(cname)) dialogCalls.push({ cname, node: n });
      }
    });
    if (dialogCalls.length !== 1) continue;

    const { cname, node: dialogCall } = dialogCalls[0];
    const paramRefCounts = new Map();
    walkWithinFunction(fnNode.body, (n) => {
      if (n.type === "Identifier" && paramByName.has(n.name)) {
        paramRefCounts.set(n.name, (paramRefCounts.get(n.name) || 0) + 1);
      }
    });
    const isSingleForward = (name) => paramByName.has(name) && paramRefCounts.get(name) === 1;

    const uiParamIndices = new Set();
    const buttonParamIndices = new Set();
    let restStartIndex = null;
    let buttonRestStartIndex = null;

    for (let argIdx = 0; argIdx < dialogCall.arguments.length; argIdx++) {
      const arg = dialogCall.arguments[argIdx];
      if (arg.type === "Identifier" && isSingleForward(arg.name)) {
        const info = paramByName.get(arg.name);
        if (!info.isRest) {
          uiParamIndices.add(info.index);
          if (cname !== "showQuickPick" && argIdx >= 1) buttonParamIndices.add(info.index);
        }
      } else if (arg.type === "SpreadElement" && arg.argument.type === "Identifier" && isSingleForward(arg.argument.name)) {
        const info = paramByName.get(arg.argument.name);
        if (info.isRest) {
          restStartIndex = info.index;
          if (cname !== "showQuickPick" && argIdx >= 1) buttonRestStartIndex = info.index;
        }
      } else if (arg.type === "ObjectExpression") {
        for (const prop of arg.properties) {
          if (prop.type === "Property" && !prop.computed && prop.value.type === "Identifier" && isSingleForward(prop.value.name)) {
            const pk = getPropName(prop);
            const info = paramByName.get(prop.value.name);
            if (pk && UI_PROP_KEYS.has(pk) && !info.isRest) {
              uiParamIndices.add(info.index);
            }
          }
        }
      }
    }

    if (uiParamIndices.size === 0 && restStartIndex === null) continue;

    const unwrapAwait = (expr) => (expr?.type === "AwaitExpression" ? expr.argument : expr);
    let returnsDialogResult = false;
    if (fnNode.body.type !== "BlockStatement") {
      returnsDialogResult = unwrapAwait(fnNode.body) === dialogCall;
    } else {
      const resultVars = new Set();
      walkWithinFunction(fnNode.body, (n) => {
        if (n.type === "ReturnStatement" && unwrapAwait(n.argument) === dialogCall) {
          returnsDialogResult = true;
        } else if (n.type === "VariableDeclarator" && n.id.type === "Identifier" && unwrapAwait(n.init) === dialogCall) {
          resultVars.add(n.id.name);
        }
      });
      if (!returnsDialogResult && resultVars.size > 0) {
        walkWithinFunction(fnNode.body, (n) => {
          if (n.type === "ReturnStatement" && n.argument?.type === "Identifier" && resultVars.has(n.argument.name)) {
            returnsDialogResult = true;
          }
        });
      }
    }

    wrappers.set(name, {
      cname,
      uiParamIndices,
      restStartIndex,
      buttonParamIndices,
      buttonRestStartIndex,
      returnsDialogResult,
    });
  }

  return wrappers;
}

function findPairedComparisons(ast, dialogWrappers = null) {
  const pairedLiterals = new Set();

  walk(ast, [], (node, ancestors) => {
    if (node.type !== "CallExpression") return;
    const cname = getCalleeName(node);
    const wrapper =
      dialogWrappers && node.callee.type === "Identifier" && dialogWrappers.has(node.callee.name)
        ? dialogWrappers.get(node.callee.name)
        : null;
    const isDirectDialog = Boolean(cname && UI_DIALOG_METHODS.has(cname));
    const isReturningWrapper = Boolean(wrapper && wrapper.returnsDialogResult);
    if (!isDirectDialog && !isReturningWrapper) {
      return;
    }

    const btnLiterals = [];
    if (isDirectDialog && cname === "showQuickPick") {
      walk(node.arguments[0], [], (n, ancs) => {
        if (n.type === "Literal" && typeof n.value === "string") {
          const p = ancs[ancs.length - 1];
          if (
            (p?.type === "Property" && p.value === n && getPropName(p) === "label") ||
            p?.type === "ArrayExpression"
          ) {
            btnLiterals.push(n);
          }
        }
      });
    } else if (isDirectDialog) {
      for (let idx = 1; idx < node.arguments.length; idx++) {
        walk(node.arguments[idx], [], (n) => {
          if (n.type === "Literal" && typeof n.value === "string") btnLiterals.push(n);
        });
      }
    } else if (isReturningWrapper) {
      for (let idx = 0; idx < node.arguments.length; idx++) {
        const isBtnArg =
          wrapper.buttonParamIndices.has(idx) ||
          (wrapper.buttonRestStartIndex !== null && idx >= wrapper.buttonRestStartIndex);
        if (!isBtnArg) continue;
        walk(node.arguments[idx], [], (n) => {
          if (n.type === "Literal" && typeof n.value === "string") btnLiterals.push(n);
        });
      }
    }
    if (btnLiterals.length === 0) return;

    let scope = ancestors[0];
    for (let i = ancestors.length - 1; i >= 0; i--) {
      if (["FunctionDeclaration", "FunctionExpression", "ArrowFunctionExpression"].includes(ancestors[i].type)) {
        scope = ancestors[i];
        break;
      }
    }

    const btnValues = new Set(btnLiterals.map((n) => n.value));
    walk(scope, [], (n) => {
      if (n.type === "BinaryExpression" && ["===", "!==", "==", "!="].includes(n.operator)) {
        for (const side of [n.left, n.right]) {
          if (side.type === "Literal" && typeof side.value === "string" && btnValues.has(side.value)) {
            pairedLiterals.add(side);
          }
        }
      }
    });
  });

  return pairedLiterals;
}

function findUiBoundConstants(ast, dialogWrappers = null) {
  const decls = new Map();
  const blockedNames = new Set();

  walk(ast, [], (node) => {
    if (node.type === "VariableDeclarator" && node.id.type === "Identifier") {
      const name = node.id.name;
      if (decls.has(name)) {
        blockedNames.add(name);
      } else if (node.init && node.init.type === "Literal" && typeof node.init.value === "string") {
        decls.set(name, { literalNode: node.init, idNode: node.id });
      } else {
        blockedNames.add(name);
      }
    } else if (
      node.type === "FunctionDeclaration" ||
      node.type === "FunctionExpression" ||
      node.type === "ArrowFunctionExpression"
    ) {
      if (node.id?.type === "Identifier") blockedNames.add(node.id.name);
      for (const p of node.params || []) {
        walk(p, [], (pn) => {
          if (pn.type === "Identifier") blockedNames.add(pn.name);
        });
      }
    } else if (node.type === "ClassDeclaration" || node.type === "ClassExpression") {
      if (node.id?.type === "Identifier") blockedNames.add(node.id.name);
    } else if (node.type === "CatchClause" && node.param) {
      walk(node.param, [], (pn) => {
        if (pn.type === "Identifier") blockedNames.add(pn.name);
      });
    } else if (
      node.type === "ImportSpecifier" ||
      node.type === "ImportDefaultSpecifier" ||
      node.type === "ImportNamespaceSpecifier"
    ) {
      if (node.local?.type === "Identifier") blockedNames.add(node.local.name);
    }
  });

  for (const name of blockedNames) decls.delete(name);

  const usage = new Map();
  for (const name of decls.keys()) usage.set(name, { uiCall: 0, other: 0 });

  walk(ast, [], (node, ancestors) => {
    if (node.type !== "Identifier") return;
    const info = decls.get(node.name);
    if (!info || node === info.idNode) return;

    const parent = ancestors[ancestors.length - 1];
    if (parent?.type === "MemberExpression" && !parent.computed && parent.property === node) return;
    if (parent?.type === "Property" && !parent.computed && parent.key === node && !parent.shorthand) return;
    if (
      (parent?.type === "MethodDefinition" || parent?.type === "PropertyDefinition") &&
      !parent.computed &&
      parent.key === node
    ) {
      return;
    }
    if (parent?.type === "LabeledStatement" && parent.label === node) return;

    const u = usage.get(node.name);
    if ((parent?.type === "AssignmentExpression" && parent.left === node) || parent?.type === "UpdateExpression") {
      u.other++;
      return;
    }

    let curr = node;
    let isUiArg = false;
    let isEqCmp = false;
    for (let i = ancestors.length - 1; i >= 0; i--) {
      const anc = ancestors[i];
      if (
        anc.type === "ArrayExpression" ||
        anc.type === "SpreadElement" ||
        (anc.type === "ConditionalExpression" && (anc.consequent === curr || anc.alternate === curr)) ||
        (anc.type === "LogicalExpression" && (anc.left === curr || anc.right === curr))
      ) {
        curr = anc;
        continue;
      }
      if (anc.type === "CallExpression" && anc.arguments.includes(curr)) {
        const cname = getCalleeName(anc);
        if (cname && UI_DIALOG_METHODS.has(cname)) {
          isUiArg = true;
        } else if (
          dialogWrappers &&
          anc.callee.type === "Identifier" &&
          dialogWrappers.has(anc.callee.name)
        ) {
          const wrapper = dialogWrappers.get(anc.callee.name);
          const argIdx = anc.arguments.indexOf(curr);
          if (
            wrapper.uiParamIndices.has(argIdx) ||
            (wrapper.restStartIndex !== null && argIdx >= wrapper.restStartIndex)
          ) {
            isUiArg = true;
          }
        }
      } else if (anc.type === "BinaryExpression" && ["===", "!==", "==", "!="].includes(anc.operator)) {
        isEqCmp = true;
      }
      break;
    }

    if (isUiArg) u.uiCall++;
    else if (!isEqCmp) u.other++;
  });

  const matched = new Set();
  for (const [name, info] of decls.entries()) {
    const u = usage.get(name);
    if (u.uiCall > 0 && u.other === 0) {
      matched.add(info.literalNode);
    }
  }
  return matched;
}

function looksLikeNoise(str) {
  if (!str || typeof str !== "string") return true;
  const trimmed = str.trim();
  if (trimmed.length < 2) return true;
  if (!/[A-Za-z]/.test(trimmed)) return true;
  if (HTML_TAGS.has(trimmed)) return true;
  if (trimmed === "true" || trimmed === "false" || trimmed === "null" || trimmed === "undefined") return true;
  if (/^[a-zA-Z][a-zA-Z0-9]*_[A-Za-z0-9_-]{5,8}$/.test(trimmed)) return true;
  if (/^(?:[a-zA-Z0-9_-]+_[A-Za-z0-9_-]{5,8}\s*)+$/.test(trimmed)) return true;
  if (/^\*\s*\{/.test(trimmed) || /^--[a-z0-9-]+$/i.test(trimmed) || /^var\(--/.test(trimmed)) return true;
  if (/^\(prefers-[a-z-]+:\s*[a-z-]+\)$/.test(trimmed)) return true;
  if (/^[.#][a-zA-Z_-][a-zA-Z0-9_-]*$/.test(trimmed)) return true;
  if (/^[a-z]+\.[a-z0-9.-]+$/.test(trimmed)) return true;
  if (/^(https?:\/\/|vscode:|file:\/\/|data:|mailto:)/.test(trimmed)) return true;
  if (/^[a-z0-9_.-]+\/[a-z0-9_.+-]+$/i.test(trimmed) && !trimmed.includes(" ")) return true;
  if (/^[a-z]+_[a-z0-9_]+$/.test(trimmed)) return true;
  if (/^[a-z]+-[a-z0-9-]+$/.test(trimmed) && !trimmed.includes(" ")) return true;
  if (/^[a-z]+[A-Z][a-zA-Z0-9]*$/.test(trimmed)) return true;
  if (/^[A-Z0-9_]{3,}$/.test(trimmed) && trimmed.includes("_")) return true;
  if (/^M[\d.,\s-]+[Zz]?$/.test(trimmed)) return true;
  if (/^#[0-9a-fA-F]{3,8}$/.test(trimmed)) return true;
  if (/^rgba?\(|^hsla?\(|^calc\(|^cubic-bezier\(/.test(trimmed)) return true;
  if (/^<\/?[a-z]+/.test(trimmed) && trimmed.endsWith(">")) return true;
  if (/^@(keyframes|media|import|supports)\b/.test(trimmed)) return true;
  if (/^\d+(\.\d+)?(px|em|rem|vh|vw|%|ms|s|deg)$/.test(trimmed)) return true;
  if (/^tengu_/.test(trimmed)) return true;
  if (/^claude-vscode\.|^claude-code\.|^claudeCode\.|^workbench\./.test(trimmed)) return true;
  if (/^Minified React error/.test(trimmed)) return true;
  if (trimmed.length > 700) return true;
  return false;
}

function looksLikeTemplateNoise(pat) {
  const withoutPlaceholders = pat.replace(/\$\{\d+\}/g, " ").trim();
  if (!/[A-Za-z]{2,}/.test(withoutPlaceholders)) return true;
  if (withoutPlaceholders.length < 3) return true;
  if (/^(https?:\/\/|file:\/\/|vscode:|data:|<svg|<div|<span|<style|<script|var\(--|rgb|hsl|M\d)/.test(pat.trim())) {
    return true;
  }
  if (/^\s*[\w-]+\s*:\s*\$\{\d+\}/.test(pat) && !pat.includes(" ")) return true;
  if (pat.includes("xmlns=") || pat.includes("viewBox=") || pat.includes("stroke-width")) return true;
  if (pat.length > 700) return true;
  if (/^[a-z0-9_./:-]+$/i.test(withoutPlaceholders)) return true;
  return false;
}

function escapeJsStringLiteral(str) {
  return JSON.stringify(str).replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}

function escapeTemplateChunk(str) {
  return str
    .replace(/\\/g, "\\\\")
    .replace(/`/g, "\\`")
    .replace(/\$\{/g, "\\${")
    .replace(/\r/g, "\\r")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function extractPlaceholderIndices(pattern) {
  const indices = [];
  const re = /\$\{(\d+)\}/g;
  let m;
  while ((m = re.exec(pattern)) !== null) {
    indices.push(Number(m[1]));
  }
  return indices;
}

function placeholdersMatch(sourcePat, translatedPat, exprCount) {
  const srcIdx = extractPlaceholderIndices(sourcePat).sort((a, b) => a - b);
  const dstIdx = extractPlaceholderIndices(translatedPat).sort((a, b) => a - b);
  if (srcIdx.length !== dstIdx.length) return false;
  for (let i = 0; i < srcIdx.length; i++) {
    if (srcIdx[i] !== dstIdx[i] || dstIdx[i] < 0 || dstIdx[i] >= exprCount) return false;
  }
  return true;
}

function rebuildTemplateLiteral(translatedPat, renderedExprs) {
  let out = "`";
  const re = /\$\{(\d+)\}/g;
  let last = 0;
  let m;
  while ((m = re.exec(translatedPat)) !== null) {
    out += escapeTemplateChunk(translatedPat.slice(last, m.index));
    const idx = Number(m[1]);
    out += `\${${renderedExprs[idx]}}`;
    last = re.lastIndex;
  }
  out += escapeTemplateChunk(translatedPat.slice(last));
  out += "`";
  return out;
}

/**
 * Recursively renders a source slice [start, end) applying AST-node replacements
 * without ever corrupting nested template literals or child expressions.
 */
function renderSliceWithReplacements(code, start, end, replacementsByNode, allReplList) {
  // Find top-level replacements contained strictly inside [start, end)
  const inside = allReplList.filter((r) => r.start >= start && r.end <= end);
  if (inside.length === 0) return code.slice(start, end);

  // Filter out replacements that are enclosed by another replacement in `inside`
  const top = [];
  let maxEnd = -1;
  for (const r of inside) {
    if (r.start >= maxEnd) {
      top.push(r);
      maxEnd = r.end;
    }
  }

  let out = "";
  let cursor = start;
  for (const r of top) {
    out += code.slice(cursor, r.start);
    if (r.kind === "literal") {
      out += escapeJsStringLiteral(r.translated);
    } else if (r.kind === "template") {
      const renderedExprs = r.node.expressions.map((expr) =>
        renderSliceWithReplacements(code, expr.start, expr.end, replacementsByNode, inside),
      );
      out += rebuildTemplateLiteral(r.translated, renderedExprs);
    }
    cursor = r.end;
  }
  out += code.slice(cursor, end);
  return out;
}

/**
 * Applies dictionary translations to a JS bundle safely via Acorn AST.
 * Validates the resulting JS with Acorn before returning.
 */
function patchJsBundle(code, dictSection, options = {}) {
  const strictDict = dictSection?.strict || {};
  const anyDict = dictSection?.any || {};
  const htmlSnippets = dictSection?.htmlSnippets || {};
  const runtimeSlashDict = options.runtimeSlashDict || null;

  const ast = parseJs(code);
  const dialogWrappers = findDialogWrappers(ast);
  const pairedComparisons = findPairedComparisons(ast, dialogWrappers);
  const uiBoundConstants = findUiBoundConstants(ast, dialogWrappers);

  const replacements = [];
  let replacedStrict = 0;
  let replacedAny = 0;
  let replacedPaired = 0;

  walk(ast, [], (node, ancestors) => {
    if (node.type !== "Literal" && node.type !== "TemplateLiteral") return;
    if (node.type === "Literal" && typeof node.value !== "string") return;

    // 1. Paired comparison matching show*Message / showQuickPick button
    if (node.type === "Literal" && pairedComparisons.has(node)) {
      const tr = strictDict[node.value] ?? anyDict[node.value];
      if (typeof tr === "string" && tr.length > 0 && tr !== node.value) {
        replacements.push({ start: node.start, end: node.end, kind: "literal", translated: tr, node });
        replacedPaired++;
      }
      return;
    }

    if (isInsideUnsafeContext(node, ancestors)) return;

    const ctx =
      classifyUiContext(node, ancestors, dialogWrappers) ||
      (node.type === "Literal" && uiBoundConstants.has(node) ? "const:ui-dialog" : null);

    if (node.type === "Literal" || (node.type === "TemplateLiteral" && node.expressions.length === 0)) {
      const val =
        node.type === "Literal"
          ? node.value
          : (node.quasis[0].value.cooked ?? node.quasis[0].value.raw);
      let tr = null;
      if (ctx) {
        if (Object.prototype.hasOwnProperty.call(strictDict, val)) {
          tr = strictDict[val];
          replacedStrict++;
        } else if (Object.prototype.hasOwnProperty.call(anyDict, val)) {
          tr = anyDict[val];
          replacedAny++;
        }
      } else if (Object.prototype.hasOwnProperty.call(anyDict, val)) {
        tr = anyDict[val];
        replacedAny++;
      }

      if (typeof tr === "string" && tr.length > 0 && tr !== val) {
        replacements.push({ start: node.start, end: node.end, kind: "literal", translated: tr, node });
      }
    } else if (node.type === "TemplateLiteral" && node.expressions.length > 0) {
      const pat = templateToPattern(node);
      let tr = null;
      if (ctx) {
        if (Object.prototype.hasOwnProperty.call(strictDict, pat)) {
          tr = strictDict[pat];
          replacedStrict++;
        } else if (Object.prototype.hasOwnProperty.call(anyDict, pat)) {
          tr = anyDict[pat];
          replacedAny++;
        }
      } else if (Object.prototype.hasOwnProperty.call(anyDict, pat)) {
        tr = anyDict[pat];
        replacedAny++;
      }

      if (typeof tr === "string" && tr.length > 0 && tr !== pat) {
        if (placeholdersMatch(pat, tr, node.expressions.length)) {
          replacements.push({ start: node.start, end: node.end, kind: "template", translated: tr, node });
        }
      }
    }
  });

  // Sort by start ASC, then end DESC (outer spans before inner spans)
  replacements.sort((a, b) => a.start - b.start || b.end - a.end);

  let patched = renderSliceWithReplacements(code, 0, code.length, null, replacements);

  // Optional HTML template snippets (e.g. claude-load-failure-notice in extension.js)
  const escapeNonAscii = (str) =>
    str.replace(/[^\x00-\x7F]/g, (ch) => `\\u${ch.charCodeAt(0).toString(16).padStart(4, "0")}`);
  let replacedHtml = 0;
  for (const [enHtml, koHtml] of Object.entries(htmlSnippets)) {
    if (!enHtml || !koHtml || enHtml === koHtml) continue;
    if (patched.includes(enHtml)) {
      patched = patched.split(enHtml).join(koHtml);
      replacedHtml++;
    } else {
      const escapedEnHtml = escapeNonAscii(enHtml);
      if (escapedEnHtml !== enHtml && patched.includes(escapedEnHtml)) {
        patched = patched.split(escapedEnHtml).join(koHtml);
        replacedHtml++;
      }
    }
  }

  // Optional lightweight runtime description translator for CLI-provided slash commands in webview
  let runtimeInjected = false;
  if (runtimeSlashDict && Object.keys(runtimeSlashDict).length > 0) {
    const registerActionRe = /registerAction\(\{([^}]*?)description:([a-zA-Z_$][\w$]*)\.description/g;
    const registerActionsRe =
      /description:([a-zA-Z_$][\w$]*)\(([a-zA-Z_$][\w$]*)\.description\),menuDescription:\1\(\2\.menuDescription\)/g;
    const hasActionMatch = registerActionRe.test(patched);
    registerActionRe.lastIndex = 0;
    const hasActionsMatch = registerActionsRe.test(patched);
    registerActionsRe.lastIndex = 0;

    if (hasActionMatch || hasActionsMatch) {
      const dictLiteral = JSON.stringify(runtimeSlashDict)
        .replace(/\u2028/g, "\\u2028")
        .replace(/\u2029/g, "\\u2029");
      if (hasActionMatch) {
        patched = patched.replace(
          registerActionRe,
          "registerAction({$1description:(__CCKO_SLASH[$2.description]??$2.description)",
        );
      }
      if (hasActionsMatch) {
        patched = patched.replace(
          registerActionsRe,
          "description:__CCKO_TR($1($2.description)),menuDescription:__CCKO_TR($1($2.menuDescription))",
        );
      }
      patched =
        `var __CCKO_SLASH=${dictLiteral};function __CCKO_TR(s){return typeof s==="string"?(__CCKO_SLASH[s]??s):s;}\n` +
        patched;
      runtimeInjected = true;
    }
  }

  // Mandatory post-patch syntax verification
  parseJs(patched);

  return {
    code: patched,
    stats: {
      totalReplacements: replacements.length + replacedHtml,
      replacedStrict,
      replacedAny,
      replacedPaired,
      replacedHtml,
      runtimeInjected,
    },
  };
}

/**
 * Extracts untranslated strict UI candidates from a JS bundle for future version updates.
 */
function extractUntranslatedJs(code, dictSection) {
  const strictDict = dictSection?.strict || {};
  const anyDict = dictSection?.any || {};
  const ast = parseJs(code);
  const dialogWrappers = findDialogWrappers(ast);
  const uiBoundConstants = findUiBoundConstants(ast, dialogWrappers);
  const untranslated = new Map();

  walk(ast, [], (node, ancestors) => {
    if (node.type !== "Literal" && node.type !== "TemplateLiteral") return;
    if (node.type === "Literal" && typeof node.value !== "string") return;
    if (isInsideUnsafeContext(node, ancestors)) return;

    const ctx =
      classifyUiContext(node, ancestors, dialogWrappers) ||
      (node.type === "Literal" && uiBoundConstants.has(node) ? "const:ui-dialog" : null);
    if (!ctx) return;

    if (node.type === "Literal" || (node.type === "TemplateLiteral" && node.expressions.length === 0)) {
      const val =
        node.type === "Literal"
          ? node.value
          : (node.quasis[0].value.cooked ?? node.quasis[0].value.raw);
      if (looksLikeNoise(val)) return;
      if (!Object.prototype.hasOwnProperty.call(strictDict, val) && !Object.prototype.hasOwnProperty.call(anyDict, val)) {
        if (!untranslated.has(val)) untranslated.set(val, ctx);
      }
    } else if (node.type === "TemplateLiteral" && node.expressions.length > 0) {
      const pat = templateToPattern(node);
      if (looksLikeTemplateNoise(pat)) return;
      if (!Object.prototype.hasOwnProperty.call(strictDict, pat) && !Object.prototype.hasOwnProperty.call(anyDict, pat)) {
        if (!untranslated.has(pat)) untranslated.set(pat, ctx);
      }
    }
  });

  return [...untranslated.entries()].map(([en, ctx]) => ({ en, ctx }));
}

function patchPackageJson(pkgObj, packageDict, { forceDefaultKo = false } = {}) {
  const cloned = JSON.parse(JSON.stringify(pkgObj));
  const nlsDefault = {};
  const nlsKo = {};
  let keyCounter = 0;
  let replaced = 0;
  const untranslated = [];

  const toKey = (enVal) => {
    if (typeof enVal !== "string" || enVal.trim().length === 0) return enVal;
    const koVal = packageDict[enVal];
    if (typeof koVal !== "string" || koVal.length === 0) {
      untranslated.push(enVal);
      return enVal;
    }
    const key = `ccko.${++keyCounter}`;
    nlsDefault[key] = forceDefaultKo ? koVal : enVal;
    nlsKo[key] = koVal;
    replaced++;
    return `%${key}%`;
  };

  if (Array.isArray(cloned.contributes?.commands)) {
    for (const c of cloned.contributes.commands) {
      if (c.title) c.title = toKey(c.title);
      if (c.category) c.category = toKey(c.category);
    }
  }

  const props = cloned.contributes?.configuration?.properties || {};
  for (const v of Object.values(props)) {
    if (v.description) v.description = toKey(v.description);
    if (v.markdownDescription) v.markdownDescription = toKey(v.markdownDescription);
    if (Array.isArray(v.enumItemLabels)) {
      v.enumItemLabels = v.enumItemLabels.map((lbl) => toKey(lbl));
    }
    if (Array.isArray(v.enumDescriptions)) {
      v.enumDescriptions = v.enumDescriptions.map((d) => toKey(d));
    }
    if (v.items?.properties) {
      for (const sv of Object.values(v.items.properties)) {
        if (sv.description) sv.description = toKey(sv.description);
      }
    }
    if (v.properties) {
      for (const sv of Object.values(v.properties)) {
        if (sv.description) sv.description = toKey(sv.description);
        if (Array.isArray(sv.enumDescriptions)) {
          sv.enumDescriptions = sv.enumDescriptions.map((d) => toKey(d));
        }
      }
    }
  }

  const views = cloned.contributes?.views || {};
  for (const arr of Object.values(views)) {
    if (!Array.isArray(arr)) continue;
    for (const v of arr) {
      if (v.name && v.name !== "Claude Code") {
        v.name = toKey(v.name);
      }
    }
  }

  if (Array.isArray(cloned.contributes?.walkthroughs)) {
    for (const w of cloned.contributes.walkthroughs) {
      if (w.title) w.title = toKey(w.title);
      if (w.description) w.description = toKey(w.description);
      if (Array.isArray(w.steps)) {
        for (const s of w.steps) {
          if (s.title) s.title = toKey(s.title);
          if (s.description) s.description = toKey(s.description);
        }
      }
    }
  }

  if (cloned.capabilities?.untrustedWorkspaces?.description) {
    cloned.capabilities.untrustedWorkspaces.description = toKey(
      cloned.capabilities.untrustedWorkspaces.description,
    );
  }

  return {
    packageJson: cloned,
    nlsDefault,
    nlsKo,
    stats: { replaced, untranslated: [...new Set(untranslated)] },
  };
}

module.exports = {
  UI_PROP_KEYS,
  FORBIDDEN_PROP_KEYS,
  UI_CALL_METHODS,
  LOG_OR_CODE_CALLEES,
  parseJs,
  walk,
  getPropName,
  getCalleeName,
  templateToPattern,
  classifyUiContext,
  isInsideUnsafeContext,
  findDialogWrappers,
  findPairedComparisons,
  findUiBoundConstants,
  looksLikeNoise,
  looksLikeTemplateNoise,
  placeholdersMatch,
  patchJsBundle,
  extractUntranslatedJs,
  patchPackageJson,
};
