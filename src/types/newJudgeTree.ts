import { convertBoolean, convertString } from "../utils/value.js";
import type { JudgeTree } from "./judgeTree.js";

export type NewJudgeTree = Omit<JudgeTree, "id" | "children"> & {
  children: NewJudgeTree[];
};

export type NewJudgeTreeOperation = {
  matchedNodeIds: string[];
  additions: {
    parentNodeId: string;
    tree: NewJudgeTree;
  }[];
};

export function convertToNewJudgeTree(tree: JudgeTree): NewJudgeTree { 
  return {
    judgeName: convertString(tree.judgeName),
    judgeDescription: convertString(tree.judgeDescription),
    isBottleneck: convertBoolean(tree.isBottleneck),
    children: tree.children.map(convertToNewJudgeTree)
  };
}

export function convertToNewJudgeTreeOperation(output: any): NewJudgeTreeOperation {
  return {
    matchedNodeIds: output.matchedNodeIds.map(convertString),
    additions: output.additions.map((addition: any) => ({
      parentNodeId: convertString(addition.parentNodeId),
      tree: convertToNewJudgeTree(addition.tree)
    }))
  };
}

import { randomUUID } from "node:crypto";

export const updateJudgeTree = (
  tree: JudgeTree,
  output: NewJudgeTreeOperation,
  targetId: string
): JudgeTree => {
  const assignIds = (node: NewJudgeTree): JudgeTree => ({
    id: randomUUID(),
    judgeName: node.judgeName,
    judgeDescription: node.judgeDescription,
    isBottleneck: node.isBottleneck,
    children: node.children.map(assignIds),
  });

  const update = (node: JudgeTree): JudgeTree => {
    const additions = output.additions
      .filter((addition) => addition.parentNodeId === node.id)
      .map((addition) => assignIds(addition.tree));

    return {
      ...node,
      children: [
        ...node.children.map(update),
        ...additions,
      ],
    };
  };

  // targetIdに一致するノードを探索する
  const search = (node: JudgeTree): JudgeTree => {
    if (node.id === targetId) {
      return update(node);
    }

    return {
      ...node,
      children: node.children.map(search),
    };
  };

  return search(tree);
};