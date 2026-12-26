import { drawable, outline } from "@/text/outline";
import { GlassWord } from "./glass-word";
import { glassDefaults, type GlassSettings } from "./settings";

type Props = {
  /** Kept on one line. */
  children: string;
  /** Anything to change from how it is in Figma. Try them out at /motifs/glass. */
  settings?: Partial<GlassSettings>;
  /** Makes the glass turn slowly, unless the reader has asked for less motion. */
  animate?: boolean;
  className?: string;
};

/** What the glass can show of some text: lowercase, like "event" in the Atelier file. */
export const glassLine = (text: string) => text.split(/\s+/).map(drawable).filter(Boolean).join(" ").toLowerCase();

/** Text with a sheet of liquid glass on top. Sized by font-size. */
export function GlassText({ children, settings, animate = false, className }: Props) {
  const line = glassLine(children);
  if (!line) return <span className={className}>{children}</span>;

  return (
    <span className={className}>
      <span className="sr-only">{children}</span>
      <span aria-hidden>
        <GlassWord outline={outline(line)} settings={{ ...glassDefaults, ...settings }} animate={animate} />
      </span>
    </span>
  );
}
