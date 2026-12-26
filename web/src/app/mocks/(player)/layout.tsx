import { paths, titles, type Path } from "@/mocks";
import { Nav } from "./nav";

/** Around every path in the player, so the nav stays put when you switch between them. */
export default function PlayerLayout({ children }: LayoutProps<"/mocks">) {
  return (
    <>
      {children}
      <Nav links={(Object.keys(paths) as Path[]).map((path) => ({ href: `/mocks/${path}`, title: titles[path] }))} />
    </>
  );
}
