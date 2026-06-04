import { cavemanPack } from "./caveman.js";
import { codegraphPack } from "./codegraph.js";
import { eccPack } from "./ecc.js";
import { hallmarkPack } from "./hallmark.js";
import { rtkPack } from "./rtk.js";
import { superpowersPack } from "./superpowers.js";
import { tasteSkillPack } from "./taste-skill.js";
import type { PackDefinition } from "./types.js";
import { understandAnythingPack } from "./understand-anything.js";

export type PackName =
  | "rtk"
  | "caveman"
  | "hallmark"
  | "taste-skill"
  | "superpowers"
  | "ecc"
  | "codegraph"
  | "understand-anything";

export type RegistryPackDefinition = PackDefinition & {
  name: PackName;
};

export const packRegistry = {
  rtk: rtkPack,
  caveman: cavemanPack,
  hallmark: hallmarkPack,
  "taste-skill": tasteSkillPack,
  superpowers: superpowersPack,
  ecc: eccPack,
  codegraph: codegraphPack,
  "understand-anything": understandAnythingPack
} satisfies Record<PackName, RegistryPackDefinition>;

export {
  cavemanPack,
  codegraphPack,
  eccPack,
  hallmarkPack,
  rtkPack,
  superpowersPack,
  tasteSkillPack,
  understandAnythingPack
};
