import { ChaletText } from "@/text/chalet-text";
import { LogoText } from "@/glass/logo-text";
import { Slab } from "./advance";
import { Chalet, Screen, Wheel, type ScreenProps } from "./parts";

/** Other ways to lay out the sign-in screen, all with atelier's logo in black. */

const spin = (animate: boolean) => (animate ? "animate-[spin_90s_linear_infinite] motion-reduce:animate-none" : "");
const bigLogo = "absolute -translate-x-1/2 -translate-y-1/2";

/** A poster: the word goes straight through the middle of the logo, which is glass and catches its light. */
export function SignInCenter({ animate }: ScreenProps) {
  return (
    <Screen className="bg-atelier text-center text-black">
      <h1 className="relative z-10 text-[2rem] leading-none">
        <span className="sr-only">Atelier Wrapped, 2026</span>
        <span aria-hidden>
          <ChaletText>atelier, 2026</ChaletText>
        </span>
      </h1>
      <div aria-hidden className="relative flex flex-1 items-center justify-center">
        <LogoText animate={animate} className="text-[min(23.5cqw,calc((100cqh-15rem)*0.22))]">
          wrapped
        </LogoText>
      </div>
      <p className="relative z-10 pb-7 text-2xl leading-none">
        <ChaletText>you posted. they clocked.</ChaletText>
        <br />
        <ChaletText>we kept every receipt.</ChaletText>
      </p>
      <Slab dark>
        <ChaletText>sign in with discord</ChaletText>
      </Slab>
    </Screen>
  );
}

/** The same poster with the logo of Nib, the bot. The word sits in its opening. */
export function SignInNib({ animate }: ScreenProps) {
  return (
    <Screen className="bg-atelier text-center text-black">
      <h1 className="relative z-10 text-[2rem] leading-none">
        <span className="sr-only">Atelier Wrapped, 2026</span>
        <span aria-hidden>
          <ChaletText>atelier, 2026</ChaletText>
        </span>
      </h1>
      <div aria-hidden className="relative flex flex-1 items-center justify-center">
        <LogoText logo="nib" animate={animate} className="text-[min(21.5cqw,calc((100cqh-15rem)*0.141))]">
          wrapped
        </LogoText>
      </div>
      <p className="relative z-10 pb-7 text-2xl leading-none">
        <ChaletText>you posted. they clocked.</ChaletText>
        <br />
        <ChaletText>we kept every receipt.</ChaletText>
      </p>
      <Slab dark>
        <ChaletText>sign in with discord</ChaletText>
      </Slab>
    </Screen>
  );
}

/** The logo is bigger than the phone and comes in from the corner, with the title under it. */
export function SignInCorner({ animate }: ScreenProps) {
  return (
    <Screen className="justify-end bg-atelier text-black">
      <div className={`${bigLogo} top-[7cqh] left-[82cqw] w-[min(195cqw,100cqh)]`}>
        <Wheel className={spin(animate)} />
      </div>
      <h1 className="relative text-[min(22cqw,11.5cqh)] leading-[0.86]">
        <ChaletText>atelier</ChaletText>
        <br />
        <span className="text-white">
          <ChaletText>wrapped</ChaletText>
        </span>
      </h1>
      <p className="relative pt-4 pb-7 text-xl leading-none">
        <ChaletText>you posted. they clocked. we kept every receipt.</ChaletText>
      </p>
      <Slab dark>
        <ChaletText>sign in with discord</ChaletText>
      </Slab>
    </Screen>
  );
}

/** The logo comes up from behind the button like a sun, in the same black. */
export function SignInSunrise({ animate }: ScreenProps) {
  return (
    <Screen className="bg-atelier text-black">
      <h1 className="sr-only">Atelier Wrapped, 2026</h1>
      <Chalet className="text-white">wrapped</Chalet>
      <div className="flex flex-1 justify-between pt-[16cqw] text-2xl leading-none">
        <p>
          <ChaletText>you posted.</ChaletText>
          <br />
          <ChaletText>they clocked.</ChaletText>
          <br />
          <ChaletText>we kept every receipt.</ChaletText>
        </p>
        <p aria-hidden>
          <ChaletText>2026</ChaletText>
        </p>
      </div>
      <div className="relative">
        <div className={`${bigLogo} top-0 left-1/2 w-[min(165cqw,88cqh)]`}>
          <Wheel className={spin(animate)} />
        </div>
      </div>
      <Slab dark>
        <ChaletText>sign in with discord</ChaletText>
      </Slab>
    </Screen>
  );
}

/** Seven letters and the logo make eight, so they fill the page two by two. */
export function SignInGrid({ animate }: ScreenProps) {
  return (
    <Screen className="bg-atelier text-black">
      <h1 className="sr-only">Atelier Wrapped, 2026</h1>
      <div aria-hidden className="-mx-5 grid flex-1 grid-cols-2 grid-rows-4 place-items-center">
        {[..."wrapped"].map((letter, i) => (
          <Chalet key={i} size="min(47cqw, 21cqh)" className="text-white">
            {letter}
          </Chalet>
        ))}
        <Wheel className={`w-[min(38cqw,17cqh)] ${spin(animate)}`} />
      </div>
      <p className="pt-2 pb-6 text-center text-xl leading-none text-balance">
        <ChaletText>you posted. they clocked. we kept every receipt.</ChaletText>
      </p>
      <Slab dark>
        <ChaletText>sign in with discord</ChaletText>
      </Slab>
    </Screen>
  );
}

/** Half the page is the button. */
export function SignInHalf({ animate }: ScreenProps) {
  return (
    <Screen className="bg-atelier text-black">
      <div className={`${bigLogo} top-[34cqh] left-[68cqw] w-[min(112cqw,52cqh)]`}>
        <Wheel className={spin(animate)} />
      </div>
      <h1 className="relative flex-1 text-[2.5rem] text-white leading-[0.95]">
        <ChaletText>atelier</ChaletText>
        <br />
        <ChaletText>wrapped</ChaletText>
      </h1>
      <Slab dark tall>
        <ChaletText>sign in with discord</ChaletText>
      </Slab>
    </Screen>
  );
}

/** The words are the whole layout, and the logo signs off at the bottom. */
export function SignInCopy({ animate }: ScreenProps) {
  return (
    <Screen className="bg-atelier text-black">
      <p className="flex-1 text-[min(20.5cqw,10cqh)] leading-[0.93]">
        <ChaletText>you</ChaletText>
        <br />
        <ChaletText>posted.</ChaletText>
        <br />
        <span className="text-white">
          <ChaletText>they</ChaletText>
          <br />
          <ChaletText>clocked.</ChaletText>
        </span>
        <br />
        <ChaletText>we kept</ChaletText>
        <br />
        <ChaletText>every</ChaletText>
        <br />
        <ChaletText>receipt.</ChaletText>
      </p>
      <div className="flex items-end justify-between pb-4">
        <h1 className="pb-1 text-xl leading-none">
          <ChaletText>atelier wrapped,</ChaletText>
          <br />
          <ChaletText>2026</ChaletText>
        </h1>
        <Wheel className={`w-[min(34cqw,15cqh)] ${spin(animate)}`} />
      </div>
      <Slab dark>
        <ChaletText>sign in with discord</ChaletText>
      </Slab>
    </Screen>
  );
}

/** Logos all over like wallpaper, with the title on a strip across them. */
export function SignInWallpaper() {
  return (
    <Screen className="justify-center bg-atelier text-black">
      <div aria-hidden className="absolute -inset-x-[14cqw] top-[-6cqw] grid grid-cols-4 gap-[2cqw]">
        {Array.from({ length: 32 }, (_, i) => (
          <Wheel key={i} className={Math.floor(i / 4) % 2 ? "translate-x-1/4" : "-translate-x-1/4"} />
        ))}
      </div>
      <div className="flex flex-1 flex-col justify-center">
        <div className="relative -mx-5 bg-atelier px-5 pt-7 pb-6">
          <h1 className="sr-only">Atelier Wrapped, 2026</h1>
          <Chalet className="text-white">wrapped</Chalet>
          <p className="pt-[13cqw] text-2xl leading-none">
            <ChaletText>you posted. they clocked.</ChaletText>
            <br />
            <ChaletText>we kept every receipt.</ChaletText>
          </p>
        </div>
      </div>
      <Slab dark>
        <ChaletText>sign in with discord</ChaletText>
      </Slab>
    </Screen>
  );
}
