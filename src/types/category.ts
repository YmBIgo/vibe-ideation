import { convertString } from "../utils/value.js";

export type NoveltyCategory = {
  title: string;
  description: string;
};

export type NoveltyClassificationOutput = NoveltyCategory[];

export function convertToNoveltyCategory(input: { title: string; description: string }): NoveltyCategory {
  return {
    title: convertString(input.title),
    description: convertString(input.description)
  };
}