import model from './cropModel.json';

type Leaf = [number, number][];
type Node = Leaf | [number, number, Node, Node];

const trees = model.trees as unknown as Node[];
export const CLASSES: string[] = model.classes;

export interface CropScore { crop: string; probability: number; }

export function predictCrops(values: number[]): CropScore[] {
  const totals = new Array(CLASSES.length).fill(0);
  for (const tree of trees) {
    let node: Node = tree;
    while (Array.isArray(node[0]) === false) {
      const [feature, threshold, left, right] = node as [number, number, Node, Node];
      node = values[feature] <= threshold ? left : right;
    }
    for (const [cls, prob] of node as Leaf) totals[cls] += prob;
  }
  return totals
    .map((sum, i) => ({ crop: CLASSES[i], probability: sum / trees.length }))
    .sort((a, b) => b.probability - a.probability);
}

export const CROP_NAMES: Record<string, { bn: string; en: string; icon: string }> = {
  apple: { bn: 'আপেল', en: 'Apple', icon: '🍎' },
  banana: { bn: 'কলা', en: 'Banana', icon: '🍌' },
  blackgram: { bn: 'মাষকলাই', en: 'Black Gram', icon: '🫘' },
  chickpea: { bn: 'ছোলা', en: 'Chickpea', icon: '🫘' },
  coconut: { bn: 'নারকেল', en: 'Coconut', icon: '🥥' },
  coffee: { bn: 'কফি', en: 'Coffee', icon: '☕' },
  cotton: { bn: 'তুলা', en: 'Cotton', icon: '☁️' },
  grapes: { bn: 'আঙুর', en: 'Grapes', icon: '🍇' },
  jute: { bn: 'পাট', en: 'Jute', icon: '🌿' },
  kidneybeans: { bn: 'রাজমা', en: 'Kidney Beans', icon: '🫘' },
  lentil: { bn: 'মসুর ডাল', en: 'Lentil', icon: '🫘' },
  maize: { bn: 'ভুট্টা', en: 'Maize', icon: '🌽' },
  mango: { bn: 'আম', en: 'Mango', icon: '🥭' },
  mothbeans: { bn: 'মথ বিন', en: 'Moth Beans', icon: '🫘' },
  mungbean: { bn: 'মুগ ডাল', en: 'Mung Bean', icon: '🫘' },
  muskmelon: { bn: 'বাঙ্গি', en: 'Muskmelon', icon: '🍈' },
  orange: { bn: 'কমলা', en: 'Orange', icon: '🍊' },
  papaya: { bn: 'পেঁপে', en: 'Papaya', icon: '🍈' },
  pigeonpeas: { bn: 'অড়হর ডাল', en: 'Pigeon Peas', icon: '🫘' },
  pomegranate: { bn: 'ডালিম', en: 'Pomegranate', icon: '🍎' },
  rice: { bn: 'ধান', en: 'Rice', icon: '🌾' },
  watermelon: { bn: 'তরমুজ', en: 'Watermelon', icon: '🍉' },
};

export interface TreeStep { feature: number; threshold: number; value: number; wentLeft: boolean; }
export interface TreeTrace { treeIndex: number; steps: TreeStep[]; leaf: [number, number][]; topCrop: string; topProbability: number; }
export interface ForestExplanation {
  treeCount: number;
  traces: TreeTrace[];
  voteCounts: Record<string, number>;
  voteMass: Record<string, number>;
  scores: CropScore[];
}

export function explainPrediction(values: number[]): ForestExplanation {
  const totals = new Array(CLASSES.length).fill(0);
  const voteCounts: Record<string, number> = {};
  const traces: TreeTrace[] = trees.map((tree, treeIndex) => {
    let node: Node = tree;
    const steps: TreeStep[] = [];
    while (Array.isArray(node[0]) === false) {
      const [feature, threshold, left, right] = node as [number, number, Node, Node];
      const wentLeft = values[feature] <= threshold;
      steps.push({ feature, threshold, value: values[feature], wentLeft });
      node = wentLeft ? left : right;
    }
    const leaf = node as Leaf;
    for (const [cls, prob] of leaf) totals[cls] += prob;
    const [topCls, topProbability] = leaf.reduce((a, b) => (b[1] > a[1] ? b : a), leaf[0]);
    const topCrop = CLASSES[topCls];
    voteCounts[topCrop] = (voteCounts[topCrop] ?? 0) + 1;
    return { treeIndex, steps, leaf, topCrop, topProbability };
  });
  const voteMass: Record<string, number> = {};
  CLASSES.forEach((c, i) => { if (totals[i] > 0) voteMass[c] = totals[i]; });
  const scores = totals
    .map((sum, i) => ({ crop: CLASSES[i], probability: sum / trees.length }))
    .sort((a, b) => b.probability - a.probability);
  return { treeCount: trees.length, traces, voteCounts, voteMass, scores };
}
