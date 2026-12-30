// to run "npm run judge" you should start with "npm run build"

async function judge(
  productName: string,
  productStepName: string,
  productMaterialName: string,
  materialName: string,
  materialDescription: string
) {
  
}

// these information are used for sample input to generate judge tree.
const productName = "Blu-rayレコーダー";
const productStepName = "Blu-rayディスクへの書き込み";
const productMaterialName = "光学ガラス光学樹脂（対物レンズ・コリメータ等）";
const materialName = "多機能アルミ箔";
const materialDescription = `アルミ箔の表面に“アルミの細かい粉”を固着させた、スポンジのように細かなすき間の多い複合材料「粉末積層箔」のBtoB向けのアイデアを募集します。
粉末積層箔の持つ、次のような特長を活かした提案を求めています。

表面積が大きい：多孔質で、表面が”でこぼこ”
熱が伝わる　　：アルミ箔同様に熱が伝わりやすい
遮る　　　　　：熱の原因になる赤外線（熱線）を遮断する
液体との相性　：隙間が液体を引き込み、吸液・保持しやすく、溶剤で変質しにくい
電気を通す　　：アルミ箔同様にスムーズに電気を流す
軽量・耐熱性　：軽くて高温にも強い`;

judge(productName, productStepName, productMaterialName, materialName, materialDescription);