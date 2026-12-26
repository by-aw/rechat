import { ChaletText } from "@/text/chalet-text";
import { Screen, type ScreenProps } from "./parts";
import { Reaction } from "./reaction";
import { room, type Quote } from "./room-data";
import { RoomGrid } from "./room-grid";
import { COLUMNS, ROWS, placeOf, places, seats } from "./room-wave";

/**
 * Who's where: the quotes' authors in their seats, then everyone else, on the screen first. When everyone has a place, the
 * ones left over off the screen repeat whoever is on the far side of it, so the two are rarely seen together.
 */
function seating({ people, quotes }: ReturnType<typeof room>) {
  const seated = new Map(quotes.map(({ author }, i) => [placeOf(seats[i][0], seats[i][1]), author.id]));
  const speaking = new Set(seated.values());
  const others = people.filter(({ id }) => !speaking.has(id));
  if (!others.length) return [];

  const onScreen = ([row, column]: readonly [number, number]) => row >= 0 && row < ROWS && column >= 0 && column < COLUMNS;
  const corner = ([row, column]: readonly [number, number]) => (row < 0 || row >= ROWS) && (column < 0 || column >= COLUMNS);
  const beside = ([row]: readonly [number, number]) => row >= 0 && row < ROWS;
  const free = places.filter(([row, column]) => !seated.has(placeOf(row, column)));
  const rank = (place: readonly [number, number]) => (onScreen(place) ? 0 : beside(place) ? 1 : corner(place) ? 3 : 2);
  free.sort((a, b) => rank(a) - rank(b));
  free.forEach(([row, column], i) => {
    const far = seated.get(placeOf((row + ROWS) % ROWS, (column + COLUMNS) % COLUMNS));
    seated.set(placeOf(row, column), others[i]?.id ?? far ?? others[i % others.length].id);
  });
  return places.map(([row, column]) => seated.get(placeOf(row, column))!);
}

/**
 * Members' avatars in a wave, packed together. Top clocks pop out of whoever is on its crest, who pushes others off
 * the screen.
 * Real members and real posts.
 */
export function Room({ animate }: ScreenProps) {
  const { people, quotes: all } = room();
  const quotes = all.slice(0, seats.length);
  return (
    <Screen className="!pt-[calc(env(safe-area-inset-top)+2rem)]">
      <ul className="sr-only">
        {quotes.map(({ author, text, clocks }) => (
          <li key={author.id}>
            {author.username}: {text} ({clocks} clocks)
          </li>
        ))}
      </ul>
      <div className="relative -mx-5 min-h-0 flex-1">
        <RoomGrid
          animate={animate}
          people={seating({ people, quotes })}
          messages={quotes.map((quote, i) => (
            <Message key={quote.author.id} {...quote} chip={`${seats[i][1] < COLUMNS / 2 ? "-right-[0.75em]" : "-left-[0.75em]"} ${seats[i][0] ? "-top-[1em]" : "-bottom-[1em]"}`} />
          ))}
        />
      </div>
      {/* Over the avatars that get pushed down here, fading them out. */}
      <div className="relative -mx-5 -mt-5 -mb-[calc(env(safe-area-inset-bottom)+1.5rem)] bg-linear-to-t from-black from-80% px-5 pt-10 pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
        <h2 className="text-[2.5rem] leading-[0.95] text-balance">
          <ChaletText>the room was loud this year</ChaletText>
        </h2>
        <p className="mt-4 text-lg leading-snug font-medium">Here’s some of what got clocked.</p>
      </div>
    </Screen>
  );
}

/** What's in a bubble. `chip` puts the clocks on the corner away from the author. */
function Message({ author, text, clocks, chip }: Quote & { chip: string }) {
  return (
    <div className="px-[0.73em] pt-[0.55em] pb-[0.64em] leading-none">
      <p className="text-[max(0.625rem,0.55em)] leading-[1.35] font-medium">{author.username}</p>
      <p className="mt-[0.27em]">
        <ChaletText>{text}</ChaletText>
      </p>
      <div className={`absolute text-[0.73em] ${chip}`}>
        <Reaction count={clocks} animate={false} />
      </div>
    </div>
  );
}
