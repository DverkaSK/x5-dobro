import { Composition } from "remotion";
import { FPS } from "./kit";
import { Video, totalFrames } from "./Video";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="YasnayaPokupka"
      component={Video}
      durationInFrames={totalFrames()}
      fps={FPS}
      width={1920}
      height={1080}
      defaultProps={{ music: false }}
    />
  );
};
