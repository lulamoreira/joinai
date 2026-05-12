import { Button } from "@/components/ui/button";

export const COMMON_EMOJIS = [
  "😀","😁","😂","🤣","😊","😍","😘","😎","🤩","🥳",
  "😉","🙂","🙃","😇","🤗","🤔","🤨","😐","😑","😶",
  "😏","😒","🙄","😴","😪","🤤","😋","😛","😜","🤪",
  "🥲","🥺","😭","😢","😤","😡","🤬","🤯","😱","😳",
  "👍","👎","👏","🙌","🙏","🤝","💪","🔥","✨","🎉",
  "💯","✅","❌","❤️","💔","💖","💙","💚","💛","🧡",
];

export function EmojiPicker({ onPick }: { onPick: (e: string) => void }) {
  return (
    <div className="grid grid-cols-10 gap-1 p-2 max-h-64 overflow-y-auto">
      {COMMON_EMOJIS.map((e) => (
        <Button
          key={e}
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0 text-lg"
          onClick={() => onPick(e)}
          type="button"
        >
          {e}
        </Button>
      ))}
    </div>
  );
}