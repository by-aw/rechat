import { notFound } from "next/navigation";
import { paths, versions, type Mock, type Path } from "@/mocks";
import { Player } from "./player";

type Props = PageProps<"/mocks/[path]">;

export const generateStaticParams = () => Object.keys(paths).map((path) => ({ path }));

/** Waiting for the next path is on purpose: see below. */
export const instant = false;

/**
 * One way through the mocks, a screen at a time. For development only.
 *
 * No `<Suspense>` here: its empty fallback blanked the page while the next path rendered. Without it, the last path
 * stays on screen until this one is ready. Every path is in `generateStaticParams`, so none has to wait.
 */
export default function PathPage({ params }: Props) {
  if (process.env.NODE_ENV === "production") notFound();
  return <Screens params={params} />;
}

const keyOf = (group: number, { id }: Mock) => `${group}:${id}`;
const groupOf = ({ Component }: Mock) => versions.findIndex((group) => group.some((version) => version.Component === Component));

async function Screens({ params }: Pick<Props, "params">) {
  const { path } = await params;
  if (!(path in paths)) notFound();
  const screens: Mock[] = paths[path as Path];

  // Every version of the screens on this path, still, to show beside the one you're on.
  const groups = [...new Set(screens.map(groupOf).filter((group) => group >= 0))];
  const others = Object.fromEntries(
    groups.flatMap((group) => versions[group].map((version) => [keyOf(group, version), { name: version.name, screen: <version.Component animate={false} /> }])),
  );

  return (
    <Player
      others={others}
      screens={screens.map((mock) => {
        const { id, name, Component } = mock;
        const group = groupOf(mock);
        const self = group < 0 ? undefined : versions[group].find((version) => version.Component === Component);
        return {
          id,
          name,
          screen: <Component animate />,
          versions: group < 0 ? [] : versions[group].map((version) => keyOf(group, version)),
          self: self && keyOf(group, self),
        };
      })}
    />
  );
}
