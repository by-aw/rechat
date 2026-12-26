import m from "./fm.module.css";

/**
 * An album cover, straight from the link .fmbot had. Behind it is Figma's empty image fill, which shows if there's no
 * cover or it doesn't load.
 */
export function CoverArt({ url, size }: { url: string | null; size: number }) {
  return (
    <div className={`${m.art} ${m.empty}`} style={{ width: size, height: size }}>
      {url && (
        // The song and artist are right under it, so it has no alt text. Dragging it would get in the way of swiping.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" width={size} height={size} draggable={false} referrerPolicy="no-referrer" />
      )}
    </div>
  );
}
