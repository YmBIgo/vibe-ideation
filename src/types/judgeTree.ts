import { convertBoolean, convertString } from "../utils/value.js";

export type JudgeTree = {
  id: string;
  judgeName: string;
  judgeDescription: string;
  isBottleneck: boolean;
  children: JudgeTree[];
}

export function convertToJudgeTree(data: any): JudgeTree {
  return {
    id: (data.id && String(data.id).length > 5) ? convertString(data.id) : crypto.randomUUID(),
    judgeName: convertString(data.judgeName),
    judgeDescription: convertString(data.judgeDescription),
    isBottleneck: convertBoolean(data.isBottleneck),
    children: (data.children || []).map(convertToJudgeTree)
  };
}

export function traverseJudgeTree(tree: JudgeTree, callback: (node: JudgeTree) => void) {
  callback(tree);
  tree.children.forEach(child => traverseJudgeTree(child, callback));
}

export function findJudgeTreeNode(tree: JudgeTree, id: string): JudgeTree | null {
  if (tree.id === id) return tree;
  for (const child of tree.children) {
    const result = findJudgeTreeNode(child, id);
    if (result) return result;
  }
  return null;
}

export function getJudgeTreeRoute(tree: JudgeTree, id: string): JudgeTree[] {
  const route: JudgeTree[] = [];
  function helper(node: JudgeTree): boolean {
    route.push(node);
    if (node.id === id) return true;
    for (const child of node.children) {
      if (helper(child)) return true;
    }
    route.pop();
    return false;
  }
  return helper(tree) ? route : [];
}

export function getAllChildrenRouteFromJudgeTree(tree: JudgeTree, id: string): JudgeTree[][] {
  const targetNode = findJudgeTreeNode(tree, id);
  if (!targetNode) return [];
  const allRoutes: JudgeTree[][] = [];
  function helper(node: JudgeTree, route: JudgeTree[]) {
    const newRoute = [...route, node];
    if (node.children.length === 0) {
      allRoutes.push(newRoute);
    }
    node.children.forEach(child => helper(child, newRoute));
  }
  helper(targetNode, []);
  return allRoutes;
}

/*
export const initialJudgeTree: JudgeTree = {
  judgeName: "粉末積層箔の新規用途評価",
  judgeDescription:
    "粉末積層箔の特性を活用したBtoB向け新規製品・用途のアイデアを総合的に評価する。",
  isBottleneck: false,
  children: [
    {
      judgeName: "素材特性の活用",
      judgeDescription:
        "粉末積層箔が持つ多孔質性、熱伝導性、赤外線遮断性、吸液・保液性、導電性、軽量性、耐熱性のうち、一つ以上の特性が提案の価値創出に本質的に寄与しているか評価する。",
      isBottleneck: true,
    },
    {
      judgeName: "課題の実在性",
      judgeDescription:
        "提案が対象とする顧客や産業において、解決すべき課題が実際に存在し、解決する必要性があるか評価する。",
      isBottleneck: true,
    },
    {
      judgeName: "課題解決能力",
      judgeDescription:
        "提案された製品や用途が、対象となる課題の発生原因に作用し、期待される改善効果をもたらすか評価する。",
      isBottleneck: true,
    },
    {
      judgeName: "技術的実現可能性",
      judgeDescription:
        "材料特性、物理法則、工学的制約、使用環境などを考慮し、提案された機能や構造が技術的に実現可能か評価する。",
      isBottleneck: true,
    },
    {
      judgeName: "既存技術に対する優位性",
      judgeDescription:
        "既存製品、代替素材、競合技術と比較して、性能、重量、耐久性、コストなどの観点から有意な優位性があるか評価する。",
      isBottleneck: false,
    },
    {
      judgeName: "新規性",
      judgeDescription:
        "既存の製品、用途、技術的アプローチと比較して、新しい用途、構造、機能、特性の組み合わせを提案しているか評価する。",
      isBottleneck: false,
    },
    {
      judgeName: "市場性",
      judgeDescription:
        "対象となる産業、潜在顧客数、需要規模、成長性などから、十分な市場機会が存在するか評価する。",
      isBottleneck: false,
    },
    {
      judgeName: "経済合理性",
      judgeDescription:
        "材料費、加工費、導入費、運用費と、性能向上、コスト削減、売上増加などの経済的便益を比較し、事業として成立する可能性を評価する。",
      isBottleneck: false,
    },
    {
      judgeName: "製造・量産可能性",
      judgeDescription:
        "必要な加工、接合、成形、品質管理、材料供給などを考慮し、安定した品質で量産できる可能性を評価する。",
      isBottleneck: false,
    },
    {
      judgeName: "導入容易性",
      judgeDescription:
        "既存製品、設備、製造工程、サプライチェーンへの組み込みやすさと、導入に必要な変更の大きさを評価する。",
      isBottleneck: false,
    },
    {
      judgeName: "安全性・規制適合性",
      judgeDescription:
        "使用環境における安全性、材料の劣化、事故リスク、環境影響、関連する法規制や業界規格への適合可能性を評価する。",
      isBottleneck: true,
    },
  ],
};
*/

export const INIT_JUDGE_TREE: ((rjn: string, rjd: string) => JudgeTree) = (
  rootJudgeName: string,
  rootJudgeDescription: string,
) => ({
  id: crypto.randomUUID(),
  judgeName: rootJudgeName,
  judgeDescription: rootJudgeDescription,
  isBottleneck: false,
  children: [],
});

export function extendJudgeTreeViews(
  originalTree: JudgeTree,
  targetId: string
) {
  const nodeToAdd = [{
    judgeName: "課題の実在性",
    judgeDescription:
      "本当に解決すべき問題なのか。提案が解決しようとしている課題が実際に存在し、顧客にとって解決する必要性があるか評価する。",
    isBottleneck: true,
    children: [],
  },
  {
    judgeName: "課題解決能力",
    judgeDescription:
      "実現できたと仮定した場合、どれほど価値があるか。特性を活用した提案が、対象となる課題をどの程度解決できるか評価する。",
    isBottleneck: true,
    children: [],
  },
  {
    judgeName: "技術的実現可能性",
    judgeDescription:
      "実際にその性能を実現できるか。提案された機能や構造が、物性、物理法則、工学的制約のもとで実現可能か評価する。",
    isBottleneck: true,
    children: [],
  },
  {
    judgeName: "既存技術に対する優位性",
    judgeDescription:
      "他の手段ではなく、この技術を採用する理由があるか。同じ課題を解決する既存製品や代替技術と比較して、有意な優位性があるか評価する。",
    isBottleneck: false,
    children: [],
  },
  {
    judgeName: "製造・実装可能性",
    judgeDescription:
      "提案された構造や機能を、現実的な加工・製造・組立工程によって再現性を持って実現し、対象製品に組み込めるか評価する。",
    isBottleneck: true,
    children: [],
  },
  {
    judgeName: "信頼性・耐久性",
    judgeDescription:
      "想定される使用環境、使用期間、繰り返し動作および経年変化のもとで、必要な機能と性能を維持できるか評価する。",
    isBottleneck: true,
    children: [],
  },
  // {
  //   judgeName: "事業的実現可能性",
  //   judgeDescription:
  //     "対象顧客、市場規模、支払意思、導入負担、製造原価、収益性などを踏まえ、技術的価値を持続的な経済的価値に変換できるか評価する。",
  //   isBottleneck: false,
  //   children: [],
  // },
  ];
  traverseJudgeTree(originalTree, (node) => {
    if (node.id === targetId) {
      // ここで対象ノードに対する処理を行う
      nodeToAdd.forEach((addNode) => {
        if (node.children.some(child => child.judgeName === addNode.judgeName)) {
          return;
        }
        node.children.push({
          ...addNode,
          id: crypto.randomUUID(),
        });
      });
    }
  });
}

export const INIT_JUDGE_TREE_OLD: ((rjn: string, rjd: string) => JudgeTree) = (
  rootJudgeName: string,
  rootJudgeDescription: string,
) => ({
  id: "d0e1ae95-ac64-4961-8d77-e5a8a5df9da8",
  judgeName: rootJudgeName,
  judgeDescription: rootJudgeDescription,
  isBottleneck: false,
  children: [
    {
      id: crypto.randomUUID(),
      judgeName: "課題の実在性",
      judgeDescription:
        "提案が解決しようとしている課題が実際に存在し、顧客にとって解決する必要性があるか評価する。",
      isBottleneck: true,
      children: [],
    },
    {
      id: crypto.randomUUID(),
      judgeName: "課題解決能力",
      judgeDescription:
        "素材の特性を活用した提案が、対象となる課題をどの程度解決できるか評価する。",
      isBottleneck: true,
      children: [],
    },
    {
      id: crypto.randomUUID(),
      judgeName: "技術的実現可能性",
      judgeDescription:
        "提案された機能や構造が、素材の物性、物理法則、工学的制約のもとで実現可能か評価する。",
      isBottleneck: true,
      children: [],
    },
    {
      id: crypto.randomUUID(),
      judgeName: "既存技術に対する優位性",
      judgeDescription:
        "同じ課題を解決する既存製品や代替技術と比較して、有意な優位性があるか評価する。",
      isBottleneck: false,
      children: [],
    },
    // 必要か自信がなかったので、一旦とばす
    // {
    //   id: "386edda5-68eb-4a00-978d-938f70023e3a",
    //   judgeName: "新規性",
    //   judgeDescription:
    //     "既存の製品、用途、技術的アプローチと比較して、新しい用途、構造、機能、素材特性の組み合わせを提案しているか評価する。",
    //   isBottleneck: false,
    //   children: [],
    // },
    // PoCなので、一旦とばす
    // {
    //   id: "2aae60bb-9a21-4ebe-8b2b-58e11fab6b9b",
    //   judgeName: "市場性",
    //   judgeDescription:
    //     "潜在顧客数、需要規模、購買意欲などから、事業として成立する市場機会があるか評価する。",
    //   isBottleneck: false,
    //   children: [],
    // },
  ],
});