import { Extension } from "@tiptap/core";

/**
 * Slack-style formatting chords (⇧⌘C code, ⇧⌘9 quote, lists, …).
 * Always registered; the Buzz keybinding profile simply doesn't advertise them.
 */
export const SlackFormattingShortcuts = Extension.create({
  name: "slackFormattingShortcuts",
  addKeyboardShortcuts() {
    return {
      "Mod-Shift-c": ({ editor: ed }) => ed.commands.toggleCode(),
      "Mod-Alt-Shift-c": ({ editor: ed }) => ed.commands.toggleCodeBlock(),
      "Mod-Shift-9": ({ editor: ed }) => ed.commands.toggleBlockquote(),
      "Mod-Shift-8": ({ editor: ed }) => ed.commands.toggleBulletList(),
      "Mod-Shift-7": ({ editor: ed }) => ed.commands.toggleOrderedList(),
    };
  },
});
