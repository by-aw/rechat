import { notFound } from "next/navigation";
import { ChaletText } from "@/text/chalet-text";
import { TRACKS } from "@/wrapped/sound";
import { Mixer } from "./mixer";

/** Every track, layer and sound effect of the Wrapped, to listen to and pick from. For development only. */
export default function SoundPage() {
  if (process.env.NODE_ENV === "production") notFound();

  // Chalet is drawn on the server, so the names are made here and handed over.
  const names = Object.fromEntries(
    TRACKS.map((track) => [track, <ChaletText key={track}>{track.replace("-", " ")}</ChaletText>]),
  );

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-14 p-6 pb-24 sm:p-10">
      <header className="flex max-w-2xl flex-col gap-4">
        <h1 className="text-[3.5rem] leading-[0.95]">
          <ChaletText>sound</ChaletText>
        </h1>
        <p className="text-white/70">
          Four tries at a track, an ambient bed and the sound effects. Every track is 125 BPM in A major, so one
          stop-motion pose is one sixteenth note and the effects are in tune with whichever you pick.
        </p>
      </header>
      <Mixer names={names} />
    </main>
  );
}
