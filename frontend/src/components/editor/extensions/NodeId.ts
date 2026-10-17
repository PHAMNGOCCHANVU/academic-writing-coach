import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";

export function generateBlockId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "b-" + Math.random().toString(36).substring(2, 11) + Date.now().toString(36);
}

export const NodeId = Extension.create({
  name: "nodeId",

  addGlobalAttributes() {
    return [
      {
        types: ["paragraph", "heading", "table", "blockquote", "bulletList", "orderedList"],
        attributes: {
          id: {
            default: null,
            parseHTML: (element) => element.getAttribute("data-node-id") || element.getAttribute("id"),
            renderHTML: (attributes) => {
              if (!attributes.id) return {};
              return {
                "data-node-id": attributes.id,
              };
            },
          },
        },
      },
    ];
  },

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey("nodeIdAutoAssign"),
        appendTransaction(transactions, oldState, newState) {
          // If no doc change, do nothing
          const docChanged = transactions.some((tr) => tr.docChanged);
          if (!docChanged) return;

          let tr = newState.tr;
          let modified = false;

          newState.doc.descendants((node, pos) => {
            // Target block nodes that support id
            if (
              ["paragraph", "heading", "table", "blockquote"].includes(node.type.name) &&
              !node.attrs.id
            ) {
              tr = tr.setNodeMarkup(pos, undefined, {
                ...node.attrs,
                id: generateBlockId(),
              });
              modified = true;
            }
          });

          return modified ? tr : undefined;
        },
      }),
    ];
  },
});
