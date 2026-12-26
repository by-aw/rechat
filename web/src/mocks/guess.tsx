import { Screen, Stack, type ScreenProps } from "./parts";
import { ChaletText } from "@/text/chalet-text";
import { Options } from "./options";
import { question } from "./sample";

/** Already answered, right or wrong. */
export const GuessRight = (props: ScreenProps) => <Guess {...props} picked={question.answer} />;
export const GuessWrong = (props: ScreenProps) => <Guess {...props} picked={question.options[2]} />;

/** Guess who posted it. `picked` starts it already answered, to show those states in the overview. */
export function Guess({ animate, picked }: ScreenProps & { picked?: string }) {
  return (
    <Screen className="bg-navy">
      <Options
        post={<ChaletText>{`“${question.post}”`}</ChaletText>}
        clocks={question.clocks}
        options={question.options.map((name) => ({ name, label: <ChaletText>{name}</ChaletText> }))}
        answer={question.answer}
        next={{ right: <ChaletText>keep going</ChaletText>, wrong: <ChaletText>move on</ChaletText> }}
        picked={picked}
        ask={
          <Stack effect="scanline" color="white" animate={animate} max="13.5cqh">
            who ate
          </Stack>
        }
        right={
          <Stack effect="neon" color="green" animate={animate} max="13.5cqh">
            clocked it
          </Stack>
        }
        wrong={
          <Stack effect="melt" animate={animate} max="13.5cqh">
            flop era
          </Stack>
        }
      />
    </Screen>
  );
}
