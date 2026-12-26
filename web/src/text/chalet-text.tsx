import { CAP_HEIGHT, em } from "./metrics";
import { TIGHT, drawable, outline } from "./outline";

/**
 * Headlines: lowercase Chalet, set tight, in the color of the text around it. Put it inside the heading or paragraph.
 * It's sized by font-size, and wraps and aligns like normal text. A word Chalet can't draw shows in the normal font.
 */
export function ChaletText({ children }: { children: string }) {
  const words = children.split(/\s+/).filter(Boolean);

  return (
    <>
      <span className="sr-only">{children}</span>
      <span aria-hidden>
        {words.map((word, i) => {
          const space = i < words.length - 1 && " ";
          if ([...drawable(word)].length < [...word.normalize("NFC")].length) {
            return (
              <span key={i}>
                {word}
                {space}
              </span>
            );
          }
          const { d, width } = outline(word.toLowerCase(), TIGHT);
          return (
            <span key={i}>
              <svg
                viewBox={`0 0 ${width.toFixed(1)} ${CAP_HEIGHT.toFixed(1)}`}
                className="inline overflow-visible fill-current align-baseline"
                style={{ width: em(width), height: em(CAP_HEIGHT) }}
              >
                <path d={d} />
              </svg>
              {space}
            </span>
          );
        })}
      </span>
    </>
  );
}
