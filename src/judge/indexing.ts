// to run "npm run judge-indexing" you should start with "npm run build"
import fs from "fs/promises";
import { convertToJudgeTree, extendJudgeTreeViews, INIT_JUDGE_TREE } from "../types/judgeTree.js";
import { convertIdea, type Idea } from "../types/idea.js";
import { IDEA_NOVELTY_CLASSIFICATION_PROMPT, JUDGE_TREE_EXPANSION_PROMPT } from "./prompt.js";
import { getLLMResponse } from "../llm/index.js";
import { convertToNewJudgeTreeOperation, updateJudgeTree } from "../types/newJudgeTree.js";
import { convertToNoveltyCategory, type NoveltyCategory } from "../types/category.js";

async function mainStep(
  filePath: string,
  outputPath: string,
  productName: string,
  productStepName: string,
  productMaterialName: string,
  materialName: string,
  materialDescription: string,
  rootJudgeName: string,
  rootJudgeDescription: string
) {
  await fs.mkdir(outputPath, { recursive: true });
  let materialTree = INIT_JUDGE_TREE(rootJudgeName, rootJudgeDescription);
  try {
    const materialTreeString = await fs.readFile(`${outputPath}/materialTree.json`, "utf-8");
    materialTree = JSON.parse(materialTreeString);
    materialTree = convertToJudgeTree(materialTree);
  } catch (error) {
    console.error(`Failed to create output directory at ${outputPath}. Continue with tree initialization...`, );
  }
  // json/粉末積層箔/idea/Blu-rayレコーダー/Blu-rayディスクへの書き込み/光学ガラス光学樹脂（対物レンズ・コリメータ等）.json
  const searchPath = `${filePath}/idea/${productName}/${productStepName}/${productMaterialName}.json`;
  let targetIdeas: Idea[] = [];
  try {
    const fileContent = await fs.readFile(searchPath, "utf-8");
    targetIdeas = JSON.parse(fileContent).map(convertIdea);
  } catch (error) {
    console.error(`Failed to read file at ${searchPath}:`, error);
    return;
  }
  let classifyedIdeas: NoveltyCategory[] = materialTree.children.map(child => convertToNoveltyCategory({
    title: child.judgeName,
    description: child.judgeDescription
  }));
  for (const idea of targetIdeas) {
    // First classify idea.
    const classifyPromptJSON = {
      idea: idea.idea,
      materialFeatures: `${materialName} : ${materialDescription}`,
      categories: classifyedIdeas
    }
    const classifyPrompt = JSON.stringify(classifyPromptJSON, null, 2);
    const classifyResponseText = await getLLMResponse(
      "openai",
      classifyPrompt,
      IDEA_NOVELTY_CLASSIFICATION_PROMPT,
      0,
      false, // 一旦 web-search 無しにする
      true
    );
    const classifyResponse: NoveltyCategory[] = JSON.parse(classifyResponseText).map(convertToNoveltyCategory);
    console.log(`Classify response for idea: ${idea.idea.slice(0, 100)}...`, classifyResponse.length);
    classifyedIdeas = [...classifyedIdeas, ...classifyResponse];
    if (classifyResponse.length > 0) {
      const rootTreeChildren = materialTree.children;
      for (const category of classifyResponse) {
        if (!rootTreeChildren.some(child => child.judgeName === category.title)) {
          rootTreeChildren.push({
            id: crypto.randomUUID() as string,
            judgeName: category.title,
            judgeDescription: category.description,
            isBottleneck: false,
            children: []
          });
        }
      }
    }
    const targetMaterialTree = classifyResponse.map(category => {
      return materialTree.children.find(child => child.judgeName === category.title);
    });
    // Process each idea here
    await Promise.all(targetMaterialTree.map(async (eachJudge) => {
      if (!eachJudge) {
        return;
      }
      console.log(`Processing idea for judge: ${eachJudge.judgeName} with idea: ${idea.idea.slice(0, 100)}...`);
      extendJudgeTreeViews(materialTree, eachJudge.id);
      await Promise.all(eachJudge.children.map(async (viewChild) => {
        console.log(`Processing viewChild for judge: ${viewChild.judgeName}`);
        const judgeExpansionJSON = {
          parentJudge: {
            judgeName: eachJudge.judgeName,
            judgeDescription: eachJudge.judgeDescription
          },
          currentJudgeTree: viewChild,
          material: {
            name: materialName,
            description: materialDescription
          },
          product: productName,
          idea: {
            step: `${productStepName} : ${productMaterialName}の代替`,
            description: idea.idea
          }
        }
        const judgeExpansionPrompt = JSON.stringify(judgeExpansionJSON, null, 2);
        const responseText = await getLLMResponse(
          "openai",
          judgeExpansionPrompt,
          JUDGE_TREE_EXPANSION_PROMPT,
          0,
          true,
          true
        );
        const response = JSON.parse(responseText);
        const newJudgeOperation = convertToNewJudgeTreeOperation(response);
        materialTree = updateJudgeTree(materialTree, newJudgeOperation, viewChild.id);
        console.log(`Updated materialTree with new judge operation for viewChild: ${viewChild.judgeName}`);
      }));
      console.log(`Finished processing all viewChildren for judge: ${eachJudge.judgeName}`);
    }));
  }
  await fs.writeFile(`${outputPath}/materialTree.json`, JSON.stringify(materialTree, null, 2));
}

// these information are used for sample input to generate judge tree.
const productName = "Blu-rayレコーダー";
const productStepName = "Blu-rayディスクへの書き込み";
// BD-R記録層材料（有機色素無機相変化材料など）
// 光学ガラス光学樹脂（対物レンズ・コリメータ等）
const productMaterialNames = [
  "光学ガラス光学樹脂（対物レンズ・コリメータ等）",
  "BD-R記録層材料（有機色素無機相変化材料など）"
];
const materialName = "粉末積層箔";
const materialDescription = `アルミ箔の表面に“アルミの細かい粉”を固着させた、スポンジのように細かなすき間の多い複合材料「粉末積層箔」のBtoB向けのアイデアを募集します。
粉末積層箔の持つ、次のような特長を活かした提案を求めています。

表面積が大きい：多孔質で、表面が”でこぼこ”
熱が伝わる　　：アルミ箔同様に熱が伝わりやすい
遮る　　　　　：熱の原因になる赤外線（熱線）を遮断する
液体との相性　：隙間が液体を引き込み、吸液・保持しやすく、溶剤で変質しにくい
電気を通す　　：アルミ箔同様にスムーズに電気を流す
軽量・耐熱性　：軽くて高温にも強い`;
const rootJudgeName = "粉末積層箔の新規用途評価";
const rootJudgeDescription = "粉末積層箔の特性を活用したBtoB向け新規製品・用途のアイデアを総合的に評価する。";
const filePath = `./json/${materialName}`;
const now = Date.now();
// const now = "1798622866212";
const outputPath = `${filePath}/${now}`;

for (const productMaterialName of productMaterialNames) {
  // top-down await wwwww
  await mainStep(
    filePath, outputPath,
    productName, productStepName, productMaterialName,
    materialName, materialDescription,
    rootJudgeName, rootJudgeDescription
  )
}