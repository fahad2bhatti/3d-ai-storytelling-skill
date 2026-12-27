import React from "react";
import { Composition, registerRoot } from "remotion";
import { CAR_EPISODES } from "./carGameEpisodes";
import { GameReel } from "./GameReel";

const Root: React.FC = () => (
  <>
    {CAR_EPISODES.map((ep) => (
      <Composition
        key={ep.id}
        id={`CarGame${String(ep.num).padStart(2, "0")}`}
        component={GameReel}
        durationInFrames={ep.lines.reduce((s, l) => s + l.frames, 0)}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ ep }}
      />
    ))}
  </>
);

registerRoot(Root);
