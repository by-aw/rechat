import Link from "next/link";
import { notFound } from "next/navigation";
import { Canvas } from "@/canvas/canvas";
import { controlStyle } from "@/canvas/control-style";
import { canvasItems } from "@/mocks/canvas-items";
import { LinkTo } from "./link-to";

/** Every mock screen on a canvas to move around and compare. For development only. */
export default function MocksCanvasPage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <main>
      <h1 className="sr-only">Wrapped mocks</h1>
      <Canvas
        storageKey="atelier-wrapped:mocks-canvas"
        items={canvasItems.map(({ next, Component, ...item }) => ({
          ...item,
          content: (
            <LinkTo id={next}>
              <div className="@container-size size-full bg-black">
                <Component animate={false} />
              </div>
            </LinkTo>
          ),
        }))}
      >
        <Link href="/mocks/member" className={controlStyle}>
          Play
        </Link>
      </Canvas>
    </main>
  );
}
