// to run "npm run judge" you should start with "npm run build"
import fs from "fs/promises";
import { findJudgeTreeNode, getAllChildrenRouteFromJudgeTree, type JudgeTree } from "../types/judgeTree.js";
import { convertIdea, type Idea } from "../types/idea.js";
import { getLLMDecisionScoreResponse, getLLMDicisionPredicateResponse } from "../llm/index.js";

async function judge(
  filePath: string,
  outputPath: string,
  searchPath: string,
  productName: string,
  productStepName: string,
  productMaterialName: string,
  materialName: string,
  materialDescription: string
) {
  await fs.mkdir(outputPath, { recursive: true });
  let materialTree: JudgeTree = {} as JudgeTree;
  try {
    const data = await fs.readFile(searchPath, "utf-8");
    materialTree = JSON.parse(data);
  } catch (error) {
    console.error(`Failed to read or parse material tree from ${searchPath}:`, error);
    return;
  }
  // json/粉末積層箔/idea/Blu-rayレコーダー/Blu-rayディスクへの書き込み/光学ガラス光学樹脂（対物レンズ・コリメータ等）.json
  const evaluatTargetPath = `${filePath}/idea/${productName}/${productStepName}/${productMaterialName}.json`;
  let targetIdeas: Idea[] = [];
  try {
    const fileContent = await fs.readFile(evaluatTargetPath, "utf-8");
    targetIdeas = JSON.parse(fileContent).map(convertIdea);
  } catch (error) {
    console.error(`Failed to read file at ${searchPath}:`, error);
    return;
  }
  for (let idea of targetIdeas.slice(0, 1)) {
    console.log(`\n\nProcessing idea: ${idea.idea.slice(0, 100)}...`);
    const materialChoices = materialTree.children.map((m) => m.judgeName + "ですか？");
    const materialIds = materialTree.children.map((m, i) => m.id);
    const prompt = `${materialName}を${productName}の${productStepName}で使用するアイデア：\n${idea.idea}`;
    const decisionAnswer = await getLLMDicisionPredicateResponse(
      'openai',
      materialChoices,
      materialIds,
      prompt
    );
    console.log(`Decision answer for idea: ${JSON.stringify(decisionAnswer, null, 2)}`);
    if (!decisionAnswer || decisionAnswer.length === 0) {
      console.error(`No decision answer returned for idea: ${idea.idea.slice(0, 100)}...`);
      continue;
    }
    const decisionIds = decisionAnswer.map((d) => d.name);
    for (let did of decisionIds) {
      console.log(`Decision ID for idea: ${did}`);
      const decisionNode = findJudgeTreeNode(materialTree, did);
      if (!decisionNode) {
        console.error(`Decision node not found for ID: ${did}`);
        continue;
      }
      let decisionScore = {
        decisions: {
          id: did,
          name: decisionNode.judgeName,
          children: decisionNode.children.map((c) => ({
            id: c.id,
            name: c.judgeName,
            score: 0,
          }))
        }
      }
      for (const child of decisionNode.children) {
        let targetRoutes: string[] = [];
        // console.log(`Child of decision node: ${child.judgeName}`);
        const selectedRoute = getAllChildrenRouteFromJudgeTree(materialTree, child.id);
        // console.log(selectedRoute.map((sr) => sr.map((s) => s.judgeName).join(" -> ")).join("\n"));
        // console.log(selectedRoute.map((sr) => sr.map((s) => s.id).join(" -> ")).join("\n"));
        const routePrompt = `${materialName}を${productName}の${productStepName}で使用するアイデア：\n${idea.idea}`;
        const selectedRouteIds = selectedRoute
          .map((sr) => sr.map((s) => s.id))
          .map((s) => s.slice(-1)[0]!);
        const selectedRouteNames = selectedRoute
          .map((sr) => sr.map((s) => s.judgeName))
          .map((s) => s.join(" -> "))
          .map((s) => s + "が関連しますか？");
        const routeDecisionAnswer = await getLLMDicisionPredicateResponse(
          'openai',
          selectedRouteNames,
          selectedRouteIds,
          routePrompt
        );
        const routeDecisionIds = routeDecisionAnswer.map((d) => d.name);
        let score = 0;
        let scoreCount = 0;
        for (let rid of routeDecisionIds) {
          const route = findJudgeTreeNode(materialTree, rid);
          console.log(`Route for decision ID ${rid}: ${route ? route.judgeName : 'Not found'}`);
          if (!route) {
            console.error(`Route node not found for ID: ${rid}`);
            continue;
          }
          const finalAnswerPrompt = `${materialName}を${productName}の${productStepName}で使用するアイデア：\n${idea.idea}`;
          const finalAnswer = await getLLMDecisionScoreResponse(
            'openai',
            [
              decisionNode.judgeName + "の" + child.judgeName +
              " -> " + route.judgeName + "を踏まえた点数を0〜1で教えてください？"
            ],
            [route.id],
            finalAnswerPrompt,
            0,
          );
          const finalScore = finalAnswer?.[0]?.score ?? 0;
          console.log(`Final score for route ${route.judgeName}:`, finalScore);
          score += finalScore;
          scoreCount++; 
        }
        decisionScore.decisions.children.map((c) => {
          if (c.id === child.id) {
            c.score = score / scoreCount;
          }
        });
      }
      console.log(`Decision score for node ${decisionNode.judgeName}:`, JSON.stringify(decisionScore, null, 2));
    }
  }
}

// these information are used for sample input to generate judge tree.
const productName = "Blu-rayレコーダー";
const productStepName = "Blu-rayディスクへの書き込み";
const productMaterialName = "光学ガラス光学樹脂（対物レンズ・コリメータ等）";
const materialName = "粉末積層箔";
const materialDescription = `アルミ箔の表面に“アルミの細かい粉”を固着させた、スポンジのように細かなすき間の多い複合材料「粉末積層箔」のBtoB向けのアイデアを募集します。
粉末積層箔の持つ、次のような特長を活かした提案を求めています。

表面積が大きい：多孔質で、表面が”でこぼこ”
熱が伝わる　　：アルミ箔同様に熱が伝わりやすい
遮る　　　　　：熱の原因になる赤外線（熱線）を遮断する
液体との相性　：隙間が液体を引き込み、吸液・保持しやすく、溶剤で変質しにくい
電気を通す　　：アルミ箔同様にスムーズに電気を流す
軽量・耐熱性　：軽くて高温にも強い`;
const filePath = `./json/${materialName}`;
const now = Date.now();
// const now = "1798622866212";
const outputPath = `${filePath}/${now}`;
const searchPath = `${filePath}/1798625285055/materialTree.json`; // json/粉末積層箔/1798625285055

judge(
  filePath, outputPath, searchPath,
  productName, productStepName, productMaterialName,
  materialName, materialDescription
);