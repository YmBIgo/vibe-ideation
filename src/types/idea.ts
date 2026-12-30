import { convertNumber, convertString } from "../utils/value.js";

export type Idea = {
  idea: string;
//   operation_flow_and_features: {
//     flow: string[];
//     key_features: string[];
//   };
  advantages: string[];
  disadvantages: string[];
  score: number;
//   evaluation_text: string;
//   severity: number;
}

export function convertIdea(value: any): Idea {
  return {
    idea: value.idea ? convertString(value.idea) : crypto.randomUUID(),
    // operation_flow_and_features: {
    //   flow: (value.operation_flow_and_features?.flow || []).map(convertString),
    //   key_features: (value.operation_flow_and_features?.key_features || []).map(convertString),
    // },
    advantages: (value.advantages || []).map(convertString),
    disadvantages: (value.disadvantages || []).map(convertString),
    score: convertNumber(value.score),
    // evaluation_text: convertString(value.evaluation_text),
    // severity: convertNumber(value.severity),
  }
}